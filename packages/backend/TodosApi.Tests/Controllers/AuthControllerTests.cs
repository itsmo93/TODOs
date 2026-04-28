using Microsoft.AspNetCore.Mvc;
using Moq;
using TodosApi.Controllers;
using TodosApi.DTOs;
using TodosApi.DTOs.Auth;
using TodosApi.Services;
using Xunit;

namespace TodosApi.Tests.Controllers;

public class AuthControllerTests
{
    private readonly Mock<IAuthService> _mockAuthService;
    private readonly AuthController _controller;

    public AuthControllerTests()
    {
        _mockAuthService = new Mock<IAuthService>();
        _controller = new AuthController(_mockAuthService.Object);
    }

    // --- Register ---

    [Fact]
    public async Task Register_Returns201_WithAuthResponse()
    {
        var authResponse = new AuthResponse { Token = "jwt-token", Email = "test@example.com" };
        _mockAuthService.Setup(s => s.RegisterAsync(It.IsAny<RegisterRequest>())).ReturnsAsync(authResponse);

        var result = await _controller.Register(new RegisterRequest { Email = "test@example.com", Password = "password123" });

        var objectResult = Assert.IsType<ObjectResult>(result);
        Assert.Equal(201, objectResult.StatusCode);
        Assert.Equal(authResponse, objectResult.Value);
    }

    // --- Login ---

    [Fact]
    public async Task Login_ReturnsOk_WithAuthResponse_OnSuccess()
    {
        var authResponse = new AuthResponse { Token = "jwt-token", Email = "test@example.com" };
        _mockAuthService.Setup(s => s.LoginAsync(It.IsAny<LoginRequest>())).ReturnsAsync(authResponse);

        var result = await _controller.Login(new LoginRequest { Email = "test@example.com", Password = "password123" });

        var ok = Assert.IsType<OkObjectResult>(result);
        Assert.Equal(authResponse, ok.Value);
    }

    [Fact]
    public async Task Login_Returns401_OnFailure()
    {
        _mockAuthService.Setup(s => s.LoginAsync(It.IsAny<LoginRequest>())).ReturnsAsync((AuthResponse?)null);

        var result = await _controller.Login(new LoginRequest { Email = "test@example.com", Password = "wrong" });

        var unauthorized = Assert.IsType<UnauthorizedObjectResult>(result);
        var error = Assert.IsType<ErrorResponse>(unauthorized.Value);
        Assert.Equal(401, error.StatusCode);
        Assert.Equal("Invalid email or password", error.Message);
    }
}
