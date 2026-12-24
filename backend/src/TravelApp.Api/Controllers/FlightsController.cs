using MediatR;
using Microsoft.AspNetCore.Mvc;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Flights.Models;
using TravelApp.Application.Features.Flights.Queries.GetAirlines;
using TravelApp.Application.Features.Flights.Queries.SearchFlightLocations;
using TravelApp.Application.Features.Flights.Queries.SearchFlights;
using TravelApp.Application.Features.Flights.Queries.VerifyFlightOffer;
using TravelApp.Domain.Enums;

namespace TravelApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class FlightsController : ControllerBase
{
    private readonly IMediator _mediator;

    public FlightsController(IMediator mediator)
    {
        _mediator = mediator;
    }

    [HttpGet("locations")]
    [ProducesResponseType(typeof(IReadOnlyList<FlightLocationOptionDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> SearchLocations(
        [FromQuery] string? search = null,
        [FromQuery] int limit = 15,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(new SearchFlightLocationsQuery(search, limit), cancellationToken);
        return Ok(result);
    }

    [HttpGet("airlines")]
    [ProducesResponseType(typeof(IReadOnlyList<AirlineDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAirlines(CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(new GetAirlinesQuery(), cancellationToken);
        return Ok(result);
    }

    [HttpGet("search")]
    [ProducesResponseType(typeof(PagedResult<FlightOfferDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> SearchFlights(
        [FromQuery] SearchFlightsRequest request,
        CancellationToken cancellationToken = default)
    {
        var query = new SearchFlightsQuery(
            request.TripType,
            request.OriginType,
            request.OriginCode,
            request.DestinationType,
            request.DestinationCode,
            request.DepartureDate,
            request.ReturnDate,
            request.Adults,
            request.Children,
            request.Infants,
            request.CabinClass,
            request.AirlineCodes,
            request.MinPrice,
            request.MaxPrice,
            request.MaxStops,
            request.DepartureHourFrom,
            request.DepartureHourTo,
            request.ArrivalHourFrom,
            request.ArrivalHourTo,
            request.MaxDurationMinutes,
            request.CheckedBaggageOnly,
            request.SortBy,
            request.Page,
            request.PageSize);

        var result = await _mediator.Send(query, cancellationToken);
        return Ok(result);
    }

    [HttpPost("offers/verify")]
    [ProducesResponseType(typeof(FlightOfferDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> VerifyOffer(
        [FromBody] VerifyFlightOfferQuery query,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(query, cancellationToken);
        return Ok(result);
    }

    public sealed class SearchFlightsRequest
    {
        public TripType TripType { get; init; } = TripType.OneWay;
        public FlightLocationType OriginType { get; init; } = FlightLocationType.City;
        public string OriginCode { get; init; } = string.Empty;
        public FlightLocationType DestinationType { get; init; } = FlightLocationType.City;
        public string DestinationCode { get; init; } = string.Empty;
        public DateOnly DepartureDate { get; init; }
        public DateOnly? ReturnDate { get; init; }
        public int Adults { get; init; } = 1;
        public int Children { get; init; } = 0;
        public int Infants { get; init; } = 0;
        public CabinClass CabinClass { get; init; } = CabinClass.Economy;
        public string[]? AirlineCodes { get; init; }
        public decimal? MinPrice { get; init; }
        public decimal? MaxPrice { get; init; }
        public int? MaxStops { get; init; }
        public int? DepartureHourFrom { get; init; }
        public int? DepartureHourTo { get; init; }
        public int? ArrivalHourFrom { get; init; }
        public int? ArrivalHourTo { get; init; }
        public int? MaxDurationMinutes { get; init; }
        public bool CheckedBaggageOnly { get; init; } = false;
        public FlightSortBy SortBy { get; init; } = FlightSortBy.PriceAsc;
        public int Page { get; init; } = 1;
        public int PageSize { get; init; } = 15;
    }
}
