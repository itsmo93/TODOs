using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Moq;
using TodosApi.Constants;
using TodosApi.Controllers;
using TodosApi.DTOs;
using TodosApi.DTOs.Tasks;
using TodosApi.Services;
using Xunit;

namespace TodosApi.Tests.Controllers;

public class TasksControllerTests
{
    private readonly Mock<ITaskService> _mockTaskService;
    private readonly TasksController _controller;

    public TasksControllerTests()
    {
        _mockTaskService = new Mock<ITaskService>();
        _controller = new TasksController(_mockTaskService.Object);
        SetupUser(1);
    }

    private void SetupUser(int userId)
    {
        var claims = new List<Claim> { new(ClaimTypes.NameIdentifier, userId.ToString()) };
        var identity = new ClaimsIdentity(claims, "TestAuth");
        var principal = new ClaimsPrincipal(identity);
        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext { User = principal }
        };
    }

    // --- GetTasks Validation ---

    [Fact]
    public async Task GetTasks_ReturnsBadRequest_ForInvalidSortBy()
    {
        var request = new TaskListRequest { SortBy = "invalid" };
        var result = await _controller.GetTasks(request);

        var badRequest = Assert.IsType<BadRequestObjectResult>(result);
        var error = Assert.IsType<ErrorResponse>(badRequest.Value);
        Assert.Equal(400, error.StatusCode);
        Assert.NotNull(error.Errors);
        Assert.True(error.Errors!.ContainsKey("sortBy"));
    }

    [Fact]
    public async Task GetTasks_ReturnsBadRequest_ForInvalidSortDirection()
    {
        var request = new TaskListRequest { SortDirection = "sideways" };
        var result = await _controller.GetTasks(request);

        var badRequest = Assert.IsType<BadRequestObjectResult>(result);
        var error = Assert.IsType<ErrorResponse>(badRequest.Value);
        Assert.True(error.Errors!.ContainsKey("sortDirection"));
    }

    [Fact]
    public async Task GetTasks_ReturnsBadRequest_ForInvalidStatus()
    {
        var request = new TaskListRequest { Status = "NotAStatus" };
        var result = await _controller.GetTasks(request);

        var badRequest = Assert.IsType<BadRequestObjectResult>(result);
        var error = Assert.IsType<ErrorResponse>(badRequest.Value);
        Assert.True(error.Errors!.ContainsKey("status"));
    }

    [Fact]
    public async Task GetTasks_ReturnsBadRequest_WithMultipleErrors()
    {
        var request = new TaskListRequest { SortBy = "bad", SortDirection = "bad", Status = "bad" };
        var result = await _controller.GetTasks(request);

        var badRequest = Assert.IsType<BadRequestObjectResult>(result);
        var error = Assert.IsType<ErrorResponse>(badRequest.Value);
        Assert.Equal(3, error.Errors!.Count);
    }

    [Fact]
    public async Task GetTasks_ReturnsOk_WithValidRequest()
    {
        var pagedResponse = new PagedResponse<TaskResponse>
        {
            Items = new List<TaskResponse>(),
            Page = 1,
            PageSize = 10,
            TotalCount = 0
        };
        _mockTaskService.Setup(s => s.GetTasksAsync(1, It.IsAny<TaskListRequest>())).ReturnsAsync(pagedResponse);

        var result = await _controller.GetTasks(new TaskListRequest());

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Equal(pagedResponse, ok.Value);
    }

    [Theory]
    [InlineData("createdAt")]
    [InlineData("dueDate")]
    [InlineData("status")]
    [InlineData("CREATEDAT")]
    public async Task GetTasks_AcceptsValidSortByValues(string sortBy)
    {
        _mockTaskService.Setup(s => s.GetTasksAsync(1, It.IsAny<TaskListRequest>()))
            .ReturnsAsync(new PagedResponse<TaskResponse>());

        var result = await _controller.GetTasks(new TaskListRequest { SortBy = sortBy });
        Assert.IsType<OkObjectResult>(result);
    }

    [Theory]
    [InlineData("asc")]
    [InlineData("desc")]
    [InlineData("ASC")]
    public async Task GetTasks_AcceptsValidSortDirectionValues(string dir)
    {
        _mockTaskService.Setup(s => s.GetTasksAsync(1, It.IsAny<TaskListRequest>()))
            .ReturnsAsync(new PagedResponse<TaskResponse>());

        var result = await _controller.GetTasks(new TaskListRequest { SortDirection = dir });
        Assert.IsType<OkObjectResult>(result);
    }

    // --- GetTask ---

    [Fact]
    public async Task GetTask_ReturnsOk_WhenTaskExists()
    {
        var taskResponse = new TaskResponse { Id = 1, Title = "Test" };
        _mockTaskService.Setup(s => s.GetTaskByIdAsync(1, 1)).ReturnsAsync(taskResponse);

        var result = await _controller.GetTask(1);

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Equal(taskResponse, ok.Value);
    }

    [Fact]
    public async Task GetTask_ReturnsNotFound_WhenTaskDoesNotExist()
    {
        _mockTaskService.Setup(s => s.GetTaskByIdAsync(1, 999)).ReturnsAsync((TaskResponse?)null);

        var result = await _controller.GetTask(999);

        var notFound = Assert.IsType<NotFoundObjectResult>(result);
        var error = Assert.IsType<ErrorResponse>(notFound.Value);
        Assert.Equal(404, error.StatusCode);
    }

    // --- CreateTask ---

    [Fact]
    public async Task CreateTask_ReturnsCreatedAtAction()
    {
        var taskResponse = new TaskResponse { Id = 5, Title = "New Task" };
        _mockTaskService.Setup(s => s.CreateTaskAsync(1, It.IsAny<CreateTaskRequest>())).ReturnsAsync(taskResponse);

        var result = await _controller.CreateTask(new CreateTaskRequest { Title = "New Task" });

        var created = Assert.IsType<CreatedAtActionResult>(result);
        Assert.Equal(201, created.StatusCode);
        Assert.Equal(taskResponse, created.Value);
        Assert.Equal(5, created.RouteValues!["id"]);
    }

    // --- UpdateTask ---

    [Fact]
    public async Task UpdateTask_ReturnsOk_WhenTaskExists()
    {
        var taskResponse = new TaskResponse { Id = 1, Title = "Updated" };
        _mockTaskService.Setup(s => s.UpdateTaskAsync(1, 1, It.IsAny<UpdateTaskRequest>())).ReturnsAsync(taskResponse);

        var request = new UpdateTaskRequest { Title = "Updated", Status = TaskStatuses.Pending };
        var result = await _controller.UpdateTask(1, request);

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Equal(taskResponse, ok.Value);
    }

    [Fact]
    public async Task UpdateTask_ReturnsNotFound_WhenTaskDoesNotExist()
    {
        _mockTaskService.Setup(s => s.UpdateTaskAsync(1, 999, It.IsAny<UpdateTaskRequest>()))
            .ReturnsAsync((TaskResponse?)null);

        var request = new UpdateTaskRequest { Title = "X", Status = TaskStatuses.Pending };
        var result = await _controller.UpdateTask(999, request);

        Assert.IsType<NotFoundObjectResult>(result);
    }

    // --- DeleteTask ---

    [Fact]
    public async Task DeleteTask_ReturnsNoContent_WhenSuccessful()
    {
        _mockTaskService.Setup(s => s.DeleteTaskAsync(1, 1)).ReturnsAsync(true);

        var result = await _controller.DeleteTask(1);

        Assert.IsType<NoContentResult>(result);
    }

    [Fact]
    public async Task DeleteTask_ReturnsNotFound_WhenTaskDoesNotExist()
    {
        _mockTaskService.Setup(s => s.DeleteTaskAsync(1, 999)).ReturnsAsync(false);

        var result = await _controller.DeleteTask(999);

        Assert.IsType<NotFoundObjectResult>(result);
    }
}
