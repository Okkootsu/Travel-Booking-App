using Microsoft.EntityFrameworkCore;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Domain.Entities;

namespace TravelApp.Infrastructure.Persistence.Repositories;

public class SavedPassengerRepository : ISavedPassengerRepository
{
    private readonly ApplicationDbContext _dbContext;

    public SavedPassengerRepository(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyList<SavedPassenger>> GetByUserIdAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        return await _dbContext.SavedPassengers
            .Where(p => p.UserId == userId)
            .OrderByDescending(p => p.IsDefault)
            .ThenBy(p => p.FirstName)
            .ThenBy(p => p.LastName)
            .ToListAsync(cancellationToken);
    }

    public Task<SavedPassenger?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        _dbContext.SavedPassengers.FirstOrDefaultAsync(p => p.Id == id, cancellationToken);

    public Task<int> CountByUserIdAsync(Guid userId, CancellationToken cancellationToken = default) =>
        _dbContext.SavedPassengers.CountAsync(p => p.UserId == userId, cancellationToken);

    public async Task AddAsync(SavedPassenger passenger, CancellationToken cancellationToken = default)
    {
        await _dbContext.SavedPassengers.AddAsync(passenger, cancellationToken);
    }

    public void Remove(SavedPassenger passenger)
    {
        _dbContext.SavedPassengers.Remove(passenger);
    }
}
