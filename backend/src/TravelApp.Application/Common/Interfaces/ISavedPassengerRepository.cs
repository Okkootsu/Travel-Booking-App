using TravelApp.Domain.Entities;

namespace TravelApp.Application.Common.Interfaces;

public interface ISavedPassengerRepository
{
    Task<IReadOnlyList<SavedPassenger>> GetByUserIdAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task<SavedPassenger?> GetByIdAsync(
        Guid id,
        CancellationToken cancellationToken = default);

    Task<int> CountByUserIdAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task AddAsync(SavedPassenger passenger, CancellationToken cancellationToken = default);

    void Remove(SavedPassenger passenger);
}
