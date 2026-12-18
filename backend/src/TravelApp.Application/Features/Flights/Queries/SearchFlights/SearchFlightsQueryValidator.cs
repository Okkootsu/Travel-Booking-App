using FluentValidation;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Flights.Queries.SearchFlights;

public class SearchFlightsQueryValidator : AbstractValidator<SearchFlightsQuery>
{
    public SearchFlightsQueryValidator()
    {
        RuleFor(x => x.TripType)
            .IsInEnum()
            .WithMessage("Invalid trip type.");

        RuleFor(x => x.OriginType)
            .IsInEnum()
            .WithMessage("Invalid origin location type.");

        RuleFor(x => x.DestinationType)
            .IsInEnum()
            .WithMessage("Invalid destination location type.");

        RuleFor(x => x.CabinClass)
            .IsInEnum()
            .WithMessage("Invalid cabin class.");

        RuleFor(x => x.OriginCode)
            .NotEmpty()
            .WithMessage("Origin location is required.");

        RuleFor(x => x.DestinationCode)
            .NotEmpty()
            .WithMessage("Destination location is required.");

        RuleFor(x => x)
            .Must(x => !(x.OriginType == x.DestinationType
                         && string.Equals(x.OriginCode?.Trim(), x.DestinationCode?.Trim(), StringComparison.OrdinalIgnoreCase)))
            .When(x => !string.IsNullOrWhiteSpace(x.OriginCode) && !string.IsNullOrWhiteSpace(x.DestinationCode))
            .WithMessage("Origin and destination cannot be the same.");

        RuleFor(x => x.DepartureDate)
            .Must(d => d >= DateOnly.FromDateTime(DateTime.UtcNow))
            .WithMessage("Departure date cannot be in the past.");

        RuleFor(x => x.ReturnDate)
            .NotNull()
            .When(x => x.TripType == TripType.RoundTrip)
            .WithMessage("Return date is required for round-trip flights.");

        RuleFor(x => x.ReturnDate)
            .Null()
            .When(x => x.TripType == TripType.OneWay)
            .WithMessage("Return date must be omitted for one-way flights.");

        RuleFor(x => x)
            .Must(x => x.ReturnDate!.Value >= x.DepartureDate)
            .When(x => x.TripType == TripType.RoundTrip && x.ReturnDate.HasValue)
            .WithMessage("Return date cannot be earlier than departure date.");

        RuleFor(x => x.Adults)
            .GreaterThanOrEqualTo(1)
            .WithMessage("At least 1 adult passenger is required.");

        RuleFor(x => x.Children)
            .GreaterThanOrEqualTo(0)
            .WithMessage("Children count cannot be negative.");

        RuleFor(x => x.Infants)
            .GreaterThanOrEqualTo(0)
            .WithMessage("Infants count cannot be negative.");

        RuleFor(x => x)
            .Must(x => x.Infants <= x.Adults)
            .WithMessage("Number of infants cannot exceed number of adults.");

        RuleFor(x => x)
            .Must(x => x.Adults + x.Children + x.Infants <= FlightBookingDetail.MaxTotalPassengers)
            .WithMessage($"Total passengers cannot exceed {FlightBookingDetail.MaxTotalPassengers}.");

        RuleFor(x => x.MinPrice)
            .GreaterThanOrEqualTo(0m)
            .When(x => x.MinPrice.HasValue)
            .WithMessage("MinPrice cannot be negative.");

        RuleFor(x => x.MaxPrice)
            .GreaterThanOrEqualTo(0m)
            .When(x => x.MaxPrice.HasValue)
            .WithMessage("MaxPrice cannot be negative.");

        RuleFor(x => x)
            .Must(x => x.MaxPrice >= x.MinPrice)
            .When(x => x.MinPrice.HasValue && x.MaxPrice.HasValue)
            .WithMessage("MaxPrice must be greater than or equal to MinPrice.");

        RuleFor(x => x.MaxStops)
            .InclusiveBetween(0, 2)
            .When(x => x.MaxStops.HasValue)
            .WithMessage("MaxStops must be between 0 and 2.");

        RuleFor(x => x.DepartureHourFrom)
            .InclusiveBetween(0, 23)
            .When(x => x.DepartureHourFrom.HasValue);

        RuleFor(x => x.DepartureHourTo)
            .InclusiveBetween(0, 23)
            .When(x => x.DepartureHourTo.HasValue);

        RuleFor(x => x.ArrivalHourFrom)
            .InclusiveBetween(0, 23)
            .When(x => x.ArrivalHourFrom.HasValue);

        RuleFor(x => x.ArrivalHourTo)
            .InclusiveBetween(0, 23)
            .When(x => x.ArrivalHourTo.HasValue);

        RuleFor(x => x.MaxDurationMinutes)
            .GreaterThan(0)
            .When(x => x.MaxDurationMinutes.HasValue);

        RuleFor(x => x.SortBy)
            .IsInEnum()
            .WithMessage("Invalid sort option.");

        RuleFor(x => x.Page)
            .GreaterThanOrEqualTo(1)
            .WithMessage("Page must be at least 1.");

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, 50)
            .WithMessage("PageSize must be between 1 and 50.");
    }
}
