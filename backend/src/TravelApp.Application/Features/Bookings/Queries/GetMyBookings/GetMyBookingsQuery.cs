using MediatR;
using TravelApp.Application.Features.Bookings.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Bookings.Queries.GetMyBookings;

public sealed record GetMyBookingsQuery(BookingStatus? Status = null) : IRequest<IReadOnlyList<BookingListItemDto>>;
