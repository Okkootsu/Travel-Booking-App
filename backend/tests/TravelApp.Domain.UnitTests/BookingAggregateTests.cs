using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Domain.UnitTests;

public class BookingAggregateTests
{
    private static readonly DateOnly CheckIn = new(2027, 6, 15);
    private static readonly DateOnly CheckOut = new(2027, 6, 18);

    private static Booking CreateSampleHotelBooking(
        CancellationPolicy? policy = null,
        Money? totalOverride = null,
        IEnumerable<(string FirstName, string LastName, string? Email, bool IsPrimary)>? guests = null)
    {
        var baseSubtotal = Money.Create(300m, "USD");
        var taxes = Money.Create(45m, "USD");
        var total = totalOverride ?? baseSubtotal.Add(taxes);

        return Booking.CreateHotelBooking(
            Guid.NewGuid(),
            "guest@example.com",
            "+905551112233",
            "High floor please",
            Guid.NewGuid(),
            Guid.NewGuid(),
            DateRange.Create(CheckIn, CheckOut),
            adults: 2,
            children: 0,
            rooms: 1,
            "Bosphorus Palace Hotel",
            "Ciragan Caddesi No. 48, Istanbul, Turkey",
            "Deluxe King Room",
            "FLEX-RO",
            "Flexible Rate — Free Cancellation",
            MealPlan.RoomOnly,
            policy ?? CancellationPolicy.FreeCancellation(3),
            baseSubtotal,
            taxes,
            total,
            "Mock",
            "mock:offer-123",
            guests ?? [("Ali", "Yilmaz", "ali@example.com", false), ("Ayse", "Yilmaz", null, false)]);
    }

    [Fact]
    public void CreateHotelBooking_ShouldInitializePendingBookingWithSnapshotAndSinglePrimaryGuest()
    {
        var booking = CreateSampleHotelBooking();

        Assert.StartsWith("VYG-", booking.BookingReference);
        Assert.Equal(BookingType.Hotel, booking.BookingType);
        Assert.Equal(BookingStatus.Pending, booking.Status);
        Assert.Equal(345m, booking.TotalAmount.Amount);
        Assert.NotNull(booking.HotelDetail);
        Assert.Equal("Bosphorus Palace Hotel", booking.HotelDetail.HotelNameSnapshot);
        Assert.Equal(2, booking.Guests.Count);
        Assert.Single(booking.Guests, g => g.IsPrimaryGuest);
        Assert.True(booking.Guests.First().IsPrimaryGuest);
    }

    [Fact]
    public void OwnedMoneyInstances_ShouldBeDistinctAcrossAggregatesAndEntities()
    {
        var booking = CreateSampleHotelBooking(CancellationPolicy.FreeCancellation(3));
        var now = new DateTime(2027, 6, 1, 10, 0, 0, DateTimeKind.Utc);
        booking.Confirm(now);

        var payment = new Payment(booking.Id, booking.UserId, booking.TotalAmount, "MockPayment", DemoPaymentScenario.Success);
        payment.MarkSucceeded("tx-1", now);

        var refundAmount = booking.Cancel(now, "Cancelled");
        var refund = payment.RecordRefund(refundAmount, "Cancelled", "rf-1", now);

        Assert.False(ReferenceEquals(booking.TotalAmount, booking.HotelDetail!.TotalPrice));
        Assert.False(ReferenceEquals(booking.TotalAmount, payment.Amount));
        Assert.False(ReferenceEquals(booking.HotelDetail!.TotalPrice, refund.Amount));
        Assert.False(ReferenceEquals(refundAmount, refund.Amount));
    }

    [Fact]
    public void CreateHotelBooking_WithEmptyGuestsOrMismatchedTotal_ShouldThrow()
    {
        Assert.Throws<DomainException>(() => CreateSampleHotelBooking(guests: []));
        Assert.Throws<DomainException>(() => CreateSampleHotelBooking(totalOverride: Money.Create(999m, "USD")));
    }

    [Fact]
    public void ConfirmAndMarkFailed_ShouldOnlyAllowPendingBookings()
    {
        var confirmed = CreateSampleHotelBooking();
        var now = new DateTime(2027, 6, 1, 10, 0, 0, DateTimeKind.Utc);
        confirmed.Confirm(now);

        Assert.Equal(BookingStatus.Confirmed, confirmed.Status);
        Assert.Equal(now, confirmed.ConfirmedAtUtc);
        Assert.Throws<DomainException>(() => confirmed.Confirm(now));
        Assert.Throws<DomainException>(() => confirmed.MarkFailed("Payment error"));

        var failed = CreateSampleHotelBooking();
        failed.MarkFailed("Card declined");
        Assert.Equal(BookingStatus.Failed, failed.Status);
        Assert.Throws<DomainException>(() => failed.Confirm(now));
    }

    [Fact]
    public void Cancel_PendingBooking_ShouldCancelWithZeroRefund()
    {
        var booking = CreateSampleHotelBooking();
        var refund = booking.Cancel(new DateTime(2027, 6, 1, 12, 0, 0, DateTimeKind.Utc), "Changed mind");

        Assert.Equal(BookingStatus.Cancelled, booking.Status);
        Assert.Equal(0m, refund.Amount);
    }

    [Fact]
    public void Cancel_ConfirmedNonRefundableBooking_ShouldThrowDomainException()
    {
        var booking = CreateSampleHotelBooking(CancellationPolicy.NonRefundable());
        booking.Confirm(new DateTime(2027, 6, 1, 10, 0, 0, DateTimeKind.Utc));

        Assert.Throws<DomainException>(() =>
            booking.Cancel(new DateTime(2027, 6, 2, 10, 0, 0, DateTimeKind.Utc)));
    }

    [Fact]
    public void Cancel_ConfirmedFreeCancellationBeforeDeadline_ShouldSetRefundPendingAndMarkRefunded()
    {
        var booking = CreateSampleHotelBooking(CancellationPolicy.FreeCancellation(3));
        booking.Confirm(new DateTime(2027, 6, 1, 10, 0, 0, DateTimeKind.Utc));

        // Deadline is 2027-06-12 00:00:00 UTC
        var refund = booking.Cancel(new DateTime(2027, 6, 11, 23, 59, 0, DateTimeKind.Utc), "Trip postponed");

        Assert.Equal(BookingStatus.RefundPending, booking.Status);
        Assert.Equal(345m, refund.Amount);

        booking.MarkRefunded();
        Assert.Equal(BookingStatus.Refunded, booking.Status);
    }

    [Fact]
    public void Cancel_ConfirmedFreeCancellationAfterDeadline_ShouldThrowDomainException()
    {
        var booking = CreateSampleHotelBooking(CancellationPolicy.FreeCancellation(3));
        booking.Confirm(new DateTime(2027, 6, 1, 10, 0, 0, DateTimeKind.Utc));

        Assert.Throws<DomainException>(() =>
            booking.Cancel(new DateTime(2027, 6, 12, 0, 1, 0, DateTimeKind.Utc)));
    }

    [Fact]
    public void Cancel_ConfirmedPartialRefundBeforeCheckIn_ShouldReturnNetRefund()
    {
        var booking = CreateSampleHotelBooking(CancellationPolicy.PartialRefund(20m));
        booking.Confirm(new DateTime(2027, 6, 1, 10, 0, 0, DateTimeKind.Utc));

        var refund = booking.Cancel(new DateTime(2027, 6, 14, 12, 0, 0, DateTimeKind.Utc));

        Assert.Equal(BookingStatus.RefundPending, booking.Status);
        Assert.Equal(276m, refund.Amount); // 80% of 345
    }

    [Fact]
    public void Cancel_AlreadyCancelledOrFailedBooking_ShouldThrow()
    {
        var cancelled = CreateSampleHotelBooking();
        cancelled.Cancel(DateTime.UtcNow);
        Assert.Throws<DomainException>(() => cancelled.Cancel(DateTime.UtcNow));

        var failed = CreateSampleHotelBooking();
        failed.MarkFailed("Declined");
        Assert.Throws<DomainException>(() => failed.Cancel(DateTime.UtcNow));
    }
}
