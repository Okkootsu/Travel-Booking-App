using TravelApp.Domain.Common;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;

namespace TravelApp.Domain.Entities;

public class SavedPassenger : AggregateRoot
{
    public Guid UserId { get; private set; }
    public PassengerType PassengerType { get; private set; }
    public string FirstName { get; private set; } = null!;
    public string LastName { get; private set; } = null!;
    public DateOnly DateOfBirth { get; private set; }
    public string? Email { get; private set; }
    public bool IsDefault { get; private set; }

    private SavedPassenger() { }

    public SavedPassenger(
        Guid userId,
        PassengerType passengerType,
        string firstName,
        string lastName,
        DateOnly dateOfBirth,
        string? email = null,
        bool isDefault = false)
    {
        if (userId == Guid.Empty)
            throw new DomainException("UserId is required.");

        UserId = userId;
        UpdateDetails(passengerType, firstName, lastName, dateOfBirth, email, isDefault);
    }

    public void UpdateDetails(
        PassengerType passengerType,
        string firstName,
        string lastName,
        DateOnly dateOfBirth,
        string? email = null,
        bool isDefault = false)
    {
        if (!Enum.IsDefined(passengerType))
            throw new DomainException("Invalid passenger type.");

        if (string.IsNullOrWhiteSpace(firstName))
            throw new DomainException("First name is required.");

        if (string.IsNullOrWhiteSpace(lastName))
            throw new DomainException("Last name is required.");

        var normalizedFirst = firstName.Trim();
        var normalizedLast = lastName.Trim();
        var normalizedEmail = string.IsNullOrWhiteSpace(email) ? null : email.Trim();

        if (normalizedFirst.Length > 100)
            throw new DomainException("First name cannot exceed 100 characters.");

        if (normalizedLast.Length > 100)
            throw new DomainException("Last name cannot exceed 100 characters.");

        if (normalizedEmail is { Length: > 150 })
            throw new DomainException("Email cannot exceed 150 characters.");

        var todayUtc = DateOnly.FromDateTime(DateTime.UtcNow);
        if (dateOfBirth > todayUtc || dateOfBirth < new DateOnly(1900, 1, 1))
            throw new DomainException("Date of birth is invalid.");

        var age = CalculateAge(dateOfBirth, todayUtc);
        var ageMatches = passengerType switch
        {
            PassengerType.Adult => age >= 12,
            PassengerType.Child => age is >= 2 and <= 11,
            PassengerType.Infant => age is >= 0 and < 2,
            _ => false
        };

        if (!ageMatches)
            throw new DomainException($"Date of birth does not match passenger type '{passengerType}' (Adult 12+, Child 2-11, Infant under 2).");

        PassengerType = passengerType;
        FirstName = normalizedFirst;
        LastName = normalizedLast;
        DateOfBirth = dateOfBirth;
        Email = normalizedEmail;
        IsDefault = isDefault;
        UpdatedAtUtc = DateTime.UtcNow;
    }

    public void SetDefault(bool isDefault)
    {
        IsDefault = isDefault;
        UpdatedAtUtc = DateTime.UtcNow;
    }

    private static int CalculateAge(DateOnly dob, DateOnly asOfDate)
    {
        var age = asOfDate.Year - dob.Year;
        if (dob > asOfDate.AddYears(-age))
            age--;
        return age;
    }
}
