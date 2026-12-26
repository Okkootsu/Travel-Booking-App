using TravelApp.Domain.Entities;

namespace TravelApp.Application.Common.Interfaces;

public interface IAdminCatalogRepository
{
    Task<Hotel?> GetHotelForUpdateAsync(Guid hotelId, CancellationToken ct = default);
    Task<bool> HotelSlugExistsAsync(string slug, Guid? excludeHotelId = null, CancellationToken ct = default);
    Task AddHotelAsync(Hotel hotel, CancellationToken ct = default);
    Task ClearPrimaryHotelImagesInDbAsync(Guid hotelId, CancellationToken ct = default);

    Task<Destination?> GetDestinationForUpdateAsync(Guid destinationId, CancellationToken ct = default);
    Task<bool> DestinationExistsAsync(Guid destinationId, CancellationToken ct = default);
    Task<bool> DestinationSlugExistsAsync(string slug, Guid? excludeDestinationId = null, CancellationToken ct = default);
    Task AddDestinationAsync(Destination destination, CancellationToken ct = default);

    Task<IReadOnlyList<Guid>> GetExistingAmenityIdsAsync(IEnumerable<Guid> amenityIds, CancellationToken ct = default);

    Task<Airline?> GetAirlineForUpdateAsync(Guid airlineId, CancellationToken ct = default);
    Task<bool> AirlineIataExistsAsync(string iataCode, Guid? excludeAirlineId = null, CancellationToken ct = default);
    Task AddAirlineAsync(Airline airline, CancellationToken ct = default);

    Task<Airport?> GetAirportForUpdateAsync(Guid airportId, CancellationToken ct = default);
    Task<bool> AirportIataExistsAsync(string iataCode, Guid? excludeAirportId = null, CancellationToken ct = default);
    Task<bool> CityExistsAsync(Guid cityId, CancellationToken ct = default);
    Task AddAirportAsync(Airport airport, CancellationToken ct = default);
}
