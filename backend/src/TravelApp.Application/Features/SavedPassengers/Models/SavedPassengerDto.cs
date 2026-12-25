using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.SavedPassengers.Models;

public sealed record SavedPassengerDto(
    Guid Id,
    PassengerType PassengerType,
    string FirstName,
    string LastName,
    DateOnly DateOfBirth,
    string? Email,
    bool IsDefault,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc);
