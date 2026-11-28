using MediatR;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Hotels.Models;

namespace TravelApp.Application.Features.Hotels.Queries.GetHotelDetails;

public class GetHotelDetailsQueryHandler : IRequestHandler<GetHotelDetailsQuery, HotelDetailsDto>
{
    private readonly IHotelReadRepository _hotelReadRepository;

    public GetHotelDetailsQueryHandler(IHotelReadRepository hotelReadRepository)
    {
        _hotelReadRepository = hotelReadRepository;
    }

    public async Task<HotelDetailsDto> Handle(GetHotelDetailsQuery request, CancellationToken cancellationToken)
    {
        var hotel = await _hotelReadRepository.GetHotelDetailsByIdOrSlugAsync(request.IdOrSlug, cancellationToken);
        if (hotel is null)
            throw new NotFoundException("Hotel", request.IdOrSlug);

        return hotel;
    }
}
