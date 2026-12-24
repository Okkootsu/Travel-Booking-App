namespace TravelApp.Application.Features.Flights.Models;

public sealed record FlightLocationOptionDto(
    FlightLocationType LocationType,
    string Code,
    string Name,
    string CityName,
    string CountryName,
    string CountryCode,
    string? Sublabel,
    int AirportCount);

public sealed record AirportCatalogItemDto(
    Guid Id,
    string IataCode,
    string? IcaoCode,
    string Name,
    string CityName,
    string? CityIataCode,
    string CountryName,
    string CountryCode,
    string TimeZoneId,
    double Latitude,
    double Longitude);

public sealed record AirlineDto(
    Guid Id,
    string IataCode,
    string? IcaoCode,
    string Name,
    string? LogoUrl);
