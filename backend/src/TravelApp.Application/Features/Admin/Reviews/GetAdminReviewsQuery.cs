using MediatR;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Admin.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Admin.Reviews;

public sealed record GetAdminReviewsQuery(
    string? Search = null,
    ReviewStatus? Status = null,
    int? Rating = null,
    Guid? HotelId = null,
    int Page = 1,
    int PageSize = 20) : IRequest<PagedResult<AdminReviewListItemDto>>;

public class GetAdminReviewsQueryHandler
    : IRequestHandler<GetAdminReviewsQuery, PagedResult<AdminReviewListItemDto>>
{
    private readonly IAdminReadRepository _adminReadRepository;

    public GetAdminReviewsQueryHandler(IAdminReadRepository adminReadRepository)
    {
        _adminReadRepository = adminReadRepository;
    }

    public Task<PagedResult<AdminReviewListItemDto>> Handle(
        GetAdminReviewsQuery request,
        CancellationToken cancellationToken) =>
        _adminReadRepository.GetReviewsAsync(
            request.Search,
            request.Status,
            request.Rating,
            request.HotelId,
            request.Page,
            request.PageSize,
            cancellationToken);
}
