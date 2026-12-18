using MediatR;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Bookings.Models;
using TravelApp.Application.Features.Flights.Models;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Application.Features.Bookings.Commands.CreateFlightBooking;

public class CreateFlightBookingCommandHandler : IRequestHandler<CreateFlightBookingCommand, BookingDetailsDto>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly IFlightOfferProvider _flightOfferProvider;
    private readonly IBookingRepository _bookingRepository;
    private readonly IUnitOfWork _unitOfWork;

    public CreateFlightBookingCommandHandler(
        ICurrentUserService currentUserService,
        IFlightOfferProvider flightOfferProvider,
        IBookingRepository bookingRepository,
        IUnitOfWork unitOfWork)
    {
        _currentUserService = currentUserService;
        _flightOfferProvider = flightOfferProvider;
        _bookingRepository = bookingRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<BookingDetailsDto> Handle(
        CreateFlightBookingCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required to create a booking.");

        var adults = request.Passengers.Count(p => p.PassengerType == PassengerType.Adult);
        var children = request.Passengers.Count(p => p.PassengerType == PassengerType.Child);
        var infants = request.Passengers.Count(p => p.PassengerType == PassengerType.Infant);

        var criteria = new FlightSearchCriteria(
            request.TripType,
            request.OriginType,
            request.OriginCode.Trim().ToUpperInvariant(),
            request.DestinationType,
            request.DestinationCode.Trim().ToUpperInvariant(),
            request.DepartureDate,
            request.ReturnDate,
            adults,
            children,
            infants,
            request.CabinClass);

        var verification = await _flightOfferProvider.VerifyOfferAsync(
            new FlightOfferVerificationRequest(
                request.OfferId,
                criteria,
                request.ExpectedTotalAmount,
                request.ExpectedCurrency),
            cancellationToken);

        if (!verification.IsValid || verification.VerifiedOffer is null)
        {
            throw new InvalidOperationException(
                verification.FailureReason ?? "Selected flight offer is no longer available.");
        }

        var offer = verification.VerifiedOffer;

        var fareDetails = BookedFareDetails.Create(
            offer.FareDetails.FareType,
            offer.FareDetails.FareFamilyName,
            offer.FareDetails.IsRefundable,
            offer.FareDetails.FreeCancellationHoursBeforeDeparture,
            offer.FareDetails.RefundPenaltyPercentage,
            offer.FareDetails.IsChangeable,
            offer.FareDetails.SeatSelectionIncluded);

        var itineraries = offer.Itineraries
            .OrderBy(i => i.ItineraryOrder)
            .Select(i => BookedItinerary.Create(
                i.ItineraryOrder,
                i.Direction,
                i.Segments.Select(s => BookedSegment.Create(
                    s.SegmentOrder,
                    s.MarketingAirlineCode,
                    s.MarketingAirlineName,
                    s.OperatingAirlineCode,
                    s.OperatingAirlineName,
                    s.FlightNumber,
                    s.OriginAirportCode,
                    s.OriginAirportName,
                    s.OriginCityName,
                    s.DestinationAirportCode,
                    s.DestinationAirportName,
                    s.DestinationCityName,
                    s.DepartureAtUtc,
                    s.ArrivalAtUtc,
                    s.DurationMinutes,
                    s.CabinClass,
                    s.AircraftType))))
            .ToList();

        var baggages = offer.BaggageAllowances
            .Select(b => BookedBaggageAllowance.Create(b.Type, b.Quantity, b.MaxWeightKg, b.Description))
            .ToList();

        var passengerFares = offer.PassengerBreakdowns
            .Select(pf => BookedPassengerFare.Create(
                pf.PassengerType,
                pf.Count,
                Money.Create(pf.UnitBaseFare.Amount, pf.UnitBaseFare.Currency),
                Money.Create(pf.UnitTaxesAndFees.Amount, pf.UnitTaxesAndFees.Currency),
                Money.Create(pf.UnitTotal.Amount, pf.UnitTotal.Currency),
                Money.Create(pf.LineTotal.Amount, pf.LineTotal.Currency)))
            .ToList();

        var booking = Booking.CreateFlightBooking(
            userId,
            request.ContactEmail,
            request.ContactPhone,
            request.SpecialRequests,
            offer.TripType,
            offer.CabinClass,
            offer.ProviderCode,
            offer.OfferId,
            fareDetails,
            Money.Create(offer.BaseFare.Amount, offer.BaseFare.Currency),
            Money.Create(offer.TaxesAndFees.Amount, offer.TaxesAndFees.Currency),
            Money.Create(offer.TotalPrice.Amount, offer.TotalPrice.Currency),
            itineraries,
            baggages,
            passengerFares,
            request.Passengers.Select(p => (p.PassengerType, p.FirstName, p.LastName, p.DateOfBirth, p.Email, p.IsPrimary)));

        return await _unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            await _bookingRepository.AddAsync(booking, ct);
            await _unitOfWork.SaveChangesAsync(ct);

            return booking.ToDetailsDto(null);
        }, cancellationToken);
    }
}
