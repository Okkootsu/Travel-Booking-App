using TravelApp.Application.Features.Flights.Models;

namespace TravelApp.Application.Common.Interfaces;

public interface IFlightOfferProvider
{
    Task<IReadOnlyList<FlightOfferDto>> SearchOffersAsync(
        FlightSearchCriteria criteria,
        CancellationToken cancellationToken = default);

    Task<FlightOfferVerificationResult> VerifyOfferAsync(
        FlightOfferVerificationRequest request,
        CancellationToken cancellationToken = default);
}
