using TravelApp.Domain.Common;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Domain.Entities;

public class Booking : AggregateRoot
{
    private readonly List<BookingGuest> _guests = new();

    public string BookingReference { get; private set; } = null!;
    public Guid UserId { get; private set; }
    public BookingType BookingType { get; private set; }
    public BookingStatus Status { get; private set; }
    public Money TotalAmount { get; private set; } = null!;
    public string ContactEmail { get; private set; } = null!;
    public string ContactPhone { get; private set; } = null!;
    public string? SpecialRequests { get; private set; }
    public DateTime? ConfirmedAtUtc { get; private set; }
    public DateTime? CancelledAtUtc { get; private set; }
    public string? CancellationReason { get; private set; }

    public HotelBookingDetail? HotelDetail { get; private set; }
    public FlightBookingDetail? FlightDetail { get; private set; }
    public IReadOnlyCollection<BookingGuest> Guests => _guests.AsReadOnly();

    private Booking() { }

    public static Booking CreateHotelBooking(
        Guid userId,
        string contactEmail,
        string contactPhone,
        string? specialRequests,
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
        string offerId,
        IEnumerable<(string FirstName, string LastName, string? Email, bool IsPrimary)> guests)
    {
        if (userId == Guid.Empty)
            throw new DomainException("UserId is required.");

        if (string.IsNullOrWhiteSpace(contactEmail))
            throw new DomainException("Contact email is required.");

        if (string.IsNullOrWhiteSpace(contactPhone))
            throw new DomainException("Contact phone is required.");

        var guestInputs = guests?.ToList() ?? throw new DomainException("At least one guest is required.");
        if (guestInputs.Count == 0)
            throw new DomainException("At least one guest is required.");

        var booking = new Booking
        {
            BookingReference = $"VYG-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
            UserId = userId,
            BookingType = BookingType.Hotel,
            Status = BookingStatus.Pending,
            TotalAmount = totalPrice?.Copy() ?? throw new DomainException("TotalPrice is required."),
            ContactEmail = contactEmail.Trim(),
            ContactPhone = contactPhone.Trim(),
            SpecialRequests = string.IsNullOrWhiteSpace(specialRequests) ? null : specialRequests.Trim()
        };

        booking.HotelDetail = new HotelBookingDetail(
            booking.Id,
            hotelId,
            roomTypeId,
            stayDates,
            adults,
            children,
            rooms,
            hotelNameSnapshot,
            hotelAddressSnapshot,
            roomTypeNameSnapshot,
            ratePlanCodeSnapshot,
            ratePlanNameSnapshot,
            mealPlanSnapshot,
            cancellationPolicy,
            baseSubtotal,
            taxesAndFees,
            totalPrice,
            providerCode,
            offerId);

        var hasPrimary = false;
        foreach (var guest in guestInputs)
        {
            var isPrimary = guest.IsPrimary && !hasPrimary;
            if (isPrimary)
                hasPrimary = true;

            booking._guests.Add(new BookingGuest(
                booking.Id,
                guest.FirstName,
                guest.LastName,
                guest.Email,
                isPrimary));
        }

        if (!hasPrimary)
        {
            booking._guests[0].SetPrimary(true);
        }

        return booking;
    }

    public static Booking CreateFlightBooking(
        Guid userId,
        string contactEmail,
        string contactPhone,
        string? specialRequests,
        TripType tripType,
        CabinClass cabinClass,
        string providerCode,
        string offerId,
        BookedFareDetails fareDetails,
        Money baseFare,
        Money taxesAndFees,
        Money totalPrice,
        IEnumerable<BookedItinerary> itineraries,
        IEnumerable<BookedBaggageAllowance> baggageAllowances,
        IEnumerable<BookedPassengerFare> passengerFares,
        IEnumerable<(PassengerType PassengerType, string FirstName, string LastName, DateOnly DateOfBirth, string? Email, bool IsPrimary)> passengers)
    {
        if (userId == Guid.Empty)
            throw new DomainException("UserId is required.");

        if (string.IsNullOrWhiteSpace(contactEmail))
            throw new DomainException("Contact email is required.");

        if (string.IsNullOrWhiteSpace(contactPhone))
            throw new DomainException("Contact phone is required.");

        var booking = new Booking
        {
            BookingReference = $"VYG-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..6].ToUpperInvariant()}",
            UserId = userId,
            BookingType = BookingType.Flight,
            Status = BookingStatus.Pending,
            TotalAmount = totalPrice?.Copy() ?? throw new DomainException("TotalPrice is required."),
            ContactEmail = contactEmail.Trim(),
            ContactPhone = contactPhone.Trim(),
            SpecialRequests = string.IsNullOrWhiteSpace(specialRequests) ? null : specialRequests.Trim()
        };

        booking.FlightDetail = new FlightBookingDetail(
            booking.Id,
            tripType,
            cabinClass,
            providerCode,
            offerId,
            fareDetails,
            baseFare,
            taxesAndFees,
            totalPrice,
            itineraries,
            baggageAllowances,
            passengerFares,
            passengers);

        return booking;
    }

    public void Confirm(DateTime utcNow)
    {
        if (Status != BookingStatus.Pending)
            throw new DomainException($"Only pending bookings can be confirmed. Current status: {Status}.");

        if (BookingType == BookingType.Hotel && (HotelDetail is null || FlightDetail is not null))
            throw new DomainException("Hotel booking details are inconsistent.");

        if (BookingType == BookingType.Flight)
        {
            if (FlightDetail is null || HotelDetail is not null || _guests.Count > 0)
                throw new DomainException("Flight booking details are inconsistent.");

            FlightDetail.IssueDemoTicketReference(utcNow);
        }

        Status = BookingStatus.Confirmed;
        ConfirmedAtUtc = utcNow;
        UpdatedAtUtc = utcNow;
    }

    public void MarkFailed(string? reason = null)
    {
        if (Status != BookingStatus.Pending)
            throw new DomainException($"Only pending bookings can be marked as failed. Current status: {Status}.");

        Status = BookingStatus.Failed;
        CancellationReason = string.IsNullOrWhiteSpace(reason) ? null : reason.Trim();
        UpdatedAtUtc = DateTime.UtcNow;
    }

    public Money Cancel(DateTime utcNow, string? reason = null)
    {
        if (Status == BookingStatus.Pending)
        {
            Status = BookingStatus.Cancelled;
            CancelledAtUtc = utcNow;
            CancellationReason = string.IsNullOrWhiteSpace(reason) ? null : reason.Trim();
            UpdatedAtUtc = utcNow;
            return Money.Zero(TotalAmount.Currency);
        }

        if (Status == BookingStatus.Confirmed)
        {
            Money refundAmount;
            switch (BookingType)
            {
                case BookingType.Hotel:
                    if (HotelDetail is null || FlightDetail is not null)
                        throw new DomainException("Hotel booking details are missing.");
                    refundAmount = HotelDetail.CalculateCancellationRefund(utcNow);
                    break;

                case BookingType.Flight:
                    if (FlightDetail is null || HotelDetail is not null)
                        throw new DomainException("Flight booking details are missing.");
                    refundAmount = FlightDetail.CalculateCancellationRefund(utcNow);
                    break;

                default:
                    throw new DomainException($"Unsupported booking type '{BookingType}'.");
            }

            CancelledAtUtc = utcNow;
            CancellationReason = string.IsNullOrWhiteSpace(reason) ? null : reason.Trim();
            Status = refundAmount.Amount > 0 ? BookingStatus.RefundPending : BookingStatus.Cancelled;
            UpdatedAtUtc = utcNow;
            return refundAmount;
        }

        throw new DomainException($"Booking in '{Status}' status cannot be cancelled.");
    }

    public void MarkRefunded()
    {
        if (Status != BookingStatus.RefundPending)
            throw new DomainException($"Only bookings awaiting refund can be marked as refunded. Current status: {Status}.");

        Status = BookingStatus.Refunded;
        UpdatedAtUtc = DateTime.UtcNow;
    }
}
