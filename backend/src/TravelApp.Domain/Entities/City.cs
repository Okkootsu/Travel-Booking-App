using TravelApp.Domain.Common;
using TravelApp.Domain.Exceptions;

namespace TravelApp.Domain.Entities;

public class City : AggregateRoot
{
    public Guid CountryId { get; private set; }
    public string Name { get; private set; } = null!;
    public string? IataCode { get; private set; }
    public bool IsActive { get; private set; } = true;

    private City() { }

    public City(Guid countryId, string name, string? iataCode = null, bool isActive = true)
    {
        if (countryId == Guid.Empty)
            throw new DomainException("CountryId is required.");

        CountryId = countryId;
        UpdateDetails(name, iataCode);
        IsActive = isActive;
    }

    public void UpdateDetails(string name, string? iataCode = null)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainException("City name is required.");

        string? normalizedIata = null;
        if (!string.IsNullOrWhiteSpace(iataCode))
        {
            normalizedIata = iataCode.Trim().ToUpperInvariant();
            if (normalizedIata.Length != 3 || !normalizedIata.All(char.IsAsciiLetter))
                throw new DomainException("City IATA code must be a 3-letter code.");
        }

        Name = name.Trim();
        IataCode = normalizedIata;
        UpdatedAtUtc = DateTime.UtcNow;
    }

    public void SetActive(bool isActive)
    {
        IsActive = isActive;
        UpdatedAtUtc = DateTime.UtcNow;
    }
}
