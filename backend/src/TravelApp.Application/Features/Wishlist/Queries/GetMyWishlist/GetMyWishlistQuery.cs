using MediatR;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Wishlist.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Wishlist.Queries.GetMyWishlist;

public sealed record GetMyWishlistQuery(WishlistItemType? ItemType = null)
    : IRequest<IReadOnlyList<WishlistItemDto>>;

public class GetMyWishlistQueryHandler : IRequestHandler<GetMyWishlistQuery, IReadOnlyList<WishlistItemDto>>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly IWishlistRepository _repository;

    public GetMyWishlistQueryHandler(
        ICurrentUserService currentUserService,
        IWishlistRepository repository)
    {
        _currentUserService = currentUserService;
        _repository = repository;
    }

    public Task<IReadOnlyList<WishlistItemDto>> Handle(
        GetMyWishlistQuery request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required.");

        return _repository.GetUserWishlistDtosAsync(userId, request.ItemType, cancellationToken);
    }
}
