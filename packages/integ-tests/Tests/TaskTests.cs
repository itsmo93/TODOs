using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Xunit;

namespace TodosApi.Tests;

public class TaskTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly CustomWebApplicationFactory _factory;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    public TaskTests(CustomWebApplicationFactory factory)
    {
        _factory = factory;
        _factory.ResetDatabase();
    }

    private async Task<(HttpClient client, string token)> CreateAuthenticatedClient(string email = "testuser@test.com")
    {
        var client = _factory.CreateClient();
        var registerRequest = new { email, password = "Password123!" };
        var response = await client.PostAsJsonAsync("/api/auth/register", registerRequest);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var token = body.GetProperty("token").GetString()!;
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return (client, token);
    }

    // ───── Authentication required ─────

    [Fact]
    public async Task GetTasks_Unauthenticated_Returns401()
    {
        var client = _factory.CreateClient();
        var response = await client.GetAsync("/api/tasks");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetTaskById_Unauthenticated_Returns401()
    {
        var client = _factory.CreateClient();
        var response = await client.GetAsync("/api/tasks/1");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task CreateTask_Unauthenticated_Returns401()
    {
        var client = _factory.CreateClient();
        var response = await client.PostAsJsonAsync("/api/tasks", new { title = "Test" });
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task UpdateTask_Unauthenticated_Returns401()
    {
        var client = _factory.CreateClient();
        var response = await client.PutAsJsonAsync("/api/tasks/1", new { title = "Test", status = "Pending" });
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task DeleteTask_Unauthenticated_Returns401()
    {
        var client = _factory.CreateClient();
        var response = await client.DeleteAsync("/api/tasks/1");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task GetTasks_InvalidToken_Returns401()
    {
        var client = _factory.CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", "invalid.jwt.token");
        var response = await client.GetAsync("/api/tasks");
        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    // ───── Create Task ─────

    [Fact]
    public async Task CreateTask_MinimalFields_Returns201()
    {
        var (client, _) = await CreateAuthenticatedClient("create_minimal@test.com");

        var request = new { title = "Minimal Task" };
        var response = await client.PostAsJsonAsync("/api/tasks", request);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Minimal Task", body.GetProperty("title").GetString());
        Assert.Equal("Pending", body.GetProperty("status").GetString());
        Assert.True(body.GetProperty("id").GetInt32() > 0);
        Assert.Null(body.GetProperty("description").GetString());
        Assert.Null(body.GetProperty("dueDate").GetString());
        Assert.Equal(0, body.GetProperty("tags").GetArrayLength());
    }

    [Fact]
    public async Task CreateTask_AllFields_Returns201()
    {
        var (client, _) = await CreateAuthenticatedClient("create_all@test.com");

        var request = new
        {
            title = "Full Task",
            description = "A detailed description",
            dueDate = "2026-12-31",
            tags = new[] { "urgent", "work" }
        };
        var response = await client.PostAsJsonAsync("/api/tasks", request);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Full Task", body.GetProperty("title").GetString());
        Assert.Equal("A detailed description", body.GetProperty("description").GetString());
        Assert.Equal("Pending", body.GetProperty("status").GetString());
        Assert.Equal("2026-12-31", body.GetProperty("dueDate").GetString());

        var tags = body.GetProperty("tags");
        Assert.Equal(2, tags.GetArrayLength());
        Assert.Equal("urgent", tags[0].GetString());
        Assert.Equal("work", tags[1].GetString());
    }

    [Fact]
    public async Task CreateTask_HasTimestamps()
    {
        var (client, _) = await CreateAuthenticatedClient("create_timestamps@test.com");

        var request = new { title = "Timestamp Task" };
        var response = await client.PostAsJsonAsync("/api/tasks", request);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(body.TryGetProperty("createdAt", out _));
        Assert.True(body.TryGetProperty("updatedAt", out _));
    }

    [Fact]
    public async Task CreateTask_MissingTitle_Returns400()
    {
        var (client, _) = await CreateAuthenticatedClient("create_notitle@test.com");

        var request = new { description = "No title here" };
        var response = await client.PostAsJsonAsync("/api/tasks", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateTask_EmptyTitle_Returns400()
    {
        var (client, _) = await CreateAuthenticatedClient("create_emptytitle@test.com");

        var request = new { title = "" };
        var response = await client.PostAsJsonAsync("/api/tasks", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task CreateTask_EmptyBody_Returns400()
    {
        var (client, _) = await CreateAuthenticatedClient("create_emptybody@test.com");

        var content = new StringContent("{}", Encoding.UTF8, "application/json");
        var response = await client.PostAsync("/api/tasks", content);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // ───── Get Task by ID ─────

    [Fact]
    public async Task GetTaskById_OwnTask_Returns200()
    {
        var (client, _) = await CreateAuthenticatedClient("getbyid@test.com");

        var createResponse = await client.PostAsJsonAsync("/api/tasks", new
        {
            title = "Get By Id Task",
            description = "desc",
            tags = new[] { "tag1" }
        });
        var created = await createResponse.Content.ReadFromJsonAsync<JsonElement>();
        var taskId = created.GetProperty("id").GetInt32();

        var response = await client.GetAsync($"/api/tasks/{taskId}");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(taskId, body.GetProperty("id").GetInt32());
        Assert.Equal("Get By Id Task", body.GetProperty("title").GetString());
        Assert.Equal("desc", body.GetProperty("description").GetString());
    }

    [Fact]
    public async Task GetTaskById_NonExistent_Returns404()
    {
        var (client, _) = await CreateAuthenticatedClient("getbyid_404@test.com");

        var response = await client.GetAsync("/api/tasks/99999");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Task not found", body.GetProperty("message").GetString());
    }

    [Fact]
    public async Task GetTaskById_OtherUsersTask_Returns404()
    {
        var (clientA, _) = await CreateAuthenticatedClient("getbyid_a@test.com");
        var createResponse = await clientA.PostAsJsonAsync("/api/tasks", new { title = "A's task" });
        var created = await createResponse.Content.ReadFromJsonAsync<JsonElement>();
        var taskId = created.GetProperty("id").GetInt32();

        var (clientB, _) = await CreateAuthenticatedClient("getbyid_b@test.com");
        var response = await clientB.GetAsync($"/api/tasks/{taskId}");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // ───── Update Task ─────

    [Fact]
    public async Task UpdateTask_AllFields_Returns200()
    {
        var (client, _) = await CreateAuthenticatedClient("update_all@test.com");

        var createResponse = await client.PostAsJsonAsync("/api/tasks", new { title = "Original" });
        var created = await createResponse.Content.ReadFromJsonAsync<JsonElement>();
        var taskId = created.GetProperty("id").GetInt32();

        var updateRequest = new
        {
            title = "Updated Title",
            description = "Updated description",
            status = "In Progress",
            dueDate = "2026-06-15",
            tags = new[] { "updated", "important" }
        };
        var response = await client.PutAsJsonAsync($"/api/tasks/{taskId}", updateRequest);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Updated Title", body.GetProperty("title").GetString());
        Assert.Equal("Updated description", body.GetProperty("description").GetString());
        Assert.Equal("In Progress", body.GetProperty("status").GetString());
        Assert.Equal("2026-06-15", body.GetProperty("dueDate").GetString());

        var tags = body.GetProperty("tags");
        Assert.Equal(2, tags.GetArrayLength());
        Assert.Equal("updated", tags[0].GetString());
        Assert.Equal("important", tags[1].GetString());
    }

    [Fact]
    public async Task UpdateTask_ToCompleted_Returns200()
    {
        var (client, _) = await CreateAuthenticatedClient("update_completed@test.com");

        var createResponse = await client.PostAsJsonAsync("/api/tasks", new { title = "To Complete" });
        var created = await createResponse.Content.ReadFromJsonAsync<JsonElement>();
        var taskId = created.GetProperty("id").GetInt32();

        var updateRequest = new { title = "To Complete", status = "Completed" };
        var response = await client.PutAsJsonAsync($"/api/tasks/{taskId}", updateRequest);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Completed", body.GetProperty("status").GetString());
    }

    [Fact]
    public async Task UpdateTask_NonExistent_Returns404()
    {
        var (client, _) = await CreateAuthenticatedClient("update_404@test.com");

        var updateRequest = new { title = "Nope", status = "Pending" };
        var response = await client.PutAsJsonAsync("/api/tasks/99999", updateRequest);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task UpdateTask_OtherUsersTask_Returns404()
    {
        var (clientA, _) = await CreateAuthenticatedClient("update_isol_a@test.com");
        var createResponse = await clientA.PostAsJsonAsync("/api/tasks", new { title = "A's Task" });
        var created = await createResponse.Content.ReadFromJsonAsync<JsonElement>();
        var taskId = created.GetProperty("id").GetInt32();

        var (clientB, _) = await CreateAuthenticatedClient("update_isol_b@test.com");
        var updateRequest = new { title = "Hacked", status = "Completed" };
        var response = await clientB.PutAsJsonAsync($"/api/tasks/{taskId}", updateRequest);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task UpdateTask_MissingTitle_Returns400()
    {
        var (client, _) = await CreateAuthenticatedClient("update_notitle@test.com");

        var createResponse = await client.PostAsJsonAsync("/api/tasks", new { title = "Has Title" });
        var created = await createResponse.Content.ReadFromJsonAsync<JsonElement>();
        var taskId = created.GetProperty("id").GetInt32();

        var content = new StringContent(
            JsonSerializer.Serialize(new { status = "Pending" }),
            Encoding.UTF8, "application/json");
        var response = await client.PutAsync($"/api/tasks/{taskId}", content);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateTask_MissingStatus_Returns400()
    {
        var (client, _) = await CreateAuthenticatedClient("update_nostatus@test.com");

        var createResponse = await client.PostAsJsonAsync("/api/tasks", new { title = "Has Title" });
        var created = await createResponse.Content.ReadFromJsonAsync<JsonElement>();
        var taskId = created.GetProperty("id").GetInt32();

        var content = new StringContent(
            JsonSerializer.Serialize(new { title = "Updated" }),
            Encoding.UTF8, "application/json");
        var response = await client.PutAsync($"/api/tasks/{taskId}", content);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateTask_InvalidStatus_Returns400()
    {
        var (client, _) = await CreateAuthenticatedClient("update_badstatus@test.com");

        var createResponse = await client.PostAsJsonAsync("/api/tasks", new { title = "Task" });
        var created = await createResponse.Content.ReadFromJsonAsync<JsonElement>();
        var taskId = created.GetProperty("id").GetInt32();

        var updateRequest = new { title = "Task", status = "InvalidStatus" };
        var response = await client.PutAsJsonAsync($"/api/tasks/{taskId}", updateRequest);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UpdateTask_ClearsOptionalFields()
    {
        var (client, _) = await CreateAuthenticatedClient("update_clear@test.com");

        var createResponse = await client.PostAsJsonAsync("/api/tasks", new
        {
            title = "Full Task",
            description = "Has desc",
            tags = new[] { "tag1" },
            dueDate = "2026-12-31"
        });
        var created = await createResponse.Content.ReadFromJsonAsync<JsonElement>();
        var taskId = created.GetProperty("id").GetInt32();

        // Update with nulls to clear optional fields
        var updateRequest = new
        {
            title = "Cleared Task",
            status = "Pending",
            description = (string?)null,
            tags = (string[]?)null,
            dueDate = (string?)null
        };
        var response = await client.PutAsJsonAsync($"/api/tasks/{taskId}", updateRequest);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Cleared Task", body.GetProperty("title").GetString());
        Assert.True(body.GetProperty("description").ValueKind == JsonValueKind.Null);
        Assert.True(body.GetProperty("dueDate").ValueKind == JsonValueKind.Null);
        Assert.Equal(0, body.GetProperty("tags").GetArrayLength());
    }

    // ───── Delete Task ─────

    [Fact]
    public async Task DeleteTask_OwnTask_Returns204()
    {
        var (client, _) = await CreateAuthenticatedClient("delete_own@test.com");

        var createResponse = await client.PostAsJsonAsync("/api/tasks", new { title = "To Delete" });
        var created = await createResponse.Content.ReadFromJsonAsync<JsonElement>();
        var taskId = created.GetProperty("id").GetInt32();

        var deleteResponse = await client.DeleteAsync($"/api/tasks/{taskId}");
        Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);

        // Verify it's gone
        var getResponse = await client.GetAsync($"/api/tasks/{taskId}");
        Assert.Equal(HttpStatusCode.NotFound, getResponse.StatusCode);
    }

    [Fact]
    public async Task DeleteTask_NonExistent_Returns404()
    {
        var (client, _) = await CreateAuthenticatedClient("delete_404@test.com");

        var response = await client.DeleteAsync("/api/tasks/99999");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task DeleteTask_OtherUsersTask_Returns404()
    {
        var (clientA, _) = await CreateAuthenticatedClient("delete_isol_a@test.com");
        var createResponse = await clientA.PostAsJsonAsync("/api/tasks", new { title = "A's Task" });
        var created = await createResponse.Content.ReadFromJsonAsync<JsonElement>();
        var taskId = created.GetProperty("id").GetInt32();

        var (clientB, _) = await CreateAuthenticatedClient("delete_isol_b@test.com");
        var response = await clientB.DeleteAsync($"/api/tasks/{taskId}");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);

        // Verify A's task still exists
        var getResponse = await clientA.GetAsync($"/api/tasks/{taskId}");
        Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
    }

    [Fact]
    public async Task DeleteTask_AlreadyDeleted_Returns404()
    {
        var (client, _) = await CreateAuthenticatedClient("delete_twice@test.com");

        var createResponse = await client.PostAsJsonAsync("/api/tasks", new { title = "Delete Twice" });
        var created = await createResponse.Content.ReadFromJsonAsync<JsonElement>();
        var taskId = created.GetProperty("id").GetInt32();

        await client.DeleteAsync($"/api/tasks/{taskId}");
        var response = await client.DeleteAsync($"/api/tasks/{taskId}");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    // ───── Get Tasks: pagination ─────

    [Fact]
    public async Task GetTasks_DefaultPagination_ReturnsPagedResponse()
    {
        var (client, _) = await CreateAuthenticatedClient("pagination_default@test.com");

        // Create a task so we have at least one
        await client.PostAsJsonAsync("/api/tasks", new { title = "Paged Task" });

        var response = await client.GetAsync("/api/tasks");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(body.TryGetProperty("items", out _));
        Assert.True(body.TryGetProperty("page", out _));
        Assert.True(body.TryGetProperty("pageSize", out _));
        Assert.True(body.TryGetProperty("totalCount", out _));
        Assert.Equal(1, body.GetProperty("page").GetInt32());
        Assert.Equal(10, body.GetProperty("pageSize").GetInt32());
    }

    [Fact]
    public async Task GetTasks_CustomPageSize_RespectsLimit()
    {
        var (client, _) = await CreateAuthenticatedClient("pagination_custom@test.com");

        // Create 3 tasks
        for (int i = 1; i <= 3; i++)
            await client.PostAsJsonAsync("/api/tasks", new { title = $"Task {i}" });

        var response = await client.GetAsync("/api/tasks?page=1&pageSize=2");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(2, body.GetProperty("pageSize").GetInt32());
        Assert.True(body.GetProperty("items").GetArrayLength() <= 2);
        Assert.True(body.GetProperty("totalCount").GetInt32() >= 3);
    }

    [Fact]
    public async Task GetTasks_SecondPage_ReturnsDifferentItems()
    {
        var (client, _) = await CreateAuthenticatedClient("pagination_page2@test.com");

        // Create 3 tasks
        for (int i = 1; i <= 3; i++)
            await client.PostAsJsonAsync("/api/tasks", new { title = $"Page2 Task {i}" });

        var page1Response = await client.GetAsync("/api/tasks?page=1&pageSize=2");
        var page1Body = await page1Response.Content.ReadFromJsonAsync<JsonElement>();
        var page1Items = page1Body.GetProperty("items");

        var page2Response = await client.GetAsync("/api/tasks?page=2&pageSize=2");
        var page2Body = await page2Response.Content.ReadFromJsonAsync<JsonElement>();
        var page2Items = page2Body.GetProperty("items");

        Assert.Equal(2, page1Items.GetArrayLength());
        Assert.True(page2Items.GetArrayLength() >= 1);

        // Items should be different
        var page1Id = page1Items[0].GetProperty("id").GetInt32();
        var page2Id = page2Items[0].GetProperty("id").GetInt32();
        Assert.NotEqual(page1Id, page2Id);
    }

    [Fact]
    public async Task GetTasks_BeyondLastPage_ReturnsEmptyItems()
    {
        var (client, _) = await CreateAuthenticatedClient("pagination_beyond@test.com");

        await client.PostAsJsonAsync("/api/tasks", new { title = "Only Task" });

        var response = await client.GetAsync("/api/tasks?page=999&pageSize=10");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(0, body.GetProperty("items").GetArrayLength());
    }

    // ───── Get Tasks: user isolation ─────

    [Fact]
    public async Task GetTasks_ReturnsOnlyOwnTasks()
    {
        var (clientA, _) = await CreateAuthenticatedClient("isolation_a@test.com");
        await clientA.PostAsJsonAsync("/api/tasks", new { title = "User A Task" });

        var (clientB, _) = await CreateAuthenticatedClient("isolation_b@test.com");
        var response = await clientB.GetAsync("/api/tasks");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(0, body.GetProperty("items").GetArrayLength());
    }

    // ───── Get Tasks: status filter ─────

    [Fact]
    public async Task GetTasks_FilterByStatus_ReturnsMatchingOnly()
    {
        var (client, _) = await CreateAuthenticatedClient("filter_status@test.com");

        // Create tasks with different statuses
        var createResp = await client.PostAsJsonAsync("/api/tasks", new { title = "Pending Task" });
        var created = await createResp.Content.ReadFromJsonAsync<JsonElement>();
        var taskId = created.GetProperty("id").GetInt32();

        await client.PutAsJsonAsync($"/api/tasks/{taskId}", new
        {
            title = "Completed Task",
            status = "Completed"
        });

        await client.PostAsJsonAsync("/api/tasks", new { title = "Still Pending" });

        var response = await client.GetAsync("/api/tasks?status=Pending");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var items = body.GetProperty("items");
        foreach (var item in items.EnumerateArray())
        {
            Assert.Equal("Pending", item.GetProperty("status").GetString());
        }
    }

    [Fact]
    public async Task GetTasks_FilterByInvalidStatus_Returns400()
    {
        var (client, _) = await CreateAuthenticatedClient("filter_badstatus@test.com");

        var response = await client.GetAsync("/api/tasks?status=InvalidStatus");
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Validation failed", body.GetProperty("message").GetString());
    }

    // ───── Get Tasks: search ─────

    [Fact]
    public async Task GetTasks_SearchByTitle_ReturnsMatching()
    {
        var (client, _) = await CreateAuthenticatedClient("search_title@test.com");

        await client.PostAsJsonAsync("/api/tasks", new { title = "Buy groceries" });
        await client.PostAsJsonAsync("/api/tasks", new { title = "Clean house" });

        var response = await client.GetAsync("/api/tasks?search=groceries");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var items = body.GetProperty("items");
        Assert.True(items.GetArrayLength() >= 1);

        foreach (var item in items.EnumerateArray())
        {
            var title = item.GetProperty("title").GetString()!.ToLower();
            Assert.Contains("groceries", title);
        }
    }

    [Fact]
    public async Task GetTasks_SearchByDescription_ReturnsMatching()
    {
        var (client, _) = await CreateAuthenticatedClient("search_desc@test.com");

        await client.PostAsJsonAsync("/api/tasks", new
        {
            title = "Task One",
            description = "Contains the keyword unicorn"
        });
        await client.PostAsJsonAsync("/api/tasks", new
        {
            title = "Task Two",
            description = "Nothing special"
        });

        var response = await client.GetAsync("/api/tasks?search=unicorn");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var items = body.GetProperty("items");
        Assert.Equal(1, items.GetArrayLength());
    }

    [Fact]
    public async Task GetTasks_SearchCaseInsensitive()
    {
        var (client, _) = await CreateAuthenticatedClient("search_case@test.com");

        await client.PostAsJsonAsync("/api/tasks", new { title = "UPPERCASE TASK" });

        var response = await client.GetAsync("/api/tasks?search=uppercase");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(body.GetProperty("items").GetArrayLength() >= 1);
    }

    [Fact]
    public async Task GetTasks_SearchNoMatch_ReturnsEmpty()
    {
        var (client, _) = await CreateAuthenticatedClient("search_nomatch@test.com");

        await client.PostAsJsonAsync("/api/tasks", new { title = "Normal Task" });

        var response = await client.GetAsync("/api/tasks?search=zzzznonexistent");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(0, body.GetProperty("items").GetArrayLength());
    }

    // ───── Get Tasks: tag filter ─────

    [Fact]
    public async Task GetTasks_FilterByTag_ReturnsMatching()
    {
        var (client, _) = await CreateAuthenticatedClient("filter_tag@test.com");

        await client.PostAsJsonAsync("/api/tasks", new
        {
            title = "Tagged Task",
            tags = new[] { "urgent", "work" }
        });
        await client.PostAsJsonAsync("/api/tasks", new
        {
            title = "Other Task",
            tags = new[] { "personal" }
        });

        var response = await client.GetAsync("/api/tasks?tag=urgent");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var items = body.GetProperty("items");
        Assert.True(items.GetArrayLength() >= 1);

        foreach (var item in items.EnumerateArray())
        {
            var tags = item.GetProperty("tags");
            var tagList = new List<string>();
            foreach (var t in tags.EnumerateArray())
                tagList.Add(t.GetString()!);
            Assert.Contains("urgent", tagList);
        }
    }

    [Fact]
    public async Task GetTasks_FilterByTag_NoMatch_ReturnsEmpty()
    {
        var (client, _) = await CreateAuthenticatedClient("filter_tag_none@test.com");

        await client.PostAsJsonAsync("/api/tasks", new
        {
            title = "Tagged Task",
            tags = new[] { "work" }
        });

        var response = await client.GetAsync("/api/tasks?tag=nonexistenttag");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(0, body.GetProperty("items").GetArrayLength());
    }

    // ───── Get Tasks: due date range filter ─────

    [Fact]
    public async Task GetTasks_FilterByDueDateRange_ReturnsMatching()
    {
        var (client, _) = await CreateAuthenticatedClient("filter_duedate@test.com");

        await client.PostAsJsonAsync("/api/tasks", new
        {
            title = "Due Soon",
            dueDate = "2026-06-15"
        });
        await client.PostAsJsonAsync("/api/tasks", new
        {
            title = "Due Later",
            dueDate = "2026-12-31"
        });
        await client.PostAsJsonAsync("/api/tasks", new
        {
            title = "No Due Date"
        });

        var response = await client.GetAsync("/api/tasks?dueDateFrom=2026-06-01&dueDateTo=2026-06-30");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var items = body.GetProperty("items");
        Assert.Equal(1, items.GetArrayLength());
        Assert.Equal("Due Soon", items[0].GetProperty("title").GetString());
    }

    [Fact]
    public async Task GetTasks_FilterByDueDateFrom_ReturnsOnOrAfter()
    {
        var (client, _) = await CreateAuthenticatedClient("filter_datefrom@test.com");

        await client.PostAsJsonAsync("/api/tasks", new
        {
            title = "Early Task",
            dueDate = "2026-01-01"
        });
        await client.PostAsJsonAsync("/api/tasks", new
        {
            title = "Late Task",
            dueDate = "2026-12-01"
        });

        var response = await client.GetAsync("/api/tasks?dueDateFrom=2026-06-01");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var items = body.GetProperty("items");
        Assert.Equal(1, items.GetArrayLength());
        Assert.Equal("Late Task", items[0].GetProperty("title").GetString());
    }

    [Fact]
    public async Task GetTasks_FilterByDueDateTo_ReturnsOnOrBefore()
    {
        var (client, _) = await CreateAuthenticatedClient("filter_dateto@test.com");

        await client.PostAsJsonAsync("/api/tasks", new
        {
            title = "Early Task",
            dueDate = "2026-01-01"
        });
        await client.PostAsJsonAsync("/api/tasks", new
        {
            title = "Late Task",
            dueDate = "2026-12-01"
        });

        var response = await client.GetAsync("/api/tasks?dueDateTo=2026-06-01");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var items = body.GetProperty("items");
        Assert.Equal(1, items.GetArrayLength());
        Assert.Equal("Early Task", items[0].GetProperty("title").GetString());
    }

    // ───── Get Tasks: sorting ─────

    [Fact]
    public async Task GetTasks_SortByCreatedAtAsc()
    {
        var (client, _) = await CreateAuthenticatedClient("sort_createdat_asc@test.com");

        await client.PostAsJsonAsync("/api/tasks", new { title = "First" });
        await client.PostAsJsonAsync("/api/tasks", new { title = "Second" });

        var response = await client.GetAsync("/api/tasks?sortBy=createdAt&sortDirection=asc");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var items = body.GetProperty("items");
        Assert.True(items.GetArrayLength() >= 2);

        var first = DateTime.Parse(items[0].GetProperty("createdAt").GetString()!);
        var second = DateTime.Parse(items[1].GetProperty("createdAt").GetString()!);
        Assert.True(first <= second);
    }

    [Fact]
    public async Task GetTasks_SortByCreatedAtDesc()
    {
        var (client, _) = await CreateAuthenticatedClient("sort_createdat_desc@test.com");

        await client.PostAsJsonAsync("/api/tasks", new { title = "First" });
        await client.PostAsJsonAsync("/api/tasks", new { title = "Second" });

        var response = await client.GetAsync("/api/tasks?sortBy=createdAt&sortDirection=desc");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var items = body.GetProperty("items");
        Assert.True(items.GetArrayLength() >= 2);

        var first = DateTime.Parse(items[0].GetProperty("createdAt").GetString()!);
        var second = DateTime.Parse(items[1].GetProperty("createdAt").GetString()!);
        Assert.True(first >= second);
    }

    [Fact]
    public async Task GetTasks_SortByDueDate()
    {
        var (client, _) = await CreateAuthenticatedClient("sort_duedate@test.com");

        await client.PostAsJsonAsync("/api/tasks", new { title = "Later", dueDate = "2026-12-31" });
        await client.PostAsJsonAsync("/api/tasks", new { title = "Sooner", dueDate = "2026-01-01" });

        var response = await client.GetAsync("/api/tasks?sortBy=dueDate&sortDirection=asc");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var items = body.GetProperty("items");
        Assert.True(items.GetArrayLength() >= 2);

        var firstDue = items[0].GetProperty("dueDate").GetString();
        var secondDue = items[1].GetProperty("dueDate").GetString();
        Assert.Equal("2026-01-01", firstDue);
        Assert.Equal("2026-12-31", secondDue);
    }

    [Fact]
    public async Task GetTasks_SortByStatus()
    {
        var (client, _) = await CreateAuthenticatedClient("sort_status@test.com");

        var createResp = await client.PostAsJsonAsync("/api/tasks", new { title = "Task A" });
        var created = await createResp.Content.ReadFromJsonAsync<JsonElement>();
        var taskId = created.GetProperty("id").GetInt32();

        await client.PutAsJsonAsync($"/api/tasks/{taskId}", new
        {
            title = "Task A",
            status = "Completed"
        });

        await client.PostAsJsonAsync("/api/tasks", new { title = "Task B" }); // Pending

        var response = await client.GetAsync("/api/tasks?sortBy=status&sortDirection=asc");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var items = body.GetProperty("items");
        Assert.True(items.GetArrayLength() >= 2);

        // Completed < Pending alphabetically
        var firstStatus = items[0].GetProperty("status").GetString();
        var secondStatus = items[1].GetProperty("status").GetString();
        Assert.True(string.Compare(firstStatus, secondStatus, StringComparison.Ordinal) <= 0);
    }

    [Fact]
    public async Task GetTasks_DefaultSortIsCreatedAtDesc()
    {
        var (client, _) = await CreateAuthenticatedClient("sort_default@test.com");

        await client.PostAsJsonAsync("/api/tasks", new { title = "Older Task" });
        await client.PostAsJsonAsync("/api/tasks", new { title = "Newer Task" });

        var response = await client.GetAsync("/api/tasks");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var items = body.GetProperty("items");
        Assert.True(items.GetArrayLength() >= 2);

        var first = DateTime.Parse(items[0].GetProperty("createdAt").GetString()!);
        var second = DateTime.Parse(items[1].GetProperty("createdAt").GetString()!);
        Assert.True(first >= second);
    }

    // ───── Get Tasks: sort validation ─────

    [Fact]
    public async Task GetTasks_InvalidSortBy_Returns400()
    {
        var (client, _) = await CreateAuthenticatedClient("sort_invalid@test.com");

        var response = await client.GetAsync("/api/tasks?sortBy=invalidField");
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Validation failed", body.GetProperty("message").GetString());
        Assert.True(body.TryGetProperty("errors", out var errors));
        Assert.True(errors.TryGetProperty("sortBy", out _));
    }

    [Fact]
    public async Task GetTasks_InvalidSortDirection_Returns400()
    {
        var (client, _) = await CreateAuthenticatedClient("sort_invalid_dir@test.com");

        var response = await client.GetAsync("/api/tasks?sortDirection=invalid");
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Validation failed", body.GetProperty("message").GetString());
        Assert.True(body.TryGetProperty("errors", out var errors));
        Assert.True(errors.TryGetProperty("sortDirection", out _));
    }

    // ───── Get Tasks: combined filters ─────

    [Fact]
    public async Task GetTasks_CombinedFilters_StatusAndSearch()
    {
        var (client, _) = await CreateAuthenticatedClient("combined_filter@test.com");

        // Create a pending task
        await client.PostAsJsonAsync("/api/tasks", new { title = "Buy milk" });

        // Create a completed task
        var createResp = await client.PostAsJsonAsync("/api/tasks", new { title = "Buy bread" });
        var created = await createResp.Content.ReadFromJsonAsync<JsonElement>();
        var taskId = created.GetProperty("id").GetInt32();
        await client.PutAsJsonAsync($"/api/tasks/{taskId}", new
        {
            title = "Buy bread",
            status = "Completed"
        });

        // Create an unrelated pending task
        await client.PostAsJsonAsync("/api/tasks", new { title = "Clean house" });

        // Filter: status=Pending AND search=buy
        var response = await client.GetAsync("/api/tasks?status=Pending&search=buy");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var items = body.GetProperty("items");
        Assert.Equal(1, items.GetArrayLength());
        Assert.Equal("Buy milk", items[0].GetProperty("title").GetString());
    }

    // ───── Get Tasks: empty state ─────

    [Fact]
    public async Task GetTasks_NoTasks_ReturnsEmptyList()
    {
        var (client, _) = await CreateAuthenticatedClient("empty_list@test.com");

        var response = await client.GetAsync("/api/tasks");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(0, body.GetProperty("items").GetArrayLength());
        Assert.Equal(0, body.GetProperty("totalCount").GetInt32());
        Assert.Equal(1, body.GetProperty("page").GetInt32());
    }

    // ───── Full CRUD lifecycle ─────

    [Fact]
    public async Task FullLifecycle_CreateReadUpdateDelete()
    {
        var (client, _) = await CreateAuthenticatedClient("lifecycle@test.com");

        // Create
        var createResponse = await client.PostAsJsonAsync("/api/tasks", new
        {
            title = "Lifecycle Task",
            description = "Test full lifecycle",
            tags = new[] { "test" }
        });
        Assert.Equal(HttpStatusCode.Created, createResponse.StatusCode);
        var created = await createResponse.Content.ReadFromJsonAsync<JsonElement>();
        var taskId = created.GetProperty("id").GetInt32();

        // Read
        var getResponse = await client.GetAsync($"/api/tasks/{taskId}");
        Assert.Equal(HttpStatusCode.OK, getResponse.StatusCode);
        var fetched = await getResponse.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Lifecycle Task", fetched.GetProperty("title").GetString());

        // Update
        var updateResponse = await client.PutAsJsonAsync($"/api/tasks/{taskId}", new
        {
            title = "Updated Lifecycle Task",
            description = "Updated description",
            status = "In Progress",
            tags = new[] { "test", "updated" }
        });
        Assert.Equal(HttpStatusCode.OK, updateResponse.StatusCode);
        var updated = await updateResponse.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Updated Lifecycle Task", updated.GetProperty("title").GetString());
        Assert.Equal("In Progress", updated.GetProperty("status").GetString());

        // Verify update persisted
        var getUpdatedResponse = await client.GetAsync($"/api/tasks/{taskId}");
        var refetched = await getUpdatedResponse.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Updated Lifecycle Task", refetched.GetProperty("title").GetString());
        Assert.Equal("In Progress", refetched.GetProperty("status").GetString());

        // Delete
        var deleteResponse = await client.DeleteAsync($"/api/tasks/{taskId}");
        Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);

        // Verify deleted
        var getDeletedResponse = await client.GetAsync($"/api/tasks/{taskId}");
        Assert.Equal(HttpStatusCode.NotFound, getDeletedResponse.StatusCode);
    }
}
