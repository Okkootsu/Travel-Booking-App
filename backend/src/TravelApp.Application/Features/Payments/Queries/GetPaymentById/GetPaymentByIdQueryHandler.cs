using MediatR;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Bookings;
using TravelApp.Application.Features.Payments.Models;

namespace TravelApp.Application.Features.Payments.Queries.GetPaymentById;

public class GetPaymentByIdQueryHandler : IRequestHandler<GetPaymentByIdQuery, PaymentDto>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly IPaymentRepository _paymentRepository;

    public GetPaymentByIdQueryHandler(
        ICurrentUserService currentUserService,
        IPaymentRepository paymentRepository)
    {
        _currentUserService = currentUserService;
        _paymentRepository = paymentRepository;
    }

    public async Task<PaymentDto> Handle(
        GetPaymentByIdQuery request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required.");

        var payment = await _paymentRepository.GetByIdWithRefundsAsync(request.PaymentId, cancellationToken)
            ?? throw new NotFoundException("Payment", request.PaymentId);

        var isAdmin = string.Equals(_currentUserService.Role, "Admin", StringComparison.OrdinalIgnoreCase);
        if (payment.UserId != userId && !isAdmin)
            throw new UnauthorizedAccessException("You are not authorized to view this payment.");

        return payment.ToDto();
    }
}
