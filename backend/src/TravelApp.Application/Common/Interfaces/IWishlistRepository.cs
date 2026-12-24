using TravelApp.Application.Features.Wishlist.Models;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Common.Interfaces;

public interface IWishlistRepository
{
    Task<IReadOnlyList<WishlistItemDto>> GetUserWishlistDtosAsync(
        Guid userId,
        WishlistItemType? itemType,
        CancellationToken cancellationToken = default);

    Task<WishlistItem?> GetByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default);

    Task<WishlistItem?> FindByTargetAsync(
        Guid userId,
        WishlistItemType itemType,
        Guid targetId,
        CancellationToken cancellationToken = default);

    Task<bool> HotelExistsAsync(Guid hotelId, CancellationToken cancellationToken = default);

    Task<bool> DestinationExistsAsync(Guid destinationId, CancellationToken cancellationToken = default);

    Task AddAsync(WishlistItem item, CancellationToken cancellationToken = default);

    void Remove(WishlistItem item);
}
