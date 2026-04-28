namespace TodosApi.Constants;

public static class TaskStatuses
{
    public const string Pending = "Pending";
    public const string InProgress = "In Progress";
    public const string Completed = "Completed";

    public static readonly HashSet<string> All = new()
    {
        Pending,
        InProgress,
        Completed,
    };

    public static bool IsValid(string? status) => status != null && All.Contains(status);
}
