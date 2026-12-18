using TravelApp.Domain.Common;
using TravelApp.Domain.Exceptions;

namespace TravelApp.Domain.Entities;

public class Country : AggregateRoot
{
    public string Name { get; private set; } = null!;
    public string IsoCode { get; private set; } = null!;
    public bool IsActive { get; private set; } = true;

    private Country() { }

    public Country(string name, string isoCode, bool isActive = true)
    {
        UpdateDetails(name, isoCode);
        IsActive = isActive;
    }

    public void UpdateDetails(string name, string isoCode)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainException("Country name is required.");

        var normalizedIso = isoCode?.Trim().ToUpperInvariant() ?? string.Empty;
        if (normalizedIso.Length != 2 || !normalizedIso.All(char.IsAsciiLetter))
            throw new DomainException("IsoCode must be a 2-letter ISO 3166-1 alpha-2 code.");

        Name = name.Trim();
        IsoCode = normalizedIso;
        UpdatedAtUtc = DateTime.UtcNow;
    }

    public void SetActive(bool isActive)
    {
        IsActive = isActive;
        UpdatedAtUtc = DateTime.UtcNow;
    }
}
