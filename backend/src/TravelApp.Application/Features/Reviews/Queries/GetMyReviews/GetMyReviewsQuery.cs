using MediatR;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Reviews.Models;

namespace TravelApp.Application.Features.Reviews.Queries.GetMyReviews;

public sealed record GetMyReviewsQuery : IRequest<IReadOnlyList<MyReviewDto>>;

public class GetMyReviewsQueryHandler : IRequestHandler<GetMyReviewsQuery, IReadOnlyList<MyReviewDto>>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly IReviewRepository _reviewRepository;

    public GetMyReviewsQueryHandler(
        ICurrentUserService currentUserService,
        IReviewRepository reviewRepository)
    {
        _currentUserService = currentUserService;
        _reviewRepository = reviewRepository;
    }

    public Task<IReadOnlyList<MyReviewDto>> Handle(
        GetMyReviewsQuery request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required.");

        return _reviewRepository.GetUserReviewsAsync(userId, cancellationToken);
    }
}
