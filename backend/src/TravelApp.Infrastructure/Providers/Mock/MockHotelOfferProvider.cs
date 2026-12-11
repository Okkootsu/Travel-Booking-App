using Microsoft.EntityFrameworkCore;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Domain.Enums;
using TravelApp.Domain.ValueObjects;
using TravelApp.Infrastructure.Persistence;

namespace TravelApp.Infrastructure.Providers.Mock;

public class MockHotelOfferProvider : IHotelOfferProvider
{
    private sealed record RatePlanTemplate(
        string Code,
        string Name,
        MealPlan MealPlan,
        CancellationPolicy CancellationPolicy,
        decimal Multiplier);

    private sealed record RoomCatalogRow(
        Guid Id,
        Guid HotelId,
        string Name,
        int MaxAdults,
        int MaxChildren,
        int MaxTotalGuests,
        decimal BaseNightlyAmount,
        string Currency,
        int TotalRoomCount);

    private static readonly RatePlanTemplate[] RatePlans =
    [
        new("STD-NR", "Standard Rate — Non-Refundable", MealPlan.RoomOnly, CancellationPolicy.NonRefundable(), 1.00m),
        new("FLEX-RO", "Flexible Rate — Free Cancellation", MealPlan.RoomOnly, CancellationPolicy.FreeCancellation(3), 1.12m),
        new("FLEX-BB", "Bed & Breakfast — Free Cancellation", MealPlan.BreakfastIncluded, CancellationPolicy.FreeCancellation(3), 1.25m)
    ];

    private readonly ApplicationDbContext _dbContext;

    public MockHotelOfferProvider(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyDictionary<Guid, HotelLowestOfferSummary>> GetLowestOffersAsync(
        IReadOnlyList<Guid> hotelIds,
        HotelOfferCriteria criteria,
        CancellationToken cancellationToken = default)
    {
        if (hotelIds.Count == 0)
            return new Dictionary<Guid, HotelLowestOfferSummary>();

        var rooms = await LoadEligibleRoomsAsync(hotelIds, criteria, cancellationToken);
        if (rooms.Count == 0)
            return new Dictionary<Guid, HotelLowestOfferSummary>();

        var bookedByRoomType = await LoadBookedCountsAsync(rooms, criteria.StayDates, cancellationToken);
        var summaries = new Dictionary<Guid, HotelLowestOfferSummary>(hotelIds.Count);

        foreach (var group in rooms.GroupBy(r => r.HotelId))
        {
            var offers = group
                .SelectMany(room =>
                {
                    var booked = bookedByRoomType.GetValueOrDefault(room.Id, 0);
                    return BuildRoomOffers(room, criteria, booked);
                })
                .ToList();

            if (offers.Count == 0)
                continue;

            var lowest = offers.OrderBy(o => o.TotalPrice.Amount).First();
            var hasFreeCancellation = offers.Any(o => o.CancellationPolicy.Type == CancellationType.FreeCancellation);

            summaries[group.Key] = new HotelLowestOfferSummary(
                group.Key,
                true,
                lowest.NightlyPrice,
                lowest.TotalPrice,
                hasFreeCancellation);
        }

        return summaries;
    }

    public async Task<IReadOnlyList<RoomOfferDto>> GetRoomOffersAsync(
        Guid hotelId,
        HotelOfferCriteria criteria,
        CancellationToken cancellationToken = default)
    {
        var rooms = await LoadEligibleRoomsAsync([hotelId], criteria, cancellationToken);
        if (rooms.Count == 0)
            return Array.Empty<RoomOfferDto>();

        var bookedByRoomType = await LoadBookedCountsAsync(rooms, criteria.StayDates, cancellationToken);

        return rooms
            .SelectMany(room =>
            {
                var booked = bookedByRoomType.GetValueOrDefault(room.Id, 0);
                return BuildRoomOffers(room, criteria, booked);
            })
            .ToList();
    }

    public async Task<OfferVerificationResult> VerifyOfferAsync(
        OfferVerificationRequest request,
        CancellationToken cancellationToken = default)
    {
        var criteria = new HotelOfferCriteria(
            request.StayDates,
            request.Adults,
            request.Children,
            request.Rooms);

        var offers = await GetRoomOffersAsync(request.HotelId, criteria, cancellationToken);
        var match = offers.FirstOrDefault(o =>
            string.Equals(o.OfferId, request.OfferId, StringComparison.Ordinal)
            || (o.RoomTypeId == request.RoomTypeId
                && string.Equals(o.RatePlanCode, request.RatePlanCode, StringComparison.OrdinalIgnoreCase)));

        if (match is null)
        {
            return new OfferVerificationResult(
                false,
                "Selected room offer is no longer available for the requested dates and occupancy.",
                null);
        }

        return new OfferVerificationResult(true, null, match);
    }

    private async Task<List<RoomCatalogRow>> LoadEligibleRoomsAsync(
        IReadOnlyList<Guid> hotelIds,
        HotelOfferCriteria criteria,
        CancellationToken cancellationToken)
    {
        var adultsPerRoom = (int)Math.Ceiling((double)criteria.Adults / criteria.Rooms);
        var childrenPerRoom = (int)Math.Ceiling((double)criteria.Children / criteria.Rooms);
        var totalGuestsPerRoom = adultsPerRoom + childrenPerRoom;

        return await (
            from r in _dbContext.RoomTypes.AsNoTracking()
            join h in _dbContext.Hotels.AsNoTracking() on r.HotelId equals h.Id
            where hotelIds.Contains(r.HotelId)
                  && h.Status == HotelStatus.Active
                  && r.IsActive
                  && r.Occupancy.MaxAdults >= adultsPerRoom
                  && r.Occupancy.MaxChildren >= childrenPerRoom
                  && r.Occupancy.MaxTotalGuests >= totalGuestsPerRoom
            select new RoomCatalogRow(
                r.Id,
                r.HotelId,
                r.Name,
                r.Occupancy.MaxAdults,
                r.Occupancy.MaxChildren,
                r.Occupancy.MaxTotalGuests,
                r.BaseNightlyPrice.Amount,
                r.BaseNightlyPrice.Currency,
                r.TotalRoomCount))
            .ToListAsync(cancellationToken);
    }

    private async Task<Dictionary<Guid, int>> LoadBookedCountsAsync(
        IReadOnlyList<RoomCatalogRow> rooms,
        DateRange stayDates,
        CancellationToken cancellationToken)
    {
        var roomIds = rooms.Select(r => r.Id).Distinct().ToList();
        if (roomIds.Count == 0)
            return new Dictionary<Guid, int>();

        return await (
            from d in _dbContext.HotelBookings.AsNoTracking()
            join b in _dbContext.Bookings.AsNoTracking() on d.BookingId equals b.Id
            where roomIds.Contains(d.RoomTypeId)
                  && (b.Status == BookingStatus.Pending || b.Status == BookingStatus.Confirmed)
                  && d.StayDates.CheckIn < stayDates.CheckOut
                  && d.StayDates.CheckOut > stayDates.CheckIn
            group d by d.RoomTypeId into g
            select new { RoomTypeId = g.Key, BookedRooms = g.Sum(x => x.Rooms) })
            .ToDictionaryAsync(x => x.RoomTypeId, x => x.BookedRooms, cancellationToken);
    }

    private static IEnumerable<RoomOfferDto> BuildRoomOffers(
        RoomCatalogRow room,
        HotelOfferCriteria criteria,
        int bookedRooms)
    {
        var availableRooms = Math.Max(0, room.TotalRoomCount - bookedRooms);
        if (availableRooms < criteria.Rooms)
            yield break;

        var baseStayAmount = CalculateBaseStayAmount(room.BaseNightlyAmount, criteria.StayDates);
        var nights = criteria.StayDates.Nights;
        var expiresAtUtc = DateTime.UtcNow.AddMinutes(30);

        foreach (var plan in RatePlans)
        {
            var baseSubtotal = decimal.Round(
                baseStayAmount * criteria.Rooms * plan.Multiplier,
                2,
                MidpointRounding.AwayFromZero);

            var taxesAndFees = decimal.Round(
                baseSubtotal * 0.10m + 15m * criteria.Rooms,
                2,
                MidpointRounding.AwayFromZero);

            var totalAmount = baseSubtotal + taxesAndFees;
            var nightlyAmount = decimal.Round(
                totalAmount / (nights * criteria.Rooms),
                2,
                MidpointRounding.AwayFromZero);

            var offerId = $"mock:{room.Id:N}:{plan.Code}:{criteria.StayDates.CheckIn:yyyyMMdd}:{criteria.StayDates.CheckOut:yyyyMMdd}:{criteria.Rooms}";

            yield return new RoomOfferDto(
                offerId,
                room.HotelId,
                room.Id,
                room.Name,
                plan.Code,
                plan.Name,
                plan.MealPlan,
                new CancellationPolicyDto(
                    plan.CancellationPolicy.Type,
                    plan.CancellationPolicy.FreeCancellationDaysBeforeCheckIn,
                    plan.CancellationPolicy.PenaltyPercentage),
                new MoneyDto(nightlyAmount, room.Currency),
                new MoneyDto(baseSubtotal, room.Currency),
                new MoneyDto(taxesAndFees, room.Currency),
                new MoneyDto(totalAmount, room.Currency),
                availableRooms,
                expiresAtUtc);
        }
    }

    private static decimal CalculateBaseStayAmount(decimal baseNightlyAmount, DateRange stayDates)
    {
        decimal total = 0m;
        var current = stayDates.CheckIn;

        for (var i = 0; i < stayDates.Nights; i++)
        {
            var nightly = baseNightlyAmount;

            if (current.DayOfWeek is DayOfWeek.Friday or DayOfWeek.Saturday)
                nightly *= 1.15m;

            if (current.Month is 6 or 7 or 8 or 12)
                nightly *= 1.20m;

            total += nightly;
            current = current.AddDays(1);
        }

        return decimal.Round(total, 2, MidpointRounding.AwayFromZero);
    }
}
