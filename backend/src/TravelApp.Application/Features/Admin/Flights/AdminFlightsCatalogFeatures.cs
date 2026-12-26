using FluentValidation;
using MediatR;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Admin.Models;
using TravelApp.Domain.Entities;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Application.Features.Admin.Flights;

// Cities Lookup
public sealed record GetAdminCitiesLookupQuery : IRequest<IReadOnlyList<AdminCityLookupDto>>;

public class GetAdminCitiesLookupQueryHandler
    : IRequestHandler<GetAdminCitiesLookupQuery, IReadOnlyList<AdminCityLookupDto>>
{
    private readonly IAdminReadRepository _readRepository;

    public GetAdminCitiesLookupQueryHandler(IAdminReadRepository readRepository)
    {
        _readRepository = readRepository;
    }

    public Task<IReadOnlyList<AdminCityLookupDto>> Handle(
        GetAdminCitiesLookupQuery request,
        CancellationToken cancellationToken) =>
        _readRepository.GetCitiesLookupAsync(cancellationToken);
}

// Airlines
public sealed record GetAdminAirlinesQuery(
    string? Search = null,
    bool? IsActive = null,
    int Page = 1,
    int PageSize = 50) : IRequest<PagedResult<AdminAirlineDto>>;

public class GetAdminAirlinesQueryHandler
    : IRequestHandler<GetAdminAirlinesQuery, PagedResult<AdminAirlineDto>>
{
    private readonly IAdminReadRepository _readRepository;

    public GetAdminAirlinesQueryHandler(IAdminReadRepository readRepository)
    {
        _readRepository = readRepository;
    }

    public Task<PagedResult<AdminAirlineDto>> Handle(
        GetAdminAirlinesQuery request,
        CancellationToken cancellationToken) =>
        _readRepository.GetAirlinesAsync(
            request.Search,
            request.IsActive,
            request.Page,
            request.PageSize,
            cancellationToken);
}

public sealed record CreateAdminAirlineCommand(
    string Name,
    string IataCode,
    string? IcaoCode = null,
    string? LogoUrl = null,
    bool IsActive = true) : IRequest<AdminAirlineDto>;

public class CreateAdminAirlineCommandValidator : AbstractValidator<CreateAdminAirlineCommand>
{
    public CreateAdminAirlineCommandValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(150);
        RuleFor(x => x.IataCode).NotEmpty().Length(2);
        RuleFor(x => x.IcaoCode).Length(3).When(x => !string.IsNullOrWhiteSpace(x.IcaoCode));
        RuleFor(x => x.LogoUrl).MaximumLength(500);
    }
}

public class CreateAdminAirlineCommandHandler : IRequestHandler<CreateAdminAirlineCommand, AdminAirlineDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IUnitOfWork _unitOfWork;

    public CreateAdminAirlineCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminAirlineDto> Handle(
        CreateAdminAirlineCommand request,
        CancellationToken cancellationToken)
    {
        var normalizedIata = request.IataCode.Trim().ToUpperInvariant();
        if (await _catalogRepository.AirlineIataExistsAsync(normalizedIata, null, cancellationToken))
            throw new InvalidOperationException("An airline with this IATA code already exists.");

        var airline = new Airline(request.Name, normalizedIata, request.IcaoCode, request.LogoUrl, request.IsActive);
        await _catalogRepository.AddAirlineAsync(airline, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return new AdminAirlineDto(
            airline.Id,
            airline.Name,
            airline.IataCode,
            airline.IcaoCode,
            airline.LogoUrl,
            airline.IsActive);
    }
}

public sealed record UpdateAdminAirlineCommand(
    Guid AirlineId,
    string Name,
    string IataCode,
    string? IcaoCode = null,
    string? LogoUrl = null,
    bool IsActive = true) : IRequest<AdminAirlineDto>;

public class UpdateAdminAirlineCommandValidator : AbstractValidator<UpdateAdminAirlineCommand>
{
    public UpdateAdminAirlineCommandValidator()
    {
        RuleFor(x => x.AirlineId).NotEmpty();
        RuleFor(x => x.Name).NotEmpty().MaximumLength(150);
        RuleFor(x => x.IataCode).NotEmpty().Length(2);
        RuleFor(x => x.IcaoCode).Length(3).When(x => !string.IsNullOrWhiteSpace(x.IcaoCode));
        RuleFor(x => x.LogoUrl).MaximumLength(500);
    }
}

public class UpdateAdminAirlineCommandHandler : IRequestHandler<UpdateAdminAirlineCommand, AdminAirlineDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IUnitOfWork _unitOfWork;

    public UpdateAdminAirlineCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminAirlineDto> Handle(
        UpdateAdminAirlineCommand request,
        CancellationToken cancellationToken)
    {
        var airline = await _catalogRepository.GetAirlineForUpdateAsync(request.AirlineId, cancellationToken)
            ?? throw new NotFoundException("Airline", request.AirlineId);

        var normalizedIata = request.IataCode.Trim().ToUpperInvariant();
        if (await _catalogRepository.AirlineIataExistsAsync(normalizedIata, request.AirlineId, cancellationToken))
            throw new InvalidOperationException("An airline with this IATA code already exists.");

        airline.UpdateDetails(request.Name, normalizedIata, request.IcaoCode, request.LogoUrl);
        airline.SetActive(request.IsActive);

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return new AdminAirlineDto(
            airline.Id,
            airline.Name,
            airline.IataCode,
            airline.IcaoCode,
            airline.LogoUrl,
            airline.IsActive);
    }
}

public sealed record SetAdminAirlineActiveCommand(
    Guid AirlineId,
    bool IsActive) : IRequest<AdminAirlineDto>;

public class SetAdminAirlineActiveCommandHandler : IRequestHandler<SetAdminAirlineActiveCommand, AdminAirlineDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IUnitOfWork _unitOfWork;

    public SetAdminAirlineActiveCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminAirlineDto> Handle(
        SetAdminAirlineActiveCommand request,
        CancellationToken cancellationToken)
    {
        var airline = await _catalogRepository.GetAirlineForUpdateAsync(request.AirlineId, cancellationToken)
            ?? throw new NotFoundException("Airline", request.AirlineId);

        airline.SetActive(request.IsActive);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return new AdminAirlineDto(
            airline.Id,
            airline.Name,
            airline.IataCode,
            airline.IcaoCode,
            airline.LogoUrl,
            airline.IsActive);
    }
}

// Airports
public sealed record GetAdminAirportsQuery(
    string? Search = null,
    bool? IsActive = null,
    Guid? CityId = null,
    int Page = 1,
    int PageSize = 50) : IRequest<PagedResult<AdminAirportDto>>;

public class GetAdminAirportsQueryHandler
    : IRequestHandler<GetAdminAirportsQuery, PagedResult<AdminAirportDto>>
{
    private readonly IAdminReadRepository _readRepository;

    public GetAdminAirportsQueryHandler(IAdminReadRepository readRepository)
    {
        _readRepository = readRepository;
    }

    public Task<PagedResult<AdminAirportDto>> Handle(
        GetAdminAirportsQuery request,
        CancellationToken cancellationToken) =>
        _readRepository.GetAirportsAsync(
            request.Search,
            request.IsActive,
            request.CityId,
            request.Page,
            request.PageSize,
            cancellationToken);
}

public sealed record CreateAdminAirportCommand(
    Guid CityId,
    string Name,
    string IataCode,
    string? IcaoCode,
    string TimeZoneId,
    double Latitude,
    double Longitude,
    bool IsActive = true) : IRequest<AdminAirportDto>;

public class CreateAdminAirportCommandValidator : AbstractValidator<CreateAdminAirportCommand>
{
    public CreateAdminAirportCommandValidator()
    {
        RuleFor(x => x.CityId).NotEmpty();
        RuleFor(x => x.Name).NotEmpty().MaximumLength(150);
        RuleFor(x => x.IataCode).NotEmpty().Length(3);
        RuleFor(x => x.IcaoCode).Length(4).When(x => !string.IsNullOrWhiteSpace(x.IcaoCode));
        RuleFor(x => x.TimeZoneId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Latitude).InclusiveBetween(-90, 90);
        RuleFor(x => x.Longitude).InclusiveBetween(-180, 180);
    }
}

public class CreateAdminAirportCommandHandler : IRequestHandler<CreateAdminAirportCommand, AdminAirportDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IAdminReadRepository _readRepository;
    private readonly IUnitOfWork _unitOfWork;

    public CreateAdminAirportCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IAdminReadRepository readRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _readRepository = readRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminAirportDto> Handle(
        CreateAdminAirportCommand request,
        CancellationToken cancellationToken)
    {
        if (!await _catalogRepository.CityExistsAsync(request.CityId, cancellationToken))
            throw new NotFoundException("City", request.CityId);

        var normalizedIata = request.IataCode.Trim().ToUpperInvariant();
        if (await _catalogRepository.AirportIataExistsAsync(normalizedIata, null, cancellationToken))
            throw new InvalidOperationException("An airport with this IATA code already exists.");

        var airport = new Airport(
            request.CityId,
            request.Name,
            normalizedIata,
            request.IcaoCode,
            request.TimeZoneId,
            GeoLocation.Create(request.Latitude, request.Longitude),
            request.IsActive);

        await _catalogRepository.AddAirportAsync(airport, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await _readRepository.GetAirportByIdAsync(airport.Id, cancellationToken)
            ?? throw new NotFoundException("Airport", airport.Id);
    }
}

public sealed record UpdateAdminAirportCommand(
    Guid AirportId,
    Guid CityId,
    string Name,
    string IataCode,
    string? IcaoCode,
    string TimeZoneId,
    double Latitude,
    double Longitude,
    bool IsActive = true) : IRequest<AdminAirportDto>;

public class UpdateAdminAirportCommandValidator : AbstractValidator<UpdateAdminAirportCommand>
{
    public UpdateAdminAirportCommandValidator()
    {
        RuleFor(x => x.AirportId).NotEmpty();
        RuleFor(x => x.CityId).NotEmpty();
        RuleFor(x => x.Name).NotEmpty().MaximumLength(150);
        RuleFor(x => x.IataCode).NotEmpty().Length(3);
        RuleFor(x => x.IcaoCode).Length(4).When(x => !string.IsNullOrWhiteSpace(x.IcaoCode));
        RuleFor(x => x.TimeZoneId).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Latitude).InclusiveBetween(-90, 90);
        RuleFor(x => x.Longitude).InclusiveBetween(-180, 180);
    }
}

public class UpdateAdminAirportCommandHandler : IRequestHandler<UpdateAdminAirportCommand, AdminAirportDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IAdminReadRepository _readRepository;
    private readonly IUnitOfWork _unitOfWork;

    public UpdateAdminAirportCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IAdminReadRepository readRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _readRepository = readRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminAirportDto> Handle(
        UpdateAdminAirportCommand request,
        CancellationToken cancellationToken)
    {
        var airport = await _catalogRepository.GetAirportForUpdateAsync(request.AirportId, cancellationToken)
            ?? throw new NotFoundException("Airport", request.AirportId);

        if (!await _catalogRepository.CityExistsAsync(request.CityId, cancellationToken))
            throw new NotFoundException("City", request.CityId);

        var normalizedIata = request.IataCode.Trim().ToUpperInvariant();
        if (await _catalogRepository.AirportIataExistsAsync(normalizedIata, request.AirportId, cancellationToken))
            throw new InvalidOperationException("An airport with this IATA code already exists.");

        if (airport.CityId != request.CityId)
            airport.ChangeCity(request.CityId);

        airport.UpdateDetails(
            request.Name,
            normalizedIata,
            request.IcaoCode,
            request.TimeZoneId,
            GeoLocation.Create(request.Latitude, request.Longitude));
        airport.SetActive(request.IsActive);

        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await _readRepository.GetAirportByIdAsync(airport.Id, cancellationToken)
            ?? throw new NotFoundException("Airport", airport.Id);
    }
}

public sealed record SetAdminAirportActiveCommand(
    Guid AirportId,
    bool IsActive) : IRequest<AdminAirportDto>;

public class SetAdminAirportActiveCommandHandler : IRequestHandler<SetAdminAirportActiveCommand, AdminAirportDto>
{
    private readonly IAdminCatalogRepository _catalogRepository;
    private readonly IAdminReadRepository _readRepository;
    private readonly IUnitOfWork _unitOfWork;

    public SetAdminAirportActiveCommandHandler(
        IAdminCatalogRepository catalogRepository,
        IAdminReadRepository readRepository,
        IUnitOfWork unitOfWork)
    {
        _catalogRepository = catalogRepository;
        _readRepository = readRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<AdminAirportDto> Handle(
        SetAdminAirportActiveCommand request,
        CancellationToken cancellationToken)
    {
        var airport = await _catalogRepository.GetAirportForUpdateAsync(request.AirportId, cancellationToken)
            ?? throw new NotFoundException("Airport", request.AirportId);

        airport.SetActive(request.IsActive);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        return await _readRepository.GetAirportByIdAsync(airport.Id, cancellationToken)
            ?? throw new NotFoundException("Airport", airport.Id);
    }
}
