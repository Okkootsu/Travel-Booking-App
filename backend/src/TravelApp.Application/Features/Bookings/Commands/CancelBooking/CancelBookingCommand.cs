using MediatR;
using TravelApp.Application.Features.Bookings.Models;

namespace TravelApp.Application.Features.Bookings.Commands.CancelBooking;

public sealed record CancelBookingCommand(
    Guid BookingId,
    string? Reason = null) : IRequest<CancelBookingResponseDto>;
