using MediatR;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Bookings.Models;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Application.Features.Payments.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Bookings.Commands.CancelBooking;

public class CancelBookingCommandHandler : IRequestHandler<CancelBookingCommand, CancelBookingResponseDto>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly IBookingRepository _bookingRepository;
    private readonly IPaymentRepository _paymentRepository;
    private readonly IPaymentProvider _paymentProvider;
    private readonly IUnitOfWork _unitOfWork;

    public CancelBookingCommandHandler(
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

    public async Task<CancelBookingResponseDto> Handle(
        CancelBookingCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required to cancel a booking.");

        return await _unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            var booking = await _bookingRepository.GetByIdWithDetailsAsync(request.BookingId, ct)
                ?? throw new NotFoundException("Booking", request.BookingId);

            var isAdmin = string.Equals(_currentUserService.Role, "Admin", StringComparison.OrdinalIgnoreCase);
            if (booking.UserId != userId && !isAdmin)
                throw new UnauthorizedAccessException("You are not authorized to cancel this booking.");

            var now = DateTime.UtcNow;
            var refundAmount = booking.Cancel(now, request.Reason);
            string? providerRefundId = null;

            if (refundAmount.Amount > 0m)
            {
                var payment = await _paymentRepository.GetLatestByBookingIdWithRefundsAsync(booking.Id, ct);
                if (payment is { Status: PaymentStatus.Succeeded } && !string.IsNullOrWhiteSpace(payment.ProviderTransactionId))
                {
                    var reasonText = string.IsNullOrWhiteSpace(request.Reason)
                        ? "Booking cancelled by user"
                        : request.Reason.Trim();

                    var refundResult = await _paymentProvider.ProcessRefundAsync(
                        new RefundProcessRequest(
                            payment.Id,
                            payment.ProviderTransactionId,
                            new MoneyDto(refundAmount.Amount, refundAmount.Currency),
                            reasonText),
                        ct);

                    if (!refundResult.Succeeded || string.IsNullOrWhiteSpace(refundResult.ProviderRefundId))
                    {
                        throw new InvalidOperationException(
                            refundResult.FailureReason ?? "Refund processing failed.");
                    }

                    payment.RecordRefund(refundAmount, reasonText, refundResult.ProviderRefundId, now);
                    booking.MarkRefunded();
                    providerRefundId = refundResult.ProviderRefundId;
                }
            }

            await _unitOfWork.SaveChangesAsync(ct);

            return new CancelBookingResponseDto(
                booking.Id,
                booking.BookingReference,
                booking.Status,
                new MoneyDto(refundAmount.Amount, refundAmount.Currency),
                providerRefundId,
                booking.CancelledAtUtc ?? now);
        }, cancellationToken);
    }
}
