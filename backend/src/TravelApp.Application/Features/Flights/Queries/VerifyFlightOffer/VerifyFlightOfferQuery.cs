using FluentValidation;
using MediatR;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Flights.Models;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Flights.Queries.VerifyFlightOffer;

public sealed record VerifyFlightOfferQuery(
    string OfferId,
    FlightSearchCriteria Criteria,
    decimal? ExpectedTotalAmount = null,
    string? ExpectedCurrency = null) : IRequest<FlightOfferDto>;

public class VerifyFlightOfferQueryValidator : AbstractValidator<VerifyFlightOfferQuery>
{
    public VerifyFlightOfferQueryValidator()
    {
        RuleFor(x => x.OfferId)
            .NotEmpty()
            .WithMessage("OfferId is required.");

        RuleFor(x => x.Criteria)
            .NotNull()
            .WithMessage("Search criteria are required.");

        When(x => x.Criteria is not null, () =>
        {
            RuleFor(x => x.Criteria.OriginCode).NotEmpty();
            RuleFor(x => x.Criteria.DestinationCode).NotEmpty();
            RuleFor(x => x.Criteria.DepartureDate)
                .Must(d => d >= DateOnly.FromDateTime(DateTime.UtcNow))
                .WithMessage("Departure date cannot be in the past.");
            RuleFor(x => x.Criteria.ReturnDate)
                .NotNull()
                .When(x => x.Criteria.TripType == TripType.RoundTrip)
                .WithMessage("Return date is required for round-trip flights.");
            RuleFor(x => x.Criteria.Adults).GreaterThanOrEqualTo(1);
            RuleFor(x => x.Criteria)
                .Must(c => c.Infants <= c.Adults)
                .WithMessage("Number of infants cannot exceed number of adults.");
            RuleFor(x => x.Criteria)
                .Must(c => c.Adults + c.Children + c.Infants <= FlightBookingDetail.MaxTotalPassengers)
                .WithMessage($"Total passengers cannot exceed {FlightBookingDetail.MaxTotalPassengers}.");
        });
    }
}

public class VerifyFlightOfferQueryHandler : IRequestHandler<VerifyFlightOfferQuery, FlightOfferDto>
{
    private readonly IFlightOfferProvider _flightOfferProvider;

    public VerifyFlightOfferQueryHandler(IFlightOfferProvider flightOfferProvider)
    {
        _flightOfferProvider = flightOfferProvider;
    }

    public async Task<FlightOfferDto> Handle(
        VerifyFlightOfferQuery request,
        CancellationToken cancellationToken)
    {
        var result = await _flightOfferProvider.VerifyOfferAsync(
            new FlightOfferVerificationRequest(
                request.OfferId,
                request.Criteria,
                request.ExpectedTotalAmount,
                request.ExpectedCurrency),
            cancellationToken);

        if (!result.IsValid || result.VerifiedOffer is null)
        {
            throw new InvalidOperationException(
                result.FailureReason ?? "Selected flight offer is no longer available.");
        }

        return result.VerifiedOffer;
    }
}
