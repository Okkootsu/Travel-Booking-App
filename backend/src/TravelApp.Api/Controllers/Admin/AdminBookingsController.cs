using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Admin.Bookings;
using TravelApp.Application.Features.Admin.Models;
using TravelApp.Application.Features.Bookings.Commands.CancelBooking;
using TravelApp.Application.Features.Bookings.Models;
using TravelApp.Application.Features.Bookings.Queries.GetBookingById;
using TravelApp.Domain.Enums;

namespace TravelApp.Api.Controllers.Admin;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/bookings")]
public class AdminBookingsController : ControllerBase
{
    private readonly IMediator _mediator;

    public AdminBookingsController(IMediator mediator)
    {
        _mediator = mediator;
    }

    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<AdminBookingListItemDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetBookings(
        [FromQuery] string? search = null,
        [FromQuery] BookingType? bookingType = null,
        [FromQuery] BookingStatus? status = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(
            new GetAdminBookingsQuery(search, bookingType, status, page, pageSize),
            cancellationToken);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(BookingDetailsDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetBookingById(
        [FromRoute] Guid id,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new GetBookingByIdQuery(id), cancellationToken);
        return Ok(result);
    }

    [HttpPost("{id:guid}/cancel")]
    [ProducesResponseType(typeof(CancelBookingResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CancelBooking(
        [FromRoute] Guid id,
        [FromBody] CancelAdminBookingRequest? request,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(
            new CancelBookingCommand(id, request?.Reason),
            cancellationToken);
        return Ok(result);
    }

    public sealed record CancelAdminBookingRequest(string? Reason);
}
