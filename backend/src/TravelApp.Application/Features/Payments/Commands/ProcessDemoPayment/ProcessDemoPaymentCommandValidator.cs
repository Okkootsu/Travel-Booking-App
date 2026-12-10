using FluentValidation;

namespace TravelApp.Application.Features.Payments.Commands.ProcessDemoPayment;

public class ProcessDemoPaymentCommandValidator : AbstractValidator<ProcessDemoPaymentCommand>
{
    public ProcessDemoPaymentCommandValidator()
    {
        RuleFor(x => x.BookingId)
            .NotEmpty().WithMessage("BookingId is required.");

        RuleFor(x => x.Scenario)
            .IsInEnum().WithMessage("Invalid demo payment scenario.");
    }
}
