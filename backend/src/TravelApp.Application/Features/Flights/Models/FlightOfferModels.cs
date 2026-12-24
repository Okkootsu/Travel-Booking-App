using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Flights.Models;

public enum FlightSortBy
{
    PriceAsc = 1,
    PriceDesc = 2,
    DurationAsc = 3,
    DepartureAsc = 4,
    ArrivalAsc = 5
}

public sealed record FlightSearchCriteria(
    TripType TripType,
    FlightLocationType OriginType,
    string OriginCode,
    FlightLocationType DestinationType,
    string DestinationCode,
    DateOnly DepartureDate,
    DateOnly? ReturnDate,
    int Adults,
    int Children,
    int Infants,
    CabinClass CabinClass);

public sealed record FareDetailsDto(
    FlightFareType FareType,
    string FareFamilyName,
    bool IsRefundable,
    int? FreeCancellationHoursBeforeDeparture,
    decimal RefundPenaltyPercentage,
    bool IsChangeable,
    bool SeatSelectionIncluded);

public sealed record BaggageAllowanceDto(
    BaggageType Type,
    int Quantity,
    int? MaxWeightKg,
    string? Description);

public sealed record PassengerPriceBreakdownDto(
    PassengerType PassengerType,
    int Count,
    MoneyDto UnitBaseFare,
    MoneyDto UnitTaxesAndFees,
    MoneyDto UnitTotal,
    MoneyDto LineTotal);

public sealed record FlightSegmentDto(
    int SegmentOrder,
    string MarketingAirlineCode,
    string MarketingAirlineName,
    string? OperatingAirlineCode,
    string? OperatingAirlineName,
    string FlightNumber,
    string OriginAirportCode,
    string OriginAirportName,
    string OriginCityName,
    string DestinationAirportCode,
    string DestinationAirportName,
    string DestinationCityName,
    DateTime DepartureAtUtc,
    DateTime ArrivalAtUtc,
    int DurationMinutes,
    CabinClass CabinClass,
    string? AircraftType);

public sealed record FlightItineraryDto(
    int ItineraryOrder,
    ItineraryDirection Direction,
    int TotalDurationMinutes,
    int StopsCount,
    IReadOnlyList<FlightSegmentDto> Segments);

public sealed record FlightOfferDto(
    string OfferId,
    string ProviderCode,
    TripType TripType,
    CabinClass CabinClass,
    DateTime ExpiresAtUtc,
    FareDetailsDto FareDetails,
    MoneyDto BaseFare,
    MoneyDto TaxesAndFees,
    MoneyDto TotalPrice,
    IReadOnlyList<PassengerPriceBreakdownDto> PassengerBreakdowns,
    IReadOnlyList<BaggageAllowanceDto> BaggageAllowances,
    IReadOnlyList<FlightItineraryDto> Itineraries);

public sealed record FlightOfferVerificationRequest(
    string OfferId,
    FlightSearchCriteria Criteria,
    decimal? ExpectedTotalAmount = null,
    string? ExpectedCurrency = null);

public sealed record FlightOfferVerificationResult(
    bool IsValid,
    string? FailureReason,
    FlightOfferDto? VerifiedOffer);
