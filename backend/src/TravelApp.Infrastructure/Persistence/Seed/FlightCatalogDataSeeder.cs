using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using TravelApp.Domain.Entities;

namespace TravelApp.Infrastructure.Persistence.Seed;

public class FlightCatalogDataSeeder
{
    private readonly ApplicationDbContext _dbContext;
    private readonly ILogger<FlightCatalogDataSeeder> _logger;

    public FlightCatalogDataSeeder(
        ApplicationDbContext dbContext,
        ILogger<FlightCatalogDataSeeder> logger)
    {
        _dbContext = dbContext;
        _logger = logger;
    }

    public async Task SeedAsync(CancellationToken cancellationToken = default)
    {
        var countriesSeeded = await SeedCountriesAsync(cancellationToken);
        var citiesSeeded = await SeedCitiesAsync(cancellationToken);
        var airportsSeeded = await SeedAirportsAsync(cancellationToken);
        var airlinesSeeded = await SeedAirlinesAsync(cancellationToken);

        if (countriesSeeded == 0 && citiesSeeded == 0 && airportsSeeded == 0 && airlinesSeeded == 0)
        {
            _logger.LogInformation("Flight catalog already seeded.");
            return;
        }

        _logger.LogInformation(
            "Seeded {CountryCount} countries, {CityCount} cities, {AirportCount} airports, and {AirlineCount} airlines.",
            countriesSeeded,
            citiesSeeded,
            airportsSeeded,
            airlinesSeeded);
    }

    private async Task<int> SeedCountriesAsync(CancellationToken cancellationToken)
    {
        var existingIsoCodes = await _dbContext.Countries
            .AsNoTracking()
            .Select(c => c.IsoCode)
            .ToHashSetAsync(StringComparer.OrdinalIgnoreCase, cancellationToken);

        var missing = FlightCatalogSeedData.CreateCountries()
            .Where(c => !existingIsoCodes.Contains(c.IsoCode))
            .ToList();

        if (missing.Count == 0)
            return 0;

        await _dbContext.Countries.AddRangeAsync(missing, cancellationToken);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return missing.Count;
    }

    private async Task<int> SeedCitiesAsync(CancellationToken cancellationToken)
    {
        var countriesByIso = await _dbContext.Countries
            .AsNoTracking()
            .ToDictionaryAsync(c => c.IsoCode, c => c.Id, StringComparer.OrdinalIgnoreCase, cancellationToken);

        var existingCities = await _dbContext.Cities
            .AsNoTracking()
            .Select(c => new { c.CountryId, c.Name })
            .ToListAsync(cancellationToken);

        var existingKeys = existingCities
            .Select(c => $"{c.CountryId}:{c.Name.ToUpperInvariant()}")
            .ToHashSet(StringComparer.Ordinal);

        var missing = new List<City>();
        foreach (var seed in FlightCatalogSeedData.CreateCitySeeds())
        {
            if (!countriesByIso.TryGetValue(seed.CountryIso, out var countryId))
                continue;

            var key = $"{countryId}:{seed.Name.ToUpperInvariant()}";
            if (!existingKeys.Contains(key))
            {
                missing.Add(new City(countryId, seed.Name, seed.IataCode));
            }
        }

        if (missing.Count == 0)
            return 0;

        await _dbContext.Cities.AddRangeAsync(missing, cancellationToken);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return missing.Count;
    }

    private async Task<int> SeedAirportsAsync(CancellationToken cancellationToken)
    {
        var existingIata = await _dbContext.Airports
            .AsNoTracking()
            .Select(a => a.IataCode)
            .ToHashSetAsync(StringComparer.OrdinalIgnoreCase, cancellationToken);

        var citiesByName = await _dbContext.Cities
            .AsNoTracking()
            .ToDictionaryAsync(c => c.Name, c => c.Id, StringComparer.OrdinalIgnoreCase, cancellationToken);

        var missing = new List<Airport>();
        foreach (var seed in FlightCatalogSeedData.CreateAirportSeeds())
        {
            if (existingIata.Contains(seed.IataCode))
                continue;

            if (!citiesByName.TryGetValue(seed.CityName, out var cityId))
                continue;

            missing.Add(FlightCatalogSeedData.ToEntity(seed, cityId));
        }

        if (missing.Count == 0)
            return 0;

        await _dbContext.Airports.AddRangeAsync(missing, cancellationToken);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return missing.Count;
    }

    private async Task<int> SeedAirlinesAsync(CancellationToken cancellationToken)
    {
        var existingIata = await _dbContext.Airlines
            .AsNoTracking()
            .Select(a => a.IataCode)
            .ToHashSetAsync(StringComparer.OrdinalIgnoreCase, cancellationToken);

        var missing = FlightCatalogSeedData.CreateAirlines()
            .Where(a => !existingIata.Contains(a.IataCode))
            .ToList();

        if (missing.Count == 0)
            return 0;

        await _dbContext.Airlines.AddRangeAsync(missing, cancellationToken);
        await _dbContext.SaveChangesAsync(cancellationToken);
        return missing.Count;
    }
}
