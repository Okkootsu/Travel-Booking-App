using FluentValidation;

namespace TravelApp.Application.Features.Destinations.Queries.GetDestinations;

public class GetDestinationsQueryValidator : AbstractValidator<GetDestinationsQuery>
{
    public GetDestinationsQueryValidator()
    {
        RuleFor(x => x.Limit)
            .InclusiveBetween(1, 100)
            .WithMessage("Limit must be between 1 and 100.");
    }
}
