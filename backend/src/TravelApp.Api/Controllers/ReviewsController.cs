using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelApp.Application.Features.Reviews.Commands.CreateReview;
using TravelApp.Application.Features.Reviews.Commands.UpdateReview;
using TravelApp.Application.Features.Reviews.Models;
using TravelApp.Application.Features.Reviews.Queries.GetHotelReviews;
using TravelApp.Application.Features.Reviews.Queries.GetMyReviews;
using TravelApp.Domain.Enums;

namespace TravelApp.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ReviewsController : ControllerBase
{
    private readonly IMediator _mediator;

    public ReviewsController(IMediator mediator)
    {
        _mediator = mediator;
    }

    [HttpGet("hotel/{hotelId:guid}")]
    [ProducesResponseType(typeof(HotelReviewsSummaryDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetHotelReviews(
        [FromRoute] Guid hotelId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(new GetHotelReviewsQuery(hotelId, page, pageSize), cancellationToken);
        return Ok(result);
    }

    [HttpGet("my")]
    [Authorize]
    [ProducesResponseType(typeof(IReadOnlyList<MyReviewDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMyReviews(CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new GetMyReviewsQuery(), cancellationToken);
        return Ok(result);
    }

    [HttpPost]
    [Authorize]
    [ProducesResponseType(typeof(MyReviewDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create(
        [FromBody] CreateReviewCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return CreatedAtAction(nameof(GetHotelReviews), new { hotelId = result.HotelId }, result);
    }

    [HttpPut("{id:guid}")]
    [Authorize]
    [ProducesResponseType(typeof(MyReviewDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Update(
        [FromRoute] Guid id,
        [FromBody] UpdateReviewRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(
            new UpdateReviewCommand(id, request.Rating, request.Title, request.Comment),
            cancellationToken);
        return Ok(result);
    }

    [HttpDelete("{id:guid}")]
    [Authorize]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(
        [FromRoute] Guid id,
        CancellationToken cancellationToken)
    {
        await _mediator.Send(new DeleteReviewCommand(id), cancellationToken);
        return NoContent();
    }

    [HttpPatch("{id:guid}/moderate")]
    [Authorize(Roles = "Admin")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Moderate(
        [FromRoute] Guid id,
        [FromBody] ModerateReviewRequest request,
        CancellationToken cancellationToken)
    {
        await _mediator.Send(
            new ModerateReviewCommand(id, request.Status, request.ModerationNote),
            cancellationToken);
        return NoContent();
    }

    public sealed record UpdateReviewRequest(int Rating, string Title, string Comment);

    public sealed record ModerateReviewRequest(ReviewStatus Status, string? ModerationNote);
}
