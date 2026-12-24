using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Bookings.Models;
using TravelApp.Application.Features.Reviews.Commands.CreateReview;
using TravelApp.Application.Features.Reviews.Commands.UpdateReview;
using TravelApp.Application.Features.Reviews.Models;
using TravelApp.Application.Features.SavedPassengers.Commands.CreateSavedPassenger;
using TravelApp.Application.Features.SavedPassengers.Commands.DeleteSavedPassenger;
using TravelApp.Application.Features.Users.Commands.ChangePassword;
using TravelApp.Application.Features.Users.Commands.UpdateMyProfile;
using TravelApp.Application.Features.Wishlist.Commands.AddWishlistItem;
using TravelApp.Application.Features.Wishlist.Models;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Application.UnitTests.Social;

public class UserProfileAndSocialHandlersTests
{
    [Fact]
    public async Task UpdateMyProfile_AndChangePassword_ShouldUpdateUserAndRejectWrongPassword()
    {
        var user = new User("traveler@example.com", "hash:oldpass");
        var userRepo = new FakeUserRepository(user);
        var hasher = new FakePasswordHasher();
        var uow = new FakeUnitOfWork();
        var current = new FakeCurrentUserService(user.Id);

        var profileHandler = new UpdateMyProfileCommandHandler(current, userRepo, uow);
        var dto = await profileHandler.Handle(
            new UpdateMyProfileCommand("Ali", "Yilmaz", "+905551112233", new DateOnly(1992, 5, 1), "eur"),
            CancellationToken.None);

        Assert.Equal("Ali", dto.FirstName);
        Assert.Equal("EUR", dto.PreferredCurrency);

        var pwdHandler = new ChangePasswordCommandHandler(current, userRepo, hasher, uow);
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            pwdHandler.Handle(new ChangePasswordCommand("wrong", "newpass123"), CancellationToken.None));

        await pwdHandler.Handle(new ChangePasswordCommand("oldpass", "newpass123"), CancellationToken.None);
        Assert.Equal("hash:newpass123", user.PasswordHash);
    }

    [Fact]
    public async Task SavedPassengers_ShouldSwitchDefaultEnforceCapAndCheckOwnership()
    {
        var userId = Guid.NewGuid();
        var repo = new FakeSavedPassengerRepository();
        var uow = new FakeUnitOfWork();
        var createHandler = new CreateSavedPassengerCommandHandler(new FakeCurrentUserService(userId), repo, uow);

        var first = await createHandler.Handle(
            new CreateSavedPassengerCommand(PassengerType.Adult, "Ali", "Yilmaz", new DateOnly(1990, 1, 1), null, false),
            CancellationToken.None);
        Assert.True(first.IsDefault);

        var second = await createHandler.Handle(
            new CreateSavedPassengerCommand(PassengerType.Adult, "Ece", "Yilmaz", new DateOnly(1992, 2, 2), null, true),
            CancellationToken.None);
        Assert.True(second.IsDefault);
        Assert.False(repo.Items.Single(p => p.Id == first.Id).IsDefault);

        var wrongUserDelete = new DeleteSavedPassengerCommandHandler(new FakeCurrentUserService(Guid.NewGuid()), repo, uow);
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            wrongUserDelete.Handle(new DeleteSavedPassengerCommand(first.Id), CancellationToken.None));

        for (var i = 2; i < CreateSavedPassengerCommandHandler.MaxSavedPassengersPerUser; i++)
        {
            await createHandler.Handle(
                new CreateSavedPassengerCommand(PassengerType.Adult, $"P{i}", "Test", new DateOnly(1990, 1, 1), null, false),
                CancellationToken.None);
        }

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            createHandler.Handle(
                new CreateSavedPassengerCommand(PassengerType.Adult, "Extra", "One", new DateOnly(1990, 1, 1), null, false),
                CancellationToken.None));
    }

    [Fact]
    public async Task AddWishlistItem_ShouldBeIdempotentAndThrowForMissingTarget()
    {
        var userId = Guid.NewGuid();
        var hotelId = Guid.NewGuid();
        var repo = new FakeWishlistRepository([hotelId], []);
        var uow = new FakeUnitOfWork();
        var handler = new AddWishlistItemCommandHandler(new FakeCurrentUserService(userId), repo, uow);

        var first = await handler.Handle(
            new AddWishlistItemCommand(WishlistItemType.Hotel, hotelId, "Initial note"),
            CancellationToken.None);
        var second = await handler.Handle(
            new AddWishlistItemCommand(WishlistItemType.Hotel, hotelId, "Updated note"),
            CancellationToken.None);

        Assert.Single(repo.Items);
        Assert.Equal(first.Id, second.Id);
        Assert.Equal("Updated note", repo.Items[0].Note);

        await Assert.ThrowsAsync<NotFoundException>(() =>
            handler.Handle(new AddWishlistItemCommand(WishlistItemType.Destination, Guid.NewGuid()), CancellationToken.None));
    }

    [Fact]
    public async Task CreateAndModerateReview_ShouldRecalculateHotelRatingAndEnforceRules()
    {
        var userId = Guid.NewGuid();
        var hotel = new Hotel(
            Guid.NewGuid(),
            "Bosphorus Palace",
            "bosphorus-palace",
            "Waterfront stay",
            PropertyType.Hotel,
            5,
            Address.Create("Turkey", "Istanbul", "Besiktas", "Ciragan 1", "34349"),
            GeoLocation.Create(41.04, 29.02));

        var confirmedHotelBooking = CreateConfirmedHotelBooking(userId, hotel.Id);
        var pendingHotelBooking = CreatePendingHotelBooking(userId, hotel.Id);
        var flightBooking = CreateFlightBooking(userId);

        var bookingRepo = new FakeBookingRepository([confirmedHotelBooking, pendingHotelBooking, flightBooking]);
        var reviewRepo = new FakeReviewRepository(hotel);
        var uow = new FakeUnitOfWork();

        var createHandler = new CreateReviewCommandHandler(
            new FakeCurrentUserService(userId),
            bookingRepo,
            reviewRepo,
            uow);

        // Pending booking rejected
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            createHandler.Handle(new CreateReviewCommand(pendingHotelBooking.Id, 5, "Great", "Good stay"), CancellationToken.None));

        // Flight booking rejected
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            createHandler.Handle(new CreateReviewCommand(flightBooking.Id, 5, "Great", "Smooth flight"), CancellationToken.None));

        // Another user rejected
        var wrongUserHandler = new CreateReviewCommandHandler(
            new FakeCurrentUserService(Guid.NewGuid()),
            bookingRepo,
            reviewRepo,
            uow);
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            wrongUserHandler.Handle(new CreateReviewCommand(confirmedHotelBooking.Id, 5, "Great", "Good stay"), CancellationToken.None));

        // Valid confirmed hotel booking
        var created = await createHandler.Handle(
            new CreateReviewCommand(confirmedHotelBooking.Id, 5, "Wonderful", "Spotless and quiet."),
            CancellationToken.None);

        Assert.Equal(5, created.Rating);
        Assert.Equal(5m, hotel.AverageRating);
        Assert.Equal(1, hotel.ReviewCount);

        // Duplicate review rejected
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            createHandler.Handle(new CreateReviewCommand(confirmedHotelBooking.Id, 4, "Again", "Second attempt"), CancellationToken.None));

        // Non-admin cannot moderate
        var nonAdminMod = new ModerateReviewCommandHandler(new FakeCurrentUserService(userId, "User"), reviewRepo, uow);
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            nonAdminMod.Handle(new ModerateReviewCommand(created.Id, ReviewStatus.Hidden, "Spam"), CancellationToken.None));

        // Admin hides review -> hotel summary resets to 0 / 0
        var adminMod = new ModerateReviewCommandHandler(new FakeCurrentUserService(Guid.NewGuid(), "Admin"), reviewRepo, uow);
        await adminMod.Handle(new ModerateReviewCommand(created.Id, ReviewStatus.Hidden, "Off-topic"), CancellationToken.None);

        Assert.Equal(ReviewStatus.Hidden, reviewRepo.Items[0].Status);
        Assert.Equal(0m, hotel.AverageRating);
        Assert.Equal(0, hotel.ReviewCount);
    }

    private static Booking CreatePendingHotelBooking(Guid userId, Guid hotelId) =>
        Booking.CreateHotelBooking(
            userId,
            "traveler@example.com",
            "+905551112233",
            null,
            hotelId,
            Guid.NewGuid(),
            DateRange.Create(DateOnly.FromDateTime(DateTime.UtcNow.AddDays(5)), DateOnly.FromDateTime(DateTime.UtcNow.AddDays(7))),
            2, 0, 1,
            "Bosphorus Palace",
            "Ciragan 1, Istanbul, Turkey",
            "Deluxe",
            "FLEX-RO",
            "Flexible",
            MealPlan.RoomOnly,
            CancellationPolicy.FreeCancellation(3),
            Money.Create(200m, "USD"),
            Money.Create(30m, "USD"),
            Money.Create(230m, "USD"),
            "Mock",
            "mock:1",
            [("Ali", "Yilmaz", "traveler@example.com", true)]);

    private static Booking CreateConfirmedHotelBooking(Guid userId, Guid hotelId)
    {
        var booking = CreatePendingHotelBooking(userId, hotelId);
        booking.Confirm(DateTime.UtcNow);
        return booking;
    }

    private static Booking CreateFlightBooking(Guid userId)
    {
        var dep = DateTime.UtcNow.AddDays(10);
        return Booking.CreateFlightBooking(
            userId,
            "traveler@example.com",
            "+905551112233",
            null,
            TripType.OneWay,
            CabinClass.Economy,
            "Mock",
            "mockflt:1",
            BookedFareDetails.Standard(),
            Money.Create(100m, "USD"),
            Money.Create(20m, "USD"),
            Money.Create(120m, "USD"),
            [
                BookedItinerary.Create(1, ItineraryDirection.Outbound,
                [
                    BookedSegment.Create(1, "TK", "Turkish Airlines", null, null, "TK101",
                        "IST", "Istanbul Airport", "Istanbul", "LHR", "Heathrow", "London",
                        dep, dep.AddHours(4), 240, CabinClass.Economy)
                ])
            ],
            [BookedBaggageAllowance.Create(BaggageType.Cabin, 1, 8, "1x 8kg cabin")],
            [BookedPassengerFare.Create(PassengerType.Adult, 1, Money.Create(100m, "USD"), Money.Create(20m, "USD"), Money.Create(120m, "USD"), Money.Create(120m, "USD"))],
            [(PassengerType.Adult, "Ali", "Yilmaz", new DateOnly(1990, 1, 1), null, true)]);
    }

    private sealed class FakeCurrentUserService(Guid? userId, string? role = "User") : ICurrentUserService
    {
        public Guid? UserId { get; } = userId;
        public string? Email => "traveler@example.com";
        public string? Role { get; } = role;
        public bool IsAuthenticated => UserId.HasValue;
    }

    private sealed class FakeUnitOfWork : IUnitOfWork
    {
        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) => Task.FromResult(1);
        public Task<TResult> ExecuteInTransactionAsync<TResult>(Func<CancellationToken, Task<TResult>> action, CancellationToken cancellationToken = default) => action(cancellationToken);
    }

    private sealed class FakePasswordHasher : IPasswordHasher
    {
        public string HashPassword(string password) => $"hash:{password}";
        public bool VerifyPassword(string password, string passwordHash) => passwordHash == $"hash:{password}";
    }

    private sealed class FakeUserRepository(User user) : IUserRepository
    {
        public Task<User?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) => Task.FromResult(user.Id == id ? user : null);
        public Task<User?> GetByEmailAsync(string email, CancellationToken cancellationToken = default) => Task.FromResult(user.Email == email ? user : null);
        public Task<User?> GetByRefreshTokenAsync(string refreshToken, CancellationToken cancellationToken = default) => Task.FromResult<User?>(null);
        public Task<bool> IsExistsByEmailAsync(string email, CancellationToken cancellationToken = default) => Task.FromResult(user.Email == email);
        public Task AddAsync(User u, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public void Update(User u) { }
    }

    private sealed class FakeSavedPassengerRepository : ISavedPassengerRepository
    {
        public List<SavedPassenger> Items { get; } = [];
        public Task<IReadOnlyList<SavedPassenger>> GetByUserIdAsync(Guid userId, CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<SavedPassenger>>(Items.Where(p => p.UserId == userId).ToList());
        public Task<SavedPassenger?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
            Task.FromResult(Items.FirstOrDefault(p => p.Id == id));
        public Task<int> CountByUserIdAsync(Guid userId, CancellationToken cancellationToken = default) =>
            Task.FromResult(Items.Count(p => p.UserId == userId));
        public Task AddAsync(SavedPassenger passenger, CancellationToken cancellationToken = default)
        {
            Items.Add(passenger);
            return Task.CompletedTask;
        }
        public void Remove(SavedPassenger passenger) => Items.Remove(passenger);
    }

    private sealed class FakeWishlistRepository(List<Guid> hotels, List<Guid> destinations) : IWishlistRepository
    {
        public List<WishlistItem> Items { get; } = [];
        public Task<IReadOnlyList<WishlistItemDto>> GetUserWishlistDtosAsync(Guid userId, WishlistItemType? itemType, CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<WishlistItemDto>>(Items
                .Where(i => i.UserId == userId && (!itemType.HasValue || i.ItemType == itemType))
                .Select(i => new WishlistItemDto(i.Id, i.ItemType, i.HotelId ?? i.DestinationId!.Value, "Item", null, null, null, null, null, i.Note, i.CreatedAtUtc))
                .ToList());
        public Task<WishlistItem?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
            Task.FromResult(Items.FirstOrDefault(i => i.Id == id));
        public Task<WishlistItem?> FindByTargetAsync(Guid userId, WishlistItemType itemType, Guid targetId, CancellationToken cancellationToken = default) =>
            Task.FromResult(Items.FirstOrDefault(i => i.UserId == userId && i.ItemType == itemType && (i.HotelId == targetId || i.DestinationId == targetId)));
        public Task<bool> HotelExistsAsync(Guid hotelId, CancellationToken cancellationToken = default) => Task.FromResult(hotels.Contains(hotelId));
        public Task<bool> DestinationExistsAsync(Guid destinationId, CancellationToken cancellationToken = default) => Task.FromResult(destinations.Contains(destinationId));
        public Task AddAsync(WishlistItem item, CancellationToken cancellationToken = default)
        {
            Items.Add(item);
            return Task.CompletedTask;
        }
        public void Remove(WishlistItem item) => Items.Remove(item);
    }

    private sealed class FakeBookingRepository(List<Booking> bookings) : IBookingRepository
    {
        public Task AddAsync(Booking booking, CancellationToken cancellationToken = default) => Task.CompletedTask;
        public Task<Booking?> GetByIdWithDetailsAsync(Guid bookingId, CancellationToken cancellationToken = default) =>
            Task.FromResult(bookings.FirstOrDefault(b => b.Id == bookingId));
        public Task<Booking?> GetByReferenceWithDetailsAsync(string bookingReference, CancellationToken cancellationToken = default) =>
            Task.FromResult(bookings.FirstOrDefault(b => b.BookingReference == bookingReference));
        public Task<IReadOnlyList<BookingListItemDto>> GetUserBookingsAsync(Guid userId, BookingStatus? status, CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<BookingListItemDto>>([]);
        public Task<int?> LockRoomTypeAndGetTotalRoomCountAsync(Guid roomTypeId, CancellationToken cancellationToken = default) =>
            Task.FromResult<int?>(null);
        public Task<int> GetOverlappingBookedRoomsCountAsync(Guid roomTypeId, DateOnly checkIn, DateOnly checkOut, CancellationToken cancellationToken = default) =>
            Task.FromResult(0);
    }

    private sealed class FakeReviewRepository(Hotel hotel) : IReviewRepository
    {
        public List<Review> Items { get; } = [];
        public Task<Review?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
            Task.FromResult(Items.FirstOrDefault(r => r.Id == id));
        public Task<Review?> GetByBookingIdAsync(Guid bookingId, CancellationToken cancellationToken = default) =>
            Task.FromResult(Items.FirstOrDefault(r => r.BookingId == bookingId));
        public Task<Hotel?> GetHotelByIdForUpdateAsync(Guid hotelId, CancellationToken cancellationToken = default) =>
            Task.FromResult(hotel.Id == hotelId ? hotel : null);
        public Task<HotelReviewsSummaryDto> GetHotelReviewsAsync(Guid hotelId, Guid? currentUserId, int page, int pageSize, CancellationToken cancellationToken = default) =>
            Task.FromResult(new HotelReviewsSummaryDto(hotelId, 0m, 0, [], PagedResult<HotelReviewDto>.Empty(page, pageSize)));
        public Task<IReadOnlyList<MyReviewDto>> GetUserReviewsAsync(Guid userId, CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<MyReviewDto>>(Items
                .Where(r => r.UserId == userId)
                .Select(r => new MyReviewDto(r.Id, r.HotelId, hotel.Name, hotel.Slug, null, r.BookingId, "VYG-TEST", r.Rating, r.Title, r.Comment, r.Status, r.ModerationNote, r.CreatedAtUtc, r.UpdatedAtUtc))
                .ToList());
        public Task<(decimal AverageRating, int ReviewCount)> GetPublishedRatingSummaryAsync(Guid hotelId, CancellationToken cancellationToken = default)
        {
            var pub = Items.Where(r => r.HotelId == hotelId && r.Status == ReviewStatus.Published).ToList();
            return Task.FromResult(pub.Count == 0
                ? (0m, 0)
                : (decimal.Round((decimal)pub.Average(r => r.Rating), 2, MidpointRounding.AwayFromZero), pub.Count));
        }
        public Task AddAsync(Review review, CancellationToken cancellationToken = default)
        {
            Items.Add(review);
            return Task.CompletedTask;
        }
        public void Remove(Review review) => Items.Remove(review);
    }
}
