using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Admin.Flights;
using TravelApp.Application.Features.Admin.Models;

namespace TravelApp.Api.Controllers.Admin;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/flights")]
public class AdminFlightsCatalogController : ControllerBase
{
    private readonly IMediator _mediator;

    public AdminFlightsCatalogController(IMediator mediator)
    {
        _mediator = mediator;
    }

    [HttpGet("cities")]
    [ProducesResponseType(typeof(IReadOnlyList<AdminCityLookupDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetCities(CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new GetAdminCitiesLookupQuery(), cancellationToken);
        return Ok(result);
    }

    [HttpGet("airlines")]
    [ProducesResponseType(typeof(PagedResult<AdminAirlineDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAirlines(
        [FromQuery] string? search = null,
        [FromQuery] bool? isActive = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(
            new GetAdminAirlinesQuery(search, isActive, page, pageSize),
            cancellationToken);
        return Ok(result);
    }

    [HttpPost("airlines")]
    [ProducesResponseType(typeof(AdminAirlineDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateAirline(
        [FromBody] CreateAdminAirlineCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpPut("airlines/{id:guid}")]
    [ProducesResponseType(typeof(AdminAirlineDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateAirline(
        [FromRoute] Guid id,
        [FromBody] UpdateAirlineRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(
            new UpdateAdminAirlineCommand(
                id,
                request.Name,
                request.IataCode,
                request.IcaoCode,
                request.LogoUrl,
                request.IsActive),
            cancellationToken);
        return Ok(result);
    }

    [HttpPatch("airlines/{id:guid}/active")]
    [ProducesResponseType(typeof(AdminAirlineDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> SetAirlineActive(
        [FromRoute] Guid id,
        [FromBody] ToggleActiveRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new SetAdminAirlineActiveCommand(id, request.IsActive), cancellationToken);
        return Ok(result);
    }

    [HttpGet("airports")]
    [ProducesResponseType(typeof(PagedResult<AdminAirportDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAirports(
        [FromQuery] string? search = null,
        [FromQuery] bool? isActive = null,
        [FromQuery] Guid? cityId = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(
            new GetAdminAirportsQuery(search, isActive, cityId, page, pageSize),
            cancellationToken);
        return Ok(result);
    }

    [HttpPost("airports")]
    [ProducesResponseType(typeof(AdminAirportDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateAirport(
        [FromBody] CreateAdminAirportCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpPut("airports/{id:guid}")]
    [ProducesResponseType(typeof(AdminAirportDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateAirport(
        [FromRoute] Guid id,
        [FromBody] UpdateAirportRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(
            new UpdateAdminAirportCommand(
                id,
                request.CityId,
                request.Name,
                request.IataCode,
                request.IcaoCode,
                request.TimeZoneId,
                request.Latitude,
                request.Longitude,
                request.IsActive),
            cancellationToken);
        return Ok(result);
    }

    [HttpPatch("airports/{id:guid}/active")]
    [ProducesResponseType(typeof(AdminAirportDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> SetAirportActive(
        [FromRoute] Guid id,
        [FromBody] ToggleActiveRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new SetAdminAirportActiveCommand(id, request.IsActive), cancellationToken);
        return Ok(result);
    }

    public sealed record UpdateAirlineRequest(
        string Name,
        string IataCode,
        string? IcaoCode,
        string? LogoUrl,
        bool IsActive);

    public sealed record UpdateAirportRequest(
        Guid CityId,
        string Name,
        string IataCode,
        string? IcaoCode,
        string TimeZoneId,
        double Latitude,
        double Longitude,
        bool IsActive);

    public sealed record ToggleActiveRequest(bool IsActive);
}
