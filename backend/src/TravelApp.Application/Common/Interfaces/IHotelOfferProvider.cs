using TravelApp.Application.Features.Hotels.Models;

namespace TravelApp.Application.Common.Interfaces;

public interface IHotelOfferProvider
{
    Task<IReadOnlyDictionary<Guid, HotelLowestOfferSummary>> GetLowestOffersAsync(
        IReadOnlyList<Guid> hotelIds,
        HotelOfferCriteria criteria,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<RoomOfferDto>> GetRoomOffersAsync(
        Guid hotelId,
        HotelOfferCriteria criteria,
        CancellationToken cancellationToken = default);

    Task<OfferVerificationResult> VerifyOfferAsync(
        OfferVerificationRequest request,
        CancellationToken cancellationToken = default);
}
