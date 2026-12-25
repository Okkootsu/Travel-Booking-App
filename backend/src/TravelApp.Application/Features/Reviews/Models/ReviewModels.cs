using TravelApp.Application.Common.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Reviews.Models;

public sealed record HotelReviewDto(
    Guid Id,
    Guid HotelId,
    Guid BookingId,
    int Rating,
    string Title,
    string Comment,
    string AuthorDisplayName,
    bool IsOwnReview,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc);

public sealed record RatingDistributionItemDto(int Rating, int Count);

public sealed record HotelReviewsSummaryDto(
    Guid HotelId,
    decimal AverageRating,
    int TotalCount,
    IReadOnlyList<RatingDistributionItemDto> Distribution,
    PagedResult<HotelReviewDto> Reviews);

public sealed record MyReviewDto(
    Guid Id,
    Guid HotelId,
    string HotelName,
    string HotelSlug,
    string? HotelImageUrl,
    Guid BookingId,
    string BookingReference,
    int Rating,
    string Title,
    string Comment,
    ReviewStatus Status,
    string? ModerationNote,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc);
