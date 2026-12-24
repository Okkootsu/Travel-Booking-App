using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;

namespace TravelApp.Domain.ValueObjects;

public sealed record BookedFareDetails
{
    public FlightFareType FareType { get; private set; }
    public string FareFamilyName { get; private set; } = null!;
    public bool IsRefundable { get; private set; }
    public int? FreeCancellationHoursBeforeDeparture { get; private set; }
    public decimal RefundPenaltyPercentage { get; private set; }
    public bool IsChangeable { get; private set; }
    public bool SeatSelectionIncluded { get; private set; }

    private BookedFareDetails() { }

    private BookedFareDetails(
        FlightFareType fareType,
        string fareFamilyName,
        bool isRefundable,
        int? freeCancellationHoursBeforeDeparture,
        decimal refundPenaltyPercentage,
        bool isChangeable,
        bool seatSelectionIncluded)
    {
        FareType = fareType;
        FareFamilyName = fareFamilyName;
        IsRefundable = isRefundable;
        FreeCancellationHoursBeforeDeparture = freeCancellationHoursBeforeDeparture;
        RefundPenaltyPercentage = refundPenaltyPercentage;
        IsChangeable = isChangeable;
        SeatSelectionIncluded = seatSelectionIncluded;
    }

    public static BookedFareDetails Create(
        FlightFareType fareType,
        string fareFamilyName,
        bool isRefundable,
        int? freeCancellationHoursBeforeDeparture,
        decimal refundPenaltyPercentage,
        bool isChangeable,
        bool seatSelectionIncluded)
    {
        if (!Enum.IsDefined(fareType))
            throw new DomainException("Invalid flight fare type.");

        if (string.IsNullOrWhiteSpace(fareFamilyName))
            throw new DomainException("FareFamilyName is required.");

        if (freeCancellationHoursBeforeDeparture is < 0)
            throw new DomainException("FreeCancellationHoursBeforeDeparture cannot be negative.");

        if (refundPenaltyPercentage is < 0m or > 100m)
            throw new DomainException("RefundPenaltyPercentage must be between 0 and 100.");

        if (!isRefundable && refundPenaltyPercentage != 100m)
            throw new DomainException("Non-refundable fare must have a 100% refund penalty.");

        return new BookedFareDetails(
            fareType,
            fareFamilyName.Trim(),
            isRefundable,
            freeCancellationHoursBeforeDeparture,
            decimal.Round(refundPenaltyPercentage, 2, MidpointRounding.AwayFromZero),
            isChangeable,
            seatSelectionIncluded);
    }

    public static BookedFareDetails Basic(string fareFamilyName = "Basic") =>
        Create(
            FlightFareType.Basic,
            fareFamilyName,
            isRefundable: false,
            freeCancellationHoursBeforeDeparture: null,
            refundPenaltyPercentage: 100m,
            isChangeable: false,
            seatSelectionIncluded: false);

    public static BookedFareDetails Standard(string fareFamilyName = "Standard") =>
        Create(
            FlightFareType.Standard,
            fareFamilyName,
            isRefundable: true,
            freeCancellationHoursBeforeDeparture: null,
            refundPenaltyPercentage: 25m,
            isChangeable: true,
            seatSelectionIncluded: false);

    public static BookedFareDetails Flex(string fareFamilyName = "Flex") =>
        Create(
            FlightFareType.Flex,
            fareFamilyName,
            isRefundable: true,
            freeCancellationHoursBeforeDeparture: 24,
            refundPenaltyPercentage: 25m,
            isChangeable: true,
            seatSelectionIncluded: true);

    public BookedFareDetails Copy() =>
        new(
            FareType,
            FareFamilyName,
            IsRefundable,
            FreeCancellationHoursBeforeDeparture,
            RefundPenaltyPercentage,
            IsChangeable,
            SeatSelectionIncluded);
}
