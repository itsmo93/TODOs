using Microsoft.EntityFrameworkCore;
using TodosApi.Constants;
using TodosApi.Data;
using TodosApi.DTOs.Tasks;
using TodosApi.Models;
using TodosApi.Services;
using Xunit;

namespace TodosApi.Tests.Services;

public class TaskServiceTests : IDisposable
{
    private readonly AppDbContext _db;
    private readonly TaskService _service;

    public TaskServiceTests()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;

        _db = new AppDbContext(options);
        _service = new TaskService(_db);
    }

    public void Dispose()
    {
        _db.Dispose();
        GC.SuppressFinalize(this);
    }

    private async Task<TodoTask> SeedTask(int userId = 1, string title = "Test Task", string status = "Pending",
        string? description = null, DateOnly? dueDate = null, string? tags = null)
    {
        var task = new TodoTask
        {
            Title = title,
            Description = description,
            Status = status,
            DueDate = dueDate,
            Tags = tags,
            UserId = userId,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
        _db.TodoTasks.Add(task);
        await _db.SaveChangesAsync();
        return task;
    }

    // --- CreateTaskAsync ---

    [Fact]
    public async Task CreateTaskAsync_SetsCorrectFields()
    {
        var request = new CreateTaskRequest
        {
            Title = "New Task",
            Description = "A description",
            DueDate = new DateOnly(2025, 6, 15),
            Tags = new List<string> { "urgent", "backend" }
        };

        var result = await _service.CreateTaskAsync(1, request);

        Assert.Equal("New Task", result.Title);
        Assert.Equal("A description", result.Description);
        Assert.Equal(TaskStatuses.Pending, result.Status);
        Assert.Equal("2025-06-15", result.DueDate);
        Assert.Equal(new List<string> { "urgent", "backend" }, result.Tags);
        Assert.True(result.Id > 0);
    }

    [Fact]
    public async Task CreateTaskAsync_SetsTimestamps()
    {
        var before = DateTime.UtcNow;
        var result = await _service.CreateTaskAsync(1, new CreateTaskRequest { Title = "Task" });
        var after = DateTime.UtcNow;

        Assert.InRange(result.CreatedAt, before, after);
        Assert.InRange(result.UpdatedAt, before, after);
    }

    [Fact]
    public async Task CreateTaskAsync_WithNullTags_ReturnsEmptyTagsList()
    {
        var result = await _service.CreateTaskAsync(1, new CreateTaskRequest { Title = "Task", Tags = null });
        Assert.Empty(result.Tags);
    }

    [Fact]
    public async Task CreateTaskAsync_WithNullDueDate_ReturnsNullDueDate()
    {
        var result = await _service.CreateTaskAsync(1, new CreateTaskRequest { Title = "Task", DueDate = null });
        Assert.Null(result.DueDate);
    }

    // --- GetTaskByIdAsync ---

    [Fact]
    public async Task GetTaskByIdAsync_ReturnsTask_WhenOwnedByUser()
    {
        var task = await SeedTask(userId: 1, title: "My Task");
        var result = await _service.GetTaskByIdAsync(1, task.Id);

        Assert.NotNull(result);
        Assert.Equal("My Task", result!.Title);
    }

    [Fact]
    public async Task GetTaskByIdAsync_ReturnsNull_WhenOwnedByDifferentUser()
    {
        var task = await SeedTask(userId: 2);
        var result = await _service.GetTaskByIdAsync(1, task.Id);
        Assert.Null(result);
    }

    [Fact]
    public async Task GetTaskByIdAsync_ReturnsNull_WhenTaskDoesNotExist()
    {
        var result = await _service.GetTaskByIdAsync(1, 999);
        Assert.Null(result);
    }

    // --- UpdateTaskAsync ---

    [Fact]
    public async Task UpdateTaskAsync_UpdatesAllFields()
    {
        var task = await SeedTask(userId: 1, title: "Old Title");

        var request = new UpdateTaskRequest
        {
            Title = "New Title",
            Description = "New Desc",
            Status = TaskStatuses.Completed,
            DueDate = new DateOnly(2025, 12, 25),
            Tags = new List<string> { "done" }
        };

        var result = await _service.UpdateTaskAsync(1, task.Id, request);

        Assert.NotNull(result);
        Assert.Equal("New Title", result!.Title);
        Assert.Equal("New Desc", result.Description);
        Assert.Equal(TaskStatuses.Completed, result.Status);
        Assert.Equal("2025-12-25", result.DueDate);
        Assert.Equal(new List<string> { "done" }, result.Tags);
    }

    [Fact]
    public async Task UpdateTaskAsync_ReturnsNull_WhenTaskDoesNotExist()
    {
        var request = new UpdateTaskRequest { Title = "X", Status = TaskStatuses.Pending };
        var result = await _service.UpdateTaskAsync(1, 999, request);
        Assert.Null(result);
    }

    [Fact]
    public async Task UpdateTaskAsync_ReturnsNull_WhenOwnedByDifferentUser()
    {
        var task = await SeedTask(userId: 2);
        var request = new UpdateTaskRequest { Title = "X", Status = TaskStatuses.Pending };
        var result = await _service.UpdateTaskAsync(1, task.Id, request);
        Assert.Null(result);
    }

    [Fact]
    public async Task UpdateTaskAsync_ThrowsArgumentException_ForInvalidStatus()
    {
        var task = await SeedTask(userId: 1);
        var request = new UpdateTaskRequest { Title = "X", Status = "InvalidStatus" };

        await Assert.ThrowsAsync<ArgumentException>(() => _service.UpdateTaskAsync(1, task.Id, request));
    }

    [Fact]
    public async Task UpdateTaskAsync_UpdatesTimestamp()
    {
        var task = await SeedTask(userId: 1);
        var originalUpdatedAt = task.UpdatedAt;

        await Task.Delay(10); // ensure time difference

        var request = new UpdateTaskRequest { Title = "Updated", Status = TaskStatuses.Pending };
        var result = await _service.UpdateTaskAsync(1, task.Id, request);

        Assert.NotNull(result);
        Assert.True(result!.UpdatedAt >= originalUpdatedAt);
    }

    // --- DeleteTaskAsync ---

    [Fact]
    public async Task DeleteTaskAsync_ReturnsTrue_WhenTaskExists()
    {
        var task = await SeedTask(userId: 1);
        var result = await _service.DeleteTaskAsync(1, task.Id);
        Assert.True(result);
    }

    [Fact]
    public async Task DeleteTaskAsync_RemovesTaskFromDb()
    {
        var task = await SeedTask(userId: 1);
        await _service.DeleteTaskAsync(1, task.Id);

        var found = await _db.TodoTasks.FindAsync(task.Id);
        Assert.Null(found);
    }

    [Fact]
    public async Task DeleteTaskAsync_ReturnsFalse_WhenTaskDoesNotExist()
    {
        var result = await _service.DeleteTaskAsync(1, 999);
        Assert.False(result);
    }

    [Fact]
    public async Task DeleteTaskAsync_ReturnsFalse_WhenOwnedByDifferentUser()
    {
        var task = await SeedTask(userId: 2);
        var result = await _service.DeleteTaskAsync(1, task.Id);
        Assert.False(result);
    }

    // --- GetTasksAsync: Pagination ---

    [Fact]
    public async Task GetTasksAsync_RespectsPageAndPageSize()
    {
        for (int i = 0; i < 15; i++)
            await SeedTask(userId: 1, title: $"Task {i}");

        var result = await _service.GetTasksAsync(1, new TaskListRequest { Page = 2, PageSize = 5 });

        Assert.Equal(5, result.Items.Count);
        Assert.Equal(2, result.Page);
        Assert.Equal(5, result.PageSize);
        Assert.Equal(15, result.TotalCount);
    }

    [Fact]
    public async Task GetTasksAsync_ReturnsCorrectTotalCount()
    {
        await SeedTask(userId: 1);
        await SeedTask(userId: 1);
        await SeedTask(userId: 2); // different user

        var result = await _service.GetTasksAsync(1, new TaskListRequest());
        Assert.Equal(2, result.TotalCount);
    }

    // --- GetTasksAsync: Filtering ---

    [Fact]
    public async Task GetTasksAsync_FiltersByStatus()
    {
        await SeedTask(userId: 1, status: TaskStatuses.Pending);
        await SeedTask(userId: 1, status: TaskStatuses.Completed);

        var result = await _service.GetTasksAsync(1, new TaskListRequest { Status = TaskStatuses.Completed });

        Assert.Single(result.Items);
        Assert.Equal(TaskStatuses.Completed, result.Items[0].Status);
    }

    [Fact]
    public async Task GetTasksAsync_FiltersByDueDateFrom()
    {
        await SeedTask(userId: 1, dueDate: new DateOnly(2025, 1, 1));
        await SeedTask(userId: 1, dueDate: new DateOnly(2025, 6, 1));

        var result = await _service.GetTasksAsync(1, new TaskListRequest { DueDateFrom = new DateOnly(2025, 3, 1) });

        Assert.Single(result.Items);
    }

    [Fact]
    public async Task GetTasksAsync_FiltersByDueDateTo()
    {
        await SeedTask(userId: 1, dueDate: new DateOnly(2025, 1, 1));
        await SeedTask(userId: 1, dueDate: new DateOnly(2025, 6, 1));

        var result = await _service.GetTasksAsync(1, new TaskListRequest { DueDateTo = new DateOnly(2025, 3, 1) });

        Assert.Single(result.Items);
    }

    [Fact]
    public async Task GetTasksAsync_FiltersByDueDateRange()
    {
        await SeedTask(userId: 1, dueDate: new DateOnly(2025, 1, 1));
        await SeedTask(userId: 1, dueDate: new DateOnly(2025, 3, 15));
        await SeedTask(userId: 1, dueDate: new DateOnly(2025, 6, 1));

        var result = await _service.GetTasksAsync(1, new TaskListRequest
        {
            DueDateFrom = new DateOnly(2025, 2, 1),
            DueDateTo = new DateOnly(2025, 4, 1)
        });

        Assert.Single(result.Items);
    }

    [Fact]
    public async Task GetTasksAsync_FiltersByTag()
    {
        await SeedTask(userId: 1, tags: "[\"urgent\",\"backend\"]");
        await SeedTask(userId: 1, tags: "[\"frontend\"]");

        var result = await _service.GetTasksAsync(1, new TaskListRequest { Tag = "urgent" });

        Assert.Single(result.Items);
    }

    [Fact]
    public async Task GetTasksAsync_FiltersBySearchInTitle()
    {
        await SeedTask(userId: 1, title: "Fix login bug");
        await SeedTask(userId: 1, title: "Add feature");

        var result = await _service.GetTasksAsync(1, new TaskListRequest { Search = "login" });

        Assert.Single(result.Items);
        Assert.Equal("Fix login bug", result.Items[0].Title);
    }

    [Fact]
    public async Task GetTasksAsync_FiltersBySearchInDescription()
    {
        await SeedTask(userId: 1, title: "Task A", description: "Related to authentication");
        await SeedTask(userId: 1, title: "Task B", description: "About styling");

        var result = await _service.GetTasksAsync(1, new TaskListRequest { Search = "authentication" });

        Assert.Single(result.Items);
        Assert.Equal("Task A", result.Items[0].Title);
    }

    [Fact]
    public async Task GetTasksAsync_SearchIsCaseInsensitive()
    {
        await SeedTask(userId: 1, title: "Fix LOGIN Bug");

        var result = await _service.GetTasksAsync(1, new TaskListRequest { Search = "login" });

        Assert.Single(result.Items);
    }

    [Fact]
    public async Task GetTasksAsync_ExcludesTasksWithNullDueDate_WhenFilteringByDueDateFrom()
    {
        await SeedTask(userId: 1, dueDate: null);
        await SeedTask(userId: 1, dueDate: new DateOnly(2025, 6, 1));

        var result = await _service.GetTasksAsync(1, new TaskListRequest { DueDateFrom = new DateOnly(2025, 1, 1) });

        Assert.Single(result.Items);
    }

    // --- GetTasksAsync: Sorting ---

    [Fact]
    public async Task GetTasksAsync_SortsByCreatedAtDescByDefault()
    {
        var task1 = await SeedTask(userId: 1, title: "First");
        // Ensure different timestamps
        await Task.Delay(10);
        var task2 = await SeedTask(userId: 1, title: "Second");

        var result = await _service.GetTasksAsync(1, new TaskListRequest());

        Assert.Equal("Second", result.Items[0].Title);
        Assert.Equal("First", result.Items[1].Title);
    }

    [Fact]
    public async Task GetTasksAsync_SortsByCreatedAtAsc()
    {
        await SeedTask(userId: 1, title: "First");
        await Task.Delay(10);
        await SeedTask(userId: 1, title: "Second");

        var result = await _service.GetTasksAsync(1, new TaskListRequest { SortBy = "createdAt", SortDirection = "asc" });

        Assert.Equal("First", result.Items[0].Title);
        Assert.Equal("Second", result.Items[1].Title);
    }

    [Fact]
    public async Task GetTasksAsync_SortsByStatus()
    {
        await SeedTask(userId: 1, title: "Completed", status: TaskStatuses.Completed);
        await SeedTask(userId: 1, title: "Pending", status: TaskStatuses.Pending);

        var result = await _service.GetTasksAsync(1, new TaskListRequest { SortBy = "status", SortDirection = "asc" });

        Assert.Equal(TaskStatuses.Completed, result.Items[0].Status);
        Assert.Equal(TaskStatuses.Pending, result.Items[1].Status);
    }

    [Fact]
    public async Task GetTasksAsync_SortsByDueDate()
    {
        await SeedTask(userId: 1, title: "Later", dueDate: new DateOnly(2025, 12, 1));
        await SeedTask(userId: 1, title: "Sooner", dueDate: new DateOnly(2025, 1, 1));

        var result = await _service.GetTasksAsync(1, new TaskListRequest { SortBy = "dueDate", SortDirection = "asc" });

        Assert.Equal("Sooner", result.Items[0].Title);
        Assert.Equal("Later", result.Items[1].Title);
    }

    // --- GetTasksAsync: User Isolation ---

    [Fact]
    public async Task GetTasksAsync_OnlyReturnsTasksForRequestedUser()
    {
        await SeedTask(userId: 1, title: "User 1 Task");
        await SeedTask(userId: 2, title: "User 2 Task");

        var result = await _service.GetTasksAsync(1, new TaskListRequest());

        Assert.Single(result.Items);
        Assert.Equal("User 1 Task", result.Items[0].Title);
    }
}
