using FluentValidation;
using MediatR;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Admin.Models;
using TravelApp.Domain.Entities;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Application.Features.Admin.Destinations;

public sealed record GetAdminDestinationsQuery(
    string? Search = null,
    bool? IsFeatured = null,
    int Page = 1,
    int PageSize = 50) : IRequest<PagedResult<AdminDestinationListItemDto>>;

public class GetAdminDestinationsQueryHandler
    : IRequestHandler<GetAdminDestinationsQuery, PagedResult<AdminDestinationListItemDto>>
{
    private readonly IAdminReadRepository _readRepository;

    public GetAdminDestinationsQueryHandler(IAdminReadRepository readRepository)
    {
        _readRepository = readRepository;
    }

    public Task<PagedResult<AdminDestinationListItemDto>> Handle(
        GetAdminDestinationsQuery request,
        CancellationToken cancellationToken) =>
        _readRepository.GetDestinationsAsync(
            request.Search,
            request.IsFeatured,
            request.Page,
            request.PageSize,
            cancellationToken);
}

public sealed record CreateAdminDestinationCommand(
    string Name,
    string Country,
    string CountryCode,
    string Slug,
    double Latitude,
    double Longitude,
    string? Description = null,
    string? ImageUrl = null,
    bool IsFeatured = false) : IRequest<AdminDestinationListItemDto>;

public class CreateAdminDestinationCommandValidator : AbstractValidator<CreateAdminDestinationCommand>
{
    public CreateAdminDestinationCommandValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(120);
        RuleFor(x => x.Country).NotEmpty().MaximumLength(120);
        RuleFor(x => x.CountryCode).NotEmpty().Length(2);
        RuleFor(x => x.Slug).NotEmpty().MaximumLength(140);
        RuleFor(x => x.Latitude).InclusiveBetween(-90, 90);
        RuleFor(x => x.Longitude).InclusiveBetween(-180, 180);
        RuleFor(x => x.Description).MaximumLength(1000);
        RuleFor(x => x.ImageUrl).MaximumLength(1000);
    }
}

public class CreateAdminDestinationCommandHandler
    : IRequestHandler<CreateAdminDestinationCommand, AdminDestinationListItemDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IAdminReadRepository _readRepository;
    private readonly IUnitOfWork _unitOfWork;

    public CreateAdminDestinationCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IAdminReadRepository readRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _readRepository = readRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminDestinationListItemDto> Handle(
        CreateAdminDestinationCommand request,
        CancellationToken cancellationToken)
    {
        var normalizedSlug = request.Slug.Trim().ToLowerInvariant();
        if (await _catalogRepository.DestinationSlugExistsAsync(normalizedSlug, null, cancellationToken))
            throw new InvalidOperationException("A destination with this slug already exists.");

        var destination = new Destination(
            request.Name,
            request.Country,
            request.CountryCode,
            normalizedSlug,
            GeoLocation.Create(request.Latitude, request.Longitude),
            request.Description,
            request.ImageUrl,
            request.IsFeatured);

        await _catalogRepository.AddDestinationAsync(destination, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await _readRepository.GetDestinationByIdAsync(destination.Id, cancellationToken)
            ?? new AdminDestinationListItemDto(
                destination.Id,
                destination.Name,
                destination.Country,
                destination.CountryCode,
                destination.Slug,
                destination.Location.Latitude,
                destination.Location.Longitude,
                destination.Description,
                destination.ImageUrl,
                destination.IsFeatured,
                0);
    }
}

public sealed record UpdateAdminDestinationCommand(
    Guid DestinationId,
    string Name,
    string Country,
    string CountryCode,
    string Slug,
    double Latitude,
    double Longitude,
    string? Description = null,
    string? ImageUrl = null,
    bool IsFeatured = false) : IRequest<AdminDestinationListItemDto>;

public class UpdateAdminDestinationCommandValidator : AbstractValidator<UpdateAdminDestinationCommand>
{
    public UpdateAdminDestinationCommandValidator()
    {
        RuleFor(x => x.DestinationId).NotEmpty();
        RuleFor(x => x.Name).NotEmpty().MaximumLength(120);
        RuleFor(x => x.Country).NotEmpty().MaximumLength(120);
        RuleFor(x => x.CountryCode).NotEmpty().Length(2);
        RuleFor(x => x.Slug).NotEmpty().MaximumLength(140);
        RuleFor(x => x.Latitude).InclusiveBetween(-90, 90);
        RuleFor(x => x.Longitude).InclusiveBetween(-180, 180);
        RuleFor(x => x.Description).MaximumLength(1000);
        RuleFor(x => x.ImageUrl).MaximumLength(1000);
    }
}

public class UpdateAdminDestinationCommandHandler
    : IRequestHandler<UpdateAdminDestinationCommand, AdminDestinationListItemDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IAdminReadRepository _readRepository;
    private readonly IUnitOfWork _unitOfWork;

    public UpdateAdminDestinationCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IAdminReadRepository readRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _readRepository = readRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminDestinationListItemDto> Handle(
        UpdateAdminDestinationCommand request,
        CancellationToken cancellationToken)
    {
        var destination = await _catalogRepository.GetDestinationForUpdateAsync(request.DestinationId, cancellationToken)
            ?? throw new NotFoundException("Destination", request.DestinationId);

        var normalizedSlug = request.Slug.Trim().ToLowerInvariant();
        if (await _catalogRepository.DestinationSlugExistsAsync(normalizedSlug, request.DestinationId, cancellationToken))
            throw new InvalidOperationException("A destination with this slug already exists.");

        destination.UpdateDetails(
            request.Name,
            request.Country,
            request.CountryCode,
            normalizedSlug,
            GeoLocation.Create(request.Latitude, request.Longitude),
            request.Description,
            request.ImageUrl);
        destination.SetFeatured(request.IsFeatured);

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await _readRepository.GetDestinationByIdAsync(destination.Id, cancellationToken)
            ?? throw new NotFoundException("Destination", destination.Id);
    }
}

public sealed record SetAdminDestinationFeaturedCommand(
    Guid DestinationId,
    bool IsFeatured) : IRequest<AdminDestinationListItemDto>;

public class SetAdminDestinationFeaturedCommandHandler
    : IRequestHandler<SetAdminDestinationFeaturedCommand, AdminDestinationListItemDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IAdminReadRepository _readRepository;
    private readonly IUnitOfWork _unitOfWork;

    public SetAdminDestinationFeaturedCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IAdminReadRepository readRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _readRepository = readRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminDestinationListItemDto> Handle(
        SetAdminDestinationFeaturedCommand request,
        CancellationToken cancellationToken)
    {
        var destination = await _catalogRepository.GetDestinationForUpdateAsync(request.DestinationId, cancellationToken)
            ?? throw new NotFoundException("Destination", request.DestinationId);

        destination.SetFeatured(request.IsFeatured);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await _readRepository.GetDestinationByIdAsync(destination.Id, cancellationToken)
            ?? throw new NotFoundException("Destination", destination.Id);
    }
}
