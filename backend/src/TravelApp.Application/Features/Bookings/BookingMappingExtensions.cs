using TravelApp.Application.Features.Bookings.Models;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Application.Features.Payments.Models;
using TravelApp.Domain.Entities;

namespace TravelApp.Application.Features.Bookings;

internal static class BookingMappingExtensions
{
    public static BookingDetailsDto ToDetailsDto(this Booking booking, Payment? latestPayment)
    {
        HotelBookingSnapshotDto? hotelDetailDto = null;
        if (booking.HotelDetail is { } hd)
        {
            hotelDetailDto = new HotelBookingSnapshotDto(
                hd.HotelId,
                hd.RoomTypeId,
                hd.StayDates.CheckIn,
                hd.StayDates.CheckOut,
                hd.StayDates.Nights,
                hd.Adults,
                hd.Children,
                hd.Rooms,
                hd.HotelNameSnapshot,
                hd.HotelAddressSnapshot,
                hd.RoomTypeNameSnapshot,
                hd.RatePlanCodeSnapshot,
                hd.RatePlanNameSnapshot,
                hd.MealPlanSnapshot,
                new CancellationPolicyDto(
                    hd.CancellationPolicy.Type,
                    hd.CancellationPolicy.FreeCancellationDaysBeforeCheckIn,
                    hd.CancellationPolicy.PenaltyPercentage),
                new MoneyDto(hd.BaseSubtotal.Amount, hd.BaseSubtotal.Currency),
                new MoneyDto(hd.TaxesAndFees.Amount, hd.TaxesAndFees.Currency),
                new MoneyDto(hd.TotalPrice.Amount, hd.TotalPrice.Currency),
                hd.ProviderCode,
                hd.OfferId);
        }

        var guests = booking.Guests
            .OrderByDescending(g => g.IsPrimaryGuest)
            .ThenBy(g => g.FirstName)
            .Select(g => new BookingGuestDto(g.Id, g.FirstName, g.LastName, g.Email, g.IsPrimaryGuest))
            .ToList();

        return new BookingDetailsDto(
            booking.Id,
            booking.BookingReference,
            booking.BookingType,
            booking.Status,
            new MoneyDto(booking.TotalAmount.Amount, booking.TotalAmount.Currency),
            booking.ContactEmail,
            booking.ContactPhone,
            booking.SpecialRequests,
            booking.CreatedAtUtc,
            booking.ConfirmedAtUtc,
            booking.CancelledAtUtc,
            booking.CancellationReason,
            hotelDetailDto,
            guests,
            latestPayment?.ToDto());
    }

    public static PaymentDto ToDto(this Payment payment)
    {
        var refunds = payment.Refunds
            .OrderByDescending(r => r.CreatedAtUtc)
            .Select(r => new RefundDto(
                r.Id,
                new MoneyDto(r.Amount.Amount, r.Amount.Currency),
                r.Status,
                r.Reason,
                r.ProviderRefundId,
                r.ProcessedAtUtc))
            .ToList();

        return new PaymentDto(
            payment.Id,
            payment.BookingId,
            new MoneyDto(payment.Amount.Amount, payment.Amount.Currency),
            payment.Status,
            payment.ProviderCode,
            payment.ProviderTransactionId,
            payment.DemoScenario,
            payment.FailureReason,
            payment.CreatedAtUtc,
            payment.ProcessedAtUtc,
            refunds);
    }
}
