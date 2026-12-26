using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;

namespace TravelApp.Infrastructure.Persistence.Seed;

public class AdminUserDataSeeder
{
    private readonly ApplicationDbContext _dbContext;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IConfiguration _configuration;
    private readonly ILogger<AdminUserDataSeeder> _logger;

    public AdminUserDataSeeder(
        ApplicationDbContext dbContext,
        IPasswordHasher passwordHasher,
        IConfiguration configuration,
        ILogger<AdminUserDataSeeder> logger)
    {
        _dbContext = dbContext;
        _passwordHasher = passwordHasher;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task SeedAsync(CancellationToken cancellationToken = default)
    {
        var rawEmail = _configuration["SeedAdmin:Email"] ?? "admin@voyago.demo";
        var password = _configuration["SeedAdmin:Password"] ?? "Admin123!";
        var firstName = _configuration["SeedAdmin:FirstName"] ?? "Voyago";
        var lastName = _configuration["SeedAdmin:LastName"] ?? "Admin";

        var email = rawEmail.Trim().ToLowerInvariant();
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
        {
            _logger.LogWarning("SeedAdmin credentials are missing or empty; skipping admin user seeding.");
            return;
        }

        var exists = await _dbContext.Users
            .AsNoTracking()
            .AnyAsync(u => u.Email.ToLower() == email, cancellationToken);

        if (exists)
        {
            _logger.LogInformation("Seed admin account already exists.");
            return;
        }

        var adminUser = new User(email, _passwordHasher.HashPassword(password), UserRole.Admin);
        adminUser.UpdateProfile(firstName, lastName, null, null, "USD");

        await _dbContext.Users.AddAsync(adminUser, cancellationToken);
        await _dbContext.SaveChangesAsync(cancellationToken);

        _logger.LogInformation("Seeded development admin user: {Email}", email);
    }
}
