using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using TodosApi.Data;
using TodosApi.DTOs.Auth;
using TodosApi.Exceptions;
using TodosApi.Services;
using Xunit;

namespace TodosApi.Tests.Services;

public class AuthServiceTests : IDisposable
{
    private readonly AppDbContext _db;
    private readonly AuthService _service;
    private readonly IConfiguration _configuration;

    public AuthServiceTests()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(databaseName: Guid.NewGuid().ToString())
            .Options;

        _db = new AppDbContext(options);

        var configData = new Dictionary<string, string?>
        {
            ["Jwt:Key"] = "ThisIsATestSecretKeyThatIsLongEnoughForHmacSha256!",
            ["Jwt:Issuer"] = "TestIssuer",
            ["Jwt:Audience"] = "TestAudience",
            ["Jwt:ExpiryInMinutes"] = "30"
        };

        _configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(configData)
            .Build();

        _service = new AuthService(_db, _configuration);
    }

    public void Dispose()
    {
        _db.Dispose();
        GC.SuppressFinalize(this);
    }

    // --- RegisterAsync ---

    [Fact]
    public async Task RegisterAsync_ReturnsTokenAndEmail()
    {
        var request = new RegisterRequest { Email = "test@example.com", Password = "password123" };

        var result = await _service.RegisterAsync(request);

        Assert.Equal("test@example.com", result.Email);
        Assert.NotEmpty(result.Token);
    }

    [Fact]
    public async Task RegisterAsync_CreatesUserInDatabase()
    {
        var request = new RegisterRequest { Email = "test@example.com", Password = "password123" };

        await _service.RegisterAsync(request);

        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == "test@example.com");
        Assert.NotNull(user);
    }

    [Fact]
    public async Task RegisterAsync_HashesPassword()
    {
        var request = new RegisterRequest { Email = "test@example.com", Password = "password123" };

        await _service.RegisterAsync(request);

        var user = await _db.Users.FirstAsync(u => u.Email == "test@example.com");
        Assert.NotEqual("password123", user.PasswordHash);
        Assert.True(BCrypt.Net.BCrypt.Verify("password123", user.PasswordHash));
    }

    [Fact]
    public async Task RegisterAsync_ThrowsConflictException_ForDuplicateEmail()
    {
        var request = new RegisterRequest { Email = "test@example.com", Password = "password123" };
        await _service.RegisterAsync(request);

        await Assert.ThrowsAsync<ConflictException>(() => _service.RegisterAsync(request));
    }

    [Fact]
    public async Task RegisterAsync_SetsCreatedAt()
    {
        var before = DateTime.UtcNow;
        await _service.RegisterAsync(new RegisterRequest { Email = "test@example.com", Password = "password123" });
        var after = DateTime.UtcNow;

        var user = await _db.Users.FirstAsync(u => u.Email == "test@example.com");
        Assert.InRange(user.CreatedAt, before, after);
    }

    // --- LoginAsync ---

    [Fact]
    public async Task LoginAsync_ReturnsTokenAndEmail_ForValidCredentials()
    {
        await _service.RegisterAsync(new RegisterRequest { Email = "test@example.com", Password = "password123" });

        var result = await _service.LoginAsync(new LoginRequest { Email = "test@example.com", Password = "password123" });

        Assert.NotNull(result);
        Assert.Equal("test@example.com", result!.Email);
        Assert.NotEmpty(result.Token);
    }

    [Fact]
    public async Task LoginAsync_ReturnsNull_ForWrongPassword()
    {
        await _service.RegisterAsync(new RegisterRequest { Email = "test@example.com", Password = "password123" });

        var result = await _service.LoginAsync(new LoginRequest { Email = "test@example.com", Password = "wrongpassword" });

        Assert.Null(result);
    }

    [Fact]
    public async Task LoginAsync_ReturnsNull_ForNonexistentEmail()
    {
        var result = await _service.LoginAsync(new LoginRequest { Email = "nobody@example.com", Password = "password123" });
        Assert.Null(result);
    }

    // --- JWT Token ---

    [Fact]
    public async Task GeneratedToken_ContainsCorrectClaims()
    {
        var result = await _service.RegisterAsync(new RegisterRequest { Email = "test@example.com", Password = "password123" });

        var handler = new JwtSecurityTokenHandler();
        var token = handler.ReadJwtToken(result.Token);

        var emailClaim = token.Claims.FirstOrDefault(c => c.Type == ClaimTypes.Email || c.Type == "email");
        var idClaim = token.Claims.FirstOrDefault(c =>
            c.Type == ClaimTypes.NameIdentifier || c.Type == "nameid" ||
            c.Type == "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier");

        Assert.NotNull(emailClaim);
        Assert.Equal("test@example.com", emailClaim!.Value);
        Assert.NotNull(idClaim);
    }

    [Fact]
    public async Task GeneratedToken_HasCorrectIssuerAndAudience()
    {
        var result = await _service.RegisterAsync(new RegisterRequest { Email = "test@example.com", Password = "password123" });

        var handler = new JwtSecurityTokenHandler();
        var token = handler.ReadJwtToken(result.Token);

        Assert.Equal("TestIssuer", token.Issuer);
        Assert.Contains("TestAudience", token.Audiences);
    }

    [Fact]
    public async Task GeneratedToken_ExpiresInConfiguredMinutes()
    {
        var before = DateTime.UtcNow;
        var result = await _service.RegisterAsync(new RegisterRequest { Email = "test@example.com", Password = "password123" });

        var handler = new JwtSecurityTokenHandler();
        var token = handler.ReadJwtToken(result.Token);

        // Configured for 30 minutes
        var expectedExpiry = before.AddMinutes(30);
        Assert.True(token.ValidTo >= expectedExpiry.AddSeconds(-5));
        Assert.True(token.ValidTo <= expectedExpiry.AddSeconds(5));
    }
}
