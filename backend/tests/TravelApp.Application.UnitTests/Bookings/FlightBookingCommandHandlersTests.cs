using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Bookings.Commands.CancelBooking;
using TravelApp.Application.Features.Bookings.Commands.CreateFlightBooking;
using TravelApp.Application.Features.Bookings.Models;
using TravelApp.Application.Features.Flights.Models;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Application.Features.Payments.Commands.ProcessDemoPayment;
using TravelApp.Application.Features.Payments.Models;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;

namespace TravelApp.Application.UnitTests.Bookings;

public class FlightBookingCommandHandlersTests
{
    private static readonly DateOnly DepartureDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(15));
    private static readonly DateOnly ReturnDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(22));

    [Fact]
    public async Task CreateFlightBookingValidator_ShouldRejectMismatchedAgeGroupAndInvalidPassengers()
    {
        var validator = new CreateFlightBookingCommandValidator();

        var invalidAge = new CreateFlightBookingCommand(
            "mockflt:1",
            TripType.OneWay,
            FlightLocationType.City,
            "IST",
            FlightLocationType.City,
            "LON",
            DepartureDate,
            null,
            CabinClass.Economy,
            null,
            null,
            "traveler@example.com",
            "+905551112233",
            null,
            [
                new BookingPassengerInputDto(
                    PassengerType.Adult,
                    "Child",
                    "AsAdult",
                    DepartureDate.AddYears(-10), // 10 years old cannot be Adult
                    null,
                    true)
            ]);

        var result = await validator.ValidateAsync(invalidAge);
        Assert.False(result.IsValid);
    }

    [Fact]
    public async Task CreateFlightBooking_WithValidRoundTripOffer_ShouldCreatePendingFlightBookingWithBreakdown()
    {
        var userId = Guid.NewGuid();
        var bookingRepo = new FakeBookingRepository();
        var uow = new FakeUnitOfWork();
        var offer = BuildSampleOffer(TripType.RoundTrip, FlightFareType.Flex);

        var handler = new CreateFlightBookingCommandHandler(
            new FakeCurrentUserService(userId),
            new FakeFlightOfferProvider(isValid: true, offer),
            bookingRepo,
            uow);

        var command = new CreateFlightBookingCommand(
            offer.OfferId,
            TripType.RoundTrip,
            FlightLocationType.City,
            "IST",
            FlightLocationType.City,
            "LON",
            DepartureDate,
            ReturnDate,
            CabinClass.Economy,
            offer.TotalPrice.Amount,
            offer.TotalPrice.Currency,
            "ali@example.com",
            "+905551112233",
            "Vegetarian meal",
            [
                new BookingPassengerInputDto(PassengerType.Adult, "Ali", "Yilmaz", new DateOnly(1990, 5, 1), "ali@example.com", true),
                new BookingPassengerInputDto(PassengerType.Infant, "Can", "Yilmaz", DepartureDate.AddMonths(-8), null, false)
            ]);

        var result = await handler.Handle(command, CancellationToken.None);

        Assert.Equal(BookingType.Flight, result.BookingType);
        Assert.Equal(BookingStatus.Pending, result.Status);
        Assert.Null(result.HotelDetail);
        Assert.Empty(result.Guests);
        Assert.NotNull(result.FlightDetail);
        Assert.Equal(offer.TotalPrice.Amount, result.TotalAmount.Amount);
        Assert.Equal(2, result.FlightDetail.Itineraries.Count);
        Assert.Equal(2, result.FlightDetail.Passengers.Count);
        Assert.Equal(2, result.FlightDetail.PassengerFares.Count);
        Assert.Single(bookingRepo.AddedBookings);
        Assert.Equal(1, uow.SaveCalls);
    }

    [Fact]
    public async Task CreateFlightBooking_WhenUnauthenticatedOrInvalidOffer_ShouldThrow()
    {
        var offer = BuildSampleOffer(TripType.OneWay, FlightFareType.Standard);
        var command = new CreateFlightBookingCommand(
            offer.OfferId,
            TripType.OneWay,
            FlightLocationType.Airport,
            "IST",
            FlightLocationType.Airport,
            "LHR",
            DepartureDate,
            null,
            CabinClass.Economy,
            offer.TotalPrice.Amount,
            "USD",
            "ali@example.com",
            "+905551112233",
            null,
            [
                new BookingPassengerInputDto(PassengerType.Adult, "Ali", "Yilmaz", new DateOnly(1990, 5, 1), null, true)
            ]);

        var unauthHandler = new CreateFlightBookingCommandHandler(
            new FakeCurrentUserService(null),
            new FakeFlightOfferProvider(true, offer),
            new FakeBookingRepository(),
            new FakeUnitOfWork());

        await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            unauthHandler.Handle(command, CancellationToken.None));

        var invalidOfferHandler = new CreateFlightBookingCommandHandler(
            new FakeCurrentUserService(Guid.NewGuid()),
            new FakeFlightOfferProvider(false, null),
            new FakeBookingRepository(),
            new FakeUnitOfWork());

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            invalidOfferHandler.Handle(command, CancellationToken.None));
    }

    [Fact]
    public async Task ProcessDemoPayment_AndCancelFlightBooking_ShouldHandleTicketAndThreeTierRefunds()
    {
        var userId = Guid.NewGuid();
        var bookingRepo = new FakeBookingRepository();
        var paymentRepo = new FakePaymentRepository();
        var uow = new FakeUnitOfWork();

        // 1. Standard fare: confirm -> demo ticket issued -> cancel -> 75% refund
        var standardOffer = BuildSampleOffer(TripType.OneWay, FlightFareType.Standard);
        var createHandler = new CreateFlightBookingCommandHandler(
            new FakeCurrentUserService(userId),
            new FakeFlightOfferProvider(true, standardOffer),
            bookingRepo,
            uow);

        await createHandler.Handle(new CreateFlightBookingCommand(
            standardOffer.OfferId,
            TripType.OneWay,
            FlightLocationType.Airport,
            "IST",
            FlightLocationType.Airport,
            "LHR",
            DepartureDate,
            null,
            CabinClass.Economy,
            standardOffer.TotalPrice.Amount,
            "USD",
            "ali@example.com",
            "+905551112233",
            null,
            [
                new BookingPassengerInputDto(PassengerType.Adult, "Ali", "Yilmaz", new DateOnly(1990, 5, 1), null, true),
                new BookingPassengerInputDto(PassengerType.Infant, "Can", "Yilmaz", DepartureDate.AddMonths(-8), null, false)
            ]), CancellationToken.None);

        var standardBooking = bookingRepo.AddedBookings.Single();
        var payHandler = new ProcessDemoPaymentCommandHandler(
            new FakeCurrentUserService(userId),
            new FakeBookingRepository(standardBooking),
            paymentRepo,
            new FakePaymentProvider(),
            uow);

        var paymentDto = await payHandler.Handle(
            new ProcessDemoPaymentCommand(standardBooking.Id, DemoPaymentScenario.Success),
            CancellationToken.None);

        Assert.Equal(PaymentStatus.Succeeded, paymentDto.Status);
        Assert.Equal(BookingStatus.Confirmed, standardBooking.Status);
        Assert.NotNull(standardBooking.FlightDetail!.DemoTicketReference);

        var cancelHandler = new CancelBookingCommandHandler(
            new FakeCurrentUserService(userId),
            new FakeBookingRepository(standardBooking),
            new FakePaymentRepository(paymentRepo.AddedPayments.Single()),
            new FakePaymentProvider(),
            uow);

        var cancelResult = await cancelHandler.Handle(
            new CancelBookingCommand(standardBooking.Id, "Schedule changed"),
            CancellationToken.None);

        Assert.Equal(BookingStatus.Refunded, cancelResult.Status);
        Assert.Equal(decimal.Round(standardBooking.TotalAmount.Amount * 0.75m, 2), cancelResult.RefundedAmount.Amount);
        Assert.NotNull(cancelResult.ProviderRefundId);

        // 2. Basic fare: confirmed cancel throws DomainException
        var basicOffer = BuildSampleOffer(TripType.OneWay, FlightFareType.Basic);
        var basicCreateHandler = new CreateFlightBookingCommandHandler(
            new FakeCurrentUserService(userId),
            new FakeFlightOfferProvider(true, basicOffer),
            bookingRepo,
            uow);

        await basicCreateHandler.Handle(new CreateFlightBookingCommand(
            basicOffer.OfferId,
            TripType.OneWay,
            FlightLocationType.Airport,
            "IST",
            FlightLocationType.Airport,
            "LHR",
            DepartureDate,
            null,
            CabinClass.Economy,
            null,
            null,
            "ali@example.com",
            "+905551112233",
            null,
            [
                new BookingPassengerInputDto(PassengerType.Adult, "Ali", "Yilmaz", new DateOnly(1990, 5, 1), null, true),
                new BookingPassengerInputDto(PassengerType.Infant, "Can", "Yilmaz", DepartureDate.AddMonths(-8), null, false)
            ]), CancellationToken.None);

        var basicBooking = bookingRepo.AddedBookings[^1];
        basicBooking.Confirm(DateTime.UtcNow);

        var basicCancelHandler = new CancelBookingCommandHandler(
            new FakeCurrentUserService(userId),
            new FakeBookingRepository(basicBooking),
            new FakePaymentRepository(),
            new FakePaymentProvider(),
            uow);

        await Assert.ThrowsAsync<DomainException>(() =>
            basicCancelHandler.Handle(new CancelBookingCommand(basicBooking.Id), CancellationToken.None));
    }

    private static FlightOfferDto BuildSampleOffer(TripType tripType, FlightFareType fareType)
    {
        var dep = DateTime.SpecifyKind(DepartureDate.ToDateTime(new TimeOnly(9, 0)), DateTimeKind.Utc);
        var arr = dep.AddHours(4);

        var itineraries = new List<FlightItineraryDto>
        {
            new(1, ItineraryDirection.Outbound, 240, 0,
            [
                new FlightSegmentDto(1, "TK", "Turkish Airlines", "TK", "Turkish Airlines", "TK1985",
                    "IST", "Istanbul Airport", "Istanbul", "LHR", "London Heathrow", "London",
                    dep, arr, 240, CabinClass.Economy, "A321neo")
            ])
        };

        if (tripType == TripType.RoundTrip)
        {
            var retDep = DateTime.SpecifyKind(ReturnDate.ToDateTime(new TimeOnly(15, 0)), DateTimeKind.Utc);
            itineraries.Add(new(2, ItineraryDirection.Inbound, 240, 0,
            [
                new FlightSegmentDto(1, "TK", "Turkish Airlines", "TK", "Turkish Airlines", "TK1986",
                    "LHR", "London Heathrow", "London", "IST", "Istanbul Airport", "Istanbul",
                    retDep, retDep.AddHours(4), 240, CabinClass.Economy, "A321neo")
            ]));
        }

        var fareDetails = fareType switch
        {
            FlightFareType.Basic => new FareDetailsDto(FlightFareType.Basic, "Basic", false, null, 100m, false, false),
            FlightFareType.Flex => new FareDetailsDto(FlightFareType.Flex, "Flex", true, 24, 25m, true, true),
            _ => new FareDetailsDto(FlightFareType.Standard, "Standard", true, null, 25m, true, false)
        };

        var breakdowns = new List<PassengerPriceBreakdownDto>
        {
            new(PassengerType.Adult, 1, new MoneyDto(200m, "USD"), new MoneyDto(40m, "USD"), new MoneyDto(240m, "USD"), new MoneyDto(240m, "USD")),
            new(PassengerType.Infant, 1, new MoneyDto(30m, "USD"), new MoneyDto(10m, "USD"), new MoneyDto(40m, "USD"), new MoneyDto(40m, "USD"))
        };

        return new FlightOfferDto(
            $"mockflt:{(int)tripType}:IST:LHR:{(int)fareType}",
            "Mock",
            tripType,
            CabinClass.Economy,
            DateTime.UtcNow.AddMinutes(30),
            fareDetails,
            new MoneyDto(230m, "USD"),
            new MoneyDto(50m, "USD"),
            new MoneyDto(280m, "USD"),
            breakdowns,
            [
                new BaggageAllowanceDto(BaggageType.Cabin, 1, 8, "1x 8kg cabin bag"),
                new BaggageAllowanceDto(BaggageType.Checked, 1, 20, "1x 20kg checked bag")
            ],
            itineraries);
    }

    private sealed class FakeCurrentUserService : ICurrentUserService
    {
        public FakeCurrentUserService(Guid? userId, string? role = "User")
        {
            UserId = userId;
            Role = role;
        }

        public Guid? UserId { get; }
        public string? Email => "ali@example.com";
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

        public Task<TResult> ExecuteInTransactionAsync<TResult>(Func<CancellationToken, Task<TResult>> action, CancellationToken cancellationToken = default) =>
            action(cancellationToken);
    }

    private sealed class FakeFlightOfferProvider : IFlightOfferProvider
    {
        private readonly bool _isValid;
        private readonly FlightOfferDto? _offer;

        public FakeFlightOfferProvider(bool isValid, FlightOfferDto? offer)
        {
            _isValid = isValid;
            _offer = offer;
        }

        public Task<IReadOnlyList<FlightOfferDto>> SearchOffersAsync(FlightSearchCriteria criteria, CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<FlightOfferDto>>([]);

        public Task<FlightOfferVerificationResult> VerifyOfferAsync(FlightOfferVerificationRequest request, CancellationToken cancellationToken = default) =>
            Task.FromResult(_isValid && _offer is not null
                ? new FlightOfferVerificationResult(true, null, _offer)
                : new FlightOfferVerificationResult(false, "Offer expired.", null));
    }

    private sealed class FakeBookingRepository : IBookingRepository
    {
        private readonly Booking? _existing;
        public List<Booking> AddedBookings { get; } = [];

        public FakeBookingRepository(Booking? existing = null) => _existing = existing;

        public Task AddAsync(Booking booking, CancellationToken cancellationToken = default)
        {
            AddedBookings.Add(booking);
            return Task.CompletedTask;
        }

        public Task<Booking?> GetByIdWithDetailsAsync(Guid bookingId, CancellationToken cancellationToken = default) =>
            Task.FromResult(_existing?.Id == bookingId ? _existing : null);

        public Task<Booking?> GetByReferenceWithDetailsAsync(string bookingReference, CancellationToken cancellationToken = default) =>
            Task.FromResult(_existing);

        public Task<IReadOnlyList<BookingListItemDto>> GetUserBookingsAsync(Guid userId, BookingStatus? status, CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<BookingListItemDto>>([]);

        public Task<int?> LockRoomTypeAndGetTotalRoomCountAsync(Guid roomTypeId, CancellationToken cancellationToken = default) =>
            Task.FromResult<int?>(null);

        public Task<int> GetOverlappingBookedRoomsCountAsync(Guid roomTypeId, DateOnly checkIn, DateOnly checkOut, CancellationToken cancellationToken = default) =>
            Task.FromResult(0);
    }

    private sealed class FakePaymentRepository : IPaymentRepository
    {
        private readonly Payment? _existing;
        public List<Payment> AddedPayments { get; } = [];

        public FakePaymentRepository(Payment? existing = null) => _existing = existing;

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
                DemoPaymentScenario.Success => new PaymentProcessResult(PaymentStatus.Succeeded, "mock-tx-flt-1", null),
                DemoPaymentScenario.Failed => new PaymentProcessResult(PaymentStatus.Failed, null, "Declined"),
                DemoPaymentScenario.Pending => new PaymentProcessResult(PaymentStatus.Pending, "mock-tx-flt-pending", null),
                _ => throw new ArgumentOutOfRangeException()
            });

        public Task<RefundProcessResult> ProcessRefundAsync(RefundProcessRequest request, CancellationToken cancellationToken = default) =>
            Task.FromResult(new RefundProcessResult(true, "mock-rf-flt-1", null));
    }
}
