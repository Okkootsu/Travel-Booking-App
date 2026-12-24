using TravelApp.Domain.Common;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;

namespace TravelApp.Domain.Entities;

public class WishlistItem : AggregateRoot
{
    public Guid UserId { get; private set; }
    public WishlistItemType ItemType { get; private set; }
    public Guid? HotelId { get; private set; }
    public Guid? DestinationId { get; private set; }
    public string? Note { get; private set; }

    private WishlistItem() { }

    private WishlistItem(
        Guid userId,
        WishlistItemType itemType,
        Guid? hotelId,
        Guid? destinationId,
        string? note)
    {
        if (userId == Guid.Empty)
            throw new DomainException("UserId is required.");

        if (itemType == WishlistItemType.Hotel)
        {
            if (!hotelId.HasValue || hotelId.Value == Guid.Empty || destinationId.HasValue)
                throw new DomainException("Hotel wishlist item must reference only a valid HotelId.");
        }
        else if (itemType == WishlistItemType.Destination)
        {
            if (!destinationId.HasValue || destinationId.Value == Guid.Empty || hotelId.HasValue)
                throw new DomainException("Destination wishlist item must reference only a valid DestinationId.");
        }
        else
        {
            throw new DomainException("Invalid wishlist item type.");
        }

        UserId = userId;
        ItemType = itemType;
        HotelId = hotelId;
        DestinationId = destinationId;
        UpdateNote(note);
    }

    public static WishlistItem ForHotel(Guid userId, Guid hotelId, string? note = null) =>
        new(userId, WishlistItemType.Hotel, hotelId, null, note);

    public static WishlistItem ForDestination(Guid userId, Guid destinationId, string? note = null) =>
        new(userId, WishlistItemType.Destination, null, destinationId, note);

    public void UpdateNote(string? note)
    {
        var normalized = string.IsNullOrWhiteSpace(note) ? null : note.Trim();
        if (normalized is { Length: > 300 })
            throw new DomainException("Wishlist note cannot exceed 300 characters.");

        Note = normalized;
        UpdatedAtUtc = DateTime.UtcNow;
    }
}
