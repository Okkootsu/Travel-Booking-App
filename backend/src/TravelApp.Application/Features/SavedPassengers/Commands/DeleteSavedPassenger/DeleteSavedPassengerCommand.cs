using FluentValidation;
using MediatR;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;

namespace TravelApp.Application.Features.SavedPassengers.Commands.DeleteSavedPassenger;

public sealed record DeleteSavedPassengerCommand(Guid Id) : IRequest<Unit>;

public class DeleteSavedPassengerCommandValidator : AbstractValidator<DeleteSavedPassengerCommand>
{
    public DeleteSavedPassengerCommandValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
    }
}

public class DeleteSavedPassengerCommandHandler : IRequestHandler<DeleteSavedPassengerCommand, Unit>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly ISavedPassengerRepository _repository;
    private readonly IUnitOfWork _unitOfWork;

    public DeleteSavedPassengerCommandHandler(
        ICurrentUserService currentUserService,
        ISavedPassengerRepository repository,
        IUnitOfWork unitOfWork)
    {
        _currentUserService = currentUserService;
        _repository = repository;
        _unitOfWork = unitOfWork;
    }

    public async Task<Unit> Handle(DeleteSavedPassengerCommand request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required.");

        var passenger = await _repository.GetByIdAsync(request.Id, cancellationToken)
            ?? throw new NotFoundException("SavedPassenger", request.Id);

        if (passenger.UserId != userId)
            throw new UnauthorizedAccessException("You are not authorized to delete this traveler.");

        _repository.Remove(passenger);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return Unit.Value;
    }
}
