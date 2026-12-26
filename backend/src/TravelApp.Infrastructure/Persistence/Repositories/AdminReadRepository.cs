using Microsoft.EntityFrameworkCore;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Admin.Models;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Application.Features.Payments.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Infrastructure.Persistence.Repositories;

public class AdminReadRepository : IAdminReadRepository
{
    private readonly ApplicationDbContext _dbContext;

    public AdminReadRepository(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<AdminOverviewDto> GetOverviewAsync(CancellationToken ct = default)
    {
        var bookingStatusGroups = await _dbContext.Bookings
            .AsNoTracking()
            .GroupBy(b => b.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToListAsync(ct);

        var totalBookings = bookingStatusGroups.Sum(g => g.Count);
        var confirmedBookings = bookingStatusGroups.FirstOrDefault(g => g.Status == BookingStatus.Confirmed)?.Count ?? 0;
        var pendingBookings = bookingStatusGroups.FirstOrDefault(g => g.Status == BookingStatus.Pending)?.Count ?? 0;
        var cancelledOrRefunded = bookingStatusGroups
            .Where(g => g.Status is BookingStatus.Cancelled or BookingStatus.RefundPending or BookingStatus.Refunded)
            .Sum(g => g.Count);

        var bookingsByStatus = Enum.GetValues<BookingStatus>()
            .Select(status => new AdminStatusCountDto(
                status,
                bookingStatusGroups.FirstOrDefault(g => g.Status == status)?.Count ?? 0))
            .ToList();

        var hotelBookingsCount = await _dbContext.Bookings
            .AsNoTracking()
            .CountAsync(b => b.BookingType == BookingType.Hotel, ct);

        var flightBookingsCount = totalBookings - hotelBookingsCount;

        var grossRevenueUsd = await _dbContext.Payments
            .AsNoTracking()
            .Where(p => p.Status == PaymentStatus.Succeeded || p.Status == PaymentStatus.Refunded)
            .SumAsync(p => (decimal?)p.Amount.Amount, ct) ?? 0m;

        var refundedTotalUsd = await _dbContext.Refunds
            .AsNoTracking()
            .Where(r => r.Status == RefundStatus.Succeeded)
            .SumAsync(r => (decimal?)r.Amount.Amount, ct) ?? 0m;

        var netRevenueUsd = Math.Max(0m, grossRevenueUsd - refundedTotalUsd);

        var failedPaymentsCount = await _dbContext.Payments
            .AsNoTracking()
            .CountAsync(p => p.Status == PaymentStatus.Failed, ct);

        var totalUsers = await _dbContext.Users.AsNoTracking().CountAsync(ct);
        var activeUsers = await _dbContext.Users.AsNoTracking().CountAsync(u => u.IsActive, ct);
        var suspendedUsers = totalUsers - activeUsers;

        var totalHotels = await _dbContext.Hotels.AsNoTracking().CountAsync(ct);
        var activeHotels = await _dbContext.Hotels.AsNoTracking().CountAsync(h => h.Status == HotelStatus.Active, ct);
        var draftHotels = await _dbContext.Hotels.AsNoTracking().CountAsync(h => h.Status == HotelStatus.Draft, ct);

        var totalDestinations = await _dbContext.Destinations.AsNoTracking().CountAsync(ct);
        var totalAirlines = await _dbContext.Airlines.AsNoTracking().CountAsync(ct);
        var totalAirports = await _dbContext.Airports.AsNoTracking().CountAsync(ct);

        var totalReviews = await _dbContext.Reviews.AsNoTracking().CountAsync(ct);
        var hiddenReviews = await _dbContext.Reviews.AsNoTracking().CountAsync(r => r.Status == ReviewStatus.Hidden, ct);

        var recentBookingsPage = await GetBookingsAsync(null, null, null, 1, 6, ct);
        var recentPaymentsPage = await GetPaymentsAsync(null, null, 1, 5, ct);

        return new AdminOverviewDto(
            totalBookings,
            confirmedBookings,
            pendingBookings,
            cancelledOrRefunded,
            hotelBookingsCount,
            flightBookingsCount,
            grossRevenueUsd,
            refundedTotalUsd,
            netRevenueUsd,
            totalUsers,
            activeUsers,
            suspendedUsers,
            totalHotels,
            activeHotels,
            draftHotels,
            totalDestinations,
            totalAirlines,
            totalAirports,
            totalReviews,
            hiddenReviews,
            failedPaymentsCount,
            bookingsByStatus,
            recentBookingsPage.Items,
            recentPaymentsPage.Items);
    }

    public async Task<PagedResult<AdminUserListItemDto>> GetUsersAsync(
        string? search,
        UserRole? role,
        bool? isActive,
        int page,
        int pageSize,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _dbContext.Users.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = $"%{search.Trim()}%";
            query = query.Where(u =>
                EF.Functions.ILike(u.Email, pattern)
                || (u.FirstName != null && EF.Functions.ILike(u.FirstName, pattern))
                || (u.LastName != null && EF.Functions.ILike(u.LastName, pattern)));
        }

        if (role.HasValue)
            query = query.Where(u => u.Role == role.Value);

        if (isActive.HasValue)
            query = query.Where(u => u.IsActive == isActive.Value);

        var totalCount = await query.CountAsync(ct);

        var items = await query
            .OrderByDescending(u => u.CreatedAtUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(u => new AdminUserListItemDto(
                u.Id,
                u.Email,
                u.FirstName,
                u.LastName,
                u.PhoneNumber,
                u.Role,
                u.IsActive,
                u.PreferredCurrency,
                _dbContext.Bookings.Count(b => b.UserId == u.Id),
                _dbContext.Reviews.Count(r => r.UserId == u.Id),
                u.CreatedAtUtc))
            .ToListAsync(ct);

        return new PagedResult<AdminUserListItemDto>(items, totalCount, page, pageSize);
    }

    public Task<AdminUserListItemDto?> GetUserByIdAsync(Guid userId, CancellationToken ct = default) =>
        _dbContext.Users
            .AsNoTracking()
            .Where(u => u.Id == userId)
            .Select(u => new AdminUserListItemDto(
                u.Id,
                u.Email,
                u.FirstName,
                u.LastName,
                u.PhoneNumber,
                u.Role,
                u.IsActive,
                u.PreferredCurrency,
                _dbContext.Bookings.Count(b => b.UserId == u.Id),
                _dbContext.Reviews.Count(r => r.UserId == u.Id),
                u.CreatedAtUtc))
            .FirstOrDefaultAsync(ct);

    public Task<int> CountActiveAdminsAsync(CancellationToken ct = default) =>
        _dbContext.Users
            .AsNoTracking()
            .CountAsync(u => u.Role == UserRole.Admin && u.IsActive, ct);

    public async Task<PagedResult<AdminBookingListItemDto>> GetBookingsAsync(
        string? search,
        BookingType? bookingType,
        BookingStatus? status,
        int page,
        int pageSize,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = from b in _dbContext.Bookings.AsNoTracking()
                    join u in _dbContext.Users.AsNoTracking() on b.UserId equals u.Id
                    select new { Booking = b, User = u };

        if (bookingType.HasValue)
            query = query.Where(x => x.Booking.BookingType == bookingType.Value);

        if (status.HasValue)
            query = query.Where(x => x.Booking.Status == status.Value);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = $"%{search.Trim()}%";
            query = query.Where(x =>
                EF.Functions.ILike(x.Booking.BookingReference, pattern)
                || EF.Functions.ILike(x.Booking.ContactEmail, pattern)
                || EF.Functions.ILike(x.User.Email, pattern)
                || (x.Booking.HotelDetail != null && EF.Functions.ILike(x.Booking.HotelDetail.HotelNameSnapshot, pattern))
                || (x.Booking.FlightDetail != null && (
                    EF.Functions.ILike(x.Booking.FlightDetail.OriginAirportCode, pattern)
                    || EF.Functions.ILike(x.Booking.FlightDetail.DestinationAirportCode, pattern)
                    || EF.Functions.ILike(x.Booking.FlightDetail.OriginCityName, pattern)
                    || EF.Functions.ILike(x.Booking.FlightDetail.DestinationCityName, pattern)
                    || (x.Booking.FlightDetail.DemoTicketReference != null && EF.Functions.ILike(x.Booking.FlightDetail.DemoTicketReference, pattern)))));
        }

        var totalCount = await query.CountAsync(ct);

        var rows = await query
            .OrderByDescending(x => x.Booking.CreatedAtUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new
            {
                x.Booking.Id,
                x.Booking.BookingReference,
                x.Booking.BookingType,
                x.Booking.Status,
                Amount = x.Booking.TotalAmount.Amount,
                Currency = x.Booking.TotalAmount.Currency,
                CustomerEmail = x.User.Email,
                x.User.FirstName,
                x.User.LastName,
                HotelName = x.Booking.HotelDetail != null ? x.Booking.HotelDetail.HotelNameSnapshot : null,
                RoomTypeName = x.Booking.HotelDetail != null ? x.Booking.HotelDetail.RoomTypeNameSnapshot : null,
                CheckIn = x.Booking.HotelDetail != null ? (DateOnly?)x.Booking.HotelDetail.StayDates.CheckIn : null,
                OriginCity = x.Booking.FlightDetail != null ? x.Booking.FlightDetail.OriginCityName : null,
                OriginCode = x.Booking.FlightDetail != null ? x.Booking.FlightDetail.OriginAirportCode : null,
                DestCity = x.Booking.FlightDetail != null ? x.Booking.FlightDetail.DestinationCityName : null,
                DestCode = x.Booking.FlightDetail != null ? x.Booking.FlightDetail.DestinationAirportCode : null,
                AirlineName = x.Booking.FlightDetail != null ? x.Booking.FlightDetail.PrimaryAirlineName : null,
                DepartureAtUtc = x.Booking.FlightDetail != null ? (DateTime?)x.Booking.FlightDetail.DepartureAtUtc : null,
                x.Booking.CreatedAtUtc,
                LatestPaymentStatus = _dbContext.Payments
                    .Where(p => p.BookingId == x.Booking.Id)
                    .OrderByDescending(p => p.CreatedAtUtc)
                    .Select(p => (PaymentStatus?)p.Status)
                    .FirstOrDefault()
            })
            .ToListAsync(ct);

        var items = rows.Select(r =>
        {
            var customerName = BuildFullName(r.FirstName, r.LastName);
            var isFlight = r.BookingType == BookingType.Flight;
            var summaryTitle = isFlight
                ? $"{r.OriginCity} ({r.OriginCode}) — {r.DestCity} ({r.DestCode})"
                : r.HotelName ?? "Hotel stay";
            var subTitle = isFlight ? r.AirlineName : r.RoomTypeName;
            DateTime? startDateUtc = isFlight
                ? r.DepartureAtUtc
                : r.CheckIn?.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);

            return new AdminBookingListItemDto(
                r.Id,
                r.BookingReference,
                r.BookingType,
                r.Status,
                new MoneyDto(r.Amount, r.Currency),
                r.CustomerEmail,
                customerName,
                summaryTitle,
                subTitle,
                startDateUtc,
                r.CreatedAtUtc,
                r.LatestPaymentStatus);
        }).ToList();

        return new PagedResult<AdminBookingListItemDto>(items, totalCount, page, pageSize);
    }

    public async Task<PagedResult<AdminPaymentListItemDto>> GetPaymentsAsync(
        string? search,
        PaymentStatus? status,
        int page,
        int pageSize,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = from p in _dbContext.Payments.AsNoTracking()
                    join b in _dbContext.Bookings.AsNoTracking() on p.BookingId equals b.Id
                    join u in _dbContext.Users.AsNoTracking() on p.UserId equals u.Id
                    select new { Payment = p, Booking = b, User = u };

        if (status.HasValue)
            query = query.Where(x => x.Payment.Status == status.Value);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = $"%{search.Trim()}%";
            query = query.Where(x =>
                EF.Functions.ILike(x.Booking.BookingReference, pattern)
                || EF.Functions.ILike(x.User.Email, pattern)
                || (x.Payment.ProviderTransactionId != null && EF.Functions.ILike(x.Payment.ProviderTransactionId, pattern)));
        }

        var totalCount = await query.CountAsync(ct);

        var items = await query
            .OrderByDescending(x => x.Payment.CreatedAtUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new AdminPaymentListItemDto(
                x.Payment.Id,
                x.Payment.BookingId,
                x.Booking.BookingReference,
                x.Booking.BookingType,
                x.User.Email,
                new MoneyDto(x.Payment.Amount.Amount, x.Payment.Amount.Currency),
                x.Payment.Status,
                x.Payment.ProviderCode,
                x.Payment.ProviderTransactionId,
                x.Payment.DemoScenario,
                x.Payment.FailureReason,
                x.Payment.ProcessedAtUtc,
                x.Payment.CreatedAtUtc,
                x.Payment.Refunds
                    .OrderByDescending(r => r.CreatedAtUtc)
                    .Select(r => new RefundDto(
                        r.Id,
                        new MoneyDto(r.Amount.Amount, r.Amount.Currency),
                        r.Status,
                        r.Reason,
                        r.ProviderRefundId,
                        r.ProcessedAtUtc))
                    .ToList()))
            .ToListAsync(ct);

        return new PagedResult<AdminPaymentListItemDto>(items, totalCount, page, pageSize);
    }

    public async Task<PagedResult<AdminReviewListItemDto>> GetReviewsAsync(
        string? search,
        ReviewStatus? status,
        int? rating,
        Guid? hotelId,
        int page,
        int pageSize,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = from r in _dbContext.Reviews.AsNoTracking()
                    join h in _dbContext.Hotels.AsNoTracking() on r.HotelId equals h.Id
                    join b in _dbContext.Bookings.AsNoTracking() on r.BookingId equals b.Id
                    join u in _dbContext.Users.AsNoTracking() on r.UserId equals u.Id
                    select new { Review = r, Hotel = h, Booking = b, User = u };

        if (status.HasValue)
            query = query.Where(x => x.Review.Status == status.Value);

        if (rating.HasValue)
            query = query.Where(x => x.Review.Rating == rating.Value);

        if (hotelId.HasValue)
            query = query.Where(x => x.Review.HotelId == hotelId.Value);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = $"%{search.Trim()}%";
            query = query.Where(x =>
                EF.Functions.ILike(x.Hotel.Name, pattern)
                || EF.Functions.ILike(x.User.Email, pattern)
                || EF.Functions.ILike(x.Review.Title, pattern)
                || EF.Functions.ILike(x.Review.Comment, pattern)
                || EF.Functions.ILike(x.Booking.BookingReference, pattern));
        }

        var totalCount = await query.CountAsync(ct);

        var rows = await query
            .OrderByDescending(x => x.Review.CreatedAtUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new
            {
                x.Review.Id,
                x.Review.HotelId,
                HotelName = x.Hotel.Name,
                HotelSlug = x.Hotel.Slug,
                x.Review.BookingId,
                x.Booking.BookingReference,
                x.Review.UserId,
                AuthorEmail = x.User.Email,
                x.User.FirstName,
                x.User.LastName,
                x.Review.Rating,
                x.Review.Title,
                x.Review.Comment,
                x.Review.Status,
                x.Review.ModerationNote,
                x.Review.CreatedAtUtc,
                x.Review.UpdatedAtUtc
            })
            .ToListAsync(ct);

        var items = rows.Select(r => new AdminReviewListItemDto(
            r.Id,
            r.HotelId,
            r.HotelName,
            r.HotelSlug,
            r.BookingId,
            r.BookingReference,
            r.UserId,
            r.AuthorEmail,
            BuildFullName(r.FirstName, r.LastName),
            r.Rating,
            r.Title,
            r.Comment,
            r.Status,
            r.ModerationNote,
            r.CreatedAtUtc,
            r.UpdatedAtUtc)).ToList();

        return new PagedResult<AdminReviewListItemDto>(items, totalCount, page, pageSize);
    }

    public async Task<PagedResult<AdminHotelListItemDto>> GetHotelsAsync(
        string? search,
        HotelStatus? status,
        Guid? destinationId,
        PropertyType? propertyType,
        int page,
        int pageSize,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = from h in _dbContext.Hotels.AsNoTracking()
                    join d in _dbContext.Destinations.AsNoTracking() on h.DestinationId equals d.Id
                    select new { Hotel = h, Destination = d };

        if (status.HasValue)
            query = query.Where(x => x.Hotel.Status == status.Value);

        if (destinationId.HasValue)
            query = query.Where(x => x.Hotel.DestinationId == destinationId.Value);

        if (propertyType.HasValue)
            query = query.Where(x => x.Hotel.PropertyType == propertyType.Value);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = $"%{search.Trim()}%";
            query = query.Where(x =>
                EF.Functions.ILike(x.Hotel.Name, pattern)
                || EF.Functions.ILike(x.Hotel.Slug, pattern)
                || EF.Functions.ILike(x.Destination.Name, pattern)
                || EF.Functions.ILike(x.Destination.Country, pattern));
        }

        var totalCount = await query.CountAsync(ct);

        var items = await query
            .OrderByDescending(x => x.Hotel.UpdatedAtUtc ?? x.Hotel.CreatedAtUtc)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new AdminHotelListItemDto(
                x.Hotel.Id,
                x.Hotel.Name,
                x.Hotel.Slug,
                x.Hotel.DestinationId,
                x.Destination.Name,
                x.Destination.Country,
                x.Hotel.PropertyType,
                x.Hotel.StarRating,
                x.Hotel.Status,
                x.Hotel.RoomTypes.Count,
                x.Hotel.RoomTypes.Count(r => r.IsActive),
                x.Hotel.RoomTypes
                    .Where(r => r.IsActive)
                    .Select(r => (decimal?)r.BaseNightlyPrice.Amount)
                    .Min(),
                x.Hotel.AverageRating,
                x.Hotel.ReviewCount,
                x.Hotel.Images
                    .OrderByDescending(i => i.IsPrimary)
                    .ThenBy(i => i.SortOrder)
                    .Select(i => i.Url)
                    .FirstOrDefault(),
                x.Hotel.UpdatedAtUtc))
            .ToListAsync(ct);

        return new PagedResult<AdminHotelListItemDto>(items, totalCount, page, pageSize);
    }

    public async Task<AdminHotelDetailDto?> GetHotelDetailAsync(Guid hotelId, CancellationToken ct = default)
    {
        var row = await (
            from h in _dbContext.Hotels.AsNoTracking()
            join d in _dbContext.Destinations.AsNoTracking() on h.DestinationId equals d.Id
            where h.Id == hotelId
            select new
            {
                h.Id,
                h.DestinationId,
                DestinationName = d.Name,
                h.Name,
                h.Slug,
                h.Description,
                h.PropertyType,
                h.StarRating,
                h.Address.Country,
                h.Address.City,
                h.Address.District,
                h.Address.Street,
                h.Address.PostalCode,
                h.Location.Latitude,
                h.Location.Longitude,
                h.CheckInTime,
                h.CheckOutTime,
                h.Status,
                h.AverageRating,
                h.ReviewCount,
                RoomTypes = h.RoomTypes
                    .OrderBy(r => r.Name)
                    .Select(r => new AdminRoomTypeDto(
                        r.Id,
                        r.Name,
                        r.Description,
                        r.Occupancy.MaxAdults,
                        r.Occupancy.MaxChildren,
                        r.Occupancy.MaxTotalGuests,
                        r.SizeSqm,
                        r.BedConfiguration,
                        r.BaseNightlyPrice.Amount,
                        r.BaseNightlyPrice.Currency,
                        r.TotalRoomCount,
                        r.IsActive,
                        r.RoomTypeAmenities.Select(ra => ra.AmenityId).ToList()))
                    .ToList(),
                Images = h.Images
                    .OrderByDescending(i => i.IsPrimary)
                    .ThenBy(i => i.SortOrder)
                    .Select(i => new AdminHotelImageDto(
                        i.Id,
                        i.RoomTypeId,
                        i.Url,
                        i.AltText,
                        i.SortOrder,
                        i.IsPrimary))
                    .ToList(),
                AmenityIds = h.HotelAmenities.Select(ha => ha.AmenityId).ToList()
            })
            .FirstOrDefaultAsync(ct);

        if (row is null)
            return null;

        return new AdminHotelDetailDto(
            row.Id,
            row.DestinationId,
            row.DestinationName,
            row.Name,
            row.Slug,
            row.Description,
            row.PropertyType,
            row.StarRating,
            row.Country,
            row.City,
            row.District,
            row.Street,
            row.PostalCode,
            row.Latitude,
            row.Longitude,
            row.CheckInTime.ToString("HH:mm"),
            row.CheckOutTime.ToString("HH:mm"),
            row.Status,
            row.AverageRating,
            row.ReviewCount,
            row.RoomTypes,
            row.Images,
            row.AmenityIds);
    }

    public async Task<IReadOnlyList<AdminAmenityDto>> GetAmenitiesAsync(CancellationToken ct = default) =>
        await _dbContext.Amenities
            .AsNoTracking()
            .OrderBy(a => a.Category)
            .ThenBy(a => a.Name)
            .Select(a => new AdminAmenityDto(a.Id, a.Code, a.Name, a.Category, a.Scope, a.IconKey))
            .ToListAsync(ct);

    public async Task<PagedResult<AdminDestinationListItemDto>> GetDestinationsAsync(
        string? search,
        bool? isFeatured,
        int page,
        int pageSize,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _dbContext.Destinations.AsNoTracking();

        if (isFeatured.HasValue)
            query = query.Where(d => d.IsFeatured == isFeatured.Value);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = $"%{search.Trim()}%";
            query = query.Where(d =>
                EF.Functions.ILike(d.Name, pattern)
                || EF.Functions.ILike(d.Country, pattern)
                || EF.Functions.ILike(d.Slug, pattern)
                || EF.Functions.ILike(d.CountryCode, pattern));
        }

        var totalCount = await query.CountAsync(ct);

        var items = await query
            .OrderByDescending(d => d.IsFeatured)
            .ThenBy(d => d.Name)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(d => new AdminDestinationListItemDto(
                d.Id,
                d.Name,
                d.Country,
                d.CountryCode,
                d.Slug,
                d.Location.Latitude,
                d.Location.Longitude,
                d.Description,
                d.ImageUrl,
                d.IsFeatured,
                _dbContext.Hotels.Count(h => h.DestinationId == d.Id)))
            .ToListAsync(ct);

        return new PagedResult<AdminDestinationListItemDto>(items, totalCount, page, pageSize);
    }

    public Task<AdminDestinationListItemDto?> GetDestinationByIdAsync(Guid destinationId, CancellationToken ct = default) =>
        _dbContext.Destinations
            .AsNoTracking()
            .Where(d => d.Id == destinationId)
            .Select(d => new AdminDestinationListItemDto(
                d.Id,
                d.Name,
                d.Country,
                d.CountryCode,
                d.Slug,
                d.Location.Latitude,
                d.Location.Longitude,
                d.Description,
                d.ImageUrl,
                d.IsFeatured,
                _dbContext.Hotels.Count(h => h.DestinationId == d.Id)))
            .FirstOrDefaultAsync(ct);

    public async Task<PagedResult<AdminAirlineDto>> GetAirlinesAsync(
        string? search,
        bool? isActive,
        int page,
        int pageSize,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _dbContext.Airlines.AsNoTracking();

        if (isActive.HasValue)
            query = query.Where(a => a.IsActive == isActive.Value);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = $"%{search.Trim()}%";
            query = query.Where(a =>
                EF.Functions.ILike(a.Name, pattern)
                || EF.Functions.ILike(a.IataCode, pattern)
                || (a.IcaoCode != null && EF.Functions.ILike(a.IcaoCode, pattern)));
        }

        var totalCount = await query.CountAsync(ct);

        var items = await query
            .OrderBy(a => a.Name)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(a => new AdminAirlineDto(
                a.Id,
                a.Name,
                a.IataCode,
                a.IcaoCode,
                a.LogoUrl,
                a.IsActive))
            .ToListAsync(ct);

        return new PagedResult<AdminAirlineDto>(items, totalCount, page, pageSize);
    }

    public async Task<PagedResult<AdminAirportDto>> GetAirportsAsync(
        string? search,
        bool? isActive,
        Guid? cityId,
        int page,
        int pageSize,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = from a in _dbContext.Airports.AsNoTracking()
                    join c in _dbContext.Cities.AsNoTracking() on a.CityId equals c.Id
                    join co in _dbContext.Countries.AsNoTracking() on c.CountryId equals co.Id
                    select new { Airport = a, City = c, Country = co };

        if (isActive.HasValue)
            query = query.Where(x => x.Airport.IsActive == isActive.Value);

        if (cityId.HasValue)
            query = query.Where(x => x.Airport.CityId == cityId.Value);

        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = $"%{search.Trim()}%";
            query = query.Where(x =>
                EF.Functions.ILike(x.Airport.Name, pattern)
                || EF.Functions.ILike(x.Airport.IataCode, pattern)
                || (x.Airport.IcaoCode != null && EF.Functions.ILike(x.Airport.IcaoCode, pattern))
                || EF.Functions.ILike(x.City.Name, pattern)
                || EF.Functions.ILike(x.Country.Name, pattern));
        }

        var totalCount = await query.CountAsync(ct);

        var items = await query
            .OrderBy(x => x.City.Name)
            .ThenBy(x => x.Airport.IataCode)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new AdminAirportDto(
                x.Airport.Id,
                x.Airport.CityId,
                x.City.Name,
                x.Country.Name,
                x.Country.IsoCode,
                x.Airport.Name,
                x.Airport.IataCode,
                x.Airport.IcaoCode,
                x.Airport.TimeZoneId,
                x.Airport.Location.Latitude,
                x.Airport.Location.Longitude,
                x.Airport.IsActive))
            .ToListAsync(ct);

        return new PagedResult<AdminAirportDto>(items, totalCount, page, pageSize);
    }

    public Task<AdminAirportDto?> GetAirportByIdAsync(Guid airportId, CancellationToken ct = default) =>
        (from a in _dbContext.Airports.AsNoTracking()
         join c in _dbContext.Cities.AsNoTracking() on a.CityId equals c.Id
         join co in _dbContext.Countries.AsNoTracking() on c.CountryId equals co.Id
         where a.Id == airportId
         select new AdminAirportDto(
             a.Id,
             a.CityId,
             c.Name,
             co.Name,
             co.IsoCode,
             a.Name,
             a.IataCode,
             a.IcaoCode,
             a.TimeZoneId,
             a.Location.Latitude,
             a.Location.Longitude,
             a.IsActive))
        .FirstOrDefaultAsync(ct);

    public async Task<IReadOnlyList<AdminCityLookupDto>> GetCitiesLookupAsync(CancellationToken ct = default) =>
        await (from c in _dbContext.Cities.AsNoTracking()
               join co in _dbContext.Countries.AsNoTracking() on c.CountryId equals co.Id
               orderby co.Name, c.Name
               select new AdminCityLookupDto(c.Id, c.Name, c.IataCode, co.Name, co.IsoCode))
            .ToListAsync(ct);

    private static string? BuildFullName(string? firstName, string? lastName)
    {
        var full = $"{firstName} {lastName}".Trim();
        return string.IsNullOrEmpty(full) ? null : full;
    }
}
