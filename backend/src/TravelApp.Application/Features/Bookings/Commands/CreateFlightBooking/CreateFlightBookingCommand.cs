using MediatR;
using TravelApp.Application.Features.Bookings.Models;
using TravelApp.Application.Features.Flights.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Bookings.Commands.CreateFlightBooking;

public sealed record CreateFlightBookingCommand(
    string OfferId,
    TripType TripType,
    FlightLocationType OriginType,
    string OriginCode,
    FlightLocationType DestinationType,
    string DestinationCode,
    DateOnly DepartureDate,
    DateOnly? ReturnDate,
    CabinClass CabinClass,
    decimal? ExpectedTotalAmount,
    string? ExpectedCurrency,
    string ContactEmail,
    string ContactPhone,
    string? SpecialRequests,
    IReadOnlyList<BookingPassengerInputDto> Passengers) : IRequest<BookingDetailsDto>;
