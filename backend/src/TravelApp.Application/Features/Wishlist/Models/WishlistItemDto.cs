using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Wishlist.Models;

public sealed record WishlistItemDto(
    Guid Id,
    WishlistItemType ItemType,
    Guid TargetId,
    string Title,
    string? Subtitle,
    string? Slug,
    string? ImageUrl,
    decimal? AverageRating,
    int? StarRating,
    string? Note,
    DateTime CreatedAtUtc);
