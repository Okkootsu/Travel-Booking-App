using System.Globalization;
using FluentValidation;
using MediatR;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Admin.Models;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Application.Features.Admin.Hotels;

internal static class AdminTimeParser
{
    public static TimeOnly ParseOrThrow(string value, string fieldName)
    {
        if (TimeOnly.TryParseExact(value.Trim(), "HH:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out var time)
            || TimeOnly.TryParseExact(value.Trim(), "H:mm", CultureInfo.InvariantCulture, DateTimeStyles.None, out time))
        {
            return time;
        }

        throw new DomainException($"{fieldName} must be in HH:mm format.");
    }
}

public sealed record CreateAdminHotelCommand(
    Guid DestinationId,
    string Name,
    string Slug,
    string Description,
    PropertyType PropertyType,
    int StarRating,
    string Country,
    string City,
    string? District,
    string Street,
    string? PostalCode,
    double Latitude,
    double Longitude,
    string CheckInTime,
    string CheckOutTime,
    IReadOnlyList<Guid>? AmenityIds = null) : IRequest<AdminHotelDetailDto>;

public class CreateAdminHotelCommandValidator : AbstractValidator<CreateAdminHotelCommand>
{
    public CreateAdminHotelCommandValidator()
    {
        RuleFor(x => x.DestinationId).NotEmpty();
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Slug).NotEmpty().MaximumLength(220);
        RuleFor(x => x.Description).NotEmpty().MaximumLength(4000);
        RuleFor(x => x.PropertyType).IsInEnum();
        RuleFor(x => x.StarRating).InclusiveBetween(1, 5);
        RuleFor(x => x.Country).NotEmpty().MaximumLength(100);
        RuleFor(x => x.City).NotEmpty().MaximumLength(100);
        RuleFor(x => x.District).MaximumLength(100);
        RuleFor(x => x.Street).NotEmpty().MaximumLength(250);
        RuleFor(x => x.PostalCode).MaximumLength(20);
        RuleFor(x => x.Latitude).InclusiveBetween(-90, 90);
        RuleFor(x => x.Longitude).InclusiveBetween(-180, 180);
        RuleFor(x => x.CheckInTime).NotEmpty();
        RuleFor(x => x.CheckOutTime).NotEmpty();
    }
}

public class CreateAdminHotelCommandHandler : IRequestHandler<CreateAdminHotelCommand, AdminHotelDetailDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IAdminReadRepository _readRepository;
    private readonly IUnitOfWork _unitOfWork;

    public CreateAdminHotelCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IAdminReadRepository readRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _readRepository = readRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminHotelDetailDto> Handle(
        CreateAdminHotelCommand request,
        CancellationToken cancellationToken)
    {
        if (!await _catalogRepository.DestinationExistsAsync(request.DestinationId, cancellationToken))
            throw new NotFoundException("Destination", request.DestinationId);

        var normalizedSlug = request.Slug.Trim().ToLowerInvariant();
        if (await _catalogRepository.HotelSlugExistsAsync(normalizedSlug, null, cancellationToken))
            throw new InvalidOperationException("A hotel with this slug already exists.");

        var checkIn = AdminTimeParser.ParseOrThrow(request.CheckInTime, "CheckInTime");
        var checkOut = AdminTimeParser.ParseOrThrow(request.CheckOutTime, "CheckOutTime");

        var hotel = new Hotel(
            request.DestinationId,
            request.Name,
            normalizedSlug,
            request.Description,
            request.PropertyType,
            request.StarRating,
            Address.Create(request.Country, request.City, request.Street, request.District, request.PostalCode),
            GeoLocation.Create(request.Latitude, request.Longitude),
            checkIn,
            checkOut);

        if (request.AmenityIds is { Count: > 0 })
        {
            var validAmenityIds = await _catalogRepository.GetExistingAmenityIdsAsync(request.AmenityIds, cancellationToken);
            foreach (var amenityId in validAmenityIds)
            {
                hotel.AddAmenity(amenityId);
            }
        }

        await _catalogRepository.AddHotelAsync(hotel, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await _readRepository.GetHotelDetailAsync(hotel.Id, cancellationToken)
            ?? throw new NotFoundException("Hotel", hotel.Id);
    }
}

public sealed record UpdateAdminHotelCommand(
    Guid HotelId,
    Guid DestinationId,
    string Name,
    string Slug,
    string Description,
    PropertyType PropertyType,
    int StarRating,
    string Country,
    string City,
    string? District,
    string Street,
    string? PostalCode,
    double Latitude,
    double Longitude,
    string CheckInTime,
    string CheckOutTime,
    IReadOnlyList<Guid>? AmenityIds = null) : IRequest<AdminHotelDetailDto>;

public class UpdateAdminHotelCommandValidator : AbstractValidator<UpdateAdminHotelCommand>
{
    public UpdateAdminHotelCommandValidator()
    {
        RuleFor(x => x.HotelId).NotEmpty();
        RuleFor(x => x.DestinationId).NotEmpty();
        RuleFor(x => x.Name).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Slug).NotEmpty().MaximumLength(220);
        RuleFor(x => x.Description).NotEmpty().MaximumLength(4000);
        RuleFor(x => x.PropertyType).IsInEnum();
        RuleFor(x => x.StarRating).InclusiveBetween(1, 5);
        RuleFor(x => x.Country).NotEmpty().MaximumLength(100);
        RuleFor(x => x.City).NotEmpty().MaximumLength(100);
        RuleFor(x => x.District).MaximumLength(100);
        RuleFor(x => x.Street).NotEmpty().MaximumLength(250);
        RuleFor(x => x.PostalCode).MaximumLength(20);
        RuleFor(x => x.Latitude).InclusiveBetween(-90, 90);
        RuleFor(x => x.Longitude).InclusiveBetween(-180, 180);
        RuleFor(x => x.CheckInTime).NotEmpty();
        RuleFor(x => x.CheckOutTime).NotEmpty();
    }
}

public class UpdateAdminHotelCommandHandler : IRequestHandler<UpdateAdminHotelCommand, AdminHotelDetailDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IAdminReadRepository _readRepository;
    private readonly IUnitOfWork _unitOfWork;

    public UpdateAdminHotelCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IAdminReadRepository readRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _readRepository = readRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminHotelDetailDto> Handle(
        UpdateAdminHotelCommand request,
        CancellationToken cancellationToken)
    {
        var hotel = await _catalogRepository.GetHotelForUpdateAsync(request.HotelId, cancellationToken)
            ?? throw new NotFoundException("Hotel", request.HotelId);

        if (!await _catalogRepository.DestinationExistsAsync(request.DestinationId, cancellationToken))
            throw new NotFoundException("Destination", request.DestinationId);

        var normalizedSlug = request.Slug.Trim().ToLowerInvariant();
        if (await _catalogRepository.HotelSlugExistsAsync(normalizedSlug, request.HotelId, cancellationToken))
            throw new InvalidOperationException("A hotel with this slug already exists.");

        var checkIn = AdminTimeParser.ParseOrThrow(request.CheckInTime, "CheckInTime");
        var checkOut = AdminTimeParser.ParseOrThrow(request.CheckOutTime, "CheckOutTime");

        if (hotel.DestinationId != request.DestinationId)
            hotel.ChangeDestination(request.DestinationId);

        hotel.UpdateDetails(
            request.Name,
            normalizedSlug,
            request.Description,
            request.PropertyType,
            request.StarRating,
            Address.Create(request.Country, request.City, request.Street, request.District, request.PostalCode),
            GeoLocation.Create(request.Latitude, request.Longitude),
            checkIn,
            checkOut);

        if (request.AmenityIds is not null)
        {
            var validAmenityIds = (await _catalogRepository.GetExistingAmenityIdsAsync(request.AmenityIds, cancellationToken))
                .ToHashSet();

            var toRemove = hotel.HotelAmenities
                .Select(a => a.AmenityId)
                .Where(id => !validAmenityIds.Contains(id))
                .ToList();

            foreach (var removeId in toRemove)
                hotel.RemoveAmenity(removeId);

            foreach (var addId in validAmenityIds)
                hotel.AddAmenity(addId);
        }

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await _readRepository.GetHotelDetailAsync(hotel.Id, cancellationToken)
            ?? throw new NotFoundException("Hotel", hotel.Id);
    }
}

public sealed record ChangeAdminHotelStatusCommand(
    Guid HotelId,
    HotelStatus Status) : IRequest<AdminHotelDetailDto>;

public class ChangeAdminHotelStatusCommandValidator : AbstractValidator<ChangeAdminHotelStatusCommand>
{
    public ChangeAdminHotelStatusCommandValidator()
    {
        RuleFor(x => x.HotelId).NotEmpty();
        RuleFor(x => x.Status).IsInEnum();
    }
}

public class ChangeAdminHotelStatusCommandHandler
    : IRequestHandler<ChangeAdminHotelStatusCommand, AdminHotelDetailDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IAdminReadRepository _readRepository;
    private readonly IUnitOfWork _unitOfWork;

    public ChangeAdminHotelStatusCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IAdminReadRepository readRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _readRepository = readRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminHotelDetailDto> Handle(
        ChangeAdminHotelStatusCommand request,
        CancellationToken cancellationToken)
    {
        var hotel = await _catalogRepository.GetHotelForUpdateAsync(request.HotelId, cancellationToken)
            ?? throw new NotFoundException("Hotel", request.HotelId);

        switch (request.Status)
        {
            case HotelStatus.Active:
                hotel.Publish();
                break;
            case HotelStatus.Inactive:
                hotel.Deactivate();
                break;
            default:
                throw new DomainException("Target hotel status must be Active or Inactive.");
        }

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await _readRepository.GetHotelDetailAsync(hotel.Id, cancellationToken)
            ?? throw new NotFoundException("Hotel", hotel.Id);
    }
}

public sealed record AddAdminRoomTypeCommand(
    Guid HotelId,
    string Name,
    string Description,
    int MaxAdults,
    int MaxChildren,
    int MaxTotalGuests,
    string BedConfiguration,
    decimal BaseNightlyPriceUsd,
    int TotalRoomCount,
    int? SizeSqm = null,
    IReadOnlyList<Guid>? AmenityIds = null) : IRequest<AdminHotelDetailDto>;

public class AddAdminRoomTypeCommandValidator : AbstractValidator<AddAdminRoomTypeCommand>
{
    public AddAdminRoomTypeCommandValidator()
    {
        RuleFor(x => x.HotelId).NotEmpty();
        RuleFor(x => x.Name).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Description).NotEmpty().MaximumLength(2000);
        RuleFor(x => x.MaxAdults).GreaterThanOrEqualTo(1);
        RuleFor(x => x.MaxChildren).GreaterThanOrEqualTo(0);
        RuleFor(x => x.MaxTotalGuests).GreaterThanOrEqualTo(1);
        RuleFor(x => x.BedConfiguration).NotEmpty().MaximumLength(150);
        RuleFor(x => x.BaseNightlyPriceUsd).GreaterThan(0);
        RuleFor(x => x.TotalRoomCount).GreaterThanOrEqualTo(1);
        RuleFor(x => x.SizeSqm).GreaterThan(0).When(x => x.SizeSqm.HasValue);
    }
}

public class AddAdminRoomTypeCommandHandler : IRequestHandler<AddAdminRoomTypeCommand, AdminHotelDetailDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IAdminReadRepository _readRepository;
    private readonly IUnitOfWork _unitOfWork;

    public AddAdminRoomTypeCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IAdminReadRepository readRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _readRepository = readRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminHotelDetailDto> Handle(
        AddAdminRoomTypeCommand request,
        CancellationToken cancellationToken)
    {
        var hotel = await _catalogRepository.GetHotelForUpdateAsync(request.HotelId, cancellationToken)
            ?? throw new NotFoundException("Hotel", request.HotelId);

        var room = hotel.AddRoomType(
            request.Name,
            request.Description,
            Occupancy.Create(request.MaxAdults, request.MaxChildren, request.MaxTotalGuests),
            request.BedConfiguration,
            Money.Create(request.BaseNightlyPriceUsd, "USD"),
            request.TotalRoomCount,
            request.SizeSqm);

        if (request.AmenityIds is { Count: > 0 })
        {
            var validAmenityIds = await _catalogRepository.GetExistingAmenityIdsAsync(request.AmenityIds, cancellationToken);
            foreach (var amenityId in validAmenityIds)
                hotel.AddRoomTypeAmenity(room.Id, amenityId);
        }

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await _readRepository.GetHotelDetailAsync(hotel.Id, cancellationToken)
            ?? throw new NotFoundException("Hotel", hotel.Id);
    }
}

public sealed record UpdateAdminRoomTypeCommand(
    Guid HotelId,
    Guid RoomTypeId,
    string Name,
    string Description,
    int MaxAdults,
    int MaxChildren,
    int MaxTotalGuests,
    string BedConfiguration,
    decimal BaseNightlyPriceUsd,
    int TotalRoomCount,
    int? SizeSqm = null,
    IReadOnlyList<Guid>? AmenityIds = null) : IRequest<AdminHotelDetailDto>;

public class UpdateAdminRoomTypeCommandValidator : AbstractValidator<UpdateAdminRoomTypeCommand>
{
    public UpdateAdminRoomTypeCommandValidator()
    {
        RuleFor(x => x.HotelId).NotEmpty();
        RuleFor(x => x.RoomTypeId).NotEmpty();
        RuleFor(x => x.Name).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Description).NotEmpty().MaximumLength(2000);
        RuleFor(x => x.MaxAdults).GreaterThanOrEqualTo(1);
        RuleFor(x => x.MaxChildren).GreaterThanOrEqualTo(0);
        RuleFor(x => x.MaxTotalGuests).GreaterThanOrEqualTo(1);
        RuleFor(x => x.BedConfiguration).NotEmpty().MaximumLength(150);
        RuleFor(x => x.BaseNightlyPriceUsd).GreaterThan(0);
        RuleFor(x => x.TotalRoomCount).GreaterThanOrEqualTo(1);
        RuleFor(x => x.SizeSqm).GreaterThan(0).When(x => x.SizeSqm.HasValue);
    }
}

public class UpdateAdminRoomTypeCommandHandler : IRequestHandler<UpdateAdminRoomTypeCommand, AdminHotelDetailDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IAdminReadRepository _readRepository;
    private readonly IUnitOfWork _unitOfWork;

    public UpdateAdminRoomTypeCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IAdminReadRepository readRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _readRepository = readRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminHotelDetailDto> Handle(
        UpdateAdminRoomTypeCommand request,
        CancellationToken cancellationToken)
    {
        var hotel = await _catalogRepository.GetHotelForUpdateAsync(request.HotelId, cancellationToken)
            ?? throw new NotFoundException("Hotel", request.HotelId);

        hotel.UpdateRoomType(
            request.RoomTypeId,
            request.Name,
            request.Description,
            Occupancy.Create(request.MaxAdults, request.MaxChildren, request.MaxTotalGuests),
            request.BedConfiguration,
            Money.Create(request.BaseNightlyPriceUsd, "USD"),
            request.TotalRoomCount,
            request.SizeSqm);

        if (request.AmenityIds is not null)
        {
            var room = hotel.RoomTypes.FirstOrDefault(r => r.Id == request.RoomTypeId)
                ?? throw new NotFoundException("RoomType", request.RoomTypeId);

            var validAmenityIds = (await _catalogRepository.GetExistingAmenityIdsAsync(request.AmenityIds, cancellationToken))
                .ToHashSet();

            var toRemove = room.RoomTypeAmenities
                .Select(a => a.AmenityId)
                .Where(id => !validAmenityIds.Contains(id))
                .ToList();

            foreach (var removeId in toRemove)
                hotel.RemoveRoomTypeAmenity(room.Id, removeId);

            foreach (var addId in validAmenityIds)
                hotel.AddRoomTypeAmenity(room.Id, addId);
        }

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await _readRepository.GetHotelDetailAsync(hotel.Id, cancellationToken)
            ?? throw new NotFoundException("Hotel", hotel.Id);
    }
}

public sealed record SetAdminRoomTypeActiveCommand(
    Guid HotelId,
    Guid RoomTypeId,
    bool IsActive) : IRequest<AdminHotelDetailDto>;

public class SetAdminRoomTypeActiveCommandHandler
    : IRequestHandler<SetAdminRoomTypeActiveCommand, AdminHotelDetailDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IAdminReadRepository _readRepository;
    private readonly IUnitOfWork _unitOfWork;

    public SetAdminRoomTypeActiveCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IAdminReadRepository readRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _readRepository = readRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminHotelDetailDto> Handle(
        SetAdminRoomTypeActiveCommand request,
        CancellationToken cancellationToken)
    {
        var hotel = await _catalogRepository.GetHotelForUpdateAsync(request.HotelId, cancellationToken)
            ?? throw new NotFoundException("Hotel", request.HotelId);

        hotel.SetRoomTypeActive(request.RoomTypeId, request.IsActive);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await _readRepository.GetHotelDetailAsync(hotel.Id, cancellationToken)
            ?? throw new NotFoundException("Hotel", hotel.Id);
    }
}

public sealed record DeleteAdminRoomTypeCommand(
    Guid HotelId,
    Guid RoomTypeId) : IRequest<AdminHotelDetailDto>;

public class DeleteAdminRoomTypeCommandHandler
    : IRequestHandler<DeleteAdminRoomTypeCommand, AdminHotelDetailDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IAdminReadRepository _readRepository;
    private readonly IUnitOfWork _unitOfWork;

    public DeleteAdminRoomTypeCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IAdminReadRepository readRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _readRepository = readRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminHotelDetailDto> Handle(
        DeleteAdminRoomTypeCommand request,
        CancellationToken cancellationToken)
    {
        var hotel = await _catalogRepository.GetHotelForUpdateAsync(request.HotelId, cancellationToken)
            ?? throw new NotFoundException("Hotel", request.HotelId);

        hotel.RemoveRoomType(request.RoomTypeId);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await _readRepository.GetHotelDetailAsync(hotel.Id, cancellationToken)
            ?? throw new NotFoundException("Hotel", hotel.Id);
    }
}

public sealed record AddAdminHotelImageCommand(
    Guid HotelId,
    string Url,
    string AltText,
    int SortOrder,
    bool IsPrimary,
    Guid? RoomTypeId = null) : IRequest<AdminHotelDetailDto>;

public class AddAdminHotelImageCommandValidator : AbstractValidator<AddAdminHotelImageCommand>
{
    public AddAdminHotelImageCommandValidator()
    {
        RuleFor(x => x.HotelId).NotEmpty();
        RuleFor(x => x.Url).NotEmpty().MaximumLength(1000);
        RuleFor(x => x.AltText).NotEmpty().MaximumLength(250);
        RuleFor(x => x.SortOrder).GreaterThanOrEqualTo(0);
    }
}

public class AddAdminHotelImageCommandHandler
    : IRequestHandler<AddAdminHotelImageCommand, AdminHotelDetailDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IAdminReadRepository _readRepository;
    private readonly IUnitOfWork _unitOfWork;

    public AddAdminHotelImageCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IAdminReadRepository readRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _readRepository = readRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminHotelDetailDto> Handle(
        AddAdminHotelImageCommand request,
        CancellationToken cancellationToken)
    {
        return await _unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            var hotel = await _catalogRepository.GetHotelForUpdateAsync(request.HotelId, ct)
                ?? throw new NotFoundException("Hotel", request.HotelId);

            var shouldBePrimary = request.IsPrimary || hotel.Images.Count == 0;

            if (shouldBePrimary && hotel.Images.Any(i => i.IsPrimary))
            {
                // Clear existing primary flag in DB before saving new primary
                // to satisfy PostgreSQL partial unique index on (HotelId) WHERE IsPrimary = true.
                await _catalogRepository.ClearPrimaryHotelImagesInDbAsync(hotel.Id, ct);
            }

            hotel.AddImage(request.Url, request.AltText, request.SortOrder, shouldBePrimary, request.RoomTypeId);
            await _unitOfWork.SaveChangesAsync(ct);

            return await _readRepository.GetHotelDetailAsync(hotel.Id, ct)
                ?? throw new NotFoundException("Hotel", hotel.Id);
        }, cancellationToken);
    }
}

public sealed record SetAdminHotelPrimaryImageCommand(
    Guid HotelId,
    Guid ImageId) : IRequest<AdminHotelDetailDto>;

public class SetAdminHotelPrimaryImageCommandHandler
    : IRequestHandler<SetAdminHotelPrimaryImageCommand, AdminHotelDetailDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IAdminReadRepository _readRepository;
    private readonly IUnitOfWork _unitOfWork;

    public SetAdminHotelPrimaryImageCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IAdminReadRepository readRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _readRepository = readRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminHotelDetailDto> Handle(
        SetAdminHotelPrimaryImageCommand request,
        CancellationToken cancellationToken)
    {
        return await _unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            var hotel = await _catalogRepository.GetHotelForUpdateAsync(request.HotelId, ct)
                ?? throw new NotFoundException("Hotel", request.HotelId);

            if (hotel.Images.Any(i => i.Id == request.ImageId && !i.IsPrimary) &&
                hotel.Images.Any(i => i.IsPrimary))
            {
                await _catalogRepository.ClearPrimaryHotelImagesInDbAsync(hotel.Id, ct);
            }

            hotel.SetPrimaryImage(request.ImageId);
            await _unitOfWork.SaveChangesAsync(ct);

            return await _readRepository.GetHotelDetailAsync(hotel.Id, ct)
                ?? throw new NotFoundException("Hotel", hotel.Id);
        }, cancellationToken);
    }
}

public sealed record DeleteAdminHotelImageCommand(
    Guid HotelId,
    Guid ImageId) : IRequest<AdminHotelDetailDto>;

public class DeleteAdminHotelImageCommandHandler
    : IRequestHandler<DeleteAdminHotelImageCommand, AdminHotelDetailDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IAdminReadRepository _readRepository;
    private readonly IUnitOfWork _unitOfWork;

    public DeleteAdminHotelImageCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IAdminReadRepository readRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _readRepository = readRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminHotelDetailDto> Handle(
        DeleteAdminHotelImageCommand request,
        CancellationToken cancellationToken)
    {
        var hotel = await _catalogRepository.GetHotelForUpdateAsync(request.HotelId, cancellationToken)
            ?? throw new NotFoundException("Hotel", request.HotelId);

        hotel.RemoveImage(request.ImageId);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await _readRepository.GetHotelDetailAsync(hotel.Id, cancellationToken)
            ?? throw new NotFoundException("Hotel", hotel.Id);
    }
}
