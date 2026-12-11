using TravelApp.Application.Features.Payments.Models;

namespace TravelApp.Application.Common.Interfaces;

public interface IPaymentProvider
{
    string ProviderCode { get; }

    Task<PaymentProcessResult> ProcessDemoPaymentAsync(
        PaymentProcessRequest request,
        CancellationToken cancellationToken = default);

    Task<RefundProcessResult> ProcessRefundAsync(
        RefundProcessRequest request,
        CancellationToken cancellationToken = default);
}
