using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelApp.Application.Features.SavedPassengers.Commands.CreateSavedPassenger;
using TravelApp.Application.Features.SavedPassengers.Commands.DeleteSavedPassenger;
using TravelApp.Application.Features.SavedPassengers.Commands.UpdateSavedPassenger;
using TravelApp.Application.Features.SavedPassengers.Models;
using TravelApp.Application.Features.SavedPassengers.Queries.GetMySavedPassengers;
using TravelApp.Domain.Enums;

namespace TravelApp.Api.Controllers;

[ApiController]
[Route("api/saved-passengers")]
[Authorize]
public class SavedPassengersController : ControllerBase
{
    private readonly IMediator _mediator;

    public SavedPassengersController(IMediator mediator)
    {
        _mediator = mediator;
    }

    [HttpGet]
    [ProducesResponseType(typeof(IReadOnlyList<SavedPassengerDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMine(CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new GetMySavedPassengersQuery(), cancellationToken);
        return Ok(result);
    }

    [HttpPost]
    [ProducesResponseType(typeof(SavedPassengerDto), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create(
        [FromBody] CreateSavedPassengerCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return CreatedAtAction(nameof(GetMine), new { id = result.Id }, result);
    }

    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(SavedPassengerDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ValidationProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Update(
        [FromRoute] Guid id,
        [FromBody] UpdateSavedPassengerRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(
            new UpdateSavedPassengerCommand(
                id,
                request.PassengerType,
                request.FirstName,
                request.LastName,
                request.DateOfBirth,
                request.Email,
                request.IsDefault),
            cancellationToken);
        return Ok(result);
    }

    [HttpDelete("{id:guid}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Delete(
        [FromRoute] Guid id,
        CancellationToken cancellationToken)
    {
        await _mediator.Send(new DeleteSavedPassengerCommand(id), cancellationToken);
        return NoContent();
    }

    public sealed record UpdateSavedPassengerRequest(
        PassengerType PassengerType,
        string FirstName,
        string LastName,
        DateOnly DateOfBirth,
        string? Email,
        bool IsDefault);
}
