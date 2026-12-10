using FluentValidation;

namespace TravelApp.Application.Features.Hotels.Queries.GetRoomOffers;

public class GetRoomOffersQueryValidator : AbstractValidator<GetRoomOffersQuery>
{
    public GetRoomOffersQueryValidator()
    {
        RuleFor(x => x.HotelId)
            .NotEmpty()
            .WithMessage("HotelId is required.");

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
            .InclusiveBetween(1, 20)
            .WithMessage("Adults must be between 1 and 20.");

        RuleFor(x => x.Children)
            .InclusiveBetween(0, 10)
            .WithMessage("Children must be between 0 and 10.");

        RuleFor(x => x.Rooms)
            .InclusiveBetween(1, 10)
            .WithMessage("Rooms must be between 1 and 10.");
    }
}
