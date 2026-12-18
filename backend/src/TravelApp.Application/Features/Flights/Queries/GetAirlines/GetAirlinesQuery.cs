using MediatR;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Flights.Models;

namespace TravelApp.Application.Features.Flights.Queries.GetAirlines;

public sealed record GetAirlinesQuery : IRequest<IReadOnlyList<AirlineDto>>;

public class GetAirlinesQueryHandler : IRequestHandler<GetAirlinesQuery, IReadOnlyList<AirlineDto>>
{
    private readonly IFlightCatalogReadRepository _catalogRepository;

    public GetAirlinesQueryHandler(IFlightCatalogReadRepository catalogRepository)
    {
        _catalogRepository = catalogRepository;
    }

    public Task<IReadOnlyList<AirlineDto>> Handle(
        GetAirlinesQuery request,
        CancellationToken cancellationToken) =>
        _catalogRepository.GetActiveAirlinesAsync(cancellationToken);
}
