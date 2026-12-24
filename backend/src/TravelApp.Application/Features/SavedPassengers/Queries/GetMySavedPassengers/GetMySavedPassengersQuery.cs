using MediatR;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.SavedPassengers.Models;

namespace TravelApp.Application.Features.SavedPassengers.Queries.GetMySavedPassengers;

public sealed record GetMySavedPassengersQuery : IRequest<IReadOnlyList<SavedPassengerDto>>;

public class GetMySavedPassengersQueryHandler
    : IRequestHandler<GetMySavedPassengersQuery, IReadOnlyList<SavedPassengerDto>>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly ISavedPassengerRepository _repository;

    public GetMySavedPassengersQueryHandler(
        ICurrentUserService currentUserService,
        ISavedPassengerRepository repository)
    {
        _currentUserService = currentUserService;
        _repository = repository;
    }

    public async Task<IReadOnlyList<SavedPassengerDto>> Handle(
        GetMySavedPassengersQuery request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required.");

        var passengers = await _repository.GetByUserIdAsync(userId, cancellationToken);
        return passengers
            .Select(p => new SavedPassengerDto(
                p.Id,
                p.PassengerType,
                p.FirstName,
                p.LastName,
                p.DateOfBirth,
                p.Email,
                p.IsDefault,
                p.CreatedAtUtc,
                p.UpdatedAtUtc))
            .ToList();
    }
}
