using FluentValidation;
using MediatR;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Reviews.Models;

namespace TravelApp.Application.Features.Reviews.Queries.GetHotelReviews;

public sealed record GetHotelReviewsQuery(
    Guid HotelId,
    int Page = 1,
    int PageSize = 10) : IRequest<HotelReviewsSummaryDto>;

public class GetHotelReviewsQueryValidator : AbstractValidator<GetHotelReviewsQuery>
{
    public GetHotelReviewsQueryValidator()
    {
        RuleFor(x => x.HotelId).NotEmpty();
        RuleFor(x => x.Page).GreaterThanOrEqualTo(1);
        RuleFor(x => x.PageSize).InclusiveBetween(1, 50);
    }
}

public class GetHotelReviewsQueryHandler : IRequestHandler<GetHotelReviewsQuery, HotelReviewsSummaryDto>
{
    private readonly IReviewRepository _reviewRepository;
    private readonly ICurrentUserService _currentUserService;

    public GetHotelReviewsQueryHandler(
        IReviewRepository reviewRepository,
        ICurrentUserService currentUserService)
    {
        _reviewRepository = reviewRepository;
        _currentUserService = currentUserService;
    }

    public Task<HotelReviewsSummaryDto> Handle(
        GetHotelReviewsQuery request,
        CancellationToken cancellationToken)
    {
        return _reviewRepository.GetHotelReviewsAsync(
            request.HotelId,
            _currentUserService.UserId,
            request.Page,
            request.PageSize,
            cancellationToken);
    }
}
