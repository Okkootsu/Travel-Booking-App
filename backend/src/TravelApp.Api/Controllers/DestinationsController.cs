using MediatR;
using Microsoft.AspNetCore.Mvc;
using TravelApp.Application.Features.Destinations.Models;
using TravelApp.Application.Features.Destinations.Queries.GetDestinationBySlug;
using TravelApp.Application.Features.Destinations.Queries.GetDestinations;

namespace TravelApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DestinationsController : ControllerBase
{
    private readonly IMediator _mediator;

    public DestinationsController(IMediator mediator)
    {
        _mediator = mediator;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<DestinationListItemDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Get(
        [FromQuery] string? search = null,
        [FromQuery] bool? featuredOnly = null,
        [FromQuery] int limit = 20,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(
            new GetDestinationsQuery(search, featuredOnly, limit),
            cancellationToken);

        return Ok(result);
    }

    [HttpGet("{slug}")]
    [ProducesResponseType(typeof(DestinationDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetBySlug(
        [FromRoute] string slug,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(new GetDestinationBySlugQuery(slug), cancellationToken);
        return Ok(result);
    }
}
