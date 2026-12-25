using FluentValidation;
using MediatR;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Reviews.Models;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Reviews.Commands.CreateReview;

public sealed record CreateReviewCommand(
    Guid BookingId,
    int Rating,
    string Title,
    string Comment) : IRequest<MyReviewDto>;

public class CreateReviewCommandValidator : AbstractValidator<CreateReviewCommand>
{
    public CreateReviewCommandValidator()
    {
        RuleFor(x => x.BookingId).NotEmpty();
        RuleFor(x => x.Rating).InclusiveBetween(1, 5);
        RuleFor(x => x.Title).NotEmpty().MaximumLength(120);
        RuleFor(x => x.Comment).NotEmpty().MaximumLength(2000);
    }
}

public class CreateReviewCommandHandler : IRequestHandler<CreateReviewCommand, MyReviewDto>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly IBookingRepository _bookingRepository;
    private readonly IReviewRepository _reviewRepository;
    private readonly IUnitOfWork _unitOfWork;

    public CreateReviewCommandHandler(
        ICurrentUserService currentUserService,
        IBookingRepository bookingRepository,
        IReviewRepository reviewRepository,
        IUnitOfWork unitOfWork)
    {
        _currentUserService = currentUserService;
        _bookingRepository = bookingRepository;
        _reviewRepository = reviewRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<MyReviewDto> Handle(CreateReviewCommand request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required.");

        return await _unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            var booking = await _bookingRepository.GetByIdWithDetailsAsync(request.BookingId, ct)
                ?? throw new NotFoundException("Booking", request.BookingId);

            if (booking.UserId != userId)
                throw new UnauthorizedAccessException("You can only review your own bookings.");

            if (booking.BookingType != BookingType.Hotel || booking.HotelDetail is null)
                throw new InvalidOperationException("Only hotel stays can be reviewed.");

            if (booking.Status != BookingStatus.Confirmed)
                throw new InvalidOperationException("Only confirmed bookings can be reviewed.");

            var existing = await _reviewRepository.GetByBookingIdAsync(booking.Id, ct);
            if (existing is not null)
                throw new InvalidOperationException("You have already reviewed this booking.");

            var hotelId = booking.HotelDetail.HotelId;
            var hotel = await _reviewRepository.GetHotelByIdForUpdateAsync(hotelId, ct)
                ?? throw new NotFoundException("Hotel", hotelId);

            var review = new Review(
                hotelId,
                booking.Id,
                userId,
                request.Rating,
                request.Title,
                request.Comment);

            await _reviewRepository.AddAsync(review, ct);
            await _unitOfWork.SaveChangesAsync(ct);

            var (avg, count) = await _reviewRepository.GetPublishedRatingSummaryAsync(hotelId, ct);
            hotel.UpdateRatingSummary(avg, count);
            await _unitOfWork.SaveChangesAsync(ct);

            var userReviews = await _reviewRepository.GetUserReviewsAsync(userId, ct);
            return userReviews.FirstOrDefault(r => r.Id == review.Id)
                ?? new MyReviewDto(
                    review.Id,
                    hotelId,
                    hotel.Name,
                    hotel.Slug,
                    null,
                    booking.Id,
                    booking.BookingReference,
                    review.Rating,
                    review.Title,
                    review.Comment,
                    review.Status,
                    review.ModerationNote,
                    review.CreatedAtUtc,
                    review.UpdatedAtUtc);
        }, cancellationToken);
    }
}
