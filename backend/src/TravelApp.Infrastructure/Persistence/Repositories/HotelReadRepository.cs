using Microsoft.EntityFrameworkCore;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Destinations.Models;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Infrastructure.Persistence.Repositories;

public class HotelReadRepository : IHotelReadRepository
{
    private readonly ApplicationDbContext _dbContext;

    public HotelReadRepository(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyList<HotelCatalogCandidate>> SearchCatalogCandidatesAsync(
        HotelCatalogFilter filter,
        CancellationToken cancellationToken = default)
    {
        var query = from h in _dbContext.Hotels.AsNoTracking()
                    join d in _dbContext.Destinations.AsNoTracking() on h.DestinationId equals d.Id
                    where h.Status == HotelStatus.Active
                    select new { Hotel = h, Destination = d };

        if (!string.IsNullOrWhiteSpace(filter.Destination))
        {
            var term = filter.Destination.Trim();
            var normalizedSlug = term.ToLowerInvariant();
            var loc = SearchAliasResolver.ResolveLocationMatch(term);

            query = query.Where(x =>
                x.Destination.Slug == normalizedSlug
                || loc.MatchedCities.Contains(x.Destination.Name)
                || loc.MatchedCountries.Contains(x.Destination.Country)
                || EF.Functions.ILike(x.Destination.Name, loc.PrimaryPattern)
                || EF.Functions.ILike(x.Destination.Name, loc.FoldedPattern)
                || EF.Functions.ILike(x.Destination.Country, loc.PrimaryPattern)
                || EF.Functions.ILike(x.Destination.Country, loc.FoldedPattern)
                || EF.Functions.ILike(x.Hotel.Name, loc.PrimaryPattern)
                || EF.Functions.ILike(x.Hotel.Name, loc.FoldedPattern));
        }

        if (filter.StarRatings is { Length: > 0 })
        {
            query = query.Where(x => filter.StarRatings.Contains(x.Hotel.StarRating));
        }

        if (filter.PropertyTypes is { Length: > 0 })
        {
            query = query.Where(x => filter.PropertyTypes.Contains(x.Hotel.PropertyType));
        }

        var requiredTotalGuests = filter.RequiredAdultsPerRoom + filter.RequiredChildrenPerRoom;
        query = query.Where(x => x.Hotel.RoomTypes.Any(r =>
            r.IsActive
            && r.Occupancy.MaxAdults >= filter.RequiredAdultsPerRoom
            && r.Occupancy.MaxChildren >= filter.RequiredChildrenPerRoom
            && r.Occupancy.MaxTotalGuests >= requiredTotalGuests));

        if (filter.AmenityCodes is { Length: > 0 })
        {
            var normalizedTerms = filter.AmenityCodes
                .Where(c => !string.IsNullOrWhiteSpace(c))
                .Select(c => c.Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToArray();

            foreach (var term in normalizedTerms)
            {
                var slug = string.Join(
                    "-",
                    term.ToLowerInvariant().Split([' ', '-', '_'], StringSplitOptions.RemoveEmptyEntries));
                var compact = term.ToLowerInvariant().Replace("-", string.Empty).Replace(" ", string.Empty).Replace("_", string.Empty);
                var namePattern = $"%{term}%";
                var foldedTerm = SearchAliasResolver.FoldDiacritics(term);
                var foldedPattern = $"%{foldedTerm}%";
                var compactPattern = $"%{compact}%";
                var matchedCodes = SearchAliasResolver.ExpandAmenityCodes(term);

                query = query.Where(x =>
                    _dbContext.HotelAmenities.Any(ha =>
                        ha.HotelId == x.Hotel.Id
                        && _dbContext.Amenities.Any(a =>
                            a.Id == ha.AmenityId
                            && (matchedCodes.Contains(a.Code)
                                || a.Code == slug
                                || EF.Functions.ILike(a.Code, namePattern)
                                || EF.Functions.ILike(a.Code, foldedPattern)
                                || EF.Functions.ILike(a.Name, namePattern)
                                || EF.Functions.ILike(a.Name, foldedPattern)
                                || EF.Functions.ILike(a.Code.Replace("-", ""), compactPattern)
                                || EF.Functions.ILike(a.Name.Replace("-", "").Replace(" ", ""), compactPattern))))
                    || x.Hotel.RoomTypes.Any(r =>
                        r.IsActive
                        && _dbContext.RoomTypeAmenities.Any(ra =>
                            ra.RoomTypeId == r.Id
                            && _dbContext.Amenities.Any(a =>
                                a.Id == ra.AmenityId
                                && (matchedCodes.Contains(a.Code)
                                    || a.Code == slug
                                    || EF.Functions.ILike(a.Code, namePattern)
                                    || EF.Functions.ILike(a.Code, foldedPattern)
                                    || EF.Functions.ILike(a.Name, namePattern)
                                    || EF.Functions.ILike(a.Name, foldedPattern)
                                    || EF.Functions.ILike(a.Code.Replace("-", ""), compactPattern)
                                    || EF.Functions.ILike(a.Name.Replace("-", "").Replace(" ", ""), compactPattern))))));
            }
        }

        var rows = await query
            .Select(x => new
            {
                x.Hotel.Id,
                x.Hotel.DestinationId,
                DestinationName = x.Destination.Name,
                DestinationSlug = x.Destination.Slug,
                x.Destination.Country,
                x.Hotel.Name,
                x.Hotel.Slug,
                x.Hotel.PropertyType,
                x.Hotel.StarRating,
                City = x.Hotel.Address.City,
                District = x.Hotel.Address.District,
                HotelLat = x.Hotel.Location.Latitude,
                HotelLon = x.Hotel.Location.Longitude,
                DestLat = x.Destination.Location.Latitude,
                DestLon = x.Destination.Location.Longitude,
                x.Hotel.AverageRating,
                x.Hotel.ReviewCount,
                PrimaryImageUrl = x.Hotel.Images
                    .Where(i => i.IsPrimary)
                    .Select(i => i.Url)
                    .FirstOrDefault(),
                AmenityCodes = (
                    from ha in _dbContext.HotelAmenities
                    join a in _dbContext.Amenities on ha.AmenityId equals a.Id
                    where ha.HotelId == x.Hotel.Id
                    orderby a.Name
                    select a.Code
                ).ToList(),
                RoomAmenityCodes = (
                    from r in x.Hotel.RoomTypes
                    where r.IsActive
                    join ra in _dbContext.RoomTypeAmenities on r.Id equals ra.RoomTypeId
                    join a in _dbContext.Amenities on ra.AmenityId equals a.Id
                    select a.Code
                ).Distinct().ToList()
            })
            .ToListAsync(cancellationToken);

        return rows
            .Select(r => new HotelCatalogCandidate(
                r.Id,
                r.DestinationId,
                r.DestinationName,
                r.DestinationSlug,
                r.Country,
                r.Name,
                r.Slug,
                r.PropertyType,
                r.StarRating,
                r.City,
                r.District,
                r.HotelLat,
                r.HotelLon,
                CalculateDistanceKm(r.HotelLat, r.HotelLon, r.DestLat, r.DestLon),
                r.AverageRating,
                r.ReviewCount,
                r.PrimaryImageUrl,
                r.AmenityCodes
                    .Concat(r.RoomAmenityCodes.OrderBy(c => c, StringComparer.OrdinalIgnoreCase))
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .ToList()))
            .ToList();
    }

    public async Task<HotelDetailsDto?> GetHotelDetailsByIdOrSlugAsync(
        string idOrSlug,
        CancellationToken cancellationToken = default)
    {
        var trimmed = idOrSlug.Trim();
        var isGuid = Guid.TryParse(trimmed, out var hotelId);
        var normalizedSlug = trimmed.ToLowerInvariant();

        var hotelData = await (
            from h in _dbContext.Hotels.AsNoTracking()
            join d in _dbContext.Destinations.AsNoTracking() on h.DestinationId equals d.Id
            where h.Status == HotelStatus.Active
                  && (isGuid ? h.Id == hotelId : h.Slug == normalizedSlug)
            select new
            {
                h.Id,
                h.DestinationId,
                DestinationName = d.Name,
                DestinationSlug = d.Slug,
                h.Name,
                h.Slug,
                h.Description,
                h.PropertyType,
                h.StarRating,
                Country = h.Address.Country,
                City = h.Address.City,
                District = h.Address.District,
                Street = h.Address.Street,
                PostalCode = h.Address.PostalCode,
                Latitude = h.Location.Latitude,
                Longitude = h.Location.Longitude,
                h.CheckInTime,
                h.CheckOutTime,
                h.AverageRating,
                h.ReviewCount
            })
            .FirstOrDefaultAsync(cancellationToken);

        if (hotelData is null)
            return null;

        var images = await _dbContext.HotelImages
            .AsNoTracking()
            .Where(i => i.HotelId == hotelData.Id)
            .OrderByDescending(i => i.IsPrimary)
            .ThenBy(i => i.SortOrder)
            .Select(i => new HotelImageDto(i.Id, i.RoomTypeId, i.Url, i.AltText, i.SortOrder, i.IsPrimary))
            .ToListAsync(cancellationToken);

        var hotelAmenities = await (
            from ha in _dbContext.HotelAmenities.AsNoTracking()
            join a in _dbContext.Amenities.AsNoTracking() on ha.AmenityId equals a.Id
            where ha.HotelId == hotelData.Id
            orderby a.Category, a.Name
            select new AmenityDto(a.Id, a.Code, a.Name, a.Category, a.Scope, a.IconKey))
            .ToListAsync(cancellationToken);

        var rooms = await _dbContext.RoomTypes
            .AsNoTracking()
            .Where(r => r.HotelId == hotelData.Id && r.IsActive)
            .OrderBy(r => r.BaseNightlyPrice.Amount)
            .Select(r => new
            {
                r.Id,
                r.Name,
                r.Description,
                MaxAdults = r.Occupancy.MaxAdults,
                MaxChildren = r.Occupancy.MaxChildren,
                MaxTotalGuests = r.Occupancy.MaxTotalGuests,
                r.SizeSqm,
                r.BedConfiguration,
                PriceAmount = r.BaseNightlyPrice.Amount,
                PriceCurrency = r.BaseNightlyPrice.Currency,
                r.TotalRoomCount
            })
            .ToListAsync(cancellationToken);

        var roomIds = rooms.Select(r => r.Id).ToList();
        var roomAmenityPairs = await (
            from ra in _dbContext.RoomTypeAmenities.AsNoTracking()
            join a in _dbContext.Amenities.AsNoTracking() on ra.AmenityId equals a.Id
            where roomIds.Contains(ra.RoomTypeId)
            orderby a.Category, a.Name
            select new
            {
                ra.RoomTypeId,
                Amenity = new AmenityDto(a.Id, a.Code, a.Name, a.Category, a.Scope, a.IconKey)
            })
            .ToListAsync(cancellationToken);

        var amenitiesByRoomId = roomAmenityPairs
            .GroupBy(x => x.RoomTypeId)
            .ToDictionary(g => g.Key, g => (IReadOnlyList<AmenityDto>)g.Select(x => x.Amenity).ToList());

        var roomDtos = rooms
            .Select(r => new RoomTypeDetailsDto(
                r.Id,
                r.Name,
                r.Description,
                r.MaxAdults,
                r.MaxChildren,
                r.MaxTotalGuests,
                r.SizeSqm,
                r.BedConfiguration,
                new MoneyDto(r.PriceAmount, r.PriceCurrency),
                r.TotalRoomCount,
                amenitiesByRoomId.GetValueOrDefault(r.Id, Array.Empty<AmenityDto>())))
            .ToList();

        return new HotelDetailsDto(
            hotelData.Id,
            hotelData.DestinationId,
            hotelData.DestinationName,
            hotelData.DestinationSlug,
            hotelData.Name,
            hotelData.Slug,
            hotelData.Description,
            hotelData.PropertyType,
            hotelData.StarRating,
            hotelData.Country,
            hotelData.City,
            hotelData.District,
            hotelData.Street,
            hotelData.PostalCode,
            hotelData.Latitude,
            hotelData.Longitude,
            hotelData.CheckInTime,
            hotelData.CheckOutTime,
            hotelData.AverageRating,
            hotelData.ReviewCount,
            images,
            hotelAmenities,
            roomDtos);
    }

    public async Task<IReadOnlyList<DestinationListItemDto>> GetDestinationsAsync(
        string? search,
        bool? featuredOnly,
        int limit,
        CancellationToken cancellationToken = default)
    {
        var query = _dbContext.Destinations.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var loc = SearchAliasResolver.ResolveLocationMatch(search);
            query = query.Where(d =>
                loc.MatchedCities.Contains(d.Name)
                || loc.MatchedCountries.Contains(d.Country)
                || EF.Functions.ILike(d.Name, loc.PrimaryPattern)
                || EF.Functions.ILike(d.Name, loc.FoldedPattern)
                || EF.Functions.ILike(d.Country, loc.PrimaryPattern)
                || EF.Functions.ILike(d.Country, loc.FoldedPattern)
                || EF.Functions.ILike(d.Slug, loc.FoldedPattern));
        }

        if (featuredOnly.HasValue)
        {
            query = query.Where(d => d.IsFeatured == featuredOnly.Value);
        }

        return await query
            .OrderByDescending(d => d.IsFeatured)
            .ThenBy(d => d.Name)
            .Take(limit)
            .Select(d => new DestinationListItemDto(
                d.Id,
                d.Name,
                d.Country,
                d.CountryCode,
                d.Slug,
                d.ImageUrl,
                d.IsFeatured,
                _dbContext.Hotels.Count(h => h.DestinationId == d.Id && h.Status == HotelStatus.Active)))
            .ToListAsync(cancellationToken);
    }

    public async Task<DestinationDetailDto?> GetDestinationBySlugAsync(
        string slug,
        CancellationToken cancellationToken = default)
    {
        var normalizedSlug = slug.Trim().ToLowerInvariant();

        return await _dbContext.Destinations
            .AsNoTracking()
            .Where(d => d.Slug == normalizedSlug)
            .Select(d => new DestinationDetailDto(
                d.Id,
                d.Name,
                d.Country,
                d.CountryCode,
                d.Slug,
                d.Location.Latitude,
                d.Location.Longitude,
                d.Description,
                d.ImageUrl,
                d.IsFeatured,
                _dbContext.Hotels.Count(h => h.DestinationId == d.Id && h.Status == HotelStatus.Active)))
            .FirstOrDefaultAsync(cancellationToken);
    }

    private static double CalculateDistanceKm(double lat1, double lon1, double lat2, double lon2)
    {
        const double EarthRadiusKm = 6371.0;
        var dLat = DegreesToRadians(lat2 - lat1);
        var dLon = DegreesToRadians(lon2 - lon1);

        var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2)
                + Math.Cos(DegreesToRadians(lat1)) * Math.Cos(DegreesToRadians(lat2))
                * Math.Sin(dLon / 2) * Math.Sin(dLon / 2);

        var c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
        return Math.Round(EarthRadiusKm * c, 2, MidpointRounding.AwayFromZero);
    }

    private static double DegreesToRadians(double degrees) => degrees * (Math.PI / 180.0);
}
