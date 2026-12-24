using MediatR;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Flights.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Flights.Queries.SearchFlights;

public class SearchFlightsQueryHandler : IRequestHandler<SearchFlightsQuery, PagedResult<FlightOfferDto>>
{
    private readonly IFlightOfferProvider _flightOfferProvider;

    public SearchFlightsQueryHandler(IFlightOfferProvider flightOfferProvider)
    {
        _flightOfferProvider = flightOfferProvider;
    }

    public async Task<PagedResult<FlightOfferDto>> Handle(
        SearchFlightsQuery request,
        CancellationToken cancellationToken)
    {
        var criteria = new FlightSearchCriteria(
            request.TripType,
            request.OriginType,
            request.OriginCode.Trim().ToUpperInvariant(),
            request.DestinationType,
            request.DestinationCode.Trim().ToUpperInvariant(),
            request.DepartureDate,
            request.ReturnDate,
            request.Adults,
            request.Children,
            request.Infants,
            request.CabinClass);

        var offers = await _flightOfferProvider.SearchOffersAsync(criteria, cancellationToken);
        if (offers.Count == 0)
            return PagedResult<FlightOfferDto>.Empty(request.Page, request.PageSize);

        IEnumerable<FlightOfferDto> filtered = offers;

        if (request.AirlineCodes is { Length: > 0 })
        {
            var airlineSet = request.AirlineCodes
                .Where(c => !string.IsNullOrWhiteSpace(c))
                .Select(c => c.Trim().ToUpperInvariant())
                .ToHashSet(StringComparer.OrdinalIgnoreCase);

            if (airlineSet.Count > 0)
            {
                filtered = filtered.Where(o => o.Itineraries.Any(i =>
                    i.Segments.Any(s => airlineSet.Contains(s.MarketingAirlineCode))));
            }
        }

        if (request.MinPrice.HasValue)
            filtered = filtered.Where(o => o.TotalPrice.Amount >= request.MinPrice.Value);

        if (request.MaxPrice.HasValue)
            filtered = filtered.Where(o => o.TotalPrice.Amount <= request.MaxPrice.Value);

        if (request.MaxStops.HasValue)
            filtered = filtered.Where(o => o.Itineraries.All(i => i.StopsCount <= request.MaxStops.Value));

        if (request.DepartureHourFrom.HasValue)
            filtered = filtered.Where(o => o.Itineraries[0].Segments[0].DepartureAtUtc.Hour >= request.DepartureHourFrom.Value);

        if (request.DepartureHourTo.HasValue)
            filtered = filtered.Where(o => o.Itineraries[0].Segments[0].DepartureAtUtc.Hour <= request.DepartureHourTo.Value);

        if (request.ArrivalHourFrom.HasValue)
            filtered = filtered.Where(o => o.Itineraries[0].Segments[^1].ArrivalAtUtc.Hour >= request.ArrivalHourFrom.Value);

        if (request.ArrivalHourTo.HasValue)
            filtered = filtered.Where(o => o.Itineraries[0].Segments[^1].ArrivalAtUtc.Hour <= request.ArrivalHourTo.Value);

        if (request.MaxDurationMinutes.HasValue)
            filtered = filtered.Where(o => o.Itineraries.Max(i => i.TotalDurationMinutes) <= request.MaxDurationMinutes.Value);

        if (request.CheckedBaggageOnly)
        {
            filtered = filtered.Where(o =>
                o.BaggageAllowances.Any(b => b.Type == BaggageType.Checked && b.Quantity > 0));
        }

        var sorted = ApplySorting(filtered, request.SortBy).ToList();
        if (sorted.Count == 0)
            return PagedResult<FlightOfferDto>.Empty(request.Page, request.PageSize);

        var items = sorted
            .Skip((request.Page - 1) * request.PageSize)
            .Take(request.PageSize)
            .ToList();

        return new PagedResult<FlightOfferDto>(items, sorted.Count, request.Page, request.PageSize);
    }

    private static IEnumerable<FlightOfferDto> ApplySorting(IEnumerable<FlightOfferDto> offers, FlightSortBy sortBy) =>
        sortBy switch
        {
            FlightSortBy.PriceDesc => offers
                .OrderByDescending(o => o.TotalPrice.Amount)
                .ThenBy(o => o.Itineraries.Sum(i => i.TotalDurationMinutes)),
            FlightSortBy.DurationAsc => offers
                .OrderBy(o => o.Itineraries.Sum(i => i.TotalDurationMinutes))
                .ThenBy(o => o.TotalPrice.Amount),
            FlightSortBy.DepartureAsc => offers
                .OrderBy(o => o.Itineraries[0].Segments[0].DepartureAtUtc)
                .ThenBy(o => o.TotalPrice.Amount),
            FlightSortBy.ArrivalAsc => offers
                .OrderBy(o => o.Itineraries[0].Segments[^1].ArrivalAtUtc)
                .ThenBy(o => o.TotalPrice.Amount),
            _ => offers
                .OrderBy(o => o.TotalPrice.Amount)
                .ThenBy(o => o.Itineraries.Sum(i => i.TotalDurationMinutes))
        };
}
