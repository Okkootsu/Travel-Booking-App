using MediatR;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Application.Features.Hotels.Queries.SearchHotels;

public class SearchHotelsQueryHandler : IRequestHandler<SearchHotelsQuery, PagedResult<HotelSearchItemDto>>
{
    private readonly IHotelReadRepository _hotelReadRepository;
    private readonly IHotelOfferProvider _hotelOfferProvider;

    public SearchHotelsQueryHandler(
        IHotelReadRepository hotelReadRepository,
        IHotelOfferProvider hotelOfferProvider)
    {
        _hotelReadRepository = hotelReadRepository;
        _hotelOfferProvider = hotelOfferProvider;
    }

    public async Task<PagedResult<HotelSearchItemDto>> Handle(
        SearchHotelsQuery request,
        CancellationToken cancellationToken)
    {
        var adultsPerRoom = (int)Math.Ceiling((double)request.Adults / request.Rooms);
        var childrenPerRoom = (int)Math.Ceiling((double)request.Children / request.Rooms);

        var filter = new HotelCatalogFilter(
            request.Destination,
            adultsPerRoom,
            childrenPerRoom,
            request.StarRatings,
            request.PropertyTypes,
            request.AmenityCodes);

        var candidates = await _hotelReadRepository.SearchCatalogCandidatesAsync(filter, cancellationToken);
        if (candidates.Count == 0)
            return PagedResult<HotelSearchItemDto>.Empty(request.Page, request.PageSize);

        var criteria = new HotelOfferCriteria(
            DateRange.Create(request.CheckIn, request.CheckOut),
            request.Adults,
            request.Children,
            request.Rooms);

        var candidateIds = candidates.Select(c => c.Id).ToList();
        var lowestOffers = await _hotelOfferProvider.GetLowestOffersAsync(candidateIds, criteria, cancellationToken);

        var matched = new List<HotelSearchItemDto>(candidates.Count);
        foreach (var candidate in candidates)
        {
            if (!lowestOffers.TryGetValue(candidate.Id, out var offer) || !offer.IsAvailable)
                continue;

            if (request.MinPrice.HasValue && offer.LowestNightlyPrice.Amount < request.MinPrice.Value)
                continue;

            if (request.MaxPrice.HasValue && offer.LowestNightlyPrice.Amount > request.MaxPrice.Value)
                continue;

            if (request.FreeCancellationOnly && !offer.HasFreeCancellation)
                continue;

            matched.Add(new HotelSearchItemDto(
                candidate.Id,
                candidate.Name,
                candidate.Slug,
                candidate.DestinationName,
                candidate.Country,
                candidate.PropertyType,
                candidate.StarRating,
                candidate.City,
                candidate.District,
                candidate.DistanceToCenterKm,
                candidate.AverageRating,
                candidate.ReviewCount,
                candidate.PrimaryImageUrl,
                offer.LowestNightlyPrice,
                offer.LowestTotalPrice,
                offer.HasFreeCancellation,
                candidate.AmenityCodes.Take(5).ToList()));
        }

        IOrderedEnumerable<HotelSearchItemDto> ordered = request.SortBy switch
        {
            HotelSortBy.PriceAsc => matched.OrderBy(h => h.LowestNightlyPrice.Amount).ThenByDescending(h => h.AverageRating),
            HotelSortBy.PriceDesc => matched.OrderByDescending(h => h.LowestNightlyPrice.Amount).ThenByDescending(h => h.AverageRating),
            HotelSortBy.RatingDesc => matched.OrderByDescending(h => h.AverageRating).ThenByDescending(h => h.ReviewCount),
            HotelSortBy.ReviewsDesc => matched.OrderByDescending(h => h.ReviewCount).ThenByDescending(h => h.AverageRating),
            HotelSortBy.DistanceAsc => matched.OrderBy(h => h.DistanceToCenterKm).ThenByDescending(h => h.AverageRating),
            _ => matched.OrderByDescending(h => h.AverageRating).ThenByDescending(h => h.ReviewCount)
        };

        var totalCount = matched.Count;
        var items = ordered
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .ToList();

        return new PagedResult<HotelSearchItemDto>(items, totalCount, request.Page, request.PageSize);
    }
}
