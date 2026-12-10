using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Application.Features.Payments.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Bookings.Models;

public sealed record BookingGuestInputDto(
    string FirstName,
    string LastName,
    string? Email,
    bool IsPrimary);

public sealed record BookingGuestDto(
    Guid Id,
    string FirstName,
    string LastName,
    string? Email,
    bool IsPrimaryGuest);

public sealed record HotelBookingSnapshotDto(
    Guid HotelId,
    Guid RoomTypeId,
    DateOnly CheckIn,
    DateOnly CheckOut,
    int Nights,
    int Adults,
    int Children,
    int Rooms,
    string HotelName,
    string HotelAddress,
    string RoomTypeName,
    string RatePlanCode,
    string RatePlanName,
    MealPlan MealPlan,
    CancellationPolicyDto CancellationPolicy,
    MoneyDto BaseSubtotal,
    MoneyDto TaxesAndFees,
    MoneyDto TotalPrice,
    string ProviderCode,
    string OfferId);

public sealed record BookingListItemDto(
    Guid Id,
    string BookingReference,
    BookingType BookingType,
    BookingStatus Status,
    MoneyDto TotalAmount,
    string? HotelName,
    string? RoomTypeName,
    DateOnly? CheckIn,
    DateOnly? CheckOut,
    int? Rooms,
    DateTime CreatedAtUtc);

public sealed record BookingDetailsDto(
    Guid Id,
    string BookingReference,
    BookingType BookingType,
    BookingStatus Status,
    MoneyDto TotalAmount,
    string ContactEmail,
    string ContactPhone,
    string? SpecialRequests,
    DateTime CreatedAtUtc,
    DateTime? ConfirmedAtUtc,
    DateTime? CancelledAtUtc,
    string? CancellationReason,
    HotelBookingSnapshotDto? HotelDetail,
    IReadOnlyList<BookingGuestDto> Guests,
    PaymentDto? LatestPayment);

public sealed record CancelBookingResponseDto(
    Guid BookingId,
    string BookingReference,
    BookingStatus Status,
    MoneyDto RefundedAmount,
    string? ProviderRefundId,
    DateTime CancelledAtUtc);
