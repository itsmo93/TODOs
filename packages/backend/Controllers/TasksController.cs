using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TodosApi.DTOs;
using TodosApi.DTOs.Tasks;
using TodosApi.Services;

namespace TodosApi.Controllers;

[ApiController]
[Route("api/tasks")]
[Authorize]
public class TasksController : ControllerBase
{
    private readonly ITaskService _taskService;

    private static readonly HashSet<string> ValidSortByValues = new(StringComparer.OrdinalIgnoreCase)
    {
        "createdAt", "dueDate", "status"
    };

    private static readonly HashSet<string> ValidSortDirectionValues = new(StringComparer.OrdinalIgnoreCase)
    {
        "asc", "desc"
    };

    private static readonly HashSet<string> ValidStatusValues = new()
    {
        "Pending", "In Progress", "Completed"
    };

    public TasksController(ITaskService taskService)
    {
        _taskService = taskService;
    }

    private int GetUserId()
    {
        return int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value!, System.Globalization.CultureInfo.InvariantCulture);
    }

    [HttpGet]
    public async Task<IActionResult> GetTasks([FromQuery] TaskListRequest request)
    {
        var errors = new Dictionary<string, string[]>();

        if (request.SortBy != null && !ValidSortByValues.Contains(request.SortBy))
        {
            errors["sortBy"] = new[] { "Invalid sort field. Valid values: createdAt, dueDate, status" };
        }

        if (request.SortDirection != null && !ValidSortDirectionValues.Contains(request.SortDirection))
        {
            errors["sortDirection"] = new[] { "Invalid sort direction. Valid values: asc, desc" };
        }

        if (request.Status != null && !ValidStatusValues.Contains(request.Status))
        {
            errors["status"] = new[] { "Invalid status value. Valid values: Pending, In Progress, Completed" };
        }

        if (errors.Count > 0)
        {
            return BadRequest(new ErrorResponse
            {
                StatusCode = 400,
                Message = "Validation failed",
                Errors = errors
            });
        }

        var userId = GetUserId();
        var result = await _taskService.GetTasksAsync(userId, request);
        return Ok(result);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetTask(int id)
    {
        var userId = GetUserId();
        var task = await _taskService.GetTaskByIdAsync(userId, id);

        if (task == null)
        {
            return NotFound(new ErrorResponse
            {
                StatusCode = 404,
                Message = "Task not found"
            });
        }

        return Ok(task);
    }

    [HttpPost]
    public async Task<IActionResult> CreateTask([FromBody] CreateTaskRequest request)
    {
        var userId = GetUserId();
        var task = await _taskService.CreateTaskAsync(userId, request);
        return StatusCode(201, task);
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateTask(int id, [FromBody] UpdateTaskRequest request)
    {
        var userId = GetUserId();
        var task = await _taskService.UpdateTaskAsync(userId, id, request);

        if (task == null)
        {
            return NotFound(new ErrorResponse
            {
                StatusCode = 404,
                Message = "Task not found"
            });
        }

        return Ok(task);
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteTask(int id)
    {
        var userId = GetUserId();
        var result = await _taskService.DeleteTaskAsync(userId, id);

        if (!result)
        {
            return NotFound(new ErrorResponse
            {
                StatusCode = 404,
                Message = "Task not found"
            });
        }

        return NoContent();
    }
}
