using FluentValidation;
using MediatR;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Flights.Models;

namespace TravelApp.Application.Features.Flights.Queries.SearchFlightLocations;

public sealed record SearchFlightLocationsQuery(string? Search = null, int Limit = 15)
    : IRequest<IReadOnlyList<FlightLocationOptionDto>>;

public class SearchFlightLocationsQueryValidator : AbstractValidator<SearchFlightLocationsQuery>
{
    public SearchFlightLocationsQueryValidator()
    {
        RuleFor(x => x.Limit)
            .InclusiveBetween(1, 50)
            .WithMessage("Limit must be between 1 and 50.");
    }
}

public class SearchFlightLocationsQueryHandler
    : IRequestHandler<SearchFlightLocationsQuery, IReadOnlyList<FlightLocationOptionDto>>
{
    private readonly IFlightCatalogReadRepository _catalogRepository;

    public SearchFlightLocationsQueryHandler(IFlightCatalogReadRepository catalogRepository)
    {
        _catalogRepository = catalogRepository;
    }

    public Task<IReadOnlyList<FlightLocationOptionDto>> Handle(
        SearchFlightLocationsQuery request,
        CancellationToken cancellationToken) =>
        _catalogRepository.SearchLocationsAsync(request.Search, request.Limit, cancellationToken);
}
