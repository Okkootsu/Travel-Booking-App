namespace TravelApp.Application.Features.Destinations.Models;

public sealed record DestinationListItemDto(
    Guid Id,
    string Name,
    string Country,
    string CountryCode,
    string Slug,
    string? ImageUrl,
    bool IsFeatured,
    int ActiveHotelCount);

public sealed record DestinationDetailDto(
    Guid Id,
    string Name,
    string Country,
    string CountryCode,
    string Slug,
    double Latitude,
    double Longitude,
    string? Description,
    string? ImageUrl,
    bool IsFeatured,
    int ActiveHotelCount);
