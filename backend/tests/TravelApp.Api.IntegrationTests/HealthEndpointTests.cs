using System.Net;
using System.Net.Http.Json;
using TravelApp.Api.IntegrationTests.Infrastructure;

namespace TravelApp.Api.IntegrationTests;

[Collection("VoyagoApi")]
public class HealthEndpointTests
{
    private readonly VoyagoApiFactory _factory;

    public HealthEndpointTests(VoyagoApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Health_And_Ready_ShouldReturn200Ok()
    {
        using var client = _factory.CreateClient();

        var live = await client.GetAsync("/health");
        Assert.Equal(HttpStatusCode.OK, live.StatusCode);

        var ready = await client.GetAsync("/health/ready");
        Assert.Equal(HttpStatusCode.OK, ready.StatusCode);

        var payload = await ready.Content.ReadFromJsonAsync<Dictionary<string, string>>();
        Assert.Equal("ready", payload?["status"]);
    }
}
