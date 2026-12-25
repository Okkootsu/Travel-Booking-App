using Microsoft.EntityFrameworkCore;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Flights.Models;

namespace TravelApp.Infrastructure.Persistence.Repositories;

public class FlightCatalogReadRepository : IFlightCatalogReadRepository
{
    private readonly ApplicationDbContext _dbContext;

    public FlightCatalogReadRepository(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyList<FlightLocationOptionDto>> SearchLocationsAsync(
        string? search,
        int limit,
        CancellationToken cancellationToken = default)
    {
        var trimmed = search?.Trim();
        var hasSearch = !string.IsNullOrWhiteSpace(trimmed);
        var upper = hasSearch ? trimmed!.ToUpperInvariant() : null;
        var loc = hasSearch ? SearchAliasResolver.ResolveLocationMatch(trimmed!) : null;

        var citiesQuery =
            from c in _dbContext.Cities.AsNoTracking()
            join co in _dbContext.Countries.AsNoTracking() on c.CountryId equals co.Id
            where c.IsActive && co.IsActive
                  && _dbContext.Airports.Any(a => a.CityId == c.Id && a.IsActive)
            select new
            {
                c.Id,
                c.Name,
                c.IataCode,
                CountryName = co.Name,
                CountryCode = co.IsoCode,
                AirportCount = _dbContext.Airports.Count(a => a.CityId == c.Id && a.IsActive)
            };

        if (hasSearch && loc is not null)
        {
            citiesQuery = citiesQuery.Where(x =>
                loc.MatchedCities.Contains(x.Name)
                || loc.MatchedCountries.Contains(x.CountryName)
                || EF.Functions.ILike(x.Name, loc.PrimaryPattern)
                || EF.Functions.ILike(x.Name, loc.FoldedPattern)
                || (x.IataCode != null && x.IataCode == upper)
                || EF.Functions.ILike(x.CountryName, loc.PrimaryPattern)
                || EF.Functions.ILike(x.CountryName, loc.FoldedPattern));
        }

        var cityRows = await citiesQuery
            .OrderByDescending(x => x.IataCode != null && upper != null && x.IataCode == upper)
            .ThenByDescending(x => x.AirportCount)
            .ThenBy(x => x.Name)
            .Take(limit)
            .ToListAsync(cancellationToken);

        var cityIds = cityRows.Select(c => c.Id).ToList();
        var airportCodesByCity = await _dbContext.Airports
            .AsNoTracking()
            .Where(a => cityIds.Contains(a.CityId) && a.IsActive)
            .OrderBy(a => a.IataCode)
            .Select(a => new { a.CityId, a.IataCode })
            .ToListAsync(cancellationToken);

        var codesLookup = airportCodesByCity
            .GroupBy(x => x.CityId)
            .ToDictionary(g => g.Key, g => string.Join(", ", g.Select(x => x.IataCode)));

        var cityOptions = cityRows.Select(c =>
        {
            var code = c.IataCode ?? (codesLookup.TryGetValue(c.Id, out var firstCodes)
                ? firstCodes.Split(',')[0].Trim()
                : c.Name[..Math.Min(3, c.Name.Length)].ToUpperInvariant());

            var sublabel = c.AirportCount > 1 && codesLookup.TryGetValue(c.Id, out var allCodes)
                ? $"All airports ({allCodes})"
                : codesLookup.TryGetValue(c.Id, out var singleCode)
                    ? $"City ({singleCode})"
                    : "City";

            return new FlightLocationOptionDto(
                FlightLocationType.City,
                code,
                c.Name,
                c.Name,
                c.CountryName,
                c.CountryCode,
                sublabel,
                c.AirportCount);
        });

        var airportsQuery =
            from a in _dbContext.Airports.AsNoTracking()
            join c in _dbContext.Cities.AsNoTracking() on a.CityId equals c.Id
            join co in _dbContext.Countries.AsNoTracking() on c.CountryId equals co.Id
            where a.IsActive && c.IsActive && co.IsActive
            select new
            {
                a.IataCode,
                a.Name,
                CityName = c.Name,
                CountryName = co.Name,
                CountryCode = co.IsoCode
            };

        if (hasSearch && loc is not null)
        {
            airportsQuery = airportsQuery.Where(x =>
                x.IataCode == upper
                || loc.MatchedCities.Contains(x.CityName)
                || loc.MatchedCountries.Contains(x.CountryName)
                || EF.Functions.ILike(x.Name, loc.PrimaryPattern)
                || EF.Functions.ILike(x.Name, loc.FoldedPattern)
                || EF.Functions.ILike(x.CityName, loc.PrimaryPattern)
                || EF.Functions.ILike(x.CityName, loc.FoldedPattern)
                || EF.Functions.ILike(x.CountryName, loc.PrimaryPattern)
                || EF.Functions.ILike(x.CountryName, loc.FoldedPattern));
        }

        var airportRows = await airportsQuery
            .OrderByDescending(x => upper != null && x.IataCode == upper)
            .ThenBy(x => x.CityName)
            .ThenBy(x => x.IataCode)
            .Take(limit)
            .ToListAsync(cancellationToken);

        var airportOptions = airportRows.Select(a => new FlightLocationOptionDto(
            FlightLocationType.Airport,
            a.IataCode,
            a.Name,
            a.CityName,
            a.CountryName,
            a.CountryCode,
            $"{a.CityName}, {a.CountryName}",
            1));

        return cityOptions
            .Concat(airportOptions)
            .OrderByDescending(o => upper != null && string.Equals(o.Code, upper, StringComparison.OrdinalIgnoreCase))
            .ThenBy(o => o.LocationType)
            .ThenBy(o => o.CityName)
            .Take(limit)
            .ToList();
    }

    public async Task<IReadOnlyList<AirportCatalogItemDto>> ResolveAirportsAsync(
        FlightLocationType locationType,
        string code,
        CancellationToken cancellationToken = default)
    {
        var trimmed = code?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(trimmed))
            return Array.Empty<AirportCatalogItemDto>();

        var upper = trimmed.ToUpperInvariant();

        var query =
            from a in _dbContext.Airports.AsNoTracking()
            join c in _dbContext.Cities.AsNoTracking() on a.CityId equals c.Id
            join co in _dbContext.Countries.AsNoTracking() on c.CountryId equals co.Id
            where a.IsActive && c.IsActive && co.IsActive
            select new { Airport = a, City = c, Country = co };

        if (locationType == FlightLocationType.Airport)
        {
            query = query.Where(x => x.Airport.IataCode == upper);
        }
        else
        {
            query = query.Where(x =>
                (x.City.IataCode != null && x.City.IataCode == upper)
                || EF.Functions.ILike(x.City.Name, trimmed));
        }

        return await query
            .OrderBy(x => x.Airport.IataCode)
            .Select(x => new AirportCatalogItemDto(
                x.Airport.Id,
                x.Airport.IataCode,
                x.Airport.IcaoCode,
                x.Airport.Name,
                x.City.Name,
                x.City.IataCode,
                x.Country.Name,
                x.Country.IsoCode,
                x.Airport.TimeZoneId,
                x.Airport.Location.Latitude,
                x.Airport.Location.Longitude))
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<AirlineDto>> GetActiveAirlinesAsync(
        CancellationToken cancellationToken = default)
    {
        return await _dbContext.Airlines
            .AsNoTracking()
            .Where(a => a.IsActive)
            .OrderBy(a => a.Name)
            .Select(a => new AirlineDto(a.Id, a.IataCode, a.IcaoCode, a.Name, a.LogoUrl))
            .ToListAsync(cancellationToken);
    }
}
