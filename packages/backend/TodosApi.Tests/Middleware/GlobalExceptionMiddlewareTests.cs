using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using Moq;
using TodosApi.DTOs;
using TodosApi.Exceptions;
using TodosApi.Middleware;
using Xunit;

namespace TodosApi.Tests.Middleware;

public class GlobalExceptionMiddlewareTests
{
    private readonly Mock<ILogger<GlobalExceptionMiddleware>> _mockLogger;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    public GlobalExceptionMiddlewareTests()
    {
        _mockLogger = new Mock<ILogger<GlobalExceptionMiddleware>>();
    }

    private (GlobalExceptionMiddleware middleware, DefaultHttpContext context) CreateMiddleware(RequestDelegate next)
    {
        var middleware = new GlobalExceptionMiddleware(next, _mockLogger.Object);
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();
        return (middleware, context);
    }

    private static async Task<ErrorResponse?> ReadResponseBody(HttpContext context)
    {
        context.Response.Body.Seek(0, SeekOrigin.Begin);
        using var reader = new StreamReader(context.Response.Body);
        var body = await reader.ReadToEndAsync();
        return JsonSerializer.Deserialize<ErrorResponse>(body, JsonOptions);
    }

    [Fact]
    public async Task InvokeAsync_PassesThrough_WhenNoException()
    {
        var called = false;
        var (middleware, context) = CreateMiddleware(_ => { called = true; return Task.CompletedTask; });

        await middleware.InvokeAsync(context);

        Assert.True(called);
    }

    [Fact]
    public async Task InvokeAsync_Returns409_ForConflictException()
    {
        var (middleware, context) = CreateMiddleware(_ => throw new ConflictException("Email taken"));

        await middleware.InvokeAsync(context);

        Assert.Equal(409, context.Response.StatusCode);
        var error = await ReadResponseBody(context);
        Assert.NotNull(error);
        Assert.Equal(409, error!.StatusCode);
        Assert.Equal("Email taken", error.Message);
    }

    [Fact]
    public async Task InvokeAsync_Returns404_ForNotFoundException()
    {
        var (middleware, context) = CreateMiddleware(_ => throw new NotFoundException("Task not found"));

        await middleware.InvokeAsync(context);

        Assert.Equal(404, context.Response.StatusCode);
        var error = await ReadResponseBody(context);
        Assert.NotNull(error);
        Assert.Equal(404, error!.StatusCode);
        Assert.Equal("Task not found", error.Message);
    }

    [Fact]
    public async Task InvokeAsync_Returns400_ForArgumentException()
    {
        var (middleware, context) = CreateMiddleware(_ => throw new ArgumentException("Invalid input"));

        await middleware.InvokeAsync(context);

        Assert.Equal(400, context.Response.StatusCode);
        var error = await ReadResponseBody(context);
        Assert.NotNull(error);
        Assert.Equal(400, error!.StatusCode);
        Assert.Equal("Invalid input", error.Message);
    }

    [Fact]
    public async Task InvokeAsync_Returns500_ForGenericException()
    {
        var (middleware, context) = CreateMiddleware(_ => throw new InvalidOperationException("Something broke"));

        await middleware.InvokeAsync(context);

        Assert.Equal(500, context.Response.StatusCode);
        var error = await ReadResponseBody(context);
        Assert.NotNull(error);
        Assert.Equal(500, error!.StatusCode);
        Assert.Equal("An unexpected error occurred", error.Message);
    }

    [Fact]
    public async Task InvokeAsync_SetsJsonContentType()
    {
        var (middleware, context) = CreateMiddleware(_ => throw new NotFoundException("Not found"));

        await middleware.InvokeAsync(context);

        Assert.Equal("application/json", context.Response.ContentType);
    }
}
