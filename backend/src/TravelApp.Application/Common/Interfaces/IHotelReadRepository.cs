using TravelApp.Application.Features.Destinations.Models;
using TravelApp.Application.Features.Hotels.Models;

namespace TravelApp.Application.Common.Interfaces;

public interface IHotelReadRepository
{
    Task<IReadOnlyList<HotelCatalogCandidate>> SearchCatalogCandidatesAsync(
        HotelCatalogFilter filter,
        CancellationToken cancellationToken = default);

    Task<HotelDetailsDto?> GetHotelDetailsByIdOrSlugAsync(
        string idOrSlug,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<DestinationListItemDto>> GetDestinationsAsync(
        string? search,
        bool? featuredOnly,
        int limit,
        CancellationToken cancellationToken = default);

    Task<DestinationDetailDto?> GetDestinationBySlugAsync(
        string slug,
        CancellationToken cancellationToken = default);
}
