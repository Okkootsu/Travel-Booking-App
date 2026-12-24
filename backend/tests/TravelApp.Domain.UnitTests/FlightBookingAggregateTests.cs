using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Domain.UnitTests;

public class FlightBookingAggregateTests
{
    private static readonly DateTime OutboundDep = new(2027, 7, 10, 10, 0, 0, DateTimeKind.Utc);
    private static readonly DateTime OutboundArr = new(2027, 7, 10, 14, 0, 0, DateTimeKind.Utc);
    private static readonly DateTime InboundDep = new(2027, 7, 17, 16, 0, 0, DateTimeKind.Utc);
    private static readonly DateTime InboundArr = new(2027, 7, 17, 20, 0, 0, DateTimeKind.Utc);

    private static BookedItinerary CreateOutboundItinerary(bool connecting = false)
    {
        if (!connecting)
        {
            return BookedItinerary.Create(
                1,
                ItineraryDirection.Outbound,
                [
                    BookedSegment.Create(
                        1, "TK", "Turkish Airlines", "TK", "Turkish Airlines", "TK1985",
                        "IST", "Istanbul Airport", "Istanbul",
                        "LHR", "London Heathrow", "London",
                        OutboundDep, OutboundArr, 240, CabinClass.Economy, "A321neo")
                ]);
        }

        return BookedItinerary.Create(
            1,
            ItineraryDirection.Outbound,
            [
                BookedSegment.Create(
                    1, "LH", "Lufthansa", null, null, "LH1305",
                    "IST", "Istanbul Airport", "Istanbul",
                    "FRA", "Frankfurt Airport", "Frankfurt",
                    OutboundDep, OutboundDep.AddHours(3), 180, CabinClass.Economy, "A320"),
                BookedSegment.Create(
                    2, "LH", "Lufthansa", null, null, "LH904",
                    "FRA", "Frankfurt Airport", "Frankfurt",
                    "LHR", "London Heathrow", "London",
                    OutboundDep.AddHours(4.5), OutboundDep.AddHours(6), 90, CabinClass.Economy, "A320")
            ]);
    }

    private static BookedItinerary CreateInboundItinerary() =>
        BookedItinerary.Create(
            2,
            ItineraryDirection.Inbound,
            [
                BookedSegment.Create(
                    1, "TK", "Turkish Airlines", null, null, "TK1986",
                    "LHR", "London Heathrow", "London",
                    "IST", "Istanbul Airport", "Istanbul",
                    InboundDep, InboundArr, 240, CabinClass.Economy, "A321neo")
            ]);

    private static Booking CreateSampleFlightBooking(
        TripType tripType = TripType.OneWay,
        BookedFareDetails? fareDetails = null,
        IEnumerable<(PassengerType PassengerType, string FirstName, string LastName, DateOnly DateOfBirth, string? Email, bool IsPrimary)>? passengersOverride = null,
        List<BookedPassengerFare>? faresOverride = null)
    {
        var passengers = (passengersOverride ??
        [
            (PassengerType.Adult, "Ali", "Yilmaz", new DateOnly(1990, 5, 1), "ali@example.com", false),
            (PassengerType.Child, "Ece", "Yilmaz", new DateOnly(2019, 8, 12), null, false)
        ]).ToList();

        var fares = faresOverride ??
        [
            BookedPassengerFare.Create(
                PassengerType.Adult,
                1,
                Money.Create(200m, "USD"),
                Money.Create(40m, "USD"),
                Money.Create(240m, "USD"),
                Money.Create(240m, "USD")),
            BookedPassengerFare.Create(
                PassengerType.Child,
                1,
                Money.Create(150m, "USD"),
                Money.Create(40m, "USD"),
                Money.Create(190m, "USD"),
                Money.Create(190m, "USD"))
        ];

        var baseFare = Money.Create(350m, "USD");
        var taxes = Money.Create(80m, "USD");
        var total = Money.Create(430m, "USD");

        if (faresOverride is not null)
        {
            baseFare = faresOverride.Aggregate(Money.Zero("USD"), (acc, f) => acc.Add(f.UnitBaseFare.Multiply(f.Count)));
            taxes = faresOverride.Aggregate(Money.Zero("USD"), (acc, f) => acc.Add(f.UnitTaxesAndFees.Multiply(f.Count)));
            total = faresOverride.Aggregate(Money.Zero("USD"), (acc, f) => acc.Add(f.LineTotal));
        }

        List<BookedItinerary> itineraries = tripType == TripType.RoundTrip
            ? [CreateOutboundItinerary(), CreateInboundItinerary()]
            : [CreateOutboundItinerary()];

        return Booking.CreateFlightBooking(
            Guid.NewGuid(),
            "ali@example.com",
            "+905551112233",
            "Window seat if possible",
            tripType,
            CabinClass.Economy,
            "Mock",
            "mock-flt:offer-1",
            fareDetails ?? BookedFareDetails.Standard(),
            baseFare,
            taxes,
            total,
            itineraries,
            [
                BookedBaggageAllowance.Create(BaggageType.Cabin, 1, 8, "1x 8kg cabin bag"),
                BookedBaggageAllowance.Create(BaggageType.Checked, 1, 20, "1x 20kg checked bag")
            ],
            fares,
            passengers);
    }

    [Fact]
    public void CreateFlightBooking_ShouldInitializeFlightOnlyAndPromotePrimaryAdult()
    {
        var booking = CreateSampleFlightBooking(TripType.RoundTrip);

        Assert.StartsWith("VYG-", booking.BookingReference);
        Assert.Equal(BookingType.Flight, booking.BookingType);
        Assert.Equal(BookingStatus.Pending, booking.Status);
        Assert.Null(booking.HotelDetail);
        Assert.Empty(booking.Guests);
        Assert.NotNull(booking.FlightDetail);
        Assert.Equal(430m, booking.TotalAmount.Amount);
        Assert.Equal("IST", booking.FlightDetail.OriginAirportCode);
        Assert.Equal("LHR", booking.FlightDetail.DestinationAirportCode);
        Assert.Equal(2, booking.FlightDetail.Itineraries.Count);
        Assert.Equal(2, booking.FlightDetail.Passengers.Count);
        Assert.Single(booking.FlightDetail.Passengers, p => p.IsPrimaryPassenger);
        Assert.Equal(PassengerType.Adult, booking.FlightDetail.Passengers.First(p => p.IsPrimaryPassenger).PassengerType);
        Assert.Null(booking.FlightDetail.DemoTicketReference);
    }

    [Fact]
    public void FlightBooking_OwnedMoneyInstances_ShouldBeDistinctAcrossEntities()
    {
        var booking = CreateSampleFlightBooking();
        var detail = booking.FlightDetail!;
        var adultFare = detail.PassengerFares.First(f => f.PassengerType == PassengerType.Adult);

        Assert.False(ReferenceEquals(booking.TotalAmount, detail.TotalPrice));
        Assert.False(ReferenceEquals(detail.TotalPrice, adultFare.LineTotal));
        Assert.False(ReferenceEquals(detail.BaseFare, adultFare.UnitBaseFare));
    }

    [Fact]
    public void Confirm_FlightBooking_ShouldIssueDemoTicketReference()
    {
        var booking = CreateSampleFlightBooking();
        var now = new DateTime(2027, 7, 1, 12, 0, 0, DateTimeKind.Utc);

        booking.Confirm(now);

        Assert.Equal(BookingStatus.Confirmed, booking.Status);
        Assert.NotNull(booking.FlightDetail!.DemoTicketReference);
        Assert.StartsWith("ETKT-", booking.FlightDetail.DemoTicketReference);
    }

    [Fact]
    public void Cancel_FlightBooking_ShouldApplyThreeTierFareRules()
    {
        // Pending -> zero refund
        var pending = CreateSampleFlightBooking(fareDetails: BookedFareDetails.Basic());
        var pendingRefund = pending.Cancel(new DateTime(2027, 7, 1, 12, 0, 0, DateTimeKind.Utc));
        Assert.Equal(BookingStatus.Cancelled, pending.Status);
        Assert.Equal(0m, pendingRefund.Amount);

        // Confirmed Basic -> throws DomainException
        var basic = CreateSampleFlightBooking(fareDetails: BookedFareDetails.Basic());
        basic.Confirm(new DateTime(2027, 7, 1, 12, 0, 0, DateTimeKind.Utc));
        Assert.Throws<DomainException>(() => basic.Cancel(new DateTime(2027, 7, 2, 12, 0, 0, DateTimeKind.Utc)));

        // Confirmed Standard before departure -> 25% penalty (75% of 430 = 322.50)
        var standard = CreateSampleFlightBooking(fareDetails: BookedFareDetails.Standard());
        standard.Confirm(new DateTime(2027, 7, 1, 12, 0, 0, DateTimeKind.Utc));
        var standardRefund = standard.Cancel(OutboundDep.AddHours(-2));
        Assert.Equal(BookingStatus.RefundPending, standard.Status);
        Assert.Equal(322.50m, standardRefund.Amount);

        // Confirmed Standard at departure -> throws
        var standardAtDeparture = CreateSampleFlightBooking(fareDetails: BookedFareDetails.Standard());
        standardAtDeparture.Confirm(new DateTime(2027, 7, 1, 12, 0, 0, DateTimeKind.Utc));
        Assert.Throws<DomainException>(() => standardAtDeparture.Cancel(OutboundDep));

        // Confirmed Flex > 24h before departure -> 100% refund
        var flexEarly = CreateSampleFlightBooking(fareDetails: BookedFareDetails.Flex());
        flexEarly.Confirm(new DateTime(2027, 7, 1, 12, 0, 0, DateTimeKind.Utc));
        var flexEarlyRefund = flexEarly.Cancel(OutboundDep.AddHours(-24));
        Assert.Equal(BookingStatus.RefundPending, flexEarly.Status);
        Assert.Equal(430m, flexEarlyRefund.Amount);

        // Confirmed Flex within 24h before departure -> 25% penalty (75% refund)
        var flexLate = CreateSampleFlightBooking(fareDetails: BookedFareDetails.Flex());
        flexLate.Confirm(new DateTime(2027, 7, 1, 12, 0, 0, DateTimeKind.Utc));
        var flexLateRefund = flexLate.Cancel(OutboundDep.AddHours(-12));
        Assert.Equal(BookingStatus.RefundPending, flexLate.Status);
        Assert.Equal(322.50m, flexLateRefund.Amount);
    }

    [Fact]
    public void CreateFlightBooking_InvalidPassengersOrContinuity_ShouldThrowDomainException()
    {
        // No adults
        Assert.Throws<DomainException>(() => CreateSampleFlightBooking(
            passengersOverride: [(PassengerType.Child, "Ece", "Yilmaz", new DateOnly(2019, 8, 12), null, true)],
            faresOverride:
            [
                BookedPassengerFare.Create(
                    PassengerType.Child, 1,
                    Money.Create(150m, "USD"), Money.Create(40m, "USD"),
                    Money.Create(190m, "USD"), Money.Create(190m, "USD"))
            ]));

        // Infants > Adults
        Assert.Throws<DomainException>(() => CreateSampleFlightBooking(
            passengersOverride:
            [
                (PassengerType.Adult, "Ali", "Yilmaz", new DateOnly(1990, 5, 1), null, true),
                (PassengerType.Infant, "Can", "Yilmaz", new DateOnly(2025, 1, 1), null, false),
                (PassengerType.Infant, "Efe", "Yilmaz", new DateOnly(2025, 2, 1), null, false)
            ],
            faresOverride:
            [
                BookedPassengerFare.Create(
                    PassengerType.Adult, 1,
                    Money.Create(200m, "USD"), Money.Create(40m, "USD"),
                    Money.Create(240m, "USD"), Money.Create(240m, "USD")),
                BookedPassengerFare.Create(
                    PassengerType.Infant, 2,
                    Money.Create(30m, "USD"), Money.Create(10m, "USD"),
                    Money.Create(40m, "USD"), Money.Create(80m, "USD"))
            ]));

        // Disconnected segments
        Assert.Throws<DomainException>(() => BookedItinerary.Create(
            1,
            ItineraryDirection.Outbound,
            [
                BookedSegment.Create(
                    1, "LH", "Lufthansa", null, null, "LH1305",
                    "IST", "Istanbul Airport", "Istanbul",
                    "FRA", "Frankfurt Airport", "Frankfurt",
                    OutboundDep, OutboundDep.AddHours(3), 180, CabinClass.Economy),
                BookedSegment.Create(
                    2, "LH", "Lufthansa", null, null, "LH904",
                    "MUC", "Munich Airport", "Munich",
                    "LHR", "London Heathrow", "London",
                    OutboundDep.AddHours(4.5), OutboundDep.AddHours(6), 90, CabinClass.Economy)
            ]));
    }
}
