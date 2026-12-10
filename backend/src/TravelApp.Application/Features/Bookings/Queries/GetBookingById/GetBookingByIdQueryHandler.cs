using MediatR;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Bookings.Models;

namespace TravelApp.Application.Features.Bookings.Queries.GetBookingById;

public class GetBookingByIdQueryHandler : IRequestHandler<GetBookingByIdQuery, BookingDetailsDto>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly IBookingRepository _bookingRepository;
    private readonly IPaymentRepository _paymentRepository;

    public GetBookingByIdQueryHandler(
        ICurrentUserService currentUserService,
        IBookingRepository bookingRepository,
        IPaymentRepository paymentRepository)
    {
        _currentUserService = currentUserService;
        _bookingRepository = bookingRepository;
        _paymentRepository = paymentRepository;
    }

    public async Task<BookingDetailsDto> Handle(
        GetBookingByIdQuery request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required.");

        var booking = await _bookingRepository.GetByIdWithDetailsAsync(request.BookingId, cancellationToken)
            ?? throw new NotFoundException("Booking", request.BookingId);

        var isAdmin = string.Equals(_currentUserService.Role, "Admin", StringComparison.OrdinalIgnoreCase);
        if (booking.UserId != userId && !isAdmin)
            throw new UnauthorizedAccessException("You are not authorized to view this booking.");

        var latestPayment = await _paymentRepository.GetLatestByBookingIdWithRefundsAsync(booking.Id, cancellationToken);
        return booking.ToDetailsDto(latestPayment);
    }
}
