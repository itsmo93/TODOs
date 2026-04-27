using System.ComponentModel.DataAnnotations;

namespace TodosApi.DTOs.Tasks;

public class TaskListRequest
{
    [Range(1, int.MaxValue)]
    public int Page { get; set; } = 1;

    [Range(1, 100)]
    public int PageSize { get; set; } = 10;

    public string? Status { get; set; }

    public string? SortBy { get; set; }

    public string? SortDirection { get; set; }

    public string? Search { get; set; }

    public string? Tag { get; set; }

    public DateOnly? DueDateFrom { get; set; }

    public DateOnly? DueDateTo { get; set; }
}
