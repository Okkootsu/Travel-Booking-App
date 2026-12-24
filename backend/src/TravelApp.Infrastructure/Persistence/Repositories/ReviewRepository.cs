using Microsoft.EntityFrameworkCore;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Reviews.Models;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;

namespace TravelApp.Infrastructure.Persistence.Repositories;

public class ReviewRepository : IReviewRepository
{
    private readonly ApplicationDbContext _dbContext;

    public ReviewRepository(ApplicationDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public Task<Review?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        _dbContext.Reviews.FirstOrDefaultAsync(r => r.Id == id, cancellationToken);

    public Task<Review?> GetByBookingIdAsync(Guid bookingId, CancellationToken cancellationToken = default) =>
        _dbContext.Reviews.FirstOrDefaultAsync(r => r.BookingId == bookingId, cancellationToken);

    public Task<Hotel?> GetHotelByIdForUpdateAsync(Guid hotelId, CancellationToken cancellationToken = default) =>
        _dbContext.Hotels.FirstOrDefaultAsync(h => h.Id == hotelId, cancellationToken);

    public async Task<HotelReviewsSummaryDto> GetHotelReviewsAsync(
        Guid hotelId,
        Guid? currentUserId,
        int page,
        int pageSize,
        CancellationToken cancellationToken = default)
    {
        var publishedQuery = _dbContext.Reviews
            .AsNoTracking()
            .Where(r => r.HotelId == hotelId && r.Status == ReviewStatus.Published);

        var ratingGroups = await publishedQuery
            .GroupBy(r => r.Rating)
            .Select(g => new { Rating = g.Key, Count = g.Count() })
            .ToListAsync(cancellationToken);

        var totalCount = ratingGroups.Sum(g => g.Count);
        var avg = totalCount == 0
            ? 0m
            : decimal.Round(
                (decimal)ratingGroups.Sum(g => g.Rating * g.Count) / totalCount,
                2,
                MidpointRounding.AwayFromZero);

        var distribution = Enumerable.Range(1, 5)
            .OrderByDescending(star => star)
            .Select(star => new RatingDistributionItemDto(
                star,
                ratingGroups.FirstOrDefault(g => g.Rating == star)?.Count ?? 0))
            .ToList();

        var rows = await (
            from r in publishedQuery
            join u in _dbContext.Users.AsNoTracking() on r.UserId equals u.Id
            orderby r.CreatedAtUtc descending
            select new
            {
                r.Id,
                r.HotelId,
                r.BookingId,
                r.UserId,
                r.Rating,
                r.Title,
                r.Comment,
                u.FirstName,
                u.LastName,
                u.Email,
                r.CreatedAtUtc,
                r.UpdatedAtUtc
            })
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        var items = rows.Select(r => new HotelReviewDto(
            r.Id,
            r.HotelId,
            r.BookingId,
            r.Rating,
            r.Title,
            r.Comment,
            FormatAuthorDisplayName(r.FirstName, r.LastName, r.Email),
            currentUserId.HasValue && r.UserId == currentUserId.Value,
            r.CreatedAtUtc,
            r.UpdatedAtUtc)).ToList();

        return new HotelReviewsSummaryDto(
            hotelId,
            avg,
            totalCount,
            distribution,
            new PagedResult<HotelReviewDto>(items, totalCount, page, pageSize));
    }

    public async Task<IReadOnlyList<MyReviewDto>> GetUserReviewsAsync(
        Guid userId,
        CancellationToken cancellationToken = default)
    {
        return await (
            from r in _dbContext.Reviews.AsNoTracking()
            join h in _dbContext.Hotels.AsNoTracking() on r.HotelId equals h.Id
            join b in _dbContext.Bookings.AsNoTracking() on r.BookingId equals b.Id
            where r.UserId == userId
            orderby r.CreatedAtUtc descending
            select new MyReviewDto(
                r.Id,
                r.HotelId,
                h.Name,
                h.Slug,
                _dbContext.HotelImages
                    .Where(i => i.HotelId == h.Id)
                    .OrderByDescending(i => i.IsPrimary)
                    .ThenBy(i => i.SortOrder)
                    .Select(i => i.Url)
                    .FirstOrDefault(),
                r.BookingId,
                b.BookingReference,
                r.Rating,
                r.Title,
                r.Comment,
                r.Status,
                r.ModerationNote,
                r.CreatedAtUtc,
                r.UpdatedAtUtc))
            .ToListAsync(cancellationToken);
    }

    public async Task<(decimal AverageRating, int ReviewCount)> GetPublishedRatingSummaryAsync(
        Guid hotelId,
        CancellationToken cancellationToken = default)
    {
        var ratings = await _dbContext.Reviews
            .AsNoTracking()
            .Where(r => r.HotelId == hotelId && r.Status == ReviewStatus.Published)
            .Select(r => r.Rating)
            .ToListAsync(cancellationToken);

        if (ratings.Count == 0)
            return (0m, 0);

        var avg = decimal.Round((decimal)ratings.Average(), 2, MidpointRounding.AwayFromZero);
        return (avg, ratings.Count);
    }

    public async Task AddAsync(Review review, CancellationToken cancellationToken = default)
    {
        await _dbContext.Reviews.AddAsync(review, cancellationToken);
    }

    public void Remove(Review review)
    {
        _dbContext.Reviews.Remove(review);
    }

    private static string FormatAuthorDisplayName(string? firstName, string? lastName, string email)
    {
        if (!string.IsNullOrWhiteSpace(firstName))
        {
            var initial = !string.IsNullOrWhiteSpace(lastName)
                ? $" {lastName.Trim()[0]}."
                : string.Empty;
            return $"{firstName.Trim()}{initial}";
        }

        var atIndex = email.IndexOf('@');
        var local = atIndex > 0 ? email[..atIndex] : email;
        if (local.Length <= 2)
            return "Voyago traveler";

        return $"{local[..2]}***";
    }
}
