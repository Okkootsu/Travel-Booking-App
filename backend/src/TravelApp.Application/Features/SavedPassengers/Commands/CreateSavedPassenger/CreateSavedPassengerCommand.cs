using FluentValidation;
using MediatR;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.SavedPassengers.Models;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.SavedPassengers.Commands.CreateSavedPassenger;

public sealed record CreateSavedPassengerCommand(
    PassengerType PassengerType,
    string FirstName,
    string LastName,
    DateOnly DateOfBirth,
    string? Email,
    bool IsDefault) : IRequest<SavedPassengerDto>;

public class CreateSavedPassengerCommandValidator : AbstractValidator<CreateSavedPassengerCommand>
{
    public CreateSavedPassengerCommandValidator()
    {
        RuleFor(x => x.PassengerType).IsInEnum();
        RuleFor(x => x.FirstName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.LastName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Email)
            .EmailAddress()
            .MaximumLength(150)
            .When(x => !string.IsNullOrWhiteSpace(x.Email));
        RuleFor(x => x.DateOfBirth)
            .Must(d => d >= new DateOnly(1900, 1, 1) && d <= DateOnly.FromDateTime(DateTime.UtcNow))
            .WithMessage("Date of birth is invalid.");

        RuleFor(x => x)
            .Must(x => MatchesAgeGroup(x.PassengerType, x.DateOfBirth))
            .WithMessage("Date of birth must match the selected traveler type (Adult 12+, Child 2-11, Infant under 2).");
    }

    private static bool MatchesAgeGroup(PassengerType passengerType, DateOnly dob)
    {
        var todayUtc = DateOnly.FromDateTime(DateTime.UtcNow);
        if (dob > todayUtc || dob < new DateOnly(1900, 1, 1))
            return false;

        var age = todayUtc.Year - dob.Year;
        if (dob > todayUtc.AddYears(-age))
            age--;

        return passengerType switch
        {
            PassengerType.Adult => age >= 12,
            PassengerType.Child => age is >= 2 and <= 11,
            PassengerType.Infant => age is >= 0 and < 2,
            _ => false
        };
    }
}

public class CreateSavedPassengerCommandHandler : IRequestHandler<CreateSavedPassengerCommand, SavedPassengerDto>
{
    public const int MaxSavedPassengersPerUser = 15;

    private readonly ICurrentUserService _currentUserService;
    private readonly ISavedPassengerRepository _repository;
    private readonly IUnitOfWork _unitOfWork;

    public CreateSavedPassengerCommandHandler(
        ICurrentUserService currentUserService,
        ISavedPassengerRepository repository,
        IUnitOfWork unitOfWork)
    {
        _currentUserService = currentUserService;
        _repository = repository;
        _unitOfWork = unitOfWork;
    }

    public async Task<SavedPassengerDto> Handle(
        CreateSavedPassengerCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required.");

        return await _unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            var existingCount = await _repository.CountByUserIdAsync(userId, ct);
            if (existingCount >= MaxSavedPassengersPerUser)
                throw new InvalidOperationException($"You can save up to {MaxSavedPassengersPerUser} travelers.");

            var isDefault = request.IsDefault || existingCount == 0;
            if (isDefault && existingCount > 0)
            {
                var existing = await _repository.GetByUserIdAsync(userId, ct);
                foreach (var item in existing.Where(p => p.IsDefault))
                    item.SetDefault(false);
            }

            var passenger = new SavedPassenger(
                userId,
                request.PassengerType,
                request.FirstName,
                request.LastName,
                request.DateOfBirth,
                request.Email,
                isDefault);

            await _repository.AddAsync(passenger, ct);
            await _unitOfWork.SaveChangesAsync(ct);

            return new SavedPassengerDto(
                passenger.Id,
                passenger.PassengerType,
                passenger.FirstName,
                passenger.LastName,
                passenger.DateOfBirth,
                passenger.Email,
                passenger.IsDefault,
                passenger.CreatedAtUtc,
                passenger.UpdatedAtUtc);
        }, cancellationToken);
    }
}
