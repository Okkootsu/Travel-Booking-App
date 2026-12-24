using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Bookings.Commands.CancelBooking;
using TravelApp.Application.Features.Bookings.Commands.CreateHotelBooking;
using TravelApp.Application.Features.Bookings.Models;
using TravelApp.Application.Features.Destinations.Models;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Application.Features.Payments.Commands.ProcessDemoPayment;
using TravelApp.Application.Features.Payments.Models;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Application.UnitTests.Bookings;

public class BookingAndPaymentCommandHandlersTests
{
    private static readonly DateOnly CheckIn = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(10));
    private static readonly DateOnly CheckOut = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(13));

    [Fact]
    public async Task CreateHotelBookingValidator_ShouldRejectPastCheckInEmptyGuestsAndInvalidEmail()
    {
        var validator = new CreateHotelBookingCommandValidator();
        var invalid = new CreateHotelBookingCommand(
            Guid.NewGuid(),
            Guid.NewGuid(),
            "FLEX-RO",
            "mock:offer",
            DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)),
            DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-2)),
            Adults: 2,
            Children: 0,
            Rooms: 1,
            ContactEmail: "invalid-email",
            ContactPhone: "",
            SpecialRequests: null,
            Guests: []);

        var result = await validator.ValidateAsync(invalid);

        Assert.False(result.IsValid);
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateHotelBookingCommand.CheckIn));
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateHotelBookingCommand.ContactEmail));
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateHotelBookingCommand.ContactPhone));
        Assert.Contains(result.Errors, e => e.PropertyName == nameof(CreateHotelBookingCommand.Guests));

        var tooManyGuests = invalid with
        {
            CheckIn = CheckIn,
            CheckOut = CheckOut,
            Adults = 1,
            Children = 0,
            ContactEmail = "user@example.com",
            ContactPhone = "+905551112233",
            Guests =
            [
                new BookingGuestInputDto("Ali", "Yilmaz", null, true),
                new BookingGuestInputDto("Ece", "Yilmaz", null, false)
            ]
        };

        var tooManyResult = await validator.ValidateAsync(tooManyGuests);
        Assert.False(tooManyResult.IsValid);
        Assert.Contains(tooManyResult.Errors, e => e.PropertyName == nameof(CreateHotelBookingCommand.Guests));
    }

    [Fact]
    public async Task CreateHotelBooking_WithValidOfferAndAvailableRooms_ShouldCreatePendingSnapshotBooking()
    {
        var userId = Guid.NewGuid();
        var hotelId = Guid.NewGuid();
        var roomTypeId = Guid.NewGuid();

        var bookingRepo = new FakeBookingRepository(totalRoomCount: 5, overlappingBooked: 2);
        var uow = new FakeUnitOfWork();
        var handler = new CreateHotelBookingCommandHandler(
            new FakeCurrentUserService(userId),
            new FakeHotelReadRepository(CreateHotelDetails(hotelId, roomTypeId)),
            new FakeHotelOfferProvider(isValid: true, hotelId, roomTypeId),
            bookingRepo,
            uow);

        var command = new CreateHotelBookingCommand(
            hotelId,
            roomTypeId,
            "FLEX-RO",
            "mock:offer-1",
            CheckIn,
            CheckOut,
            Adults: 2,
            Children: 0,
            Rooms: 2,
            ContactEmail: "user@example.com",
            ContactPhone: "+905551112233",
            SpecialRequests: "Quiet room",
            Guests: [new BookingGuestInputDto("Ali", "Yilmaz", "ali@example.com", true)]);

        var result = await handler.Handle(command, CancellationToken.None);

        Assert.Equal(BookingStatus.Pending, result.Status);
        Assert.Equal(345m, result.TotalAmount.Amount);
        Assert.NotNull(result.HotelDetail);
        Assert.Equal("Grand Voyago", result.HotelDetail.HotelName);
        Assert.Equal("Deluxe King", result.HotelDetail.RoomTypeName);
        Assert.Single(bookingRepo.AddedBookings);
        Assert.Equal(1, uow.SaveCalls);
    }

    [Fact]
    public async Task CreateHotelBooking_WhenUnauthenticatedOrInsufficientRoomsOrInvalidOffer_ShouldThrow()
    {
        var hotelId = Guid.NewGuid();
        var roomTypeId = Guid.NewGuid();

        var command = new CreateHotelBookingCommand(
            hotelId,
            roomTypeId,
            "FLEX-RO",
            "mock:offer-1",
            CheckIn,
            CheckOut,
            2, 0, 2,
            "user@example.com",
            "+905551112233",
            null,
            [new BookingGuestInputDto("Ali", "Yilmaz", null, true)]);

        var unauthHandler = new CreateHotelBookingCommandHandler(
            new FakeCurrentUserService(null),
            new FakeHotelReadRepository(CreateHotelDetails(hotelId, roomTypeId)),
            new FakeHotelOfferProvider(true, hotelId, roomTypeId),
            new FakeBookingRepository(5, 0),
            new FakeUnitOfWork());

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            unauthHandler.Handle(command, CancellationToken.None));

        var noRoomsHandler = new CreateHotelBookingCommandHandler(
            new FakeCurrentUserService(Guid.NewGuid()),
            new FakeHotelReadRepository(CreateHotelDetails(hotelId, roomTypeId)),
            new FakeHotelOfferProvider(true, hotelId, roomTypeId),
            new FakeBookingRepository(totalRoomCount: 3, overlappingBooked: 2),
            new FakeUnitOfWork());

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            noRoomsHandler.Handle(command, CancellationToken.None));

        var invalidOfferHandler = new CreateHotelBookingCommandHandler(
            new FakeCurrentUserService(Guid.NewGuid()),
            new FakeHotelReadRepository(CreateHotelDetails(hotelId, roomTypeId)),
            new FakeHotelOfferProvider(false, hotelId, roomTypeId),
            new FakeBookingRepository(5, 0),
            new FakeUnitOfWork());

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            invalidOfferHandler.Handle(command, CancellationToken.None));
    }

    [Theory]
    [InlineData(DemoPaymentScenario.Success, PaymentStatus.Succeeded, BookingStatus.Confirmed)]
    [InlineData(DemoPaymentScenario.Failed, PaymentStatus.Failed, BookingStatus.Failed)]
    [InlineData(DemoPaymentScenario.Pending, PaymentStatus.Pending, BookingStatus.Pending)]
    public async Task ProcessDemoPayment_ShouldSynchronizePaymentAndBookingStatus(
        DemoPaymentScenario scenario,
        PaymentStatus expectedPaymentStatus,
        BookingStatus expectedBookingStatus)
    {
        var userId = Guid.NewGuid();
        var booking = CreateSampleBooking(userId, CancellationPolicy.FreeCancellation(3));
        var bookingRepo = new FakeBookingRepository(5, 0, booking);
        var paymentRepo = new FakePaymentRepository();
        var uow = new FakeUnitOfWork();

        var handler = new ProcessDemoPaymentCommandHandler(
            new FakeCurrentUserService(userId),
            bookingRepo,
            paymentRepo,
            new FakePaymentProvider(),
            uow);

        var paymentDto = await handler.Handle(
            new ProcessDemoPaymentCommand(booking.Id, scenario),
            CancellationToken.None);

        Assert.Equal(expectedPaymentStatus, paymentDto.Status);
        Assert.Equal(expectedBookingStatus, booking.Status);
        Assert.Single(paymentRepo.AddedPayments);
        Assert.Equal(1, uow.SaveCalls);
    }

    [Fact]
    public async Task CancelBooking_ConfirmedFreeCancellation_ShouldRefundPaymentAndMarkBookingRefunded()
    {
        var userId = Guid.NewGuid();
        var booking = CreateSampleBooking(userId, CancellationPolicy.FreeCancellation(3));
        booking.Confirm(DateTime.UtcNow);

        var payment = new Payment(booking.Id, userId, booking.TotalAmount, "MockPayment", DemoPaymentScenario.Success);
        payment.MarkSucceeded("mock-tx-1", DateTime.UtcNow);

        var handler = new CancelBookingCommandHandler(
            new FakeCurrentUserService(userId),
            new FakeBookingRepository(5, 0, booking),
            new FakePaymentRepository(payment),
            new FakePaymentProvider(),
            new FakeUnitOfWork());

        var result = await handler.Handle(new CancelBookingCommand(booking.Id, "Plans changed"), CancellationToken.None);

        Assert.Equal(BookingStatus.Refunded, result.Status);
        Assert.Equal(BookingStatus.Refunded, booking.Status);
        Assert.Equal(PaymentStatus.Refunded, payment.Status);
        Assert.Equal(345m, result.RefundedAmount.Amount);
        Assert.NotNull(result.ProviderRefundId);
    }

    [Fact]
    public async Task CancelBooking_NonRefundableOrWrongUser_ShouldThrow()
    {
        var ownerId = Guid.NewGuid();
        var booking = CreateSampleBooking(ownerId, CancellationPolicy.NonRefundable());
        booking.Confirm(DateTime.UtcNow);

        var wrongUserHandler = new CancelBookingCommandHandler(
            new FakeCurrentUserService(Guid.NewGuid()),
            new FakeBookingRepository(5, 0, booking),
            new FakePaymentRepository(),
            new FakePaymentProvider(),
            new FakeUnitOfWork());

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            wrongUserHandler.Handle(new CancelBookingCommand(booking.Id), CancellationToken.None));

        var ownerHandler = new CancelBookingCommandHandler(
            new FakeCurrentUserService(ownerId),
            new FakeBookingRepository(5, 0, booking),
            new FakePaymentRepository(),
            new FakePaymentProvider(),
            new FakeUnitOfWork());

        await Assert.ThrowsAsync<DomainException>(() =>
            ownerHandler.Handle(new CancelBookingCommand(booking.Id), CancellationToken.None));
    }

    private static Booking CreateSampleBooking(Guid userId, CancellationPolicy policy) =>
        Booking.CreateHotelBooking(
            userId,
            "user@example.com",
            "+905551112233",
            null,
            Guid.NewGuid(),
            Guid.NewGuid(),
            DateRange.Create(CheckIn, CheckOut),
            2, 0, 1,
            "Grand Voyago",
            "Via Veneto 1, Rome, Italy",
            "Deluxe King",
            "FLEX-RO",
            "Flexible Rate",
            MealPlan.RoomOnly,
            policy,
            Money.Create(300m, "USD"),
            Money.Create(45m, "USD"),
            Money.Create(345m, "USD"),
            "Mock",
            "mock:offer-1",
            [("Ali", "Yilmaz", "ali@example.com", true)]);

    private static HotelDetailsDto CreateHotelDetails(Guid hotelId, Guid roomTypeId) =>
        new(
            hotelId,
            Guid.NewGuid(),
            "Rome",
            "rome",
            "Grand Voyago",
            "grand-voyago",
            "Luxury hotel",
            PropertyType.Hotel,
            5,
            "Italy",
            "Rome",
            "Centrum",
            "Via Veneto 1",
            "00187",
            41.9,
            12.5,
            new TimeOnly(14, 0),
            new TimeOnly(12, 0),
            4.8m,
            100,
            [],
            [],
            [
                new RoomTypeDetailsDto(
                    roomTypeId,
                    "Deluxe King",
                    "Spacious room",
                    2, 1, 3,
                    32,
                    "1 King Bed",
                    new MoneyDto(100m, "USD"),
                    5,
                    [])
            ]);

    private sealed class FakeCurrentUserService : ICurrentUserService
    {
        public FakeCurrentUserService(Guid? userId, string? role = "User")
        {
            UserId = userId;
            Role = role;
        }

        public Guid? UserId { get; }
        public string? Email => "user@example.com";
        public string? Role { get; }
        public bool IsAuthenticated => UserId.HasValue;
    }

    private sealed class FakeUnitOfWork : IUnitOfWork
    {
        public int SaveCalls { get; private set; }

        public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
        {
            SaveCalls++;
            return Task.FromResult(1);
        }

        public Task<TResult> ExecuteInTransactionAsync<TResult>(
            Func<CancellationToken, Task<TResult>> action,
            CancellationToken cancellationToken = default) =>
            action(cancellationToken);
    }

    private sealed class FakeHotelReadRepository : IHotelReadRepository
    {
        private readonly HotelDetailsDto? _hotel;

        public FakeHotelReadRepository(HotelDetailsDto? hotel)
        {
            _hotel = hotel;
        }

        public Task<HotelDetailsDto?> GetHotelDetailsByIdOrSlugAsync(string idOrSlug, CancellationToken cancellationToken = default) =>
            Task.FromResult(_hotel);

        public Task<IReadOnlyList<HotelCatalogCandidate>> SearchCatalogCandidatesAsync(HotelCatalogFilter filter, CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<HotelCatalogCandidate>>([]);

        public Task<IReadOnlyList<DestinationListItemDto>> GetDestinationsAsync(string? search, bool? featuredOnly, int limit, CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<DestinationListItemDto>>([]);

        public Task<DestinationDetailDto?> GetDestinationBySlugAsync(string slug, CancellationToken cancellationToken = default) =>
            Task.FromResult<DestinationDetailDto?>(null);
    }

    private sealed class FakeHotelOfferProvider : IHotelOfferProvider
    {
        private readonly bool _isValid;
        private readonly Guid _hotelId;
        private readonly Guid _roomTypeId;

        public FakeHotelOfferProvider(bool isValid, Guid hotelId, Guid roomTypeId)
        {
            _isValid = isValid;
            _hotelId = hotelId;
            _roomTypeId = roomTypeId;
        }

        public Task<IReadOnlyDictionary<Guid, HotelLowestOfferSummary>> GetLowestOffersAsync(IReadOnlyList<Guid> hotelIds, HotelOfferCriteria criteria, CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyDictionary<Guid, HotelLowestOfferSummary>>(new Dictionary<Guid, HotelLowestOfferSummary>());

        public Task<IReadOnlyList<RoomOfferDto>> GetRoomOffersAsync(Guid hotelId, HotelOfferCriteria criteria, CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<RoomOfferDto>>([]);

        public Task<OfferVerificationResult> VerifyOfferAsync(OfferVerificationRequest request, CancellationToken cancellationToken = default)
        {
            if (!_isValid)
                return Task.FromResult(new OfferVerificationResult(false, "Offer expired.", null));

            var offer = new RoomOfferDto(
                request.OfferId,
                _hotelId,
                _roomTypeId,
                "Deluxe King",
                request.RatePlanCode,
                "Flexible Rate",
                MealPlan.RoomOnly,
                new CancellationPolicyDto(CancellationType.FreeCancellation, 3, 0m),
                new MoneyDto(115m, "USD"),
                new MoneyDto(300m, "USD"),
                new MoneyDto(45m, "USD"),
                new MoneyDto(345m, "USD"),
                3,
                DateTime.UtcNow.AddMinutes(30));

            return Task.FromResult(new OfferVerificationResult(true, null, offer));
        }
    }

    private sealed class FakeBookingRepository : IBookingRepository
    {
        private readonly int? _totalRoomCount;
        private readonly int _overlappingBooked;
        private readonly Booking? _existingBooking;
        public List<Booking> AddedBookings { get; } = [];

        public FakeBookingRepository(int? totalRoomCount, int overlappingBooked, Booking? existingBooking = null)
        {
            _totalRoomCount = totalRoomCount;
            _overlappingBooked = overlappingBooked;
            _existingBooking = existingBooking;
        }

        public Task AddAsync(Booking booking, CancellationToken cancellationToken = default)
        {
            AddedBookings.Add(booking);
            return Task.CompletedTask;
        }

        public Task<Booking?> GetByIdWithDetailsAsync(Guid bookingId, CancellationToken cancellationToken = default) =>
            Task.FromResult(_existingBooking?.Id == bookingId ? _existingBooking : null);

        public Task<Booking?> GetByReferenceWithDetailsAsync(string bookingReference, CancellationToken cancellationToken = default) =>
            Task.FromResult(_existingBooking);

        public Task<IReadOnlyList<BookingListItemDto>> GetUserBookingsAsync(Guid userId, BookingStatus? status, CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<BookingListItemDto>>([]);

        public Task<int?> LockRoomTypeAndGetTotalRoomCountAsync(Guid roomTypeId, CancellationToken cancellationToken = default) =>
            Task.FromResult(_totalRoomCount);

        public Task<int> GetOverlappingBookedRoomsCountAsync(Guid roomTypeId, DateOnly checkIn, DateOnly checkOut, CancellationToken cancellationToken = default) =>
            Task.FromResult(_overlappingBooked);
    }

    private sealed class FakePaymentRepository : IPaymentRepository
    {
        private readonly Payment? _existing;
        public List<Payment> AddedPayments { get; } = [];

        public FakePaymentRepository(Payment? existing = null)
        {
            _existing = existing;
        }

        public Task AddAsync(Payment payment, CancellationToken cancellationToken = default)
        {
            AddedPayments.Add(payment);
            return Task.CompletedTask;
        }

        public Task<Payment?> GetByIdWithRefundsAsync(Guid paymentId, CancellationToken cancellationToken = default) =>
            Task.FromResult(_existing?.Id == paymentId ? _existing : null);

        public Task<Payment?> GetLatestByBookingIdWithRefundsAsync(Guid bookingId, CancellationToken cancellationToken = default) =>
            Task.FromResult(_existing?.BookingId == bookingId ? _existing : null);
    }

    private sealed class FakePaymentProvider : IPaymentProvider
    {
        public string ProviderCode => "MockPayment";

        public Task<PaymentProcessResult> ProcessDemoPaymentAsync(PaymentProcessRequest request, CancellationToken cancellationToken = default) =>
            Task.FromResult(request.Scenario switch
            {
                DemoPaymentScenario.Success => new PaymentProcessResult(PaymentStatus.Succeeded, "mock-tx-1", null),
                DemoPaymentScenario.Failed => new PaymentProcessResult(PaymentStatus.Failed, null, "Declined"),
                DemoPaymentScenario.Pending => new PaymentProcessResult(PaymentStatus.Pending, "mock-tx-pending", null),
                _ => throw new ArgumentOutOfRangeException()
            });

        public Task<RefundProcessResult> ProcessRefundAsync(RefundProcessRequest request, CancellationToken cancellationToken = default) =>
            Task.FromResult(new RefundProcessResult(true, "mock-rf-1", null));
    }
}
