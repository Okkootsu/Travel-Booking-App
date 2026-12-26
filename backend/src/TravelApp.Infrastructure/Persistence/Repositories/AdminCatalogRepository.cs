using Microsoft.EntityFrameworkCore;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Domain.Entities;

namespace TravelApp.Infrastructure.Persistence.Repositories;

public class AdminCatalogRepository : IAdminCatalogRepository
{
    private readonly ApplicationDbContext _dbContext;

    public AdminCatalogRepository(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public Task<Hotel?> GetHotelForUpdateAsync(Guid hotelId, CancellationToken ct = default) =>
        _dbContext.Hotels
            .Include(h => h.RoomTypes)
                .ThenInclude(r => r.RoomTypeAmenities)
            .Include(h => h.Images)
            .Include(h => h.HotelAmenities)
            .FirstOrDefaultAsync(h => h.Id == hotelId, ct);

    public Task<bool> HotelSlugExistsAsync(string slug, Guid? excludeHotelId = null, CancellationToken ct = default)
    {
        var normalized = slug.Trim().ToLowerInvariant();
        return _dbContext.Hotels
            .AsNoTracking()
            .AnyAsync(h => h.Slug == normalized && (!excludeHotelId.HasValue || h.Id != excludeHotelId.Value), ct);
    }

    public async Task AddHotelAsync(Hotel hotel, CancellationToken ct = default)
    {
        await _dbContext.Hotels.AddAsync(hotel, ct);
    }

    public Task ClearPrimaryHotelImagesInDbAsync(Guid hotelId, CancellationToken ct = default) =>
        _dbContext.HotelImages
            .Where(i => i.HotelId == hotelId && i.IsPrimary)
            .ExecuteUpdateAsync(s => s.SetProperty(i => i.IsPrimary, false), ct);

    public Task<Destination?> GetDestinationForUpdateAsync(Guid destinationId, CancellationToken ct = default) =>
        _dbContext.Destinations.FirstOrDefaultAsync(d => d.Id == destinationId, ct);

    public Task<bool> DestinationExistsAsync(Guid destinationId, CancellationToken ct = default) =>
        _dbContext.Destinations.AsNoTracking().AnyAsync(d => d.Id == destinationId, ct);

    public Task<bool> DestinationSlugExistsAsync(string slug, Guid? excludeDestinationId = null, CancellationToken ct = default)
    {
        var normalized = slug.Trim().ToLowerInvariant();
        return _dbContext.Destinations
            .AsNoTracking()
            .AnyAsync(d => d.Slug == normalized && (!excludeDestinationId.HasValue || d.Id != excludeDestinationId.Value), ct);
    }

    public async Task AddDestinationAsync(Destination destination, CancellationToken ct = default)
    {
        await _dbContext.Destinations.AddAsync(destination, ct);
    }

    public async Task<IReadOnlyList<Guid>> GetExistingAmenityIdsAsync(
        IEnumerable<Guid> amenityIds,
        CancellationToken ct = default)
    {
        var distinctIds = amenityIds.Where(id => id != Guid.Empty).Distinct().ToList();
        if (distinctIds.Count == 0)
            return Array.Empty<Guid>();

        return await _dbContext.Amenities
            .AsNoTracking()
            .Where(a => distinctIds.Contains(a.Id))
            .Select(a => a.Id)
            .ToListAsync(ct);
    }

    public Task<Airline?> GetAirlineForUpdateAsync(Guid airlineId, CancellationToken ct = default) =>
        _dbContext.Airlines.FirstOrDefaultAsync(a => a.Id == airlineId, ct);

    public Task<bool> AirlineIataExistsAsync(string iataCode, Guid? excludeAirlineId = null, CancellationToken ct = default)
    {
        var normalized = iataCode.Trim().ToUpperInvariant();
        return _dbContext.Airlines
            .AsNoTracking()
            .AnyAsync(a => a.IataCode == normalized && (!excludeAirlineId.HasValue || a.Id != excludeAirlineId.Value), ct);
    }

    public async Task AddAirlineAsync(Airline airline, CancellationToken ct = default)
    {
        await _dbContext.Airlines.AddAsync(airline, ct);
    }

    public Task<Airport?> GetAirportForUpdateAsync(Guid airportId, CancellationToken ct = default) =>
        _dbContext.Airports.FirstOrDefaultAsync(a => a.Id == airportId, ct);

    public Task<bool> AirportIataExistsAsync(string iataCode, Guid? excludeAirportId = null, CancellationToken ct = default)
    {
        var normalized = iataCode.Trim().ToUpperInvariant();
        return _dbContext.Airports
            .AsNoTracking()
            .AnyAsync(a => a.IataCode == normalized && (!excludeAirportId.HasValue || a.Id != excludeAirportId.Value), ct);
    }

    public Task<bool> CityExistsAsync(Guid cityId, CancellationToken ct = default) =>
        _dbContext.Cities.AsNoTracking().AnyAsync(c => c.Id == cityId, ct);

    public async Task AddAirportAsync(Airport airport, CancellationToken ct = default)
    {
        await _dbContext.Airports.AddAsync(airport, ct);
    }
}
