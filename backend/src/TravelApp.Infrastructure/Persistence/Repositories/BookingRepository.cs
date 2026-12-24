using Microsoft.EntityFrameworkCore;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Bookings.Models;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;

namespace TravelApp.Infrastructure.Persistence.Repositories;

public class BookingRepository : IBookingRepository
{
    private readonly ApplicationDbContext _dbContext;

    public BookingRepository(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task AddAsync(Booking booking, CancellationToken cancellationToken = default)
    {
        await _dbContext.Bookings.AddAsync(booking, cancellationToken);
    }

    public Task<Booking?> GetByIdWithDetailsAsync(
        Guid bookingId,
        CancellationToken cancellationToken = default) =>
        _dbContext.Bookings
            .Include(b => b.HotelDetail)
            .Include(b => b.Guests)
            .Include(b => b.FlightDetail!)
                .ThenInclude(f => f.Passengers)
            .FirstOrDefaultAsync(b => b.Id == bookingId, cancellationToken);

    public Task<Booking?> GetByReferenceWithDetailsAsync(
        string bookingReference,
        CancellationToken cancellationToken = default)
    {
        var normalized = bookingReference.Trim().ToUpperInvariant();
        return _dbContext.Bookings
            .Include(b => b.HotelDetail)
            .Include(b => b.Guests)
            .Include(b => b.FlightDetail!)
                .ThenInclude(f => f.Passengers)
            .FirstOrDefaultAsync(b => b.BookingReference == normalized, cancellationToken);
    }

    public async Task<IReadOnlyList<BookingListItemDto>> GetUserBookingsAsync(
        Guid userId,
        BookingStatus? status,
        CancellationToken cancellationToken = default)
    {
        var query = _dbContext.Bookings
            .AsNoTracking()
            .Where(b => b.UserId == userId);

        if (status.HasValue)
            query = query.Where(b => b.Status == status.Value);

        return await query
            .OrderByDescending(b => b.CreatedAtUtc)
            .Select(b => new BookingListItemDto(
                b.Id,
                b.BookingReference,
                b.BookingType,
                b.Status,
                new MoneyDto(b.TotalAmount.Amount, b.TotalAmount.Currency),
                b.HotelDetail != null ? b.HotelDetail.HotelNameSnapshot : null,
                b.HotelDetail != null ? b.HotelDetail.RoomTypeNameSnapshot : null,
                b.HotelDetail != null ? b.HotelDetail.StayDates.CheckIn : null,
                b.HotelDetail != null ? b.HotelDetail.StayDates.CheckOut : null,
                b.HotelDetail != null ? b.HotelDetail.Rooms : null,
                b.CreatedAtUtc,
                b.FlightDetail != null
                    ? new FlightBookingListSummaryDto(
                        b.FlightDetail.TripType,
                        b.FlightDetail.CabinClass,
                        b.FlightDetail.OriginAirportCode,
                        b.FlightDetail.OriginCityName,
                        b.FlightDetail.DestinationAirportCode,
                        b.FlightDetail.DestinationCityName,
                        b.FlightDetail.DepartureAtUtc,
                        b.FlightDetail.ReturnDepartureAtUtc,
                        b.FlightDetail.PrimaryAirlineCode,
                        b.FlightDetail.PrimaryAirlineName,
                        b.FlightDetail.PassengerCount,
                        b.FlightDetail.OutboundStops,
                        b.FlightDetail.FareDetails.FareType,
                        b.FlightDetail.DemoTicketReference)
                    : null))
            .ToListAsync(cancellationToken);
    }

    public async Task<int?> LockRoomTypeAndGetTotalRoomCountAsync(
        Guid roomTypeId,
        CancellationToken cancellationToken = default)
    {
        var counts = await _dbContext.Database
            .SqlQueryRaw<int>(
                "SELECT \"TotalRoomCount\" AS \"Value\" FROM \"RoomTypes\" WHERE \"Id\" = {0} AND \"IsActive\" = true FOR UPDATE",
                roomTypeId)
            .ToListAsync(cancellationToken);

        return counts.Count == 0 ? null : counts[0];
    }

    public async Task<int> GetOverlappingBookedRoomsCountAsync(
        Guid roomTypeId,
        DateOnly checkIn,
        DateOnly checkOut,
        CancellationToken cancellationToken = default)
    {
        return await (
            from d in _dbContext.HotelBookings.AsNoTracking()
            join b in _dbContext.Bookings.AsNoTracking() on d.BookingId equals b.Id
            where d.RoomTypeId == roomTypeId
                  && (b.Status == BookingStatus.Pending || b.Status == BookingStatus.Confirmed)
                  && d.StayDates.CheckIn < checkOut
                  && d.StayDates.CheckOut > checkIn
            select d.Rooms)
            .SumAsync(cancellationToken);
    }
}
