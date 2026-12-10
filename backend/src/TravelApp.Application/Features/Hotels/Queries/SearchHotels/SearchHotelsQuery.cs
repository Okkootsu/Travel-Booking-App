using MediatR;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Hotels.Queries.SearchHotels;

public sealed record SearchHotelsQuery(
    string? Destination,
    DateOnly CheckIn,
    DateOnly CheckOut,
    int Adults = 2,
    int Children = 0,
    int Rooms = 1,
    decimal? MinPrice = null,
    decimal? MaxPrice = null,
    int[]? StarRatings = null,
    PropertyType[]? PropertyTypes = null,
    string[]? AmenityCodes = null,
    bool FreeCancellationOnly = false,
    HotelSortBy SortBy = HotelSortBy.Recommended,
    int Page = 1,
    int PageSize = 12) : IRequest<PagedResult<HotelSearchItemDto>>;
