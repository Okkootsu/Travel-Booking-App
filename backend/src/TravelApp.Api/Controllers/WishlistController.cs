using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelApp.Application.Features.Wishlist.Commands.AddWishlistItem;
using TravelApp.Application.Features.Wishlist.Commands.RemoveWishlistItem;
using TravelApp.Application.Features.Wishlist.Models;
using TravelApp.Application.Features.Wishlist.Queries.GetMyWishlist;
using TravelApp.Domain.Enums;

namespace TravelApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class WishlistController : ControllerBase
{
    private readonly IMediator _mediator;

    public WishlistController(IMediator mediator)
    {
        _mediator = mediator;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<WishlistItemDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMine(
        [FromQuery] WishlistItemType? itemType = null,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(new GetMyWishlistQuery(itemType), cancellationToken);
        return Ok(result);
    }

    [HttpPost]
    [ProducesResponseType(typeof(WishlistItemDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Add(
        [FromBody] AddWishlistItemCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return Ok(result);
    }

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Remove(
        [FromRoute] Guid id,
        CancellationToken cancellationToken)
    {
        await _mediator.Send(new RemoveWishlistItemCommand(id), cancellationToken);
        return NoContent();
    }

    [HttpDelete("target")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public async Task<IActionResult> RemoveByTarget(
        [FromQuery] WishlistItemType itemType,
        [FromQuery] Guid targetId,
        CancellationToken cancellationToken)
    {
        await _mediator.Send(new RemoveWishlistByTargetCommand(itemType, targetId), cancellationToken);
        return NoContent();
    }
}
