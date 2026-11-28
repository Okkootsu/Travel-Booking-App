using FluentValidation;

namespace TravelApp.Application.Features.Hotels.Queries.SearchHotels;

public class SearchHotelsQueryValidator : AbstractValidator<SearchHotelsQuery>
{
    public SearchHotelsQueryValidator()
    {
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

        RuleForEach(x => x.StarRatings)
            .InclusiveBetween(1, 5)
            .When(x => x.StarRatings is not null)
            .WithMessage("Star rating filters must be between 1 and 5.");

        RuleFor(x => x.Page)
            .GreaterThanOrEqualTo(1)
            .WithMessage("Page must be at least 1.");

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, 50)
            .WithMessage("PageSize must be between 1 and 50.");
    }
}
