using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Xunit;

namespace TodosApi.Tests;

public class AuthTests : IClassFixture<CustomWebApplicationFactory>
{
    private readonly HttpClient _client;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    public AuthTests(CustomWebApplicationFactory factory)
    {
        factory.ResetDatabase();
        _client = factory.CreateClient();
    }

    // ───── Register: success ─────

    [Fact]
    public async Task Register_ValidRequest_Returns201WithTokenAndEmail()
    {
        var request = new { email = "register@test.com", password = "Password123!" };
        var response = await _client.PostAsJsonAsync("/api/auth/register", request);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.False(string.IsNullOrEmpty(body.GetProperty("token").GetString()));
        Assert.Equal("register@test.com", body.GetProperty("email").GetString());
    }

    [Fact]
    public async Task Register_TokenCanBeUsedForAuthenticatedEndpoints()
    {
        var request = new { email = "register_token_use@test.com", password = "Password123!" };
        var response = await _client.PostAsJsonAsync("/api/auth/register", request);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var token = body.GetProperty("token").GetString()!;

        // Use the token to access a protected endpoint
        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var tasksResponse = await _client.GetAsync("/api/tasks");
        Assert.Equal(HttpStatusCode.OK, tasksResponse.StatusCode);

        _client.DefaultRequestHeaders.Authorization = null;
    }

    // ───── Register: validation failures ─────

    [Fact]
    public async Task Register_DuplicateEmail_Returns409()
    {
        var request = new { email = "duplicate@test.com", password = "Password123!" };
        await _client.PostAsJsonAsync("/api/auth/register", request);

        var response = await _client.PostAsJsonAsync("/api/auth/register", request);
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Email already registered", body.GetProperty("message").GetString());
    }

    [Fact]
    public async Task Register_InvalidEmailFormat_Returns400()
    {
        var request = new { email = "not-an-email", password = "Password123!" };
        var response = await _client.PostAsJsonAsync("/api/auth/register", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Register_ShortPassword_Returns400()
    {
        var request = new { email = "shortpw@test.com", password = "Ab1!" };
        var response = await _client.PostAsJsonAsync("/api/auth/register", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Register_MissingEmail_Returns400()
    {
        var request = new { password = "Password123!" };
        var response = await _client.PostAsJsonAsync("/api/auth/register", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Register_MissingPassword_Returns400()
    {
        var request = new { email = "nopw@test.com" };
        var response = await _client.PostAsJsonAsync("/api/auth/register", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Register_EmptyBody_Returns400()
    {
        var content = new StringContent("{}", Encoding.UTF8, "application/json");
        var response = await _client.PostAsync("/api/auth/register", content);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Register_EmptyEmail_Returns400()
    {
        var request = new { email = "", password = "Password123!" };
        var response = await _client.PostAsJsonAsync("/api/auth/register", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Register_EmptyPassword_Returns400()
    {
        var request = new { email = "emptypw@test.com", password = "" };
        var response = await _client.PostAsJsonAsync("/api/auth/register", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    // ───── Login: success ─────

    [Fact]
    public async Task Login_ValidCredentials_Returns200WithTokenAndEmail()
    {
        var registerRequest = new { email = "login@test.com", password = "Password123!" };
        await _client.PostAsJsonAsync("/api/auth/register", registerRequest);

        var loginRequest = new { email = "login@test.com", password = "Password123!" };
        var response = await _client.PostAsJsonAsync("/api/auth/login", loginRequest);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.False(string.IsNullOrEmpty(body.GetProperty("token").GetString()));
        Assert.Equal("login@test.com", body.GetProperty("email").GetString());
    }

    [Fact]
    public async Task Login_TokenCanBeUsedForAuthenticatedEndpoints()
    {
        var registerRequest = new { email = "login_token_use@test.com", password = "Password123!" };
        await _client.PostAsJsonAsync("/api/auth/register", registerRequest);

        var loginRequest = new { email = "login_token_use@test.com", password = "Password123!" };
        var response = await _client.PostAsJsonAsync("/api/auth/login", loginRequest);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        var token = body.GetProperty("token").GetString()!;

        _client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        var tasksResponse = await _client.GetAsync("/api/tasks");
        Assert.Equal(HttpStatusCode.OK, tasksResponse.StatusCode);

        _client.DefaultRequestHeaders.Authorization = null;
    }

    // ───── Login: failures ─────

    [Fact]
    public async Task Login_WrongPassword_Returns401()
    {
        var registerRequest = new { email = "badlogin@test.com", password = "Password123!" };
        await _client.PostAsJsonAsync("/api/auth/register", registerRequest);

        var loginRequest = new { email = "badlogin@test.com", password = "WrongPassword!" };
        var response = await _client.PostAsJsonAsync("/api/auth/login", loginRequest);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Invalid email or password", body.GetProperty("message").GetString());
    }

    [Fact]
    public async Task Login_NonExistentUser_Returns401()
    {
        var loginRequest = new { email = "nonexistent@test.com", password = "Password123!" };
        var response = await _client.PostAsJsonAsync("/api/auth/login", loginRequest);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Invalid email or password", body.GetProperty("message").GetString());
    }

    [Fact]
    public async Task Login_MissingEmail_Returns400()
    {
        var request = new { password = "Password123!" };
        var response = await _client.PostAsJsonAsync("/api/auth/login", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Login_MissingPassword_Returns400()
    {
        var request = new { email = "nopw_login@test.com" };
        var response = await _client.PostAsJsonAsync("/api/auth/login", request);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Login_EmptyBody_Returns400()
    {
        var content = new StringContent("{}", Encoding.UTF8, "application/json");
        var response = await _client.PostAsync("/api/auth/login", content);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }
}
