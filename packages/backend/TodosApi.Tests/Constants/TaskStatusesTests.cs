using TodosApi.Constants;
using Xunit;

namespace TodosApi.Tests.Constants;

public class TaskStatusesTests
{
    [Theory]
    [InlineData("Pending")]
    [InlineData("In Progress")]
    [InlineData("Completed")]
    public void IsValid_ReturnsTrue_ForValidStatuses(string status)
    {
        Assert.True(TaskStatuses.IsValid(status));
    }

    [Theory]
    [InlineData("pending")]
    [InlineData("PENDING")]
    [InlineData("Done")]
    [InlineData("")]
    [InlineData("Invalid")]
    public void IsValid_ReturnsFalse_ForInvalidStatuses(string status)
    {
        Assert.False(TaskStatuses.IsValid(status));
    }

    [Fact]
    public void IsValid_ReturnsFalse_ForNull()
    {
        Assert.False(TaskStatuses.IsValid(null));
    }

    [Fact]
    public void All_ContainsExactlyThreeStatuses()
    {
        Assert.Equal(3, TaskStatuses.All.Count);
    }

    [Fact]
    public void Constants_HaveExpectedValues()
    {
        Assert.Equal("Pending", TaskStatuses.Pending);
        Assert.Equal("In Progress", TaskStatuses.InProgress);
        Assert.Equal("Completed", TaskStatuses.Completed);
    }
}
