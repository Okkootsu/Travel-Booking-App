using MediatR;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Admin.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Admin.Payments;

public sealed record GetAdminPaymentsQuery(
    string? Search = null,
    PaymentStatus? Status = null,
    int Page = 1,
    int PageSize = 20) : IRequest<PagedResult<AdminPaymentListItemDto>>;

public class GetAdminPaymentsQueryHandler
    : IRequestHandler<GetAdminPaymentsQuery, PagedResult<AdminPaymentListItemDto>>
{
    private readonly IAdminReadRepository _adminReadRepository;

    public GetAdminPaymentsQueryHandler(IAdminReadRepository adminReadRepository)
    {
        _adminReadRepository = adminReadRepository;
    }

    public Task<PagedResult<AdminPaymentListItemDto>> Handle(
        GetAdminPaymentsQuery request,
        CancellationToken cancellationToken) =>
        _adminReadRepository.GetPaymentsAsync(
            request.Search,
            request.Status,
            request.Page,
            request.PageSize,
            cancellationToken);
}
