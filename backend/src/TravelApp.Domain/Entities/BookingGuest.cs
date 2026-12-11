using TravelApp.Domain.Common;
using TravelApp.Domain.Exceptions;

namespace TravelApp.Domain.Entities;

public class BookingGuest : BaseEntity
{
    public Guid BookingId { get; private set; }
    public string FirstName { get; private set; } = null!;
    public string LastName { get; private set; } = null!;
    public string? Email { get; private set; }
    public bool IsPrimaryGuest { get; private set; }

    private BookingGuest() { }

    internal BookingGuest(
        Guid bookingId,
        string firstName,
        string lastName,
        string? email,
        bool isPrimaryGuest)
    {
        if (bookingId == Guid.Empty)
            throw new DomainException("BookingId is required.");

        if (string.IsNullOrWhiteSpace(firstName))
            throw new DomainException("Guest first name is required.");

        if (string.IsNullOrWhiteSpace(lastName))
            throw new DomainException("Guest last name is required.");

        BookingId = bookingId;
        FirstName = firstName.Trim();
        LastName = lastName.Trim();
        Email = string.IsNullOrWhiteSpace(email) ? null : email.Trim();
        IsPrimaryGuest = isPrimaryGuest;
    }

    internal void SetPrimary(bool isPrimary)
    {
        IsPrimaryGuest = isPrimary;
        UpdatedAtUtc = DateTime.UtcNow;
    }
}
