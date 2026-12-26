using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Admin.Hotels;
using TravelApp.Application.Features.Admin.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Api.Controllers.Admin;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/hotels")]
public class AdminHotelsController : ControllerBase
{
    private readonly IMediator _mediator;

    public AdminHotelsController(IMediator mediator)
    {
        _mediator = mediator;
    }

    [HttpGet]
    [ProducesResponseType(typeof(PagedResult<AdminHotelListItemDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetHotels(
        [FromQuery] string? search = null,
        [FromQuery] HotelStatus? status = null,
        [FromQuery] Guid? destinationId = null,
        [FromQuery] PropertyType? propertyType = null,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(
            new GetAdminHotelsQuery(search, status, destinationId, propertyType, page, pageSize),
            cancellationToken);
        return Ok(result);
    }

    [HttpGet("amenities")]
    [ProducesResponseType(typeof(IReadOnlyList<AdminAmenityDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAmenities(CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new GetAdminAmenitiesQuery(), cancellationToken);
        return Ok(result);
    }

    [HttpGet("{id:guid}")]
    [ProducesResponseType(typeof(AdminHotelDetailDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetHotelDetail(
        [FromRoute] Guid id,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new GetAdminHotelDetailQuery(id), cancellationToken);
        return Ok(result);
    }

    [HttpPost]
    [ProducesResponseType(typeof(AdminHotelDetailDto), StatusCodes.Status201Created)]
    public async Task<IActionResult> CreateHotel(
        [FromBody] CreateAdminHotelCommand command,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(command, cancellationToken);
        return CreatedAtAction(nameof(GetHotelDetail), new { id = result.Id }, result);
    }

    [HttpPut("{id:guid}")]
    [ProducesResponseType(typeof(AdminHotelDetailDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateHotel(
        [FromRoute] Guid id,
        [FromBody] UpdateAdminHotelRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(
            new UpdateAdminHotelCommand(
                id,
                request.DestinationId,
                request.Name,
                request.Slug,
                request.Description,
                request.PropertyType,
                request.StarRating,
                request.Country,
                request.City,
                request.District,
                request.Street,
                request.PostalCode,
                request.Latitude,
                request.Longitude,
                request.CheckInTime,
                request.CheckOutTime,
                request.AmenityIds),
            cancellationToken);
        return Ok(result);
    }

    [HttpPatch("{id:guid}/status")]
    [ProducesResponseType(typeof(AdminHotelDetailDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> ChangeStatus(
        [FromRoute] Guid id,
        [FromBody] ChangeHotelStatusRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new ChangeAdminHotelStatusCommand(id, request.Status), cancellationToken);
        return Ok(result);
    }

    [HttpPost("{id:guid}/rooms")]
    [ProducesResponseType(typeof(AdminHotelDetailDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> AddRoomType(
        [FromRoute] Guid id,
        [FromBody] RoomTypeRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(
            new AddAdminRoomTypeCommand(
                id,
                request.Name,
                request.Description,
                request.MaxAdults,
                request.MaxChildren,
                request.MaxTotalGuests,
                request.BedConfiguration,
                request.BaseNightlyPriceUsd,
                request.TotalRoomCount,
                request.SizeSqm,
                request.AmenityIds),
            cancellationToken);
        return Ok(result);
    }

    [HttpPut("{id:guid}/rooms/{roomTypeId:guid}")]
    [ProducesResponseType(typeof(AdminHotelDetailDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> UpdateRoomType(
        [FromRoute] Guid id,
        [FromRoute] Guid roomTypeId,
        [FromBody] RoomTypeRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(
            new UpdateAdminRoomTypeCommand(
                id,
                roomTypeId,
                request.Name,
                request.Description,
                request.MaxAdults,
                request.MaxChildren,
                request.MaxTotalGuests,
                request.BedConfiguration,
                request.BaseNightlyPriceUsd,
                request.TotalRoomCount,
                request.SizeSqm,
                request.AmenityIds),
            cancellationToken);
        return Ok(result);
    }

    [HttpPatch("{id:guid}/rooms/{roomTypeId:guid}/active")]
    [ProducesResponseType(typeof(AdminHotelDetailDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> SetRoomTypeActive(
        [FromRoute] Guid id,
        [FromRoute] Guid roomTypeId,
        [FromBody] ToggleActiveRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(
            new SetAdminRoomTypeActiveCommand(id, roomTypeId, request.IsActive),
            cancellationToken);
        return Ok(result);
    }

    [HttpDelete("{id:guid}/rooms/{roomTypeId:guid}")]
    [ProducesResponseType(typeof(AdminHotelDetailDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> DeleteRoomType(
        [FromRoute] Guid id,
        [FromRoute] Guid roomTypeId,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new DeleteAdminRoomTypeCommand(id, roomTypeId), cancellationToken);
        return Ok(result);
    }

    [HttpPost("{id:guid}/images")]
    [ProducesResponseType(typeof(AdminHotelDetailDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> AddImage(
        [FromRoute] Guid id,
        [FromBody] AddHotelImageRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(
            new AddAdminHotelImageCommand(
                id,
                request.Url,
                request.AltText,
                request.SortOrder,
                request.IsPrimary,
                request.RoomTypeId),
            cancellationToken);
        return Ok(result);
    }

    [HttpPatch("{id:guid}/images/{imageId:guid}/primary")]
    [ProducesResponseType(typeof(AdminHotelDetailDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> SetPrimaryImage(
        [FromRoute] Guid id,
        [FromRoute] Guid imageId,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new SetAdminHotelPrimaryImageCommand(id, imageId), cancellationToken);
        return Ok(result);
    }

    [HttpDelete("{id:guid}/images/{imageId:guid}")]
    [ProducesResponseType(typeof(AdminHotelDetailDto), StatusCodes.Status200OK)]
    public async Task<IActionResult> DeleteImage(
        [FromRoute] Guid id,
        [FromRoute] Guid imageId,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new DeleteAdminHotelImageCommand(id, imageId), cancellationToken);
        return Ok(result);
    }

    public sealed record UpdateAdminHotelRequest(
        Guid DestinationId,
        string Name,
        string Slug,
        string Description,
        PropertyType PropertyType,
        int StarRating,
        string Country,
        string City,
        string? District,
        string Street,
        string? PostalCode,
        double Latitude,
        double Longitude,
        string CheckInTime,
        string CheckOutTime,
        IReadOnlyList<Guid>? AmenityIds);

    public sealed record ChangeHotelStatusRequest(HotelStatus Status);

    public sealed record RoomTypeRequest(
        string Name,
        string Description,
        int MaxAdults,
        int MaxChildren,
        int MaxTotalGuests,
        string BedConfiguration,
        decimal BaseNightlyPriceUsd,
        int TotalRoomCount,
        int? SizeSqm,
        IReadOnlyList<Guid>? AmenityIds);

    public sealed record ToggleActiveRequest(bool IsActive);

    public sealed record AddHotelImageRequest(
        string Url,
        string AltText,
        int SortOrder,
        bool IsPrimary,
        Guid? RoomTypeId);
}
