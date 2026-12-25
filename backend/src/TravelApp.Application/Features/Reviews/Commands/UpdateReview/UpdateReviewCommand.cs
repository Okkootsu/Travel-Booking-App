using FluentValidation;
using MediatR;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Reviews.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Reviews.Commands.UpdateReview;

public sealed record UpdateReviewCommand(
    Guid Id,
    int Rating,
    string Title,
    string Comment) : IRequest<MyReviewDto>;

public sealed record DeleteReviewCommand(Guid Id) : IRequest<Unit>;

public sealed record ModerateReviewCommand(
    Guid Id,
    ReviewStatus Status,
    string? ModerationNote) : IRequest<Unit>;

public class UpdateReviewCommandValidator : AbstractValidator<UpdateReviewCommand>
{
    public UpdateReviewCommandValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
        RuleFor(x => x.Rating).InclusiveBetween(1, 5);
        RuleFor(x => x.Title).NotEmpty().MaximumLength(120);
        RuleFor(x => x.Comment).NotEmpty().MaximumLength(2000);
    }
}

public class DeleteReviewCommandValidator : AbstractValidator<DeleteReviewCommand>
{
    public DeleteReviewCommandValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
    }
}

public class ModerateReviewCommandValidator : AbstractValidator<ModerateReviewCommand>
{
    public ModerateReviewCommandValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
        RuleFor(x => x.Status).IsInEnum();
        RuleFor(x => x.ModerationNote).MaximumLength(500).When(x => x.ModerationNote is not null);
    }
}

public class UpdateReviewCommandHandler : IRequestHandler<UpdateReviewCommand, MyReviewDto>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly IReviewRepository _reviewRepository;
    private readonly IUnitOfWork _unitOfWork;

    public UpdateReviewCommandHandler(
        ICurrentUserService currentUserService,
        IReviewRepository reviewRepository,
        IUnitOfWork unitOfWork)
    {
        _currentUserService = currentUserService;
        _reviewRepository = reviewRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<MyReviewDto> Handle(UpdateReviewCommand request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required.");

        return await _unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            var review = await _reviewRepository.GetByIdAsync(request.Id, ct)
                ?? throw new NotFoundException("Review", request.Id);

            if (review.UserId != userId)
                throw new UnauthorizedAccessException("You can only edit your own reviews.");

            review.Update(request.Rating, request.Title, request.Comment);
            await _unitOfWork.SaveChangesAsync(ct);

            var hotel = await _reviewRepository.GetHotelByIdForUpdateAsync(review.HotelId, ct);
            if (hotel is not null)
            {
                var (avg, count) = await _reviewRepository.GetPublishedRatingSummaryAsync(review.HotelId, ct);
                hotel.UpdateRatingSummary(avg, count);
                await _unitOfWork.SaveChangesAsync(ct);
            }

            var userReviews = await _reviewRepository.GetUserReviewsAsync(userId, ct);
            return userReviews.FirstOrDefault(r => r.Id == review.Id)
                ?? new MyReviewDto(
                    review.Id,
                    review.HotelId,
                    hotel?.Name ?? string.Empty,
                    hotel?.Slug ?? string.Empty,
                    null,
                    review.BookingId,
                    string.Empty,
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

public class DeleteReviewCommandHandler : IRequestHandler<DeleteReviewCommand, Unit>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly IReviewRepository _reviewRepository;
    private readonly IUnitOfWork _unitOfWork;

    public DeleteReviewCommandHandler(
        ICurrentUserService currentUserService,
        IReviewRepository reviewRepository,
        IUnitOfWork unitOfWork)
    {
        _currentUserService = currentUserService;
        _reviewRepository = reviewRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<Unit> Handle(DeleteReviewCommand request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required.");

        return await _unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            var review = await _reviewRepository.GetByIdAsync(request.Id, ct)
                ?? throw new NotFoundException("Review", request.Id);

            var isAdmin = string.Equals(_currentUserService.Role, "Admin", StringComparison.OrdinalIgnoreCase);
            if (review.UserId != userId && !isAdmin)
                throw new UnauthorizedAccessException("You are not authorized to delete this review.");

            var hotelId = review.HotelId;
            _reviewRepository.Remove(review);
            await _unitOfWork.SaveChangesAsync(ct);

            var hotel = await _reviewRepository.GetHotelByIdForUpdateAsync(hotelId, ct);
            if (hotel is not null)
            {
                var (avg, count) = await _reviewRepository.GetPublishedRatingSummaryAsync(hotelId, ct);
                hotel.UpdateRatingSummary(avg, count);
                await _unitOfWork.SaveChangesAsync(ct);
            }

            return Unit.Value;
        }, cancellationToken);
    }
}

public class ModerateReviewCommandHandler : IRequestHandler<ModerateReviewCommand, Unit>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly IReviewRepository _reviewRepository;
    private readonly IUnitOfWork _unitOfWork;

    public ModerateReviewCommandHandler(
        ICurrentUserService currentUserService,
        IReviewRepository reviewRepository,
        IUnitOfWork unitOfWork)
    {
        _currentUserService = currentUserService;
        _reviewRepository = reviewRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<Unit> Handle(ModerateReviewCommand request, CancellationToken cancellationToken)
    {
        var isAdmin = string.Equals(_currentUserService.Role, "Admin", StringComparison.OrdinalIgnoreCase);
        if (!isAdmin)
            throw new UnauthorizedAccessException("Only administrators can moderate reviews.");

        return await _unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            var review = await _reviewRepository.GetByIdAsync(request.Id, ct)
                ?? throw new NotFoundException("Review", request.Id);

            review.Moderate(request.Status, request.ModerationNote);
            await _unitOfWork.SaveChangesAsync(ct);

            var hotel = await _reviewRepository.GetHotelByIdForUpdateAsync(review.HotelId, ct);
            if (hotel is not null)
            {
                var (avg, count) = await _reviewRepository.GetPublishedRatingSummaryAsync(review.HotelId, ct);
                hotel.UpdateRatingSummary(avg, count);
                await _unitOfWork.SaveChangesAsync(ct);
            }

            return Unit.Value;
        }, cancellationToken);
    }
}
