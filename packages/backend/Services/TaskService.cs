using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using TodosApi.Constants;
using TodosApi.Data;
using TodosApi.DTOs.Tasks;
using TodosApi.Models;

namespace TodosApi.Services;

public class TaskService : ITaskService
{
    private readonly AppDbContext _db;

    public TaskService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<TaskResponse> CreateTaskAsync(int userId, CreateTaskRequest request)
    {
        var now = DateTime.UtcNow;

        var task = new TodoTask
        {
            Title = request.Title,
            Description = request.Description,
            Status = TaskStatuses.Pending,
            DueDate = request.DueDate,
            Tags = request.Tags != null ? JsonSerializer.Serialize(request.Tags) : null,
            UserId = userId,
            CreatedAt = now,
            UpdatedAt = now
        };

        _db.TodoTasks.Add(task);
        await _db.SaveChangesAsync();

        return MapToResponse(task);
    }

    public async Task<TaskResponse?> GetTaskByIdAsync(int userId, int taskId)
    {
        var task = await _db.TodoTasks
            .FirstOrDefaultAsync(t => t.Id == taskId && t.UserId == userId);

        return task == null ? null : MapToResponse(task);
    }

    public async Task<TaskResponse?> UpdateTaskAsync(int userId, int taskId, UpdateTaskRequest request)
    {
        var task = await _db.TodoTasks
            .FirstOrDefaultAsync(t => t.Id == taskId && t.UserId == userId);

        if (task == null)
            return null;

        var validStatuses = TaskStatuses.All;
        if (!validStatuses.Contains(request.Status))
            throw new ArgumentException("Invalid status value. Valid values: Pending, In Progress, Completed");

        task.Title = request.Title;
        task.Description = request.Description;
        task.Status = request.Status;
        task.DueDate = request.DueDate;
        task.Tags = request.Tags != null ? JsonSerializer.Serialize(request.Tags) : null;
        task.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return MapToResponse(task);
    }

    public async Task<bool> DeleteTaskAsync(int userId, int taskId)
    {
        var task = await _db.TodoTasks
            .FirstOrDefaultAsync(t => t.Id == taskId && t.UserId == userId);

        if (task == null)
            return false;

        _db.TodoTasks.Remove(task);
        await _db.SaveChangesAsync();

        return true;
    }

    public async Task<PagedResponse<TaskResponse>> GetTasksAsync(int userId, TaskListRequest request)
    {
        var query = _db.TodoTasks.Where(t => t.UserId == userId);

        // Status filter
        if (!string.IsNullOrEmpty(request.Status))
        {
            query = query.Where(t => t.Status == request.Status);
        }

        // Due date range filter
        if (request.DueDateFrom.HasValue)
        {
            query = query.Where(t => t.DueDate != null && t.DueDate >= request.DueDateFrom.Value);
        }

        if (request.DueDateTo.HasValue)
        {
            query = query.Where(t => t.DueDate != null && t.DueDate <= request.DueDateTo.Value);
        }

        // Tag filter (LIKE on JSON string)
        if (!string.IsNullOrEmpty(request.Tag))
        {
            var tagSearch = "\"" + request.Tag + "\"";
            query = query.Where(t => t.Tags != null && t.Tags.Contains(tagSearch));
        }

        // Search (case-insensitive contains on title/description)
        if (!string.IsNullOrEmpty(request.Search))
        {
#pragma warning disable CA1304, CA1311, CA1862 // EF Core requires ToLower() for SQL translation
            var search = request.Search.ToLowerInvariant();
            query = query.Where(t =>
                t.Title.ToLower().Contains(search) ||
                (t.Description != null && t.Description.ToLower().Contains(search)));
#pragma warning restore CA1304, CA1311, CA1862
        }

        // Get total count after filtering but before pagination
        var totalCount = await query.CountAsync();

        // Sorting
        var sortBy = request.SortBy?.ToLowerInvariant() ?? "createdat";
        var sortDesc = !string.Equals(request.SortDirection, "asc", StringComparison.OrdinalIgnoreCase);

        IOrderedQueryable<TodoTask> orderedQuery = (sortBy, sortDesc) switch
        {
            ("duedate", false) => query.OrderBy(t => t.DueDate),
            ("duedate", true) => query.OrderByDescending(t => t.DueDate),
            ("status", false) => query.OrderBy(t => t.Status),
            ("status", true) => query.OrderByDescending(t => t.Status),
            ("createdat", false) => query.OrderBy(t => t.CreatedAt),
            ("createdat", true) => query.OrderByDescending(t => t.CreatedAt),
            _ => query.OrderByDescending(t => t.CreatedAt)
        };

        // Pagination
        var page = request.Page;
        var pageSize = request.PageSize;

        var items = await orderedQuery
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return new PagedResponse<TaskResponse>
        {
            Items = items.Select(MapToResponse).ToList(),
            Page = page,
            PageSize = pageSize,
            TotalCount = totalCount
        };
    }

    private static TaskResponse MapToResponse(TodoTask task)
    {
        return new TaskResponse
        {
            Id = task.Id,
            Title = task.Title,
            Description = task.Description,
            Status = task.Status,
            DueDate = task.DueDate?.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture),
            Tags = task.Tags != null
                ? JsonSerializer.Deserialize<List<string>>(task.Tags) ?? new List<string>()
                : new List<string>(),
            CreatedAt = task.CreatedAt,
            UpdatedAt = task.UpdatedAt
        };
    }
}
