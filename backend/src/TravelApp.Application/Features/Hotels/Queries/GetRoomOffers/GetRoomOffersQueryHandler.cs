using MediatR;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Application.Features.Hotels.Queries.GetRoomOffers;

public class GetRoomOffersQueryHandler : IRequestHandler<GetRoomOffersQuery, IReadOnlyList<RoomOfferDto>>
{
    private readonly IHotelOfferProvider _hotelOfferProvider;

    public GetRoomOffersQueryHandler(IHotelOfferProvider hotelOfferProvider)
    {
        _hotelOfferProvider = hotelOfferProvider;
    }

    public async Task<IReadOnlyList<RoomOfferDto>> Handle(
        GetRoomOffersQuery request,
        CancellationToken cancellationToken)
    {
        var criteria = new HotelOfferCriteria(
            DateRange.Create(request.CheckIn, request.CheckOut),
            request.Adults,
            request.Children,
            request.Rooms);

        var offers = await _hotelOfferProvider.GetRoomOffersAsync(request.HotelId, criteria, cancellationToken);

        return offers
            .OrderBy(o => o.RoomTypeName)
            .ThenBy(o => o.TotalPrice.Amount)
            .ToList();
    }
}
