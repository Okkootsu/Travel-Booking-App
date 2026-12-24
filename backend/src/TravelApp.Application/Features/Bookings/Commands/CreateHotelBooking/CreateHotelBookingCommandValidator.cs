using FluentValidation;

namespace TravelApp.Application.Features.Bookings.Commands.CreateHotelBooking;

public class CreateHotelBookingCommandValidator : AbstractValidator<CreateHotelBookingCommand>
{
    public CreateHotelBookingCommandValidator()
    {
        RuleFor(x => x.HotelId)
            .NotEmpty().WithMessage("HotelId is required.");

        RuleFor(x => x.RoomTypeId)
            .NotEmpty().WithMessage("RoomTypeId is required.");

        RuleFor(x => x.RatePlanCode)
            .NotEmpty().WithMessage("RatePlanCode is required.")
            .MaximumLength(50);

        RuleFor(x => x.OfferId)
            .NotEmpty().WithMessage("OfferId is required.")
            .MaximumLength(250);

        RuleFor(x => x.CheckIn)
            .Must(checkIn => checkIn >= DateOnly.FromDateTime(DateTime.UtcNow))
            .WithMessage("Check-in date cannot be in the past.");

        RuleFor(x => x.CheckOut)
            .GreaterThan(x => x.CheckIn)
            .WithMessage("Check-out date must be after check-in date.");

        RuleFor(x => x)
            .Must(x => x.CheckOut.DayNumber - x.CheckIn.DayNumber <= 30)
            .When(x => x.CheckOut > x.CheckIn)
            .WithMessage("Stay duration cannot exceed 30 nights.");

        RuleFor(x => x.Adults)
            .InclusiveBetween(1, 20);

        RuleFor(x => x.Children)
            .InclusiveBetween(0, 10);

        RuleFor(x => x.Rooms)
            .InclusiveBetween(1, 10);

        RuleFor(x => x.ContactEmail)
            .NotEmpty().WithMessage("Contact email is required.")
            .EmailAddress().WithMessage("Invalid contact email format.")
            .MaximumLength(150);

        RuleFor(x => x.ContactPhone)
            .NotEmpty().WithMessage("Contact phone is required.")
            .MaximumLength(40);

        RuleFor(x => x.SpecialRequests)
            .MaximumLength(1000);

        RuleFor(x => x.Guests)
            .NotEmpty().WithMessage("At least one guest is required.");

        RuleFor(x => x.Guests)
            .Must((cmd, guests) => guests.Count <= cmd.Adults + cmd.Children)
            .When(x => x.Guests is not null)
            .WithMessage("Number of guests cannot exceed total adults and children.");

        RuleForEach(x => x.Guests).ChildRules(guest =>
        {
            guest.RuleFor(g => g.FirstName)
                .NotEmpty().WithMessage("Guest first name is required.")
                .MaximumLength(100);

            guest.RuleFor(g => g.LastName)
                .NotEmpty().WithMessage("Guest last name is required.")
                .MaximumLength(100);

            guest.RuleFor(g => g.Email)
                .EmailAddress()
                .When(g => !string.IsNullOrWhiteSpace(g.Email))
                .MaximumLength(150);
        });
    }
}
