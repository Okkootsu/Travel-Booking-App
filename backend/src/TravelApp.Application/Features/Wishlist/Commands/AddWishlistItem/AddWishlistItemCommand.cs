using FluentValidation;
using MediatR;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Wishlist.Models;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Wishlist.Commands.AddWishlistItem;

public sealed record AddWishlistItemCommand(
    WishlistItemType ItemType,
    Guid TargetId,
    string? Note = null) : IRequest<WishlistItemDto>;

public class AddWishlistItemCommandValidator : AbstractValidator<AddWishlistItemCommand>
{
    public AddWishlistItemCommandValidator()
    {
        RuleFor(x => x.ItemType).IsInEnum();
        RuleFor(x => x.TargetId).NotEmpty();
        RuleFor(x => x.Note).MaximumLength(300).When(x => x.Note is not null);
    }
}

public class AddWishlistItemCommandHandler : IRequestHandler<AddWishlistItemCommand, WishlistItemDto>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly IWishlistRepository _repository;
    private readonly IUnitOfWork _unitOfWork;

    public AddWishlistItemCommandHandler(
        ICurrentUserService currentUserService,
        IWishlistRepository repository,
        IUnitOfWork unitOfWork)
    {
        _currentUserService = currentUserService;
        _repository = repository;
        _unitOfWork = unitOfWork;
    }

    public async Task<WishlistItemDto> Handle(
        AddWishlistItemCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required.");

        var exists = request.ItemType == WishlistItemType.Hotel
            ? await _repository.HotelExistsAsync(request.TargetId, cancellationToken)
            : await _repository.DestinationExistsAsync(request.TargetId, cancellationToken);

        if (!exists)
        {
            throw new NotFoundException(
                request.ItemType == WishlistItemType.Hotel ? "Hotel" : "Destination",
                request.TargetId);
        }

        var existing = await _repository.FindByTargetAsync(userId, request.ItemType, request.TargetId, cancellationToken);
        Guid savedId;

        if (existing is not null)
        {
            if (request.Note is not null)
            {
                existing.UpdateNote(request.Note);
                await _unitOfWork.SaveChangesAsync(cancellationToken);
            }
            savedId = existing.Id;
        }
        else
        {
            var item = request.ItemType == WishlistItemType.Hotel
                ? WishlistItem.ForHotel(userId, request.TargetId, request.Note)
                : WishlistItem.ForDestination(userId, request.TargetId, request.Note);

            await _repository.AddAsync(item, cancellationToken);
            await _unitOfWork.SaveChangesAsync(cancellationToken);
            savedId = item.Id;
        }

        var all = await _repository.GetUserWishlistDtosAsync(userId, request.ItemType, cancellationToken);
        return all.FirstOrDefault(i => i.Id == savedId)
            ?? new WishlistItemDto(savedId, request.ItemType, request.TargetId, string.Empty, null, null, null, null, null, request.Note?.Trim(), DateTime.UtcNow);
    }
}
