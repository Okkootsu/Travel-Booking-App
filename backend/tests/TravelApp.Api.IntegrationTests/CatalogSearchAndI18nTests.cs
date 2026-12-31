using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using TravelApp.Api.IntegrationTests.Infrastructure;

namespace TravelApp.Api.IntegrationTests;

[Collection("VoyagoApi")]
public class CatalogSearchAndI18nTests
{
    private readonly VoyagoApiFactory _factory;

    public CatalogSearchAndI18nTests(VoyagoApiFactory factory)
    {
        _factory = factory;
    }

    [Fact]
    public async Task Destinations_Hotels_Flights_And_TurkishErrors_ShouldWorkAgainstPostgres()
    {
        using var client = _factory.CreateClient();

        // Featured destinations returned from real DB
        var destRes = await client.GetAsync("/api/destinations?featuredOnly=true&limit=12");
        Assert.Equal(HttpStatusCode.OK, destRes.StatusCode);
        var destJson = await destRes.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(destJson.GetArrayLength() >= 1);

        // Hotel search using Turkish query & Turkish amenity alias
        var checkIn = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(20)).ToString("yyyy-MM-dd");
        var checkOut = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(23)).ToString("yyyy-MM-dd");
        var hotelSearchRes = await client.GetAsync(
            $"/api/hotels/search?destination=istanbul&checkIn={checkIn}&checkOut={checkOut}&adults=2&rooms=1&amenityCodes=havuz");
        Assert.Equal(HttpStatusCode.OK, hotelSearchRes.StatusCode);
        var hotelSearchJson = await hotelSearchRes.Content.ReadFromJsonAsync<JsonElement>();
        var items = hotelSearchJson.GetProperty("items");
        Assert.True(items.GetArrayLength() >= 1);

        // Verify matching pool amenity is present in highlightAmenityCodes (not truncated away)
        var firstAmenities = items[0].GetProperty("highlightAmenityCodes")
            .EnumerateArray()
            .Select(e => e.GetString())
            .ToList();
        Assert.Contains("swimming-pool", firstAmenities);

        // Flight locations & search
        var locRes = await client.GetAsync("/api/flights/locations?search=istanbul");
        Assert.Equal(HttpStatusCode.OK, locRes.StatusCode);
        var locs = await locRes.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(locs.GetArrayLength() >= 1);

        var depDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(15)).ToString("yyyy-MM-dd");
        var flightRes = await client.GetAsync(
            $"/api/flights/search?tripType=1&originType=1&originCode=IST&destinationType=1&destinationCode=LON&departureDate={depDate}&adults=1&cabinClass=1");
        Assert.Equal(HttpStatusCode.OK, flightRes.StatusCode);
        var flightJson = await flightRes.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(flightJson.GetProperty("items").GetArrayLength() >= 1);

        // Accept-Language: tr localizes ProblemDetails error messages
        client.DefaultRequestHeaders.AcceptLanguage.ParseAdd("tr");
        var badLogin = await client.PostAsJsonAsync("/api/auth/login", new
        {
            email = "nonexistent@voyago.test",
            password = "wrong-password"
        });
        Assert.Equal(HttpStatusCode.Conflict, badLogin.StatusCode);
        var body = await badLogin.Content.ReadAsStringAsync();
        Assert.Contains("E-posta veya", body);
    }
}
