using MediatR;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Flights.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Flights.Queries.SearchFlights;

public sealed record SearchFlightsQuery(
    TripType TripType,
    FlightLocationType OriginType,
    string OriginCode,
    FlightLocationType DestinationType,
    string DestinationCode,
    DateOnly DepartureDate,
    DateOnly? ReturnDate,
    int Adults = 1,
    int Children = 0,
    int Infants = 0,
    CabinClass CabinClass = CabinClass.Economy,
    string[]? AirlineCodes = null,
    decimal? MinPrice = null,
    decimal? MaxPrice = null,
    int? MaxStops = null,
    int? DepartureHourFrom = null,
    int? DepartureHourTo = null,
    int? ArrivalHourFrom = null,
    int? ArrivalHourTo = null,
    int? MaxDurationMinutes = null,
    bool CheckedBaggageOnly = false,
    FlightSortBy SortBy = FlightSortBy.PriceAsc,
    int Page = 1,
    int PageSize = 15) : IRequest<PagedResult<FlightOfferDto>>;
