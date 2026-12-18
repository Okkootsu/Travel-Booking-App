using FluentValidation;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Bookings.Commands.CreateFlightBooking;

public class CreateFlightBookingCommandValidator : AbstractValidator<CreateFlightBookingCommand>
{
    public CreateFlightBookingCommandValidator()
    {
        RuleFor(x => x.OfferId)
            .NotEmpty()
            .WithMessage("OfferId is required.");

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
            .WithMessage("OriginCode is required.");

        RuleFor(x => x.DestinationCode)
            .NotEmpty()
            .WithMessage("DestinationCode is required.");

        RuleFor(x => x.DepartureDate)
            .Must(d => d >= DateOnly.FromDateTime(DateTime.UtcNow))
            .WithMessage("Departure date cannot be in the past.");

        RuleFor(x => x.ReturnDate)
            .NotNull()
            .When(x => x.TripType == TripType.RoundTrip)
            .WithMessage("Return date is required for round-trip bookings.");

        RuleFor(x => x.ReturnDate)
            .Null()
            .When(x => x.TripType == TripType.OneWay)
            .WithMessage("Return date must be omitted for one-way bookings.");

        RuleFor(x => x)
            .Must(x => x.ReturnDate!.Value >= x.DepartureDate)
            .When(x => x.TripType == TripType.RoundTrip && x.ReturnDate.HasValue)
            .WithMessage("Return date cannot be earlier than departure date.");

        RuleFor(x => x.ContactEmail)
            .NotEmpty()
            .WithMessage("Contact email is required.")
            .EmailAddress()
            .WithMessage("Contact email must be a valid email address.")
            .MaximumLength(150);

        RuleFor(x => x.ContactPhone)
            .NotEmpty()
            .WithMessage("Contact phone is required.")
            .MaximumLength(40);

        RuleFor(x => x.SpecialRequests)
            .MaximumLength(1000)
            .When(x => x.SpecialRequests is not null);

        RuleFor(x => x.Passengers)
            .NotEmpty()
            .WithMessage("At least one passenger is required.");

        RuleFor(x => x.Passengers)
            .Must(p => p.Count <= FlightBookingDetail.MaxTotalPassengers)
            .When(x => x.Passengers is not null)
            .WithMessage($"At most {FlightBookingDetail.MaxTotalPassengers} passengers are allowed.");

        RuleFor(x => x.Passengers)
            .Must(p => p.Any(item => item.PassengerType == PassengerType.Adult))
            .When(x => x.Passengers is { Count: > 0 })
            .WithMessage("At least 1 adult passenger is required.");

        RuleFor(x => x.Passengers)
            .Must(p => p.Count(item => item.PassengerType == PassengerType.Infant) <= p.Count(item => item.PassengerType == PassengerType.Adult))
            .When(x => x.Passengers is { Count: > 0 })
            .WithMessage("Number of infants cannot exceed number of adults.");

        RuleForEach(x => x.Passengers).ChildRules(passenger =>
        {
            passenger.RuleFor(p => p.PassengerType)
                .IsInEnum()
                .WithMessage("Invalid passenger type.");

            passenger.RuleFor(p => p.FirstName)
                .NotEmpty()
                .WithMessage("Passenger first name is required.")
                .MaximumLength(100);

            passenger.RuleFor(p => p.LastName)
                .NotEmpty()
                .WithMessage("Passenger last name is required.")
                .MaximumLength(100);

            passenger.RuleFor(p => p.Email)
                .EmailAddress()
                .When(p => !string.IsNullOrWhiteSpace(p.Email))
                .MaximumLength(150);

            passenger.RuleFor(p => p.DateOfBirth)
                .Must(dob => dob <= DateOnly.FromDateTime(DateTime.UtcNow) && dob >= new DateOnly(1900, 1, 1))
                .WithMessage("Passenger date of birth is invalid.");
        });

        RuleFor(x => x)
            .Must(HaveMatchingPassengerAges)
            .When(x => x.Passengers is { Count: > 0 })
            .WithMessage("Each passenger's date of birth must match their passenger type age group on departure date (Adult 12+, Child 2-11, Infant under 2).");
    }

    private static bool HaveMatchingPassengerAges(CreateFlightBookingCommand command)
    {
        var todayUtc = DateOnly.FromDateTime(DateTime.UtcNow);
        foreach (var p in command.Passengers)
        {
            if (p.DateOfBirth > todayUtc || p.DateOfBirth < new DateOnly(1900, 1, 1))
                return false;

            var age = CalculateAge(p.DateOfBirth, command.DepartureDate);
            var matches = p.PassengerType switch
            {
                PassengerType.Adult => age >= 12,
                PassengerType.Child => age is >= 2 and <= 11,
                PassengerType.Infant => age is >= 0 and < 2,
                _ => false
            };

            if (!matches)
                return false;
        }

        return true;
    }

    private static int CalculateAge(DateOnly dob, DateOnly asOfDate)
    {
        var age = asOfDate.Year - dob.Year;
        if (dob > asOfDate.AddYears(-age))
            age--;
        return age;
    }
}
