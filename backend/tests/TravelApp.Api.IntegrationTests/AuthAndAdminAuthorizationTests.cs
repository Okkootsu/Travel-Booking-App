using System.Net;
using System.Net.Http.Json;
using TravelApp.Api.IntegrationTests.Infrastructure;
using TravelApp.Domain.Enums;

namespace TravelApp.Api.IntegrationTests;

[Collection("VoyagoApi")]
public class AuthAndAdminAuthorizationTests
{
    private readonly VoyagoApiFactory _factory;

    public AuthAndAdminAuthorizationTests(VoyagoApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task AuthLifecycle_And_AdminRbac_And_Suspension_ShouldBeEnforced()
    {
        // Unauthenticated requests are rejected with 401
        using var anon = _factory.CreateClient();
        Assert.Equal(HttpStatusCode.Unauthorized, (await anon.GetAsync("/api/bookings")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await anon.GetAsync("/api/admin/overview")).StatusCode);

        // Regular traveler registers & can read own profile
        var email = $"traveler-{Guid.NewGuid():N}@voyago.test";
        var travelerAuth = await _factory.RegisterAndGetTokenAsync(email, "Traveler123!");
        using var travelerClient = _factory.CreateAuthenticatedClient(travelerAuth.AccessToken);

        var meRes = await travelerClient.GetAsync("/api/users/me");
        Assert.Equal(HttpStatusCode.OK, meRes.StatusCode);

        // Refresh token rotation succeeds
        var refreshRes = await anon.PostAsJsonAsync("/api/auth/refresh-token", new
        {
            refreshToken = travelerAuth.RefreshToken
        });
        Assert.Equal(HttpStatusCode.OK, refreshRes.StatusCode);
        var rotated = await refreshRes.Content.ReadFromJsonAsync<VoyagoApiFactory.AuthResult>();
        Assert.NotNull(rotated);
        Assert.NotEqual(travelerAuth.RefreshToken, rotated!.RefreshToken);

        // Regular traveler cannot access admin endpoints (403)
        Assert.Equal(HttpStatusCode.Forbidden, (await travelerClient.GetAsync("/api/admin/overview")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await travelerClient.GetAsync("/api/admin/users")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await travelerClient.GetAsync("/api/admin/hotels")).StatusCode);

        // Seeded admin logs in and accesses overview
        var adminAuth = await _factory.LoginAsync(VoyagoApiFactory.SeedAdminEmail, VoyagoApiFactory.SeedAdminPassword);
        using var adminClient = _factory.CreateAuthenticatedClient(adminAuth.AccessToken);

        var overviewRes = await adminClient.GetAsync("/api/admin/overview");
        Assert.Equal(HttpStatusCode.OK, overviewRes.StatusCode);

        // Admin suspends traveler -> login & refresh are blocked
        var suspendRes = await adminClient.PatchAsJsonAsync(
            $"/api/admin/users/{travelerAuth.UserId}",
            new { role = UserRole.User, isActive = false });
        Assert.Equal(HttpStatusCode.OK, suspendRes.StatusCode);

        var suspendedLogin = await anon.PostAsJsonAsync("/api/auth/login", new
        {
            email,
            password = "Traveler123!"
        });
        Assert.Equal(HttpStatusCode.Unauthorized, suspendedLogin.StatusCode);

        var suspendedRefresh = await anon.PostAsJsonAsync("/api/auth/refresh-token", new
        {
            refreshToken = rotated.RefreshToken
        });
        Assert.Equal(HttpStatusCode.Conflict, suspendedRefresh.StatusCode);
    }
}
