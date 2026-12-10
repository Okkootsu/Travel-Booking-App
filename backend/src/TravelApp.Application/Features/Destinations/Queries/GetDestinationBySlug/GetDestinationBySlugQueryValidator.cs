using FluentValidation;

namespace TravelApp.Application.Features.Destinations.Queries.GetDestinationBySlug;

public class GetDestinationBySlugQueryValidator : AbstractValidator<GetDestinationBySlugQuery>
{
    public GetDestinationBySlugQueryValidator()
    {
        RuleFor(x => x.Slug)
            .NotEmpty()
            .WithMessage("Destination slug is required.");
    }
}
