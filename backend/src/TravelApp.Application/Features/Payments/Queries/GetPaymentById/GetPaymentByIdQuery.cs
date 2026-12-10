using MediatR;
using TravelApp.Application.Features.Payments.Models;

namespace TravelApp.Application.Features.Payments.Queries.GetPaymentById;

public sealed record GetPaymentByIdQuery(Guid PaymentId) : IRequest<PaymentDto>;
