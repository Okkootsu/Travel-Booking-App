using TravelApp.Application.Features.Bookings.Models;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Common.Interfaces;

public interface IBookingRepository
{
    Task AddAsync(Booking booking, CancellationToken cancellationToken = default);

    Task<Booking?> GetByIdWithDetailsAsync(
        Guid bookingId,
        CancellationToken cancellationToken = default);

    Task<Booking?> GetByReferenceWithDetailsAsync(
        string bookingReference,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<BookingListItemDto>> GetUserBookingsAsync(
        Guid userId,
        BookingStatus? status,
        CancellationToken cancellationToken = default);

    Task<int?> LockRoomTypeAndGetTotalRoomCountAsync(
        Guid roomTypeId,
        CancellationToken cancellationToken = default);

    Task<int> GetOverlappingBookedRoomsCountAsync(
        Guid roomTypeId,
        DateOnly checkIn,
        DateOnly checkOut,
        CancellationToken cancellationToken = default);
}
