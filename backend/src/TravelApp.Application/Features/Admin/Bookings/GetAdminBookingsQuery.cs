using MediatR;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Admin.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Admin.Bookings;

public sealed record GetAdminBookingsQuery(
    string? Search = null,
    BookingType? BookingType = null,
    BookingStatus? Status = null,
    int Page = 1,
    int PageSize = 20) : IRequest<PagedResult<AdminBookingListItemDto>>;

public class GetAdminBookingsQueryHandler
    : IRequestHandler<GetAdminBookingsQuery, PagedResult<AdminBookingListItemDto>>
{
    private readonly IAdminReadRepository _adminReadRepository;

    public GetAdminBookingsQueryHandler(IAdminReadRepository adminReadRepository)
    {
        _adminReadRepository = adminReadRepository;
    }

    public Task<PagedResult<AdminBookingListItemDto>> Handle(
        GetAdminBookingsQuery request,
        CancellationToken cancellationToken) =>
        _adminReadRepository.GetBookingsAsync(
            request.Search,
            request.BookingType,
            request.Status,
            request.Page,
            request.PageSize,
            cancellationToken);
}
