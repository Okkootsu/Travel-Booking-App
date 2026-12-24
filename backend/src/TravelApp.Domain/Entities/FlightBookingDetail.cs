using TravelApp.Domain.Common;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Domain.Entities;

public class FlightBookingDetail : BaseEntity
{
    public const int MaxTotalPassengers = 9;

    private readonly List<BookingPassenger> _passengers = new();
    private readonly List<BookedItinerary> _itineraries = new();
    private readonly List<BookedBaggageAllowance> _baggageAllowances = new();
    private readonly List<BookedPassengerFare> _passengerFares = new();

    public Guid BookingId { get; private set; }
    public TripType TripType { get; private set; }
    public CabinClass CabinClass { get; private set; }
    public string ProviderCode { get; private set; } = null!;
    public string OfferId { get; private set; } = null!;
    public string? DemoTicketReference { get; private set; }

    public string OriginAirportCode { get; private set; } = null!;
    public string OriginCityName { get; private set; } = null!;
    public string DestinationAirportCode { get; private set; } = null!;
    public string DestinationCityName { get; private set; } = null!;
    public DateTime DepartureAtUtc { get; private set; }
    public DateTime? ReturnDepartureAtUtc { get; private set; }
    public string PrimaryAirlineCode { get; private set; } = null!;
    public string PrimaryAirlineName { get; private set; } = null!;
    public int PassengerCount { get; private set; }
    public int OutboundStops { get; private set; }

    public BookedFareDetails FareDetails { get; private set; } = null!;
    public Money BaseFare { get; private set; } = null!;
    public Money TaxesAndFees { get; private set; } = null!;
    public Money TotalPrice { get; private set; } = null!;

    public IReadOnlyCollection<BookingPassenger> Passengers => _passengers.AsReadOnly();
    public IReadOnlyCollection<BookedItinerary> Itineraries => _itineraries.AsReadOnly();
    public IReadOnlyCollection<BookedBaggageAllowance> BaggageAllowances => _baggageAllowances.AsReadOnly();
    public IReadOnlyCollection<BookedPassengerFare> PassengerFares => _passengerFares.AsReadOnly();

    private FlightBookingDetail() { }

    internal FlightBookingDetail(
        Guid bookingId,
        TripType tripType,
        CabinClass cabinClass,
        string providerCode,
        string offerId,
        BookedFareDetails fareDetails,
        Money baseFare,
        Money taxesAndFees,
        Money totalPrice,
        IEnumerable<BookedItinerary> itineraries,
        IEnumerable<BookedBaggageAllowance> baggageAllowances,
        IEnumerable<BookedPassengerFare> passengerFares,
        IEnumerable<(PassengerType PassengerType, string FirstName, string LastName, DateOnly DateOfBirth, string? Email, bool IsPrimary)> passengers)
    {
        if (bookingId == Guid.Empty)
            throw new DomainException("BookingId is required.");

        if (!Enum.IsDefined(tripType))
            throw new DomainException("Invalid trip type.");

        if (!Enum.IsDefined(cabinClass))
            throw new DomainException("Invalid cabin class.");

        if (string.IsNullOrWhiteSpace(providerCode))
            throw new DomainException("ProviderCode is required.");

        if (string.IsNullOrWhiteSpace(offerId))
            throw new DomainException("OfferId is required.");

        FareDetails = (fareDetails ?? throw new DomainException("FareDetails is required.")).Copy();
        BaseFare = (baseFare ?? throw new DomainException("BaseFare is required.")).Copy();
        TaxesAndFees = (taxesAndFees ?? throw new DomainException("TaxesAndFees is required.")).Copy();
        TotalPrice = (totalPrice ?? throw new DomainException("TotalPrice is required.")).Copy();

        if (TotalPrice != BaseFare.Add(TaxesAndFees))
            throw new DomainException("TotalPrice must equal BaseFare + TaxesAndFees.");

        var itineraryList = (itineraries ?? throw new DomainException("Itineraries are required."))
            .OrderBy(i => i.ItineraryOrder)
            .ToList();

        ValidateItineraries(tripType, itineraryList);

        var passengerInputs = passengers?.ToList() ?? throw new DomainException("At least one passenger is required.");
        ValidatePassengers(passengerInputs);

        var baggageList = (baggageAllowances ?? Array.Empty<BookedBaggageAllowance>())
            .Select(b => b.Copy())
            .ToList();

        if (baggageList.Select(b => b.Type).Distinct().Count() != baggageList.Count)
            throw new DomainException("Duplicate baggage allowance types are not allowed.");

        var fareBreakdownList = (passengerFares ?? throw new DomainException("Passenger fare breakdown is required."))
            .Select(f => f.Copy())
            .ToList();

        ValidatePassengerFares(passengerInputs, fareBreakdownList, BaseFare, TaxesAndFees, TotalPrice);

        BookingId = bookingId;
        TripType = tripType;
        CabinClass = cabinClass;
        ProviderCode = providerCode.Trim();
        OfferId = offerId.Trim();

        _itineraries.AddRange(itineraryList);
        _baggageAllowances.AddRange(baggageList);
        _passengerFares.AddRange(fareBreakdownList);

        var hasPrimary = false;
        foreach (var p in passengerInputs)
        {
            var isPrimary = p.IsPrimary && !hasPrimary;
            if (isPrimary)
                hasPrimary = true;

            _passengers.Add(new BookingPassenger(
                Id,
                p.PassengerType,
                p.FirstName,
                p.LastName,
                p.DateOfBirth,
                p.Email,
                isPrimary));
        }

        if (!hasPrimary)
        {
            var firstAdult = _passengers.First(p => p.PassengerType == PassengerType.Adult);
            firstAdult.SetPrimary(true);
        }

        var outbound = _itineraries[0];
        var outboundFirst = outbound.Segments.OrderBy(s => s.SegmentOrder).First();
        var outboundLast = outbound.Segments.OrderBy(s => s.SegmentOrder).Last();

        OriginAirportCode = outboundFirst.OriginAirportCode;
        OriginCityName = outboundFirst.OriginCityName;
        DestinationAirportCode = outboundLast.DestinationAirportCode;
        DestinationCityName = outboundLast.DestinationCityName;
        DepartureAtUtc = outboundFirst.DepartureAtUtc;
        ReturnDepartureAtUtc = _itineraries.Count > 1
            ? _itineraries[1].Segments.OrderBy(s => s.SegmentOrder).First().DepartureAtUtc
            : null;
        PrimaryAirlineCode = outboundFirst.MarketingAirlineCode;
        PrimaryAirlineName = outboundFirst.MarketingAirlineName;
        PassengerCount = _passengers.Count;
        OutboundStops = outbound.StopsCount;
    }

    internal void IssueDemoTicketReference(DateTime utcNow)
    {
        if (!string.IsNullOrWhiteSpace(DemoTicketReference))
            return;

        DemoTicketReference = $"ETKT-{utcNow:yyyyMMdd}-{Guid.NewGuid().ToString("N")[..8].ToUpperInvariant()}";
        UpdatedAtUtc = utcNow;
    }

    internal Money CalculateCancellationRefund(DateTime utcNow)
    {
        if (!FareDetails.IsRefundable || FareDetails.FareType == FlightFareType.Basic)
            throw new DomainException("This flight fare is non-refundable and cannot be cancelled.");

        if (utcNow >= DepartureAtUtc)
            throw new DomainException("Cannot cancel a flight booking on or after departure.");

        if (FareDetails.FareType == FlightFareType.Flex && FareDetails.FreeCancellationHoursBeforeDeparture.HasValue)
        {
            var freeDeadline = DepartureAtUtc.AddHours(-FareDetails.FreeCancellationHoursBeforeDeparture.Value);
            if (utcNow <= freeDeadline)
                return TotalPrice.Copy();
        }

        var refundableRatio = (100m - FareDetails.RefundPenaltyPercentage) / 100m;
        return TotalPrice.Multiply(refundableRatio);
    }

    private static void ValidateItineraries(TripType tripType, List<BookedItinerary> itineraries)
    {
        if (tripType == TripType.OneWay)
        {
            if (itineraries.Count != 1)
                throw new DomainException("One-way flight booking must have exactly 1 itinerary.");

            if (itineraries[0].ItineraryOrder != 1 || itineraries[0].Direction != ItineraryDirection.Outbound)
                throw new DomainException("One-way itinerary must be Outbound with order 1.");

            return;
        }

        if (itineraries.Count != 2)
            throw new DomainException("Round-trip flight booking must have exactly 2 itineraries.");

        if (itineraries[0].ItineraryOrder != 1 || itineraries[0].Direction != ItineraryDirection.Outbound)
            throw new DomainException("First itinerary must be Outbound with order 1.");

        if (itineraries[1].ItineraryOrder != 2 || itineraries[1].Direction != ItineraryDirection.Inbound)
            throw new DomainException("Second itinerary must be Inbound with order 2.");

        var outboundArrival = itineraries[0].Segments.OrderBy(s => s.SegmentOrder).Last().ArrivalAtUtc;
        var inboundDeparture = itineraries[1].Segments.OrderBy(s => s.SegmentOrder).First().DepartureAtUtc;
        if (inboundDeparture <= outboundArrival)
            throw new DomainException("Inbound flight departure must be after outbound flight arrival.");
    }

    private static void ValidatePassengers(
        List<(PassengerType PassengerType, string FirstName, string LastName, DateOnly DateOfBirth, string? Email, bool IsPrimary)> passengers)
    {
        if (passengers.Count == 0)
            throw new DomainException("At least one passenger is required.");

        if (passengers.Count > MaxTotalPassengers)
            throw new DomainException($"A flight booking can have at most {MaxTotalPassengers} passengers.");

        var adultCount = passengers.Count(p => p.PassengerType == PassengerType.Adult);
        var infantCount = passengers.Count(p => p.PassengerType == PassengerType.Infant);

        if (adultCount < 1)
            throw new DomainException("At least one adult passenger is required.");

        if (infantCount > adultCount)
            throw new DomainException("Number of infant passengers cannot exceed number of adult passengers.");
    }

    private static void ValidatePassengerFares(
        List<(PassengerType PassengerType, string FirstName, string LastName, DateOnly DateOfBirth, string? Email, bool IsPrimary)> passengers,
        List<BookedPassengerFare> fares,
        Money baseFare,
        Money taxesAndFees,
        Money totalPrice)
    {
        if (fares.Count == 0)
            throw new DomainException("Passenger fare breakdown is required.");

        if (fares.Select(f => f.PassengerType).Distinct().Count() != fares.Count)
            throw new DomainException("Duplicate passenger types in fare breakdown are not allowed.");

        var countsByType = passengers
            .GroupBy(p => p.PassengerType)
            .ToDictionary(g => g.Key, g => g.Count());

        if (fares.Count != countsByType.Count)
            throw new DomainException("Passenger fare breakdown must match booked passenger types.");

        var currency = totalPrice.Currency;
        var baseSum = Money.Zero(currency);
        var taxesSum = Money.Zero(currency);
        var totalSum = Money.Zero(currency);

        foreach (var fare in fares)
        {
            if (!countsByType.TryGetValue(fare.PassengerType, out var expectedCount) || fare.Count != expectedCount)
                throw new DomainException($"Fare breakdown count mismatch for passenger type '{fare.PassengerType}'.");

            baseSum = baseSum.Add(fare.UnitBaseFare.Multiply(fare.Count));
            taxesSum = taxesSum.Add(fare.UnitTaxesAndFees.Multiply(fare.Count));
            totalSum = totalSum.Add(fare.LineTotal);
        }

        if (baseSum != baseFare || taxesSum != taxesAndFees || totalSum != totalPrice)
            throw new DomainException("Passenger fare breakdown totals must match flight detail totals.");
    }
}
