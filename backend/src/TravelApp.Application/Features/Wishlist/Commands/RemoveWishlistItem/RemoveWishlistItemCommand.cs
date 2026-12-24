using FluentValidation;
using MediatR;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Wishlist.Commands.RemoveWishlistItem;

public sealed record RemoveWishlistItemCommand(Guid Id) : IRequest<Unit>;

public sealed record RemoveWishlistByTargetCommand(WishlistItemType ItemType, Guid TargetId) : IRequest<Unit>;

public class RemoveWishlistItemCommandValidator : AbstractValidator<RemoveWishlistItemCommand>
{
    public RemoveWishlistItemCommandValidator()
    {
        RuleFor(x => x.Id).NotEmpty();
    }
}

public class RemoveWishlistByTargetCommandValidator : AbstractValidator<RemoveWishlistByTargetCommand>
{
    public RemoveWishlistByTargetCommandValidator()
    {
        RuleFor(x => x.ItemType).IsInEnum();
        RuleFor(x => x.TargetId).NotEmpty();
    }
}

public class RemoveWishlistItemCommandHandler : IRequestHandler<RemoveWishlistItemCommand, Unit>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly IWishlistRepository _repository;
    private readonly IUnitOfWork _unitOfWork;

    public RemoveWishlistItemCommandHandler(
        ICurrentUserService currentUserService,
        IWishlistRepository repository,
        IUnitOfWork unitOfWork)
    {
        _currentUserService = currentUserService;
        _repository = repository;
        _unitOfWork = unitOfWork;
    }

    public async Task<Unit> Handle(RemoveWishlistItemCommand request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required.");

        var item = await _repository.GetByIdAsync(request.Id, cancellationToken)
            ?? throw new NotFoundException("WishlistItem", request.Id);

        if (item.UserId != userId)
            throw new UnauthorizedAccessException("You are not authorized to remove this wishlist item.");

        _repository.Remove(item);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return Unit.Value;
    }
}

public class RemoveWishlistByTargetCommandHandler : IRequestHandler<RemoveWishlistByTargetCommand, Unit>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly IWishlistRepository _repository;
    private readonly IUnitOfWork _unitOfWork;

    public RemoveWishlistByTargetCommandHandler(
        ICurrentUserService currentUserService,
        IWishlistRepository repository,
        IUnitOfWork unitOfWork)
    {
        _currentUserService = currentUserService;
        _repository = repository;
        _unitOfWork = unitOfWork;
    }

    public async Task<Unit> Handle(RemoveWishlistByTargetCommand request, CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required.");

        var item = await _repository.FindByTargetAsync(userId, request.ItemType, request.TargetId, cancellationToken);
        if (item is null)
            return Unit.Value;

        _repository.Remove(item);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return Unit.Value;
    }
}
