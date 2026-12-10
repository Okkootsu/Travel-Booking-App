using MediatR;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Destinations.Models;

namespace TravelApp.Application.Features.Destinations.Queries.GetDestinationBySlug;

public class GetDestinationBySlugQueryHandler : IRequestHandler<GetDestinationBySlugQuery, DestinationDetailDto>
{
    private readonly IHotelReadRepository _hotelReadRepository;

    public GetDestinationBySlugQueryHandler(IHotelReadRepository hotelReadRepository)
    {
        _hotelReadRepository = hotelReadRepository;
    }

    public async Task<DestinationDetailDto> Handle(
        GetDestinationBySlugQuery request,
        CancellationToken cancellationToken)
    {
        var destination = await _hotelReadRepository.GetDestinationBySlugAsync(request.Slug, cancellationToken);
        if (destination is null)
            throw new NotFoundException("Destination", request.Slug);

        return destination;
    }
}
