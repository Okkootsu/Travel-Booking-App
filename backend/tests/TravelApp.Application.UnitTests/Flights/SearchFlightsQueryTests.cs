using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Flights.Models;
using TravelApp.Application.Features.Flights.Queries.SearchFlightLocations;
using TravelApp.Application.Features.Flights.Queries.SearchFlights;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.UnitTests.Flights;

public class SearchFlightsQueryTests
{
    private static readonly DateOnly Departure = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(14));
    private static readonly DateOnly Return = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(21));

    [Fact]
    public async Task SearchFlightsValidator_ShouldRejectInvalidPassengerAndDateRules()
    {
        var validator = new SearchFlightsQueryValidator();

        var zeroAdults = new SearchFlightsQuery(
            TripType.OneWay, FlightLocationType.City, "IST", FlightLocationType.City, "LON",
            Departure, null, Adults: 0, Children: 1, Infants: 0);
        Assert.False((await validator.ValidateAsync(zeroAdults)).IsValid);

        var overNine = new SearchFlightsQuery(
            TripType.OneWay, FlightLocationType.City, "IST", FlightLocationType.City, "LON",
            Departure, null, Adults: 5, Children: 5, Infants: 0);
        Assert.False((await validator.ValidateAsync(overNine)).IsValid);

        var tooManyInfants = new SearchFlightsQuery(
            TripType.OneWay, FlightLocationType.City, "IST", FlightLocationType.City, "LON",
            Departure, null, Adults: 1, Children: 0, Infants: 2);
        Assert.False((await validator.ValidateAsync(tooManyInfants)).IsValid);

        var pastDeparture = new SearchFlightsQuery(
            TripType.OneWay, FlightLocationType.City, "IST", FlightLocationType.City, "LON",
            DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)), null, Adults: 1);
        Assert.False((await validator.ValidateAsync(pastDeparture)).IsValid);

        var roundTripMissingReturn = new SearchFlightsQuery(
            TripType.RoundTrip, FlightLocationType.City, "IST", FlightLocationType.City, "LON",
            Departure, null, Adults: 1);
        Assert.False((await validator.ValidateAsync(roundTripMissingReturn)).IsValid);

        var oneWayWithReturn = new SearchFlightsQuery(
            TripType.OneWay, FlightLocationType.City, "IST", FlightLocationType.City, "LON",
            Departure, Return, Adults: 1);
        Assert.False((await validator.ValidateAsync(oneWayWithReturn)).IsValid);

        var returnBeforeDeparture = new SearchFlightsQuery(
            TripType.RoundTrip, FlightLocationType.City, "IST", FlightLocationType.City, "LON",
            Departure, Departure.AddDays(-1), Adults: 1);
        Assert.False((await validator.ValidateAsync(returnBeforeDeparture)).IsValid);

        var sameLocation = new SearchFlightsQuery(
            TripType.OneWay, FlightLocationType.Airport, "IST", FlightLocationType.Airport, "IST",
            Departure, null, Adults: 1);
        Assert.False((await validator.ValidateAsync(sameLocation)).IsValid);
    }

    [Fact]
    public async Task SearchFlightsHandler_ShouldFilterSortAndPaginateOffers()
    {
        var provider = new FakeFlightOfferProvider(
        [
            BuildOffer("o1", "TK", stops: 0, depHour: 7, durationMin: 240, checkedBags: 0, amount: 220m),
            BuildOffer("o2", "TK", stops: 0, depHour: 14, durationMin: 230, checkedBags: 1, amount: 310m),
            BuildOffer("o3", "LH", stops: 1, depHour: 9, durationMin: 360, checkedBags: 1, amount: 180m),
            BuildOffer("o4", "BA", stops: 0, depHour: 19, durationMin: 245, checkedBags: 2, amount: 420m)
        ]);

        var handler = new SearchFlightsQueryHandler(provider);

        var directWithBag = await handler.Handle(
            new SearchFlightsQuery(
                TripType.OneWay,
                FlightLocationType.City,
                "IST",
                FlightLocationType.Airport,
                "LHR",
                Departure,
                null,
                Adults: 1,
                MaxStops: 0,
                CheckedBaggageOnly: true,
                SortBy: FlightSortBy.PriceDesc,
                Page: 1,
                PageSize: 10),
            CancellationToken.None);

        Assert.Equal(2, directWithBag.TotalCount);
        Assert.Equal("o4", directWithBag.Items[0].OfferId);
        Assert.Equal("o2", directWithBag.Items[1].OfferId);

        var airlineSortedByDuration = await handler.Handle(
            new SearchFlightsQuery(
                TripType.OneWay,
                FlightLocationType.City,
                "IST",
                FlightLocationType.City,
                "LON",
                Departure,
                null,
                Adults: 1,
                AirlineCodes: ["TK"],
                SortBy: FlightSortBy.DurationAsc,
                Page: 1,
                PageSize: 1),
            CancellationToken.None);

        Assert.Equal(2, airlineSortedByDuration.TotalCount);
        Assert.Single(airlineSortedByDuration.Items);
        Assert.Equal("o2", airlineSortedByDuration.Items[0].OfferId);
    }

    [Fact]
    public async Task SearchFlightLocationsHandler_ShouldReturnCityAndAirportOptions()
    {
        var handler = new SearchFlightLocationsQueryHandler(new FakeFlightCatalogReadRepository());
        var results = await handler.Handle(new SearchFlightLocationsQuery("Ist", 10), CancellationToken.None);

        Assert.Equal(2, results.Count);
        Assert.Contains(results, r => r.LocationType == FlightLocationType.City && r.Code == "IST");
        Assert.Contains(results, r => r.LocationType == FlightLocationType.Airport && r.Code == "SAW");
    }

    private static FlightOfferDto BuildOffer(
        string id,
        string airlineCode,
        int stops,
        int depHour,
        int durationMin,
        int checkedBags,
        decimal amount)
    {
        var dep = DateTime.SpecifyKind(Departure.ToDateTime(new TimeOnly(depHour, 0)), DateTimeKind.Utc);
        var arr = dep.AddMinutes(durationMin);

        var segments = stops == 0
            ? new List<FlightSegmentDto>
            {
                new(1, airlineCode, airlineCode, airlineCode, airlineCode, $"{airlineCode}101",
                    "IST", "Istanbul Airport", "Istanbul", "LHR", "Heathrow", "London",
                    dep, arr, durationMin, CabinClass.Economy, "A321")
            }
            : new List<FlightSegmentDto>
            {
                new(1, airlineCode, airlineCode, airlineCode, airlineCode, $"{airlineCode}201",
                    "IST", "Istanbul Airport", "Istanbul", "FRA", "Frankfurt", "Frankfurt",
                    dep, dep.AddMinutes(140), 140, CabinClass.Economy, "A320"),
                new(2, airlineCode, airlineCode, airlineCode, airlineCode, $"{airlineCode}202",
                    "FRA", "Frankfurt", "Frankfurt", "LHR", "Heathrow", "London",
                    dep.AddMinutes(220), arr, durationMin - 220, CabinClass.Economy, "A320")
            };

        var baseFare = decimal.Round(amount * 0.8m, 2);
        var taxes = amount - baseFare;

        return new FlightOfferDto(
            id,
            "Mock",
            TripType.OneWay,
            CabinClass.Economy,
            DateTime.UtcNow.AddMinutes(30),
            new FareDetailsDto(FlightFareType.Standard, "Standard", true, null, 25m, true, false),
            new MoneyDto(baseFare, "USD"),
            new MoneyDto(taxes, "USD"),
            new MoneyDto(amount, "USD"),
            [
                new PassengerPriceBreakdownDto(
                    PassengerType.Adult, 1,
                    new MoneyDto(baseFare, "USD"), new MoneyDto(taxes, "USD"),
                    new MoneyDto(amount, "USD"), new MoneyDto(amount, "USD"))
            ],
            [
                new BaggageAllowanceDto(BaggageType.Cabin, 1, 8, "1x 8kg cabin"),
                new BaggageAllowanceDto(BaggageType.Checked, checkedBags, checkedBags > 0 ? 20 : null, null)
            ],
            [new FlightItineraryDto(1, ItineraryDirection.Outbound, durationMin, stops, segments)]);
    }

    private sealed class FakeFlightOfferProvider : IFlightOfferProvider
    {
        private readonly IReadOnlyList<FlightOfferDto> _offers;

        public FakeFlightOfferProvider(IReadOnlyList<FlightOfferDto> offers) => _offers = offers;

        public Task<IReadOnlyList<FlightOfferDto>> SearchOffersAsync(FlightSearchCriteria criteria, CancellationToken cancellationToken = default) =>
            Task.FromResult(_offers);

        public Task<FlightOfferVerificationResult> VerifyOfferAsync(FlightOfferVerificationRequest request, CancellationToken cancellationToken = default) =>
            Task.FromResult(new FlightOfferVerificationResult(false, "Not needed", null));
    }

    private sealed class FakeFlightCatalogReadRepository : IFlightCatalogReadRepository
    {
        public Task<IReadOnlyList<FlightLocationOptionDto>> SearchLocationsAsync(string? search, int limit, CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<FlightLocationOptionDto>>(
            [
                new FlightLocationOptionDto(FlightLocationType.City, "IST", "Istanbul", "Istanbul", "Turkey", "TR", "All airports (IST, SAW)", 2),
                new FlightLocationOptionDto(FlightLocationType.Airport, "SAW", "Sabiha Gokcen", "Istanbul", "Turkey", "TR", "Istanbul, Turkey", 1)
            ]);

        public Task<IReadOnlyList<AirportCatalogItemDto>> ResolveAirportsAsync(FlightLocationType locationType, string code, CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<AirportCatalogItemDto>>([]);

        public Task<IReadOnlyList<AirlineDto>> GetActiveAirlinesAsync(CancellationToken cancellationToken = default) =>
            Task.FromResult<IReadOnlyList<AirlineDto>>([]);
    }
}
