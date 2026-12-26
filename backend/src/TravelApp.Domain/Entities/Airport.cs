using TravelApp.Domain.Common;
using TravelApp.Domain.Exceptions;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Domain.Entities;

public class Airport : AggregateRoot
{
    public Guid CityId { get; private set; }
    public string Name { get; private set; } = null!;
    public string IataCode { get; private set; } = null!;
    public string? IcaoCode { get; private set; }
    public string TimeZoneId { get; private set; } = null!;
    public GeoLocation Location { get; private set; } = null!;
    public bool IsActive { get; private set; } = true;

    private Airport() { }

    public Airport(
        Guid cityId,
        string name,
        string iataCode,
        string? icaoCode,
        string timeZoneId,
        GeoLocation location,
        bool isActive = true)
    {
        if (cityId == Guid.Empty)
            throw new DomainException("CityId is required.");

        CityId = cityId;
        UpdateDetails(name, iataCode, icaoCode, timeZoneId, location);
        IsActive = isActive;
    }

    public void ChangeCity(Guid cityId)
    {
        if (cityId == Guid.Empty)
            throw new DomainException("CityId is required.");

        CityId = cityId;
        UpdatedAtUtc = DateTime.UtcNow;
    }

    public void UpdateDetails(
        string name,
        string iataCode,
        string? icaoCode,
        string timeZoneId,
        GeoLocation location)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainException("Airport name is required.");

        var normalizedIata = iataCode?.Trim().ToUpperInvariant() ?? string.Empty;
        if (normalizedIata.Length != 3 || !normalizedIata.All(char.IsAsciiLetter))
            throw new DomainException("Airport IATA code must be a 3-letter code.");

        string? normalizedIcao = null;
        if (!string.IsNullOrWhiteSpace(icaoCode))
        {
            normalizedIcao = icaoCode.Trim().ToUpperInvariant();
            if (normalizedIcao.Length != 4 || !normalizedIcao.All(char.IsAsciiLetter))
                throw new DomainException("Airport ICAO code must be a 4-letter code.");
        }

        if (string.IsNullOrWhiteSpace(timeZoneId))
            throw new DomainException("Airport TimeZoneId is required.");

        Name = name.Trim();
        IataCode = normalizedIata;
        IcaoCode = normalizedIcao;
        TimeZoneId = timeZoneId.Trim();
        Location = location ?? throw new DomainException("Airport location is required.");
        UpdatedAtUtc = DateTime.UtcNow;
    }

    public void SetActive(bool isActive)
    {
        IsActive = isActive;
        UpdatedAtUtc = DateTime.UtcNow;
    }
}
