using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Testcontainers.PostgreSql;

namespace TravelApp.Api.IntegrationTests.Infrastructure;

public sealed class VoyagoApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string SeedAdminEmail = "admin@voyago.test";
    public const string SeedAdminPassword = "AdminTestPassword123!";
    public const string TestJwtSecret = "IntegrationTestJwtSecretKeyThatIsLongEnough123456!";

    private PostgreSqlContainer? _postgresContainer;
    private string _connectionString = string.Empty;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");

        // UseSetting populates host configuration before WebApplication.CreateBuilder
        // runs Program.cs, ensuring AddInfrastructureServices and JWT setup see overrides.
        builder.UseSetting("ConnectionStrings:DefaultConnection", _connectionString);
        builder.UseSetting("Jwt:SecretKey", TestJwtSecret);
        builder.UseSetting("Jwt:Issuer", "TravelApp.Api");
        builder.UseSetting("Jwt:Audience", "TravelApp.Client");
        builder.UseSetting("Database:AutoMigrate", "true");
        builder.UseSetting("Database:AutoSeed", "true");
        builder.UseSetting("Http:UseHttpsRedirection", "false");
        builder.UseSetting("Cors:AllowedOrigins", "http://localhost:3000");
        builder.UseSetting("HotelProvider:Mode", "Mock");
        builder.UseSetting("FlightProvider:Mode", "Mock");
        builder.UseSetting("PaymentProvider:Mode", "Mock");
        builder.UseSetting("SeedAdmin:Email", SeedAdminEmail);
        builder.UseSetting("SeedAdmin:Password", SeedAdminPassword);
        builder.UseSetting("SeedAdmin:FirstName", "Test");
        builder.UseSetting("SeedAdmin:LastName", "Admin");
    }

    public async Task InitializeAsync()
    {
        var externalConnectionString = Environment.GetEnvironmentVariable("TEST_POSTGRES_CONNECTION");
        if (!string.IsNullOrWhiteSpace(externalConnectionString))
        {
            _connectionString = externalConnectionString;
            return;
        }

        _postgresContainer = new PostgreSqlBuilder()
            .WithImage("postgres:17-alpine")
            .WithDatabase("voyago_test")
            .WithUsername("voyago")
            .WithPassword("voyago_test_pw")
            .Build();

        await _postgresContainer.StartAsync();
        _connectionString = _postgresContainer.GetConnectionString();
    }

    public new async Task DisposeAsync()
    {
        await base.DisposeAsync();
        if (_postgresContainer is not null)
        {
            await _postgresContainer.DisposeAsync();
        }
    }

    public async Task<AuthResult> RegisterAndGetTokenAsync(string email, string password)
    {
        using var client = CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/register", new { email, password });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<AuthResult>())!;
    }

    public async Task<AuthResult> LoginAsync(string email, string password)
    {
        using var client = CreateClient();
        var response = await client.PostAsJsonAsync("/api/auth/login", new { email, password });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<AuthResult>())!;
    }

    public HttpClient CreateAuthenticatedClient(string accessToken, string? acceptLanguage = null)
    {
        var client = CreateClient();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);
        if (!string.IsNullOrWhiteSpace(acceptLanguage))
        {
            client.DefaultRequestHeaders.AcceptLanguage.ParseAdd(acceptLanguage);
        }
        return client;
    }

    public sealed record AuthResult(
        Guid UserId,
        string Email,
        string Role,
        string AccessToken,
        string RefreshToken,
        DateTime RefreshTokenExpirationUtc);
}

[CollectionDefinition("VoyagoApi")]
public sealed class VoyagoApiCollection : ICollectionFixture<VoyagoApiFactory>
{
}
