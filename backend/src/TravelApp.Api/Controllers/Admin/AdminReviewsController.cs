using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Admin.Models;
using TravelApp.Application.Features.Admin.Reviews;
using TravelApp.Application.Features.Reviews.Commands.UpdateReview;
using TravelApp.Domain.Enums;

namespace TravelApp.Api.Controllers.Admin;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/reviews")]
public class AdminReviewsController : ControllerBase
{
    private readonly IMediator _mediator;

    public AdminReviewsController(IMediator mediator)
    {
        _mediator = mediator;
    }

    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<AdminReviewListItemDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetReviews(
        [FromQuery] string? search = null,
        [FromQuery] ReviewStatus? status = null,
        [FromQuery] int? rating = null,
        [FromQuery] Guid? hotelId = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(
            new GetAdminReviewsQuery(search, status, rating, hotelId, page, pageSize),
            cancellationToken);
        return Ok(result);
    }

    [HttpPatch("{id:guid}/moderate")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Moderate(
        [FromRoute] Guid id,
        [FromBody] ModerateAdminReviewRequest request,
        CancellationToken cancellationToken)
    {
        await _mediator.Send(
            new ModerateReviewCommand(id, request.Status, request.ModerationNote),
            cancellationToken);
        return NoContent();
    }

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(
        [FromRoute] Guid id,
        CancellationToken cancellationToken)
    {
        await _mediator.Send(new DeleteReviewCommand(id), cancellationToken);
        return NoContent();
    }

    public sealed record ModerateAdminReviewRequest(ReviewStatus Status, string? ModerationNote);
}
