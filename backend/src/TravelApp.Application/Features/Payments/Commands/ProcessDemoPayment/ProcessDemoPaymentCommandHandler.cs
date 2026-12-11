using MediatR;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Bookings;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Application.Features.Payments.Models;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Payments.Commands.ProcessDemoPayment;

public class ProcessDemoPaymentCommandHandler : IRequestHandler<ProcessDemoPaymentCommand, PaymentDto>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly IBookingRepository _bookingRepository;
    private readonly IPaymentRepository _paymentRepository;
    private readonly IPaymentProvider _paymentProvider;
    private readonly IUnitOfWork _unitOfWork;

    public ProcessDemoPaymentCommandHandler(
        ICurrentUserService currentUserService,
        IBookingRepository bookingRepository,
        IPaymentRepository paymentRepository,
        IPaymentProvider paymentProvider,
        IUnitOfWork unitOfWork)
    {
        _currentUserService = currentUserService;
        _bookingRepository = bookingRepository;
        _paymentRepository = paymentRepository;
        _paymentProvider = paymentProvider;
        _unitOfWork = unitOfWork;
    }

    public async Task<PaymentDto> Handle(
        ProcessDemoPaymentCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required to complete payment.");

        return await _unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            var booking = await _bookingRepository.GetByIdWithDetailsAsync(request.BookingId, ct)
                ?? throw new NotFoundException("Booking", request.BookingId);

            var isAdmin = string.Equals(_currentUserService.Role, "Admin", StringComparison.OrdinalIgnoreCase);
            if (booking.UserId != userId && !isAdmin)
                throw new UnauthorizedAccessException("You are not authorized to pay for this booking.");

            if (booking.Status != BookingStatus.Pending)
            {
                throw new InvalidOperationException(
                    $"Payment can only be processed for pending bookings. Current status: {booking.Status}.");
            }

            var payment = new Payment(
                booking.Id,
                booking.UserId,
                booking.TotalAmount,
                _paymentProvider.ProviderCode,
                request.Scenario);

            var result = await _paymentProvider.ProcessDemoPaymentAsync(
                new PaymentProcessRequest(
                    booking.Id,
                    booking.BookingReference,
                    new MoneyDto(booking.TotalAmount.Amount, booking.TotalAmount.Currency),
                    request.Scenario),
                ct);

            var now = DateTime.UtcNow;
            switch (result.Status)
            {
                case PaymentStatus.Succeeded:
                    payment.MarkSucceeded(
                        result.ProviderTransactionId ?? $"tx-{Guid.NewGuid():N}",
                        now);
                    booking.Confirm(now);
                    break;

                case PaymentStatus.Failed:
                    var reason = result.FailureReason ?? "Simulated payment failed.";
                    payment.MarkFailed(reason, now);
                    booking.MarkFailed(reason);
                    break;

                case PaymentStatus.Pending:
                    break;

                default:
                    throw new InvalidOperationException($"Unsupported payment outcome '{result.Status}'.");
            }

            await _paymentRepository.AddAsync(payment, ct);
            await _unitOfWork.SaveChangesAsync(ct);

            return payment.ToDto();
        }, cancellationToken);
    }
}
