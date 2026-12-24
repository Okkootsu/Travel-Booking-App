using TravelApp.Application.Features.Reviews.Models;
using TravelApp.Domain.Entities;

namespace TravelApp.Application.Common.Interfaces;

public interface IReviewRepository
{
    Task<Review?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);

    Task<Review?> GetByBookingIdAsync(Guid bookingId, CancellationToken cancellationToken = default);

    Task<Hotel?> GetHotelByIdForUpdateAsync(Guid hotelId, CancellationToken cancellationToken = default);

    Task<HotelReviewsSummaryDto> GetHotelReviewsAsync(
        Guid hotelId,
        Guid? currentUserId,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<MyReviewDto>> GetUserReviewsAsync(
        Guid userId,
        CancellationToken cancellationToken = default);

    Task<(decimal AverageRating, int ReviewCount)> GetPublishedRatingSummaryAsync(
        Guid hotelId,
        CancellationToken cancellationToken = default);

    Task AddAsync(Review review, CancellationToken cancellationToken = default);

    void Remove(Review review);
}
