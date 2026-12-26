using FluentValidation;
using MediatR;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Admin.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Admin.Users;

public sealed record GetAdminUsersQuery(
    string? Search = null,
    UserRole? Role = null,
    bool? IsActive = null,
    int Page = 1,
    int PageSize = 20) : IRequest<PagedResult<AdminUserListItemDto>>;

public class GetAdminUsersQueryHandler
    : IRequestHandler<GetAdminUsersQuery, PagedResult<AdminUserListItemDto>>
{
    private readonly IAdminReadRepository _adminReadRepository;

    public GetAdminUsersQueryHandler(IAdminReadRepository adminReadRepository)
    {
        _adminReadRepository = adminReadRepository;
    }

    public Task<PagedResult<AdminUserListItemDto>> Handle(
        GetAdminUsersQuery request,
        CancellationToken cancellationToken) =>
        _adminReadRepository.GetUsersAsync(
            request.Search,
            request.Role,
            request.IsActive,
            request.Page,
            request.PageSize,
            cancellationToken);
}

public sealed record UpdateAdminUserCommand(
    Guid UserId,
    UserRole Role,
    bool IsActive) : IRequest<AdminUserListItemDto>;

public class UpdateAdminUserCommandValidator : AbstractValidator<UpdateAdminUserCommand>
{
    public UpdateAdminUserCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
        RuleFor(x => x.Role).IsInEnum();
    }
}

public class UpdateAdminUserCommandHandler : IRequestHandler<UpdateAdminUserCommand, AdminUserListItemDto>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly IUserRepository _userRepository;
    private readonly IAdminReadRepository _adminReadRepository;
    private readonly IUnitOfWork _unitOfWork;

    public UpdateAdminUserCommandHandler(
        ICurrentUserService currentUserService,
        IUserRepository userRepository,
        IAdminReadRepository adminReadRepository,
        IUnitOfWork unitOfWork)
    {
        _currentUserService = currentUserService;
        _userRepository = userRepository;
        _adminReadRepository = adminReadRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminUserListItemDto> Handle(
        UpdateAdminUserCommand request,
        CancellationToken cancellationToken)
    {
        var currentUserId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required.");

        var user = await _userRepository.GetByIdAsync(request.UserId, cancellationToken)
            ?? throw new NotFoundException("User", request.UserId);

        if (user.Id == currentUserId && (request.Role != UserRole.Admin || !request.IsActive))
        {
            throw new InvalidOperationException("You cannot demote or suspend your own admin account.");
        }

        var isCurrentlyActiveAdmin = user.Role == UserRole.Admin && user.IsActive;
        var willRemainActiveAdmin = request.Role == UserRole.Admin && request.IsActive;

        if (isCurrentlyActiveAdmin && !willRemainActiveAdmin)
        {
            var activeAdminCount = await _adminReadRepository.CountActiveAdminsAsync(cancellationToken);
            if (activeAdminCount <= 1)
            {
                throw new InvalidOperationException("Cannot remove or suspend the last active administrator.");
            }
        }

        user.ChangeRole(request.Role);
        user.SetActive(request.IsActive);

        _userRepository.Update(user);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await _adminReadRepository.GetUserByIdAsync(user.Id, cancellationToken)
            ?? new AdminUserListItemDto(
                user.Id,
                user.Email,
                user.FirstName,
                user.LastName,
                user.PhoneNumber,
                user.Role,
                user.IsActive,
                user.PreferredCurrency,
                0,
                0,
                user.CreatedAtUtc);
    }
}
