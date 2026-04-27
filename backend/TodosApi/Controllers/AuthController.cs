using Microsoft.AspNetCore.Mvc;
using TodosApi.DTOs;
using TodosApi.DTOs.Auth;
using TodosApi.Services;

namespace TodosApi.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request)
    {
        var response = await _authService.RegisterAsync(request);
        return StatusCode(201, response);
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        var response = await _authService.LoginAsync(request);

        if (response == null)
        {
            return Unauthorized(new ErrorResponse
            {
                StatusCode = 401,
                Message = "Invalid email or password"
            });
        }

        return Ok(response);
    }
}
