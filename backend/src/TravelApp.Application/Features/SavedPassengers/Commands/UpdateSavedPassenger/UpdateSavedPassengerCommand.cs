using FluentValidation;
using MediatR;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.SavedPassengers.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.SavedPassengers.Commands.UpdateSavedPassenger;

public sealed record UpdateSavedPassengerCommand(
    Guid Id,
    PassengerType PassengerType,
    string FirstName,
    string LastName,
    DateOnly DateOfBirth,
    string? Email,
    bool IsDefault) : IRequest<SavedPassengerDto>;

public class UpdateSavedPassengerCommandValidator : AbstractValidator<UpdateSavedPassengerCommand>
{
    public UpdateSavedPassengerCommandValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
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

public class UpdateSavedPassengerCommandHandler : IRequestHandler<UpdateSavedPassengerCommand, SavedPassengerDto>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly ISavedPassengerRepository _repository;
    private readonly IUnitOfWork _unitOfWork;

    public UpdateSavedPassengerCommandHandler(
        ICurrentUserService currentUserService,
        ISavedPassengerRepository repository,
        IUnitOfWork unitOfWork)
    {
        _currentUserService = currentUserService;
        _repository = repository;
        _unitOfWork = unitOfWork;
    }

    public async Task<SavedPassengerDto> Handle(
        UpdateSavedPassengerCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required.");

        return await _unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            var passenger = await _repository.GetByIdAsync(request.Id, ct)
                ?? throw new NotFoundException("SavedPassenger", request.Id);

            if (passenger.UserId != userId)
                throw new UnauthorizedAccessException("You are not authorized to update this traveler.");

            if (request.IsDefault)
            {
                var all = await _repository.GetByUserIdAsync(userId, ct);
                foreach (var other in all.Where(p => p.Id != passenger.Id && p.IsDefault))
                    other.SetDefault(false);
            }

            passenger.UpdateDetails(
                request.PassengerType,
                request.FirstName,
                request.LastName,
                request.DateOfBirth,
                request.Email,
                request.IsDefault);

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
