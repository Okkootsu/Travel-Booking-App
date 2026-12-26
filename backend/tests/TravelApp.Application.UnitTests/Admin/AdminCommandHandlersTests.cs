using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Admin.Destinations;
using TravelApp.Application.Features.Admin.Flights;
using TravelApp.Application.Features.Admin.Hotels;
using TravelApp.Application.Features.Admin.Models;
using TravelApp.Application.Features.Admin.Users;
using TravelApp.Application.Features.Auth.Commands.Login;
using TravelApp.Application.Features.Auth.Commands.RefreshToken;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Application.UnitTests.Admin;

public class AdminCommandHandlersTests
{
    [Fact]
    public async Task Login_And_RefreshToken_ShouldRejectSuspendedUser()
    {
        var user = new User("suspended@voyago.demo", "hash:secret");
        user.SetRefreshToken("valid-rt", DateTime.UtcNow.AddDays(3));
        user.SetActive(false);
        // Re-set token directly only to test refresh token check even if a token existed
        user.SetRefreshToken("valid-rt", DateTime.UtcNow.AddDays(3));

        var userRepo = new FakeUserRepo([user]);
        var loginHandler = new LoginCommandHandler(userRepo, new FakeHasher(), new FakeJwt(), new FakeUow());
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            loginHandler.Handle(new LoginCommand("suspended@voyago.demo", "secret"), CancellationToken.None));

        var refreshHandler = new RefreshTokenCommandHandler(userRepo, new FakeJwt(), new FakeUow());
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            refreshHandler.Handle(new RefreshTokenCommand("valid-rt"), CancellationToken.None));
    }

    [Fact]
    public async Task UpdateAdminUser_ShouldBlockSelfLockoutAndLastAdminRemoval()
    {
        var admin1 = new User("admin1@voyago.demo", "hash", UserRole.Admin);
        var admin2 = new User("admin2@voyago.demo", "hash", UserRole.Admin);
        var traveler = new User("traveler@voyago.demo", "hash", UserRole.User);

        var userRepo = new FakeUserRepo([admin1, admin2, traveler]);
        var readRepo = new FakeAdminReadRepo(userRepo);
        var uow = new FakeUow();

        var handler = new UpdateAdminUserCommandHandler(
            new FakeCurrentUser(admin1.Id, "Admin"),
            userRepo,
            readRepo,
            uow);

        // Self-demotion blocked
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            handler.Handle(new UpdateAdminUserCommand(admin1.Id, UserRole.User, true), CancellationToken.None));

        // Self-suspension blocked
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            handler.Handle(new UpdateAdminUserCommand(admin1.Id, UserRole.Admin, false), CancellationToken.None));

        // Demoting second admin succeeds while first admin remains active
        var demoted = await handler.Handle(
            new UpdateAdminUserCommand(admin2.Id, UserRole.User, true),
            CancellationToken.None);
        Assert.Equal(UserRole.User, demoted.Role);

        // Suspending last active admin from another actor is blocked
        var otherActorHandler = new UpdateAdminUserCommandHandler(
            new FakeCurrentUser(Guid.NewGuid(), "Admin"),
            userRepo,
            readRepo,
            uow);
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            otherActorHandler.Handle(new UpdateAdminUserCommand(admin1.Id, UserRole.Admin, false), CancellationToken.None));

        // Suspending normal traveler succeeds
        var suspended = await handler.Handle(
            new UpdateAdminUserCommand(traveler.Id, UserRole.User, false),
            CancellationToken.None);
        Assert.False(suspended.IsActive);
    }

    [Fact]
    public async Task CreateHotel_And_ChangeStatus_ShouldEnforceSlugUniquenessAndPublishInvariants()
    {
        var dest = new Destination("Istanbul", "Turkey", "TR", "istanbul", GeoLocation.Create(41.0, 29.0));
        var catalog = new FakeCatalogRepo(dest);
        var read = new FakeAdminReadRepo(new FakeUserRepo([]), catalog);
        var uow = new FakeUow();

        var createHandler = new CreateAdminHotelCommandHandler(catalog, read, uow);
        var created = await createHandler.Handle(
            new CreateAdminHotelCommand(
                dest.Id,
                "Bosphorus Palace",
                "bosphorus-palace",
                "Luxury stay",
                PropertyType.Hotel,
                5,
                "Turkey",
                "Istanbul",
                "Besiktas",
                "Ciragan Cad. 1",
                "34349",
                41.04,
                29.01,
                "14:00",
                "12:00"),
            CancellationToken.None);

        Assert.Equal(HotelStatus.Draft, created.Status);

        // Duplicate slug rejected
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            createHandler.Handle(
                new CreateAdminHotelCommand(
                    dest.Id,
                    "Another Palace",
                    "bosphorus-palace",
                    "Desc",
                    PropertyType.Hotel,
                    4,
                    "Turkey",
                    "Istanbul",
                    null,
                    "Main St",
                    null,
                    41.0,
                    29.0,
                    "14:00",
                    "12:00"),
                CancellationToken.None));

        var statusHandler = new ChangeAdminHotelStatusCommandHandler(catalog, read, uow);
        // Publish fails without active room & image
        await Assert.ThrowsAsync<DomainException>(() =>
            statusHandler.Handle(new ChangeAdminHotelStatusCommand(created.Id, HotelStatus.Active), CancellationToken.None));

        var hotelEntity = catalog.Hotels.Single(h => h.Id == created.Id);
        hotelEntity.AddRoomType("King Room", "Sea view", Occupancy.Create(2, 0, 2), "1 King", Money.Create(200, "USD"), 5);
        hotelEntity.AddImage("https://example.com/room.jpg", "Room", 0, true);

        var published = await statusHandler.Handle(
            new ChangeAdminHotelStatusCommand(created.Id, HotelStatus.Active),
            CancellationToken.None);
        Assert.Equal(HotelStatus.Active, published.Status);
    }

    [Fact]
    public async Task CreateDestination_Airline_Airport_ShouldRejectDuplicates()
    {
        var city = new City(Guid.NewGuid(), "Istanbul", "IST");
        var dest = new Destination("Istanbul", "Turkey", "TR", "istanbul", GeoLocation.Create(41.0, 29.0));
        var catalog = new FakeCatalogRepo(dest, city);
        var read = new FakeAdminReadRepo(new FakeUserRepo([]), catalog);
        var uow = new FakeUow();

        var destHandler = new CreateAdminDestinationCommandHandler(catalog, read, uow);
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            destHandler.Handle(
                new CreateAdminDestinationCommand("Istanbul 2", "Turkey", "TR", "istanbul", 41, 29),
                CancellationToken.None));
        var createdDest = await destHandler.Handle(
            new CreateAdminDestinationCommand("Rome", "Italy", "IT", "rome", 41.9, 12.5, IsFeatured: true),
            CancellationToken.None);
        Assert.True(createdDest.IsFeatured);

        var airlineHandler = new CreateAdminAirlineCommandHandler(catalog, uow);
        var tk = await airlineHandler.Handle(
            new CreateAdminAirlineCommand("Turkish Airlines", "tk", "thy"),
            CancellationToken.None);
        Assert.Equal("TK", tk.IataCode);
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            airlineHandler.Handle(
                new CreateAdminAirlineCommand("Dup Airline", "TK"),
                CancellationToken.None));

        var airportHandler = new CreateAdminAirportCommandHandler(catalog, read, uow);
        var ist = await airportHandler.Handle(
            new CreateAdminAirportCommand(city.Id, "Istanbul Airport", "ist", "ltfm", "Europe/Istanbul", 41.27, 28.75),
            CancellationToken.None);
        Assert.Equal("IST", ist.IataCode);
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            airportHandler.Handle(
                new CreateAdminAirportCommand(city.Id, "Dup Airport", "IST", null, "Europe/Istanbul", 41.27, 28.75),
                CancellationToken.None));
    }

    private sealed class FakeUow : IUnitOfWork
    {
        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) => Task.FromResult(1);
        public Task<TResult> ExecuteInTransactionAsync<TResult>(Func<CancellationToken, Task<TResult>> action, CancellationToken cancellationToken = default) =>
            action(cancellationToken);
    }

    private sealed class FakeCurrentUser(Guid userId, string role) : ICurrentUserService
    {
        public Guid? UserId => userId;
        public string? Email => "admin@voyago.demo";
        public string? Role => role;
        public bool IsAuthenticated => true;
    }

    private sealed class FakeHasher : IPasswordHasher
    {
        public string HashPassword(string password) => $"hash:{password}";
        public bool VerifyPassword(string password, string passwordHash) => passwordHash == $"hash:{password}";
    }

    private sealed class FakeJwt : IJwtTokenGenerator
    {
        public string GenerateAccessToken(User user) => "access-token";
        public string GenerateRefreshToken() => "refresh-token";
    }

    private sealed class FakeUserRepo(List<User> users) : IUserRepository
    {
        public List<User> Users { get; } = users;
        public Task<User?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
            Task.FromResult(Users.FirstOrDefault(u => u.Id == id));
        public Task<User?> GetByEmailAsync(string email, CancellationToken cancellationToken = default) =>
            Task.FromResult(Users.FirstOrDefault(u => u.Email.Equals(email, StringComparison.OrdinalIgnoreCase)));
        public Task<User?> GetByRefreshTokenAsync(string refreshToken, CancellationToken cancellationToken = default) =>
            Task.FromResult(Users.FirstOrDefault(u => u.RefreshToken == refreshToken));
        public Task<bool> IsExistsByEmailAsync(string email, CancellationToken cancellationToken = default) =>
            Task.FromResult(Users.Any(u => u.Email.Equals(email, StringComparison.OrdinalIgnoreCase)));
        public Task AddAsync(User user, CancellationToken cancellationToken = default)
        {
            Users.Add(user);
            return Task.CompletedTask;
        }
        public void Update(User user) { }
    }

    private sealed class FakeCatalogRepo : IAdminCatalogRepository
    {
        public List<Hotel> Hotels { get; } = [];
        public List<Destination> Destinations { get; } = [];
        public List<Airline> Airlines { get; } = [];
        public List<Airport> Airports { get; } = [];
        public List<City> Cities { get; } = [];

        public FakeCatalogRepo(Destination dest, City? city = null)
        {
            Destinations.Add(dest);
            if (city is not null) Cities.Add(city);
        }

        public Task<Hotel?> GetHotelForUpdateAsync(Guid hotelId, CancellationToken ct = default) =>
            Task.FromResult(Hotels.FirstOrDefault(h => h.Id == hotelId));
        public Task<bool> HotelSlugExistsAsync(string slug, Guid? excludeHotelId = null, CancellationToken ct = default) =>
            Task.FromResult(Hotels.Any(h => h.Slug == slug && h.Id != excludeHotelId));
        public Task AddHotelAsync(Hotel hotel, CancellationToken ct = default)
        {
            Hotels.Add(hotel);
            return Task.CompletedTask;
        }
        public Task ClearPrimaryHotelImagesInDbAsync(Guid hotelId, CancellationToken ct = default) => Task.CompletedTask;
        public Task<Destination?> GetDestinationForUpdateAsync(Guid destinationId, CancellationToken ct = default) =>
            Task.FromResult(Destinations.FirstOrDefault(d => d.Id == destinationId));
        public Task<bool> DestinationExistsAsync(Guid destinationId, CancellationToken ct = default) =>
            Task.FromResult(Destinations.Any(d => d.Id == destinationId));
        public Task<bool> DestinationSlugExistsAsync(string slug, Guid? excludeDestinationId = null, CancellationToken ct = default) =>
            Task.FromResult(Destinations.Any(d => d.Slug == slug && d.Id != excludeDestinationId));
        public Task AddDestinationAsync(Destination destination, CancellationToken ct = default)
        {
            Destinations.Add(destination);
            return Task.CompletedTask;
        }
        public Task<IReadOnlyList<Guid>> GetExistingAmenityIdsAsync(IEnumerable<Guid> amenityIds, CancellationToken ct = default) =>
            Task.FromResult<IReadOnlyList<Guid>>(amenityIds.Distinct().ToList());
        public Task<Airline?> GetAirlineForUpdateAsync(Guid airlineId, CancellationToken ct = default) =>
            Task.FromResult(Airlines.FirstOrDefault(a => a.Id == airlineId));
        public Task<bool> AirlineIataExistsAsync(string iataCode, Guid? excludeAirlineId = null, CancellationToken ct = default) =>
            Task.FromResult(Airlines.Any(a => a.IataCode == iataCode && a.Id != excludeAirlineId));
        public Task AddAirlineAsync(Airline airline, CancellationToken ct = default)
        {
            Airlines.Add(airline);
            return Task.CompletedTask;
        }
        public Task<Airport?> GetAirportForUpdateAsync(Guid airportId, CancellationToken ct = default) =>
            Task.FromResult(Airports.FirstOrDefault(a => a.Id == airportId));
        public Task<bool> AirportIataExistsAsync(string iataCode, Guid? excludeAirportId = null, CancellationToken ct = default) =>
            Task.FromResult(Airports.Any(a => a.IataCode == iataCode && a.Id != excludeAirportId));
        public Task<bool> CityExistsAsync(Guid cityId, CancellationToken ct = default) =>
            Task.FromResult(Cities.Any(c => c.Id == cityId));
        public Task AddAirportAsync(Airport airport, CancellationToken ct = default)
        {
            Airports.Add(airport);
            return Task.CompletedTask;
        }
    }

    private sealed class FakeAdminReadRepo(FakeUserRepo userRepo, FakeCatalogRepo? catalog = null) : IAdminReadRepository
    {
        public Task<AdminOverviewDto> GetOverviewAsync(CancellationToken ct = default) => throw new NotImplementedException();
        public Task<PagedResult<AdminUserListItemDto>> GetUsersAsync(string? search, UserRole? role, bool? isActive, int page, int pageSize, CancellationToken ct = default) => throw new NotImplementedException();
        public Task<AdminUserListItemDto?> GetUserByIdAsync(Guid userId, CancellationToken ct = default)
        {
            var u = userRepo.Users.FirstOrDefault(x => x.Id == userId);
            return Task.FromResult(u is null ? null : new AdminUserListItemDto(u.Id, u.Email, u.FirstName, u.LastName, u.PhoneNumber, u.Role, u.IsActive, u.PreferredCurrency, 0, 0, u.CreatedAtUtc));
        }
        public Task<int> CountActiveAdminsAsync(CancellationToken ct = default) =>
            Task.FromResult(userRepo.Users.Count(u => u.Role == UserRole.Admin && u.IsActive));
        public Task<PagedResult<AdminBookingListItemDto>> GetBookingsAsync(string? search, BookingType? bookingType, BookingStatus? status, int page, int pageSize, CancellationToken ct = default) => throw new NotImplementedException();
        public Task<PagedResult<AdminPaymentListItemDto>> GetPaymentsAsync(string? search, PaymentStatus? status, int page, int pageSize, CancellationToken ct = default) => throw new NotImplementedException();
        public Task<PagedResult<AdminReviewListItemDto>> GetReviewsAsync(string? search, ReviewStatus? status, int? rating, Guid? hotelId, int page, int pageSize, CancellationToken ct = default) => throw new NotImplementedException();
        public Task<PagedResult<AdminHotelListItemDto>> GetHotelsAsync(string? search, HotelStatus? status, Guid? destinationId, PropertyType? propertyType, int page, int pageSize, CancellationToken ct = default) => throw new NotImplementedException();
        public Task<AdminHotelDetailDto?> GetHotelDetailAsync(Guid hotelId, CancellationToken ct = default)
        {
            var h = catalog?.Hotels.FirstOrDefault(x => x.Id == hotelId);
            if (h is null) return Task.FromResult<AdminHotelDetailDto?>(null);
            return Task.FromResult<AdminHotelDetailDto?>(new AdminHotelDetailDto(
                h.Id, h.DestinationId, "Istanbul", h.Name, h.Slug, h.Description, h.PropertyType, h.StarRating,
                h.Address.Country, h.Address.City, h.Address.District, h.Address.Street, h.Address.PostalCode,
                h.Location.Latitude, h.Location.Longitude, h.CheckInTime.ToString("HH:mm"), h.CheckOutTime.ToString("HH:mm"),
                h.Status, h.AverageRating, h.ReviewCount, [], [], []));
        }
        public Task<IReadOnlyList<AdminAmenityDto>> GetAmenitiesAsync(CancellationToken ct = default) => throw new NotImplementedException();
        public Task<PagedResult<AdminDestinationListItemDto>> GetDestinationsAsync(string? search, bool? isFeatured, int page, int pageSize, CancellationToken ct = default) => throw new NotImplementedException();
        public Task<AdminDestinationListItemDto?> GetDestinationByIdAsync(Guid destinationId, CancellationToken ct = default)
        {
            var d = catalog?.Destinations.FirstOrDefault(x => x.Id == destinationId);
            return Task.FromResult(d is null ? null : new AdminDestinationListItemDto(
                d.Id, d.Name, d.Country, d.CountryCode, d.Slug, d.Location.Latitude, d.Location.Longitude,
                d.Description, d.ImageUrl, d.IsFeatured, 0));
        }
        public Task<PagedResult<AdminAirlineDto>> GetAirlinesAsync(string? search, bool? isActive, int page, int pageSize, CancellationToken ct = default) => throw new NotImplementedException();
        public Task<PagedResult<AdminAirportDto>> GetAirportsAsync(string? search, bool? isActive, Guid? cityId, int page, int pageSize, CancellationToken ct = default) => throw new NotImplementedException();
        public Task<AdminAirportDto?> GetAirportByIdAsync(Guid airportId, CancellationToken ct = default)
        {
            var a = catalog?.Airports.FirstOrDefault(x => x.Id == airportId);
            if (a is null) return Task.FromResult<AdminAirportDto?>(null);
            return Task.FromResult<AdminAirportDto?>(new AdminAirportDto(
                a.Id, a.CityId, "Istanbul", "Turkey", "TR", a.Name, a.IataCode, a.IcaoCode, a.TimeZoneId,
                a.Location.Latitude, a.Location.Longitude, a.IsActive));
        }
        public Task<IReadOnlyList<AdminCityLookupDto>> GetCitiesLookupAsync(CancellationToken ct = default) => throw new NotImplementedException();
    }
}
