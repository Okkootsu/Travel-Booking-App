using TravelApp.Domain.Common;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;

namespace TravelApp.Domain.Entities;

public class BookingPassenger : BaseEntity
{
    public Guid FlightBookingDetailId { get; private set; }
    public PassengerType PassengerType { get; private set; }
    public string FirstName { get; private set; } = null!;
    public string LastName { get; private set; } = null!;
    public DateOnly DateOfBirth { get; private set; }
    public string? Email { get; private set; }
    public bool IsPrimaryPassenger { get; private set; }

    private BookingPassenger() { }

    internal BookingPassenger(
        Guid flightBookingDetailId,
        PassengerType passengerType,
        string firstName,
        string lastName,
        DateOnly dateOfBirth,
        string? email,
        bool isPrimaryPassenger)
    {
        if (flightBookingDetailId == Guid.Empty)
            throw new DomainException("FlightBookingDetailId is required.");

        if (!Enum.IsDefined(passengerType))
            throw new DomainException("Invalid passenger type.");

        if (string.IsNullOrWhiteSpace(firstName))
            throw new DomainException("Passenger first name is required.");

        if (string.IsNullOrWhiteSpace(lastName))
            throw new DomainException("Passenger last name is required.");

        var todayUtc = DateOnly.FromDateTime(DateTime.UtcNow);
        if (dateOfBirth > todayUtc || dateOfBirth < new DateOnly(1900, 1, 1))
            throw new DomainException("Passenger date of birth is invalid.");

        FlightBookingDetailId = flightBookingDetailId;
        PassengerType = passengerType;
        FirstName = firstName.Trim();
        LastName = lastName.Trim();
        DateOfBirth = dateOfBirth;
        Email = string.IsNullOrWhiteSpace(email) ? null : email.Trim();
        IsPrimaryPassenger = isPrimaryPassenger;
    }

    internal void SetPrimary(bool isPrimary)
    {
        IsPrimaryPassenger = isPrimary;
        UpdatedAtUtc = DateTime.UtcNow;
    }
}
