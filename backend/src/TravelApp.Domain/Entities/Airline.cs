using TravelApp.Domain.Common;
using TravelApp.Domain.Exceptions;

namespace TravelApp.Domain.Entities;

public class Airline : AggregateRoot
{
    public string Name { get; private set; } = null!;
    public string IataCode { get; private set; } = null!;
    public string? IcaoCode { get; private set; }
    public string? LogoUrl { get; private set; }
    public bool IsActive { get; private set; } = true;

    private Airline() { }

    public Airline(
        string name,
        string iataCode,
        string? icaoCode = null,
        string? logoUrl = null,
        bool isActive = true)
    {
        UpdateDetails(name, iataCode, icaoCode, logoUrl);
        IsActive = isActive;
    }

    public void UpdateDetails(
        string name,
        string iataCode,
        string? icaoCode = null,
        string? logoUrl = null)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new DomainException("Airline name is required.");

        var normalizedIata = iataCode?.Trim().ToUpperInvariant() ?? string.Empty;
        if (normalizedIata.Length != 2 || !normalizedIata.All(char.IsAsciiLetterOrDigit))
            throw new DomainException("Airline IATA code must be a 2-character alphanumeric code.");

        string? normalizedIcao = null;
        if (!string.IsNullOrWhiteSpace(icaoCode))
        {
            normalizedIcao = icaoCode.Trim().ToUpperInvariant();
            if (normalizedIcao.Length != 3 || !normalizedIcao.All(char.IsAsciiLetter))
                throw new DomainException("Airline ICAO code must be a 3-letter code.");
        }

        Name = name.Trim();
        IataCode = normalizedIata;
        IcaoCode = normalizedIcao;
        LogoUrl = string.IsNullOrWhiteSpace(logoUrl) ? null : logoUrl.Trim();
        UpdatedAtUtc = DateTime.UtcNow;
    }

    public void SetActive(bool isActive)
    {
        IsActive = isActive;
        UpdatedAtUtc = DateTime.UtcNow;
    }
}
