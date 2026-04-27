using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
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
    }

    private async Task<(HttpClient client, string token)> CreateAuthenticatedClient(string email)
    {
        var client = _factory.CreateClient();
        var registerRequest = new { email, password = "Password123!" };
        var response = await client.PostAsJsonAsync("/api/auth/register", registerRequest);

        // If already registered, login instead
        if (response.StatusCode == HttpStatusCode.Conflict)
        {
            var loginRequest = new { email, password = "Password123!" };
            response = await client.PostAsJsonAsync("/api/auth/login", loginRequest);
        }

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var token = body.GetProperty("token").GetString()!;
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return (client, token);
    }

    [Fact]
    public async Task CreateTask_ReturnsCreatedTask()
    {
        var (client, _) = await CreateAuthenticatedClient("taskcreate@test.com");

        var request = new { title = "Test Task", description = "A test task" };
        var response = await client.PostAsJsonAsync("/api/tasks", request);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Test Task", body.GetProperty("title").GetString());
        Assert.Equal("Pending", body.GetProperty("status").GetString());
        Assert.True(body.GetProperty("id").GetInt32() > 0);
    }

    [Fact]
    public async Task GetTasks_ReturnsOwnTasksOnly()
    {
        // User A creates a task
        var (clientA, _) = await CreateAuthenticatedClient("usera_isolation@test.com");
        await clientA.PostAsJsonAsync("/api/tasks", new { title = "User A Task" });

        // User B should see an empty list
        var (clientB, _) = await CreateAuthenticatedClient("userb_isolation@test.com");
        var response = await clientB.GetAsync("/api/tasks");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var items = body.GetProperty("items");
        Assert.Equal(0, items.GetArrayLength());
    }

    [Fact]
    public async Task UpdateTask_NotOwned_Returns404()
    {
        // User A creates a task
        var (clientA, _) = await CreateAuthenticatedClient("usera_update@test.com");
        var createResponse = await clientA.PostAsJsonAsync("/api/tasks", new { title = "A's Task" });
        var createBody = await createResponse.Content.ReadFromJsonAsync<JsonElement>();
        var taskId = createBody.GetProperty("id").GetInt32();

        // User B tries to update it
        var (clientB, _) = await CreateAuthenticatedClient("userb_update@test.com");
        var updateRequest = new { title = "Hacked", status = "Completed" };
        var response = await clientB.PutAsJsonAsync($"/api/tasks/{taskId}", updateRequest);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task DeleteTask_Returns204()
    {
        var (client, _) = await CreateAuthenticatedClient("taskdelete@test.com");

        // Create a task
        var createResponse = await client.PostAsJsonAsync("/api/tasks", new { title = "To Delete" });
        var createBody = await createResponse.Content.ReadFromJsonAsync<JsonElement>();
        var taskId = createBody.GetProperty("id").GetInt32();

        // Delete it
        var deleteResponse = await client.DeleteAsync($"/api/tasks/{taskId}");
        Assert.Equal(HttpStatusCode.NoContent, deleteResponse.StatusCode);

        // Verify it's gone
        var getResponse = await client.GetAsync($"/api/tasks/{taskId}");
        Assert.Equal(HttpStatusCode.NotFound, getResponse.StatusCode);
    }
}
