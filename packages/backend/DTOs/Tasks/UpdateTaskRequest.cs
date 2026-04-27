using System.ComponentModel.DataAnnotations;

namespace TodosApi.DTOs.Tasks;

public class UpdateTaskRequest
{
    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [MaxLength(2000)]
    public string? Description { get; set; }

    [Required]
    [RegularExpression("^(Pending|In Progress|Completed)$", ErrorMessage = "Invalid status value. Valid values: Pending, In Progress, Completed")]
    public string Status { get; set; } = string.Empty;

    public DateOnly? DueDate { get; set; }

    public List<string>? Tags { get; set; }
}
