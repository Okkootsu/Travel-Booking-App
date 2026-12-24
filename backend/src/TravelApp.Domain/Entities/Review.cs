using TravelApp.Domain.Common;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;

namespace TravelApp.Domain.Entities;

public class Review : AggregateRoot
{
    public Guid HotelId { get; private set; }
    public Guid BookingId { get; private set; }
    public Guid UserId { get; private set; }
    public int Rating { get; private set; }
    public string Title { get; private set; } = null!;
    public string Comment { get; private set; } = null!;
    public ReviewStatus Status { get; private set; } = ReviewStatus.Published;
    public string? ModerationNote { get; private set; }

    private Review() { }

    public Review(
        Guid hotelId,
        Guid bookingId,
        Guid userId,
        int rating,
        string title,
        string comment)
    {
        if (hotelId == Guid.Empty)
            throw new DomainException("HotelId is required.");

        if (bookingId == Guid.Empty)
            throw new DomainException("BookingId is required.");

        if (userId == Guid.Empty)
            throw new DomainException("UserId is required.");

        HotelId = hotelId;
        BookingId = bookingId;
        UserId = userId;
        Status = ReviewStatus.Published;
        Update(rating, title, comment);
    }

    public void Update(int rating, string title, string comment)
    {
        if (rating is < 1 or > 5)
            throw new DomainException("Rating must be between 1 and 5.");

        if (string.IsNullOrWhiteSpace(title))
            throw new DomainException("Review title is required.");

        if (string.IsNullOrWhiteSpace(comment))
            throw new DomainException("Review comment is required.");

        var normalizedTitle = title.Trim();
        var normalizedComment = comment.Trim();

        if (normalizedTitle.Length > 120)
            throw new DomainException("Review title cannot exceed 120 characters.");

        if (normalizedComment.Length > 2000)
            throw new DomainException("Review comment cannot exceed 2000 characters.");

        Rating = rating;
        Title = normalizedTitle;
        Comment = normalizedComment;
        UpdatedAtUtc = DateTime.UtcNow;
    }

    public void Moderate(ReviewStatus status, string? moderationNote = null)
    {
        if (!Enum.IsDefined(status))
            throw new DomainException("Invalid review status.");

        var normalizedNote = string.IsNullOrWhiteSpace(moderationNote) ? null : moderationNote.Trim();
        if (normalizedNote is { Length: > 500 })
            throw new DomainException("Moderation note cannot exceed 500 characters.");

        Status = status;
        ModerationNote = normalizedNote;
        UpdatedAtUtc = DateTime.UtcNow;
    }
}
