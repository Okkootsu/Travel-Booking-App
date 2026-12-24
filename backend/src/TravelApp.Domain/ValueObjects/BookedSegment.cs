using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;

namespace TravelApp.Domain.ValueObjects;

public sealed record BookedSegment
{
    public int SegmentOrder { get; private set; }
    public string MarketingAirlineCode { get; private set; } = null!;
    public string MarketingAirlineName { get; private set; } = null!;
    public string? OperatingAirlineCode { get; private set; }
    public string? OperatingAirlineName { get; private set; }
    public string FlightNumber { get; private set; } = null!;
    public string OriginAirportCode { get; private set; } = null!;
    public string OriginAirportName { get; private set; } = null!;
    public string OriginCityName { get; private set; } = null!;
    public string DestinationAirportCode { get; private set; } = null!;
    public string DestinationAirportName { get; private set; } = null!;
    public string DestinationCityName { get; private set; } = null!;
    public DateTime DepartureAtUtc { get; private set; }
    public DateTime ArrivalAtUtc { get; private set; }
    public int DurationMinutes { get; private set; }
    public CabinClass CabinClass { get; private set; }
    public string? AircraftType { get; private set; }

    private BookedSegment() { }

    private BookedSegment(
        int segmentOrder,
        string marketingAirlineCode,
        string marketingAirlineName,
        string? operatingAirlineCode,
        string? operatingAirlineName,
        string flightNumber,
        string originAirportCode,
        string originAirportName,
        string originCityName,
        string destinationAirportCode,
        string destinationAirportName,
        string destinationCityName,
        DateTime departureAtUtc,
        DateTime arrivalAtUtc,
        int durationMinutes,
        CabinClass cabinClass,
        string? aircraftType)
    {
        SegmentOrder = segmentOrder;
        MarketingAirlineCode = marketingAirlineCode;
        MarketingAirlineName = marketingAirlineName;
        OperatingAirlineCode = operatingAirlineCode;
        OperatingAirlineName = operatingAirlineName;
        FlightNumber = flightNumber;
        OriginAirportCode = originAirportCode;
        OriginAirportName = originAirportName;
        OriginCityName = originCityName;
        DestinationAirportCode = destinationAirportCode;
        DestinationAirportName = destinationAirportName;
        DestinationCityName = destinationCityName;
        DepartureAtUtc = departureAtUtc;
        ArrivalAtUtc = arrivalAtUtc;
        DurationMinutes = durationMinutes;
        CabinClass = cabinClass;
        AircraftType = aircraftType;
    }

    public static BookedSegment Create(
        int segmentOrder,
        string marketingAirlineCode,
        string marketingAirlineName,
        string? operatingAirlineCode,
        string? operatingAirlineName,
        string flightNumber,
        string originAirportCode,
        string originAirportName,
        string originCityName,
        string destinationAirportCode,
        string destinationAirportName,
        string destinationCityName,
        DateTime departureAtUtc,
        DateTime arrivalAtUtc,
        int durationMinutes,
        CabinClass cabinClass,
        string? aircraftType = null)
    {
        if (segmentOrder < 1)
            throw new DomainException("SegmentOrder must be at least 1.");

        var normalizedMarketing = NormalizeAirlineCode(marketingAirlineCode, "MarketingAirlineCode");
        if (string.IsNullOrWhiteSpace(marketingAirlineName))
            throw new DomainException("MarketingAirlineName is required.");

        string? normalizedOperating = null;
        if (!string.IsNullOrWhiteSpace(operatingAirlineCode))
            normalizedOperating = NormalizeAirlineCode(operatingAirlineCode, "OperatingAirlineCode");

        if (string.IsNullOrWhiteSpace(flightNumber))
            throw new DomainException("FlightNumber is required.");

        var normalizedOrigin = NormalizeAirportCode(originAirportCode, "OriginAirportCode");
        if (string.IsNullOrWhiteSpace(originAirportName))
            throw new DomainException("OriginAirportName is required.");
        if (string.IsNullOrWhiteSpace(originCityName))
            throw new DomainException("OriginCityName is required.");

        var normalizedDestination = NormalizeAirportCode(destinationAirportCode, "DestinationAirportCode");
        if (string.IsNullOrWhiteSpace(destinationAirportName))
            throw new DomainException("DestinationAirportName is required.");
        if (string.IsNullOrWhiteSpace(destinationCityName))
            throw new DomainException("DestinationCityName is required.");

        if (string.Equals(normalizedOrigin, normalizedDestination, StringComparison.Ordinal))
            throw new DomainException("Segment origin and destination airports must differ.");

        var depUtc = DateTime.SpecifyKind(departureAtUtc, DateTimeKind.Utc);
        var arrUtc = DateTime.SpecifyKind(arrivalAtUtc, DateTimeKind.Utc);

        if (arrUtc <= depUtc)
            throw new DomainException("Segment arrival time must be after departure time.");

        if (durationMinutes <= 0)
            throw new DomainException("Segment duration must be positive.");

        if (!Enum.IsDefined(cabinClass))
            throw new DomainException("Invalid segment cabin class.");

        return new BookedSegment(
            segmentOrder,
            normalizedMarketing,
            marketingAirlineName.Trim(),
            normalizedOperating,
            string.IsNullOrWhiteSpace(operatingAirlineName) ? null : operatingAirlineName.Trim(),
            flightNumber.Trim().ToUpperInvariant(),
            normalizedOrigin,
            originAirportName.Trim(),
            originCityName.Trim(),
            normalizedDestination,
            destinationAirportName.Trim(),
            destinationCityName.Trim(),
            depUtc,
            arrUtc,
            durationMinutes,
            cabinClass,
            string.IsNullOrWhiteSpace(aircraftType) ? null : aircraftType.Trim());
    }

    public BookedSegment Copy() =>
        new(
            SegmentOrder,
            MarketingAirlineCode,
            MarketingAirlineName,
            OperatingAirlineCode,
            OperatingAirlineName,
            FlightNumber,
            OriginAirportCode,
            OriginAirportName,
            OriginCityName,
            DestinationAirportCode,
            DestinationAirportName,
            DestinationCityName,
            DepartureAtUtc,
            ArrivalAtUtc,
            DurationMinutes,
            CabinClass,
            AircraftType);

    private static string NormalizeAirportCode(string code, string fieldName)
    {
        var normalized = code?.Trim().ToUpperInvariant() ?? string.Empty;
        if (normalized.Length != 3 || !normalized.All(char.IsAsciiLetter))
            throw new DomainException($"{fieldName} must be a 3-letter IATA airport code.");
        return normalized;
    }

    private static string NormalizeAirlineCode(string code, string fieldName)
    {
        var normalized = code?.Trim().ToUpperInvariant() ?? string.Empty;
        if (normalized.Length != 2 || !normalized.All(char.IsAsciiLetterOrDigit))
            throw new DomainException($"{fieldName} must be a 2-character IATA airline code.");
        return normalized;
    }
}
