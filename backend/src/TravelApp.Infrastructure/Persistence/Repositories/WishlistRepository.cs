using Microsoft.EntityFrameworkCore;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Wishlist.Models;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;

namespace TravelApp.Infrastructure.Persistence.Repositories;

public class WishlistRepository : IWishlistRepository
{
    private readonly ApplicationDbContext _dbContext;

    public WishlistRepository(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyList<WishlistItemDto>> GetUserWishlistDtosAsync(
        Guid userId,
        WishlistItemType? itemType,
        CancellationToken cancellationToken = default)
    {
        var query = _dbContext.WishlistItems
            .AsNoTracking()
            .Where(w => w.UserId == userId);

        if (itemType.HasValue)
            query = query.Where(w => w.ItemType == itemType.Value);

        var hotelItems = await (
            from w in query
            where w.ItemType == WishlistItemType.Hotel && w.HotelId != null
            join h in _dbContext.Hotels.AsNoTracking() on w.HotelId equals h.Id
            join d in _dbContext.Destinations.AsNoTracking() on h.DestinationId equals d.Id
            select new WishlistItemDto(
                w.Id,
                w.ItemType,
                h.Id,
                h.Name,
                d.Name + ", " + d.Country,
                h.Slug,
                _dbContext.HotelImages
                    .Where(i => i.HotelId == h.Id)
                    .OrderByDescending(i => i.IsPrimary)
                    .ThenBy(i => i.SortOrder)
                    .Select(i => i.Url)
                    .FirstOrDefault(),
                h.AverageRating,
                h.StarRating,
                w.Note,
                w.CreatedAtUtc))
            .ToListAsync(cancellationToken);

        var destinationItems = await (
            from w in query
            where w.ItemType == WishlistItemType.Destination && w.DestinationId != null
            join d in _dbContext.Destinations.AsNoTracking() on w.DestinationId equals d.Id
            select new WishlistItemDto(
                w.Id,
                w.ItemType,
                d.Id,
                d.Name,
                d.Country,
                d.Slug,
                d.ImageUrl,
                null,
                null,
                w.Note,
                w.CreatedAtUtc))
            .ToListAsync(cancellationToken);

        return hotelItems
            .Concat(destinationItems)
            .OrderByDescending(i => i.CreatedAtUtc)
            .ToList();
    }

    public Task<WishlistItem?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        _dbContext.WishlistItems.FirstOrDefaultAsync(w => w.Id == id, cancellationToken);

    public Task<WishlistItem?> FindByTargetAsync(
        Guid userId,
        WishlistItemType itemType,
        Guid targetId,
        CancellationToken cancellationToken = default)
    {
        return itemType == WishlistItemType.Hotel
            ? _dbContext.WishlistItems.FirstOrDefaultAsync(
                w => w.UserId == userId && w.ItemType == itemType && w.HotelId == targetId,
                cancellationToken)
            : _dbContext.WishlistItems.FirstOrDefaultAsync(
                w => w.UserId == userId && w.ItemType == itemType && w.DestinationId == targetId,
                cancellationToken);
    }

    public Task<bool> HotelExistsAsync(Guid hotelId, CancellationToken cancellationToken = default) =>
        _dbContext.Hotels.AsNoTracking().AnyAsync(h => h.Id == hotelId, cancellationToken);

    public Task<bool> DestinationExistsAsync(Guid destinationId, CancellationToken cancellationToken = default) =>
        _dbContext.Destinations.AsNoTracking().AnyAsync(d => d.Id == destinationId, cancellationToken);

    public async Task AddAsync(WishlistItem item, CancellationToken cancellationToken = default)
    {
        await _dbContext.WishlistItems.AddAsync(item, cancellationToken);
    }

    public void Remove(WishlistItem item)
    {
        _dbContext.WishlistItems.Remove(item);
    }
}
