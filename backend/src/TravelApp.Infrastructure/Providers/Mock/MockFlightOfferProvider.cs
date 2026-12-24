using Microsoft.EntityFrameworkCore;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Flights.Models;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Domain.Enums;
using TravelApp.Infrastructure.Persistence;

namespace TravelApp.Infrastructure.Providers.Mock;

public class MockFlightOfferProvider : IFlightOfferProvider
{
    private const string Currency = "USD";
    private static readonly string[] PreferredHubCodes = ["IST", "FRA", "AMS", "LHR", "DXB", "ZRH"];

    private sealed record AirportRow(
        Guid Id,
        string IataCode,
        string Name,
        string CityName,
        string? CityIataCode,
        string CountryName,
        double Latitude,
        double Longitude);

    private sealed record AirlineRow(string IataCode, string Name);

    private sealed record FareTemplate(
        FlightFareType FareType,
        string FamilyName,
        decimal Multiplier,
        bool IsRefundable,
        int? FreeCancellationHoursBeforeDeparture,
        decimal RefundPenaltyPercentage,
        bool IsChangeable,
        bool SeatSelectionIncluded,
        int CabinBags,
        int CabinWeightKg,
        int CheckedBags,
        int CheckedWeightKg);

    private sealed record FlightTemplate(
        int Index,
        bool IsOneStop,
        int OutboundDepartureHour,
        int OutboundDepartureMinute,
        int InboundDepartureHour,
        int InboundDepartureMinute,
        decimal PriceMultiplier,
        string AircraftType);

    private static readonly FareTemplate[] FareTemplates =
    [
        new(FlightFareType.Basic, "Basic", 1.00m, false, null, 100m, false, false, 1, 8, 0, 0),
        new(FlightFareType.Standard, "Standard", 1.18m, true, null, 25m, true, false, 1, 8, 1, 20),
        new(FlightFareType.Flex, "Flex", 1.38m, true, 24, 25m, true, true, 1, 10, 2, 23)
    ];

    private static readonly FlightTemplate[] DirectTemplates =
    [
        new(0, false, 7, 25, 11, 10, 1.00m, "Airbus A321neo"),
        new(1, false, 14, 40, 18, 15, 1.09m, "Boeing 737 MAX 8")
    ];

    private static readonly FlightTemplate ConnectingTemplate =
        new(2, true, 9, 50, 15, 30, 0.91m, "Airbus A320");

    private readonly ApplicationDbContext _dbContext;

    public MockFlightOfferProvider(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyList<FlightOfferDto>> SearchOffersAsync(
        FlightSearchCriteria criteria,
        CancellationToken cancellationToken = default)
    {
        var originAirports = await ResolveAirportsAsync(criteria.OriginType, criteria.OriginCode, cancellationToken);
        var destinationAirports = await ResolveAirportsAsync(criteria.DestinationType, criteria.DestinationCode, cancellationToken);

        if (originAirports.Count == 0 || destinationAirports.Count == 0)
            return Array.Empty<FlightOfferDto>();

        var airlines = await _dbContext.Airlines
            .AsNoTracking()
            .Where(a => a.IsActive)
            .OrderBy(a => a.IataCode)
            .Select(a => new AirlineRow(a.IataCode, a.Name))
            .ToListAsync(cancellationToken);

        if (airlines.Count == 0)
            return Array.Empty<FlightOfferDto>();

        var hubAirports = await _dbContext.Airports
            .AsNoTracking()
            .Join(_dbContext.Cities.AsNoTracking(), a => a.CityId, c => c.Id, (a, c) => new { Airport = a, City = c })
            .Join(_dbContext.Countries.AsNoTracking(), ac => ac.City.CountryId, co => co.Id, (ac, co) => new { ac.Airport, ac.City, Country = co })
            .Where(x => x.Airport.IsActive && x.City.IsActive && x.Country.IsActive && PreferredHubCodes.Contains(x.Airport.IataCode))
            .Select(x => new AirportRow(
                x.Airport.Id,
                x.Airport.IataCode,
                x.Airport.Name,
                x.City.Name,
                x.City.IataCode,
                x.Country.Name,
                x.Airport.Location.Latitude,
                x.Airport.Location.Longitude))
            .ToListAsync(cancellationToken);

        var offers = new List<FlightOfferDto>();
        var expiresAtUtc = DateTime.UtcNow.AddMinutes(30);

        var pairs = (
            from orig in originAirports.Take(2)
            from dest in destinationAirports.Take(2)
            where orig.Id != dest.Id
            select (orig, dest)
        ).ToList();

        foreach (var (orig, dest) in pairs)
        {
            var directDistanceKm = CalculateDistanceKm(orig.Latitude, orig.Longitude, dest.Latitude, dest.Longitude);
            var pairSeed = ComputeStableHash(orig.IataCode, dest.IataCode);

            foreach (var template in DirectTemplates)
            {
                var airline = airlines[(pairSeed + template.Index) % airlines.Count];
                var outbound = BuildDirectItinerary(
                    1,
                    ItineraryDirection.Outbound,
                    orig,
                    dest,
                    airline,
                    criteria.DepartureDate,
                    template.OutboundDepartureHour,
                    template.OutboundDepartureMinute,
                    directDistanceKm,
                    criteria.CabinClass,
                    template.AircraftType,
                    pairSeed + template.Index * 13);

                var itineraries = new List<FlightItineraryDto> { outbound };

                if (criteria.TripType == TripType.RoundTrip && criteria.ReturnDate.HasValue)
                {
                    var inboundStart = BuildScheduleTime(criteria.ReturnDate.Value, template.InboundDepartureHour, template.InboundDepartureMinute);
                    var minInbound = outbound.Segments[^1].ArrivalAtUtc.AddHours(2);
                    if (inboundStart <= minInbound)
                        inboundStart = minInbound;

                    var inbound = BuildDirectItinerary(
                        2,
                        ItineraryDirection.Inbound,
                        dest,
                        orig,
                        airline,
                        DateOnly.FromDateTime(inboundStart),
                        inboundStart.Hour,
                        inboundStart.Minute,
                        directDistanceKm,
                        criteria.CabinClass,
                        template.AircraftType,
                        pairSeed + template.Index * 13 + 1);

                    itineraries.Add(inbound);
                }

                AddFareOffers(offers, criteria, orig, dest, template, directDistanceKm, itineraries, expiresAtUtc);
            }

            var hub = SelectBestHub(orig, dest, hubAirports);
            if (hub is not null)
            {
                var airline = airlines[(pairSeed + ConnectingTemplate.Index) % airlines.Count];
                var outbound = BuildConnectingItinerary(
                    1,
                    ItineraryDirection.Outbound,
                    orig,
                    hub,
                    dest,
                    airline,
                    criteria.DepartureDate,
                    ConnectingTemplate.OutboundDepartureHour,
                    ConnectingTemplate.OutboundDepartureMinute,
                    criteria.CabinClass,
                    ConnectingTemplate.AircraftType,
                    pairSeed + 41);

                var itineraries = new List<FlightItineraryDto> { outbound };

                if (criteria.TripType == TripType.RoundTrip && criteria.ReturnDate.HasValue)
                {
                    var inboundStart = BuildScheduleTime(criteria.ReturnDate.Value, ConnectingTemplate.InboundDepartureHour, ConnectingTemplate.InboundDepartureMinute);
                    var minInbound = outbound.Segments[^1].ArrivalAtUtc.AddHours(2);
                    if (inboundStart <= minInbound)
                        inboundStart = minInbound;

                    var inbound = BuildConnectingItinerary(
                        2,
                        ItineraryDirection.Inbound,
                        dest,
                        hub,
                        orig,
                        airline,
                        DateOnly.FromDateTime(inboundStart),
                        inboundStart.Hour,
                        inboundStart.Minute,
                        criteria.CabinClass,
                        ConnectingTemplate.AircraftType,
                        pairSeed + 43);

                    itineraries.Add(inbound);
                }

                AddFareOffers(offers, criteria, orig, dest, ConnectingTemplate, directDistanceKm, itineraries, expiresAtUtc);
            }
        }

        return offers;
    }

    public async Task<FlightOfferVerificationResult> VerifyOfferAsync(
        FlightOfferVerificationRequest request,
        CancellationToken cancellationToken = default)
    {
        var offers = await SearchOffersAsync(request.Criteria, cancellationToken);
        var match = offers.FirstOrDefault(o =>
            string.Equals(o.OfferId, request.OfferId, StringComparison.Ordinal));

        if (match is null)
        {
            return new FlightOfferVerificationResult(
                false,
                "Selected flight offer is no longer available for the requested route, dates, or passenger mix.",
                null);
        }

        if (request.ExpectedTotalAmount.HasValue)
        {
            var expectedCurrency = string.IsNullOrWhiteSpace(request.ExpectedCurrency)
                ? match.TotalPrice.Currency
                : request.ExpectedCurrency.Trim().ToUpperInvariant();

            if (match.TotalPrice.Amount != request.ExpectedTotalAmount.Value
                || !string.Equals(match.TotalPrice.Currency, expectedCurrency, StringComparison.OrdinalIgnoreCase))
            {
                return new FlightOfferVerificationResult(
                    false,
                    "Flight offer price has changed since selection.",
                    null);
            }
        }

        return new FlightOfferVerificationResult(true, null, match);
    }

    private async Task<List<AirportRow>> ResolveAirportsAsync(
        FlightLocationType locationType,
        string code,
        CancellationToken cancellationToken)
    {
        var trimmed = code?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(trimmed))
            return [];

        var upper = trimmed.ToUpperInvariant();

        var query =
            from a in _dbContext.Airports.AsNoTracking()
            join c in _dbContext.Cities.AsNoTracking() on a.CityId equals c.Id
            join co in _dbContext.Countries.AsNoTracking() on c.CountryId equals co.Id
            where a.IsActive && c.IsActive && co.IsActive
            select new { Airport = a, City = c, Country = co };

        if (locationType == FlightLocationType.Airport)
        {
            query = query.Where(x => x.Airport.IataCode == upper);
        }
        else
        {
            query = query.Where(x =>
                (x.City.IataCode != null && x.City.IataCode == upper)
                || EF.Functions.ILike(x.City.Name, trimmed));
        }

        return await query
            .OrderBy(x => x.Airport.IataCode)
            .Select(x => new AirportRow(
                x.Airport.Id,
                x.Airport.IataCode,
                x.Airport.Name,
                x.City.Name,
                x.City.IataCode,
                x.Country.Name,
                x.Airport.Location.Latitude,
                x.Airport.Location.Longitude))
            .ToListAsync(cancellationToken);
    }

    private static void AddFareOffers(
        List<FlightOfferDto> offers,
        FlightSearchCriteria criteria,
        AirportRow orig,
        AirportRow dest,
        FlightTemplate template,
        double distanceKm,
        List<FlightItineraryDto> itineraries,
        DateTime expiresAtUtc)
    {
        var cabinMultiplier = criteria.CabinClass switch
        {
            CabinClass.PremiumEconomy => 1.45m,
            CabinClass.Business => 2.60m,
            CabinClass.First => 4.10m,
            _ => 1.00m
        };

        var tripMultiplier = criteria.TripType == TripType.RoundTrip ? 1.85m : 1.00m;
        var baseDistancePrice = Math.Max(49m, (decimal)distanceKm * 0.085m + 35m);

        foreach (var fare in FareTemplates)
        {
            var adultUnitBase = decimal.Round(
                baseDistancePrice * cabinMultiplier * template.PriceMultiplier * tripMultiplier * fare.Multiplier,
                2,
                MidpointRounding.AwayFromZero);

            var breakdowns = new List<PassengerPriceBreakdownDto>();

            AddPassengerBreakdown(breakdowns, PassengerType.Adult, criteria.Adults, adultUnitBase, 0.18m, 22m);

            if (criteria.Children > 0)
            {
                var childUnitBase = decimal.Round(adultUnitBase * 0.75m, 2, MidpointRounding.AwayFromZero);
                AddPassengerBreakdown(breakdowns, PassengerType.Child, criteria.Children, childUnitBase, 0.18m, 18m);
            }

            if (criteria.Infants > 0)
            {
                var infantUnitBase = decimal.Round(adultUnitBase * 0.15m, 2, MidpointRounding.AwayFromZero);
                AddPassengerBreakdown(breakdowns, PassengerType.Infant, criteria.Infants, infantUnitBase, 0.10m, 8m);
            }

            var totalBaseFare = breakdowns.Sum(b => decimal.Round(b.UnitBaseFare.Amount * b.Count, 2, MidpointRounding.AwayFromZero));
            var totalTaxes = breakdowns.Sum(b => decimal.Round(b.UnitTaxesAndFees.Amount * b.Count, 2, MidpointRounding.AwayFromZero));
            var totalPrice = breakdowns.Sum(b => b.LineTotal.Amount);

            var offerId =
                $"mockflt:{(int)criteria.TripType}:{orig.IataCode}:{dest.IataCode}:{criteria.DepartureDate:yyyyMMdd}:{(criteria.ReturnDate.HasValue ? criteria.ReturnDate.Value.ToString("yyyyMMdd") : "NONE")}:{(int)criteria.CabinClass}:{template.Index}:{(int)fare.FareType}:{criteria.Adults}-{criteria.Children}-{criteria.Infants}";

            var fareDto = new FareDetailsDto(
                fare.FareType,
                fare.FamilyName,
                fare.IsRefundable,
                fare.FreeCancellationHoursBeforeDeparture,
                fare.RefundPenaltyPercentage,
                fare.IsChangeable,
                fare.SeatSelectionIncluded);

            var baggages = new List<BaggageAllowanceDto>
            {
                new(
                    BaggageType.Cabin,
                    fare.CabinBags,
                    fare.CabinWeightKg,
                    $"{fare.CabinBags}x {fare.CabinWeightKg} kg cabin bag"),
                new(
                    BaggageType.Checked,
                    fare.CheckedBags,
                    fare.CheckedBags > 0 ? fare.CheckedWeightKg : null,
                    fare.CheckedBags > 0
                        ? $"{fare.CheckedBags}x {fare.CheckedWeightKg} kg checked bag"
                        : "No checked baggage included")
            };

            offers.Add(new FlightOfferDto(
                offerId,
                "Mock",
                criteria.TripType,
                criteria.CabinClass,
                expiresAtUtc,
                fareDto,
                new MoneyDto(totalBaseFare, Currency),
                new MoneyDto(totalTaxes, Currency),
                new MoneyDto(totalPrice, Currency),
                breakdowns,
                baggages,
                itineraries));
        }
    }

    private static void AddPassengerBreakdown(
        List<PassengerPriceBreakdownDto> list,
        PassengerType type,
        int count,
        decimal unitBase,
        decimal taxRate,
        decimal fixedFee)
    {
        var unitTaxes = decimal.Round(unitBase * taxRate + fixedFee, 2, MidpointRounding.AwayFromZero);
        var unitTotal = unitBase + unitTaxes;
        var lineTotal = decimal.Round(unitTotal * count, 2, MidpointRounding.AwayFromZero);

        list.Add(new PassengerPriceBreakdownDto(
            type,
            count,
            new MoneyDto(unitBase, Currency),
            new MoneyDto(unitTaxes, Currency),
            new MoneyDto(unitTotal, Currency),
            new MoneyDto(lineTotal, Currency)));
    }

    private static FlightItineraryDto BuildDirectItinerary(
        int itineraryOrder,
        ItineraryDirection direction,
        AirportRow orig,
        AirportRow dest,
        AirlineRow airline,
        DateOnly departureDate,
        int depHour,
        int depMinute,
        double distanceKm,
        CabinClass cabinClass,
        string aircraftType,
        int flightNumSeed)
    {
        var depUtc = BuildScheduleTime(departureDate, depHour, depMinute);
        var durationMinutes = Math.Max(55, (int)Math.Round(distanceKm / 820.0 * 60.0 + 35.0));
        var arrUtc = depUtc.AddMinutes(durationMinutes);
        var flightNumber = $"{airline.IataCode}{100 + (flightNumSeed % 899)}";

        var segment = new FlightSegmentDto(
            1,
            airline.IataCode,
            airline.Name,
            airline.IataCode,
            airline.Name,
            flightNumber,
            orig.IataCode,
            orig.Name,
            orig.CityName,
            dest.IataCode,
            dest.Name,
            dest.CityName,
            depUtc,
            arrUtc,
            durationMinutes,
            cabinClass,
            aircraftType);

        return new FlightItineraryDto(
            itineraryOrder,
            direction,
            durationMinutes,
            0,
            [segment]);
    }

    private static FlightItineraryDto BuildConnectingItinerary(
        int itineraryOrder,
        ItineraryDirection direction,
        AirportRow orig,
        AirportRow hub,
        AirportRow dest,
        AirlineRow airline,
        DateOnly departureDate,
        int depHour,
        int depMinute,
        CabinClass cabinClass,
        string aircraftType,
        int flightNumSeed)
    {
        var leg1Dist = CalculateDistanceKm(orig.Latitude, orig.Longitude, hub.Latitude, hub.Longitude);
        var leg2Dist = CalculateDistanceKm(hub.Latitude, hub.Longitude, dest.Latitude, dest.Longitude);

        var leg1Duration = Math.Max(50, (int)Math.Round(leg1Dist / 820.0 * 60.0 + 30.0));
        var leg2Duration = Math.Max(50, (int)Math.Round(leg2Dist / 820.0 * 60.0 + 30.0));
        var layoverMinutes = 95;

        var leg1Dep = BuildScheduleTime(departureDate, depHour, depMinute);
        var leg1Arr = leg1Dep.AddMinutes(leg1Duration);
        var leg2Dep = leg1Arr.AddMinutes(layoverMinutes);
        var leg2Arr = leg2Dep.AddMinutes(leg2Duration);

        var seg1 = new FlightSegmentDto(
            1,
            airline.IataCode,
            airline.Name,
            airline.IataCode,
            airline.Name,
            $"{airline.IataCode}{200 + (flightNumSeed % 799)}",
            orig.IataCode,
            orig.Name,
            orig.CityName,
            hub.IataCode,
            hub.Name,
            hub.CityName,
            leg1Dep,
            leg1Arr,
            leg1Duration,
            cabinClass,
            aircraftType);

        var seg2 = new FlightSegmentDto(
            2,
            airline.IataCode,
            airline.Name,
            airline.IataCode,
            airline.Name,
            $"{airline.IataCode}{300 + ((flightNumSeed + 17) % 699)}",
            hub.IataCode,
            hub.Name,
            hub.CityName,
            dest.IataCode,
            dest.Name,
            dest.CityName,
            leg2Dep,
            leg2Arr,
            leg2Duration,
            cabinClass,
            aircraftType);

        var totalDuration = (int)Math.Round((leg2Arr - leg1Dep).TotalMinutes, MidpointRounding.AwayFromZero);

        return new FlightItineraryDto(
            itineraryOrder,
            direction,
            totalDuration,
            1,
            [seg1, seg2]);
    }

    private static AirportRow? SelectBestHub(AirportRow orig, AirportRow dest, List<AirportRow> hubs)
    {
        return hubs
            .Where(h => h.Id != orig.Id
                        && h.Id != dest.Id
                        && !string.Equals(h.CityName, orig.CityName, StringComparison.OrdinalIgnoreCase)
                        && !string.Equals(h.CityName, dest.CityName, StringComparison.OrdinalIgnoreCase))
            .OrderBy(h =>
                CalculateDistanceKm(orig.Latitude, orig.Longitude, h.Latitude, h.Longitude)
                + CalculateDistanceKm(h.Latitude, h.Longitude, dest.Latitude, dest.Longitude))
            .FirstOrDefault();
    }

    private static DateTime BuildScheduleTime(DateOnly date, int hour, int minute) =>
        DateTime.SpecifyKind(date.ToDateTime(new TimeOnly(hour, minute)), DateTimeKind.Utc);

    private static int ComputeStableHash(string a, string b)
    {
        unchecked
        {
            var hash = 17;
            foreach (var ch in a) hash = hash * 31 + ch;
            foreach (var ch in b) hash = hash * 31 + ch;
            return Math.Abs(hash);
        }
    }

    private static double CalculateDistanceKm(double lat1, double lon1, double lat2, double lon2)
    {
        const double EarthRadiusKm = 6371.0;
        var dLat = (lat2 - lat1) * (Math.PI / 180.0);
        var dLon = (lon2 - lon1) * (Math.PI / 180.0);

        var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2)
                + Math.Cos(lat1 * (Math.PI / 180.0)) * Math.Cos(lat2 * (Math.PI / 180.0))
                * Math.Sin(dLon / 2) * Math.Sin(dLon / 2);

        var c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
        return Math.Max(150.0, EarthRadiusKm * c);
    }
}
