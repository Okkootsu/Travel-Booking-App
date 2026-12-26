using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Admin.Destinations;
using TravelApp.Application.Features.Admin.Models;

namespace TravelApp.Api.Controllers.Admin;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/destinations")]
public class AdminDestinationsController : ControllerBase
{
    private readonly IMediator _mediator;

    public AdminDestinationsController(IMediator mediator)
    {
        _mediator = mediator;
    }

    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<AdminDestinationListItemDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetDestinations(
        [FromQuery] string? search = null,
        [FromQuery] bool? isFeatured = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(
            new GetAdminDestinationsQuery(search, isFeatured, page, pageSize),
            cancellationToken);
        return Ok(result);
    }

    [HttpPost]
    [ProducesResponseType(typeof(AdminDestinationListItemDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateDestination(
        [FromBody] CreateAdminDestinationCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(AdminDestinationListItemDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateDestination(
        [FromRoute] Guid id,
        [FromBody] UpdateAdminDestinationRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(
            new UpdateAdminDestinationCommand(
                id,
                request.Name,
                request.Country,
                request.CountryCode,
                request.Slug,
                request.Latitude,
                request.Longitude,
                request.Description,
                request.ImageUrl,
                request.IsFeatured),
            cancellationToken);
        return Ok(result);
    }

    [HttpPatch("{id:guid}/featured")]
    [ProducesResponseType(typeof(AdminDestinationListItemDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> SetFeatured(
        [FromRoute] Guid id,
        [FromBody] SetFeaturedRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(
            new SetAdminDestinationFeaturedCommand(id, request.IsFeatured),
            cancellationToken);
        return Ok(result);
    }

    public sealed record UpdateAdminDestinationRequest(
        string Name,
        string Country,
        string CountryCode,
        string Slug,
        double Latitude,
        double Longitude,
        string? Description,
        string? ImageUrl,
        bool IsFeatured);

    public sealed record SetFeaturedRequest(bool IsFeatured);
}
