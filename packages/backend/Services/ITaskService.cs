using TodosApi.DTOs.Tasks;

namespace TodosApi.Services;

public interface ITaskService
{
    Task<PagedResponse<TaskResponse>> GetTasksAsync(int userId, TaskListRequest request);
    Task<TaskResponse?> GetTaskByIdAsync(int userId, int taskId);
    Task<TaskResponse> CreateTaskAsync(int userId, CreateTaskRequest request);
    Task<TaskResponse?> UpdateTaskAsync(int userId, int taskId, UpdateTaskRequest request);
    Task<bool> DeleteTaskAsync(int userId, int taskId);
}
