using FluentValidation;

namespace TravelApp.Application.Features.Hotels.Queries.GetHotelDetails;

public class GetHotelDetailsQueryValidator : AbstractValidator<GetHotelDetailsQuery>
{
    public GetHotelDetailsQueryValidator()
    {
        RuleFor(x => x.IdOrSlug)
            .NotEmpty()
            .WithMessage("Hotel id or slug is required.");
    }
}
