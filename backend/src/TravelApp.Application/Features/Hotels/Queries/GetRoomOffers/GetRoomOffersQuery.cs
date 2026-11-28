using MediatR;
using TravelApp.Application.Features.Hotels.Models;

namespace TravelApp.Application.Features.Hotels.Queries.GetRoomOffers;

public sealed record GetRoomOffersQuery(
    Guid HotelId,
    DateOnly CheckIn,
    DateOnly CheckOut,
    int Adults = 2,
    int Children = 0,
    int Rooms = 1) : IRequest<IReadOnlyList<RoomOfferDto>>;
