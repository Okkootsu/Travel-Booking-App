using MediatR;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Admin.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Admin.Hotels;

public sealed record GetAdminHotelsQuery(
    string? Search = null,
    HotelStatus? Status = null,
    Guid? DestinationId = null,
    PropertyType? PropertyType = null,
    int Page = 1,
    int PageSize = 20) : IRequest<PagedResult<AdminHotelListItemDto>>;

public class GetAdminHotelsQueryHandler
    : IRequestHandler<GetAdminHotelsQuery, PagedResult<AdminHotelListItemDto>>
{
    private readonly IAdminReadRepository _adminReadRepository;

    public GetAdminHotelsQueryHandler(IAdminReadRepository adminReadRepository)
    {
        _adminReadRepository = adminReadRepository;
    }

    public Task<PagedResult<AdminHotelListItemDto>> Handle(
        GetAdminHotelsQuery request,
        CancellationToken cancellationToken) =>
        _adminReadRepository.GetHotelsAsync(
            request.Search,
            request.Status,
            request.DestinationId,
            request.PropertyType,
            request.Page,
            request.PageSize,
            cancellationToken);
}

public sealed record GetAdminHotelDetailQuery(Guid HotelId) : IRequest<AdminHotelDetailDto>;

public class GetAdminHotelDetailQueryHandler
    : IRequestHandler<GetAdminHotelDetailQuery, AdminHotelDetailDto>
{
    private readonly IAdminReadRepository _adminReadRepository;

    public GetAdminHotelDetailQueryHandler(IAdminReadRepository adminReadRepository)
    {
        _adminReadRepository = adminReadRepository;
    }

    public async Task<AdminHotelDetailDto> Handle(
        GetAdminHotelDetailQuery request,
        CancellationToken cancellationToken) =>
        await _adminReadRepository.GetHotelDetailAsync(request.HotelId, cancellationToken)
        ?? throw new NotFoundException("Hotel", request.HotelId);
}

public sealed record GetAdminAmenitiesQuery : IRequest<IReadOnlyList<AdminAmenityDto>>;

public class GetAdminAmenitiesQueryHandler
    : IRequestHandler<GetAdminAmenitiesQuery, IReadOnlyList<AdminAmenityDto>>
{
    private readonly IAdminReadRepository _adminReadRepository;

    public GetAdminAmenitiesQueryHandler(IAdminReadRepository adminReadRepository)
    {
        _adminReadRepository = adminReadRepository;
    }

    public Task<IReadOnlyList<AdminAmenityDto>> Handle(
        GetAdminAmenitiesQuery request,
        CancellationToken cancellationToken) =>
        _adminReadRepository.GetAmenitiesAsync(cancellationToken);
}
