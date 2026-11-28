using TravelApp.Domain.Enums;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Application.Features.Hotels.Models;

public sealed record HotelOfferCriteria(
    DateRange StayDates,
    int Adults,
    int Children,
    int Rooms);

public sealed record CancellationPolicyDto(
    CancellationType Type,
    int? FreeCancellationDaysBeforeCheckIn,
    decimal? PenaltyPercentage);

public sealed record MoneyDto(decimal Amount, string Currency);

public sealed record HotelLowestOfferSummary(
    Guid HotelId,
    bool IsAvailable,
    MoneyDto LowestNightlyPrice,
    MoneyDto LowestTotalPrice,
    bool HasFreeCancellation);

public sealed record RoomOfferDto(
    string OfferId,
    Guid HotelId,
    Guid RoomTypeId,
    string RoomTypeName,
    string RatePlanCode,
    string RatePlanName,
    MealPlan MealPlan,
    CancellationPolicyDto CancellationPolicy,
    MoneyDto NightlyPrice,
    MoneyDto BaseSubtotal,
    MoneyDto TaxesAndFees,
    MoneyDto TotalPrice,
    int AvailableRoomCount,
    DateTime ExpiresAtUtc);

public sealed record OfferVerificationRequest(
    string OfferId,
    Guid HotelId,
    Guid RoomTypeId,
    string RatePlanCode,
    DateRange StayDates,
    int Adults,
    int Children,
    int Rooms);

public sealed record OfferVerificationResult(
    bool IsValid,
    string? FailureReason,
    RoomOfferDto? VerifiedOffer);
