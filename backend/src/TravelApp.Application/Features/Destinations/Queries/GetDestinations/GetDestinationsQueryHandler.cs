using MediatR;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Destinations.Models;

namespace TravelApp.Application.Features.Destinations.Queries.GetDestinations;

public class GetDestinationsQueryHandler : IRequestHandler<GetDestinationsQuery, IReadOnlyList<DestinationListItemDto>>
{
    private readonly IHotelReadRepository _hotelReadRepository;

    public GetDestinationsQueryHandler(IHotelReadRepository hotelReadRepository)
    {
        _hotelReadRepository = hotelReadRepository;
    }

    public Task<IReadOnlyList<DestinationListItemDto>> Handle(
        GetDestinationsQuery request,
        CancellationToken cancellationToken) =>
        _hotelReadRepository.GetDestinationsAsync(
            request.Search,
            request.FeaturedOnly,
            request.Limit,
            cancellationToken);
}
