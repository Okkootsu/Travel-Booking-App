using MediatR;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Bookings.Models;

namespace TravelApp.Application.Features.Bookings.Queries.GetMyBookings;

public class GetMyBookingsQueryHandler : IRequestHandler<GetMyBookingsQuery, IReadOnlyList<BookingListItemDto>>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly IBookingRepository _bookingRepository;

    public GetMyBookingsQueryHandler(
        ICurrentUserService currentUserService,
        IBookingRepository bookingRepository)
    {
        _currentUserService = currentUserService;
        _bookingRepository = bookingRepository;
    }

    public Task<IReadOnlyList<BookingListItemDto>> Handle(
        GetMyBookingsQuery request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required.");

        return _bookingRepository.GetUserBookingsAsync(userId, request.Status, cancellationToken);
    }
}
