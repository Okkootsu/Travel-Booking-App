using MediatR;
using TravelApp.Application.Features.Payments.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Payments.Commands.ProcessDemoPayment;

public sealed record ProcessDemoPaymentCommand(
    Guid BookingId,
    DemoPaymentScenario Scenario) : IRequest<PaymentDto>;
