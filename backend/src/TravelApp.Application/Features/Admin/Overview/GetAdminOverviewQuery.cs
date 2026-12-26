using MediatR;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Admin.Models;

namespace TravelApp.Application.Features.Admin.Overview;

public sealed record GetAdminOverviewQuery : IRequest<AdminOverviewDto>;

public class GetAdminOverviewQueryHandler : IRequestHandler<GetAdminOverviewQuery, AdminOverviewDto>
{
    private readonly IAdminReadRepository _adminReadRepository;

    public GetAdminOverviewQueryHandler(IAdminReadRepository adminReadRepository)
    {
        _adminReadRepository = adminReadRepository;
    }

    public Task<AdminOverviewDto> Handle(GetAdminOverviewQuery request, CancellationToken cancellationToken) =>
        _adminReadRepository.GetOverviewAsync(cancellationToken);
}
