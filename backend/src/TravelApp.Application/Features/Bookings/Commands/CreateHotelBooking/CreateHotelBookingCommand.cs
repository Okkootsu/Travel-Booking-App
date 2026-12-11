using MediatR;
using TravelApp.Application.Features.Bookings.Models;

namespace TravelApp.Application.Features.Bookings.Commands.CreateHotelBooking;

public sealed record CreateHotelBookingCommand(
    Guid HotelId,
    Guid RoomTypeId,
    string RatePlanCode,
    string OfferId,
    DateOnly CheckIn,
    DateOnly CheckOut,
    int Adults,
    int Children,
    int Rooms,
    string ContactEmail,
    string ContactPhone,
    string? SpecialRequests,
    IReadOnlyList<BookingGuestInputDto> Guests) : IRequest<BookingDetailsDto>;
