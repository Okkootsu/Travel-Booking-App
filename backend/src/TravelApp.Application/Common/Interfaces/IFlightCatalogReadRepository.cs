using TravelApp.Application.Features.Flights.Models;

namespace TravelApp.Application.Common.Interfaces;

public interface IFlightCatalogReadRepository
{
    Task<IReadOnlyList<FlightLocationOptionDto>> SearchLocationsAsync(
        string? search,
        int limit,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<AirportCatalogItemDto>> ResolveAirportsAsync(
        FlightLocationType locationType,
        string code,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<AirlineDto>> GetActiveAirlinesAsync(
        CancellationToken cancellationToken = default);
}
