using TravelApp.Domain.Common;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Domain.Entities;

public class HotelBookingDetail : BaseEntity
{
    public Guid BookingId { get; private set; }
    public Guid HotelId { get; private set; }
    public Guid RoomTypeId { get; private set; }
    public DateRange StayDates { get; private set; } = null!;
    public int Adults { get; private set; }
    public int Children { get; private set; }
    public int Rooms { get; private set; }

    public string HotelNameSnapshot { get; private set; } = null!;
    public string HotelAddressSnapshot { get; private set; } = null!;
    public string RoomTypeNameSnapshot { get; private set; } = null!;
    public string RatePlanCodeSnapshot { get; private set; } = null!;
    public string RatePlanNameSnapshot { get; private set; } = null!;
    public MealPlan MealPlanSnapshot { get; private set; }
    public CancellationPolicy CancellationPolicy { get; private set; } = null!;

    public Money BaseSubtotal { get; private set; } = null!;
    public Money TaxesAndFees { get; private set; } = null!;
    public Money TotalPrice { get; private set; } = null!;

    public string ProviderCode { get; private set; } = null!;
    public string OfferId { get; private set; } = null!;

    private HotelBookingDetail() { }

    internal HotelBookingDetail(
        Guid bookingId,
        Guid hotelId,
        Guid roomTypeId,
        DateRange stayDates,
        int adults,
        int children,
        int rooms,
        string hotelNameSnapshot,
        string hotelAddressSnapshot,
        string roomTypeNameSnapshot,
        string ratePlanCodeSnapshot,
        string ratePlanNameSnapshot,
        MealPlan mealPlanSnapshot,
        CancellationPolicy cancellationPolicy,
        Money baseSubtotal,
        Money taxesAndFees,
        Money totalPrice,
        string providerCode,
        string offerId)
    {
        if (bookingId == Guid.Empty)
            throw new DomainException("BookingId is required.");

        if (hotelId == Guid.Empty)
            throw new DomainException("HotelId is required.");

        if (roomTypeId == Guid.Empty)
            throw new DomainException("RoomTypeId is required.");

        if (adults < 1)
            throw new DomainException("Adults must be at least 1.");

        if (children < 0)
            throw new DomainException("Children cannot be negative.");

        if (rooms < 1)
            throw new DomainException("Rooms must be at least 1.");

        if (string.IsNullOrWhiteSpace(hotelNameSnapshot))
            throw new DomainException("HotelNameSnapshot is required.");

        if (string.IsNullOrWhiteSpace(hotelAddressSnapshot))
            throw new DomainException("HotelAddressSnapshot is required.");

        if (string.IsNullOrWhiteSpace(roomTypeNameSnapshot))
            throw new DomainException("RoomTypeNameSnapshot is required.");

        if (string.IsNullOrWhiteSpace(ratePlanCodeSnapshot))
            throw new DomainException("RatePlanCodeSnapshot is required.");

        if (string.IsNullOrWhiteSpace(ratePlanNameSnapshot))
            throw new DomainException("RatePlanNameSnapshot is required.");

        if (string.IsNullOrWhiteSpace(providerCode))
            throw new DomainException("ProviderCode is required.");

        if (string.IsNullOrWhiteSpace(offerId))
            throw new DomainException("OfferId is required.");

        StayDates = stayDates ?? throw new DomainException("StayDates is required.");
        CancellationPolicy = (cancellationPolicy ?? throw new DomainException("CancellationPolicy is required.")).Copy();
        BaseSubtotal = (baseSubtotal ?? throw new DomainException("BaseSubtotal is required.")).Copy();
        TaxesAndFees = (taxesAndFees ?? throw new DomainException("TaxesAndFees is required.")).Copy();
        TotalPrice = (totalPrice ?? throw new DomainException("TotalPrice is required.")).Copy();

        if (TotalPrice != BaseSubtotal.Add(TaxesAndFees))
            throw new DomainException("TotalPrice must equal BaseSubtotal + TaxesAndFees.");

        BookingId = bookingId;
        HotelId = hotelId;
        RoomTypeId = roomTypeId;
        Adults = adults;
        Children = children;
        Rooms = rooms;
        HotelNameSnapshot = hotelNameSnapshot.Trim();
        HotelAddressSnapshot = hotelAddressSnapshot.Trim();
        RoomTypeNameSnapshot = roomTypeNameSnapshot.Trim();
        RatePlanCodeSnapshot = ratePlanCodeSnapshot.Trim();
        RatePlanNameSnapshot = ratePlanNameSnapshot.Trim();
        MealPlanSnapshot = mealPlanSnapshot;
        ProviderCode = providerCode.Trim();
        OfferId = offerId.Trim();
    }

    internal Money CalculateCancellationRefund(DateTime utcNow)
    {
        switch (CancellationPolicy.Type)
        {
            case CancellationType.NonRefundable:
                throw new DomainException("This booking is non-refundable and cannot be cancelled.");

            case CancellationType.FreeCancellation:
            {
                var daysBefore = CancellationPolicy.FreeCancellationDaysBeforeCheckIn ?? 0;
                var deadline = StayDates.CheckIn
                    .AddDays(-daysBefore)
                    .ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);

                if (utcNow <= deadline)
                    return TotalPrice.Copy();

                throw new DomainException($"Free cancellation period expired on {deadline:yyyy-MM-dd} UTC.");
            }

            case CancellationType.PartialRefund:
            {
                var checkInUtc = StayDates.CheckIn.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
                if (utcNow >= checkInUtc)
                    throw new DomainException("Cannot cancel a booking on or after the check-in date.");

                var penalty = CancellationPolicy.PenaltyPercentage ?? 0m;
                return TotalPrice.Multiply((100m - penalty) / 100m);
            }

            default:
                throw new DomainException("Unsupported cancellation policy.");
        }
    }
}
