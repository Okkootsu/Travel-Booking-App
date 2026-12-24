namespace TravelApp.Application.Features.Users.Models;

public sealed record UserProfileDto(
    Guid Id,
    string Email,
    string Role,
    string? FirstName,
    string? LastName,
    string? PhoneNumber,
    DateOnly? DateOfBirth,
    string PreferredCurrency,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc);
