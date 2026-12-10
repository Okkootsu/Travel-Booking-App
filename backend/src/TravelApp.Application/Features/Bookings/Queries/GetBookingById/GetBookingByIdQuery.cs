using MediatR;
using TravelApp.Application.Features.Bookings.Models;

namespace TravelApp.Application.Features.Bookings.Queries.GetBookingById;

public sealed record GetBookingByIdQuery(Guid BookingId) : IRequest<BookingDetailsDto>;
