using MediatR;
using Microsoft.AspNetCore.Mvc;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Application.Features.Hotels.Queries.GetHotelDetails;
using TravelApp.Application.Features.Hotels.Queries.GetRoomOffers;
using TravelApp.Application.Features.Hotels.Queries.SearchHotels;
using TravelApp.Domain.Enums;

namespace TravelApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HotelsController : ControllerBase
{
    private readonly IMediator _mediator;

    public HotelsController(IMediator mediator)
    {
        _mediator = mediator;
    }

    [HttpGet("search")]
    [ProducesResponseType(typeof(PagedResult<HotelSearchItemDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> SearchHotels(
        [FromQuery] SearchHotelsRequest request,
        CancellationToken cancellationToken = default)
    {
        var query = new SearchHotelsQuery(
            request.Destination,
            request.CheckIn,
            request.CheckOut,
            request.Adults,
            request.Children,
            request.Rooms,
            request.MinPrice,
            request.MaxPrice,
            request.StarRatings,
            request.PropertyTypes,
            request.AmenityCodes,
            request.FreeCancellationOnly,
            request.SortBy,
            request.Page,
            request.PageSize);

        var result = await _mediator.Send(query, cancellationToken);
        return Ok(result);
    }

    [HttpGet("{idOrSlug}")]
    [ProducesResponseType(typeof(HotelDetailsDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetHotelDetails(
        [FromRoute] string idOrSlug,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(new GetHotelDetailsQuery(idOrSlug), cancellationToken);
        return Ok(result);
    }

    [HttpGet("{hotelId:guid}/room-offers")]
    [ProducesResponseType(typeof(IReadOnlyList<RoomOfferDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> GetRoomOffers(
        [FromRoute] Guid hotelId,
        [FromQuery] GetRoomOffersRequest request,
        CancellationToken cancellationToken = default)
    {
        var query = new GetRoomOffersQuery(
            hotelId,
            request.CheckIn,
            request.CheckOut,
            request.Adults,
            request.Children,
            request.Rooms);

        var result = await _mediator.Send(query, cancellationToken);
        return Ok(result);
    }

    public sealed class SearchHotelsRequest
    {
        public string? Destination { get; init; }
        public DateOnly CheckIn { get; init; }
        public DateOnly CheckOut { get; init; }
        public int Adults { get; init; } = 2;
        public int Children { get; init; } = 0;
        public int Rooms { get; init; } = 1;
        public decimal? MinPrice { get; init; }
        public decimal? MaxPrice { get; init; }
        public int[]? StarRatings { get; init; }
        public PropertyType[]? PropertyTypes { get; init; }
        public string[]? AmenityCodes { get; init; }
        public bool FreeCancellationOnly { get; init; } = false;
        public HotelSortBy SortBy { get; init; } = HotelSortBy.Recommended;
        public int Page { get; init; } = 1;
        public int PageSize { get; init; } = 12;
    }

    public sealed class GetRoomOffersRequest
    {
        public DateOnly CheckIn { get; init; }
        public DateOnly CheckOut { get; init; }
        public int Adults { get; init; } = 2;
        public int Children { get; init; } = 0;
        public int Rooms { get; init; } = 1;
    }
}
