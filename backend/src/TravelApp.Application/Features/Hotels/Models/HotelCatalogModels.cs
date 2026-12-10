using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Hotels.Models;

public enum HotelSortBy
{
    Recommended = 0,
    PriceAsc = 1,
    PriceDesc = 2,
    RatingDesc = 3,
    ReviewsDesc = 4,
    DistanceAsc = 5
}

public sealed record HotelCatalogFilter(
    string? Destination,
    int RequiredAdultsPerRoom,
    int RequiredChildrenPerRoom,
    int[]? StarRatings,
    PropertyType[]? PropertyTypes,
    string[]? AmenityCodes);

public sealed record AmenityDto(
    Guid Id,
    string Code,
    string Name,
    AmenityCategory Category,
    AmenityScope Scope,
    string IconKey);

public sealed record HotelImageDto(
    Guid Id,
    Guid? RoomTypeId,
    string Url,
    string AltText,
    int SortOrder,
    bool IsPrimary);

public sealed record HotelCatalogCandidate(
    Guid Id,
    Guid DestinationId,
    string DestinationName,
    string DestinationSlug,
    string Country,
    string Name,
    string Slug,
    PropertyType PropertyType,
    int StarRating,
    string City,
    string? District,
    double Latitude,
    double Longitude,
    double DistanceToCenterKm,
    decimal AverageRating,
    int ReviewCount,
    string? PrimaryImageUrl,
    IReadOnlyList<string> AmenityCodes);

public sealed record HotelSearchItemDto(
    Guid Id,
    string Name,
    string Slug,
    string DestinationName,
    string Country,
    PropertyType PropertyType,
    int StarRating,
    string City,
    string? District,
    double DistanceToCenterKm,
    decimal AverageRating,
    int ReviewCount,
    string? PrimaryImageUrl,
    MoneyDto LowestNightlyPrice,
    MoneyDto LowestTotalPrice,
    bool HasFreeCancellation,
    IReadOnlyList<string> HighlightAmenityCodes);

public sealed record RoomTypeDetailsDto(
    Guid Id,
    string Name,
    string Description,
    int MaxAdults,
    int MaxChildren,
    int MaxTotalGuests,
    int? SizeSqm,
    string BedConfiguration,
    MoneyDto BaseNightlyPrice,
    int TotalRoomCount,
    IReadOnlyList<AmenityDto> Amenities);

public sealed record HotelDetailsDto(
    Guid Id,
    Guid DestinationId,
    string DestinationName,
    string DestinationSlug,
    string Name,
    string Slug,
    string Description,
    PropertyType PropertyType,
    int StarRating,
    string Country,
    string City,
    string? District,
    string Street,
    string? PostalCode,
    double Latitude,
    double Longitude,
    TimeOnly CheckInTime,
    TimeOnly CheckOutTime,
    decimal AverageRating,
    int ReviewCount,
    IReadOnlyList<HotelImageDto> Images,
    IReadOnlyList<AmenityDto> Amenities,
    IReadOnlyList<RoomTypeDetailsDto> RoomTypes);
