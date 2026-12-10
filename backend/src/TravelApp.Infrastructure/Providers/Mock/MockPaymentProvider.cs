using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Payments.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Infrastructure.Providers.Mock;

public class MockPaymentProvider : IPaymentProvider
{
    public string ProviderCode => "MockPayment";

    public Task<PaymentProcessResult> ProcessDemoPaymentAsync(
        PaymentProcessRequest request,
        CancellationToken cancellationToken = default)
    {
        var result = request.Scenario switch
        {
            DemoPaymentScenario.Success => new PaymentProcessResult(
                PaymentStatus.Succeeded,
                $"mock-tx-{Guid.NewGuid():N}",
                null),
            DemoPaymentScenario.Failed => new PaymentProcessResult(
                PaymentStatus.Failed,
                null,
                "Simulated payment failure (demo scenario: FAILED)."),
            DemoPaymentScenario.Pending => new PaymentProcessResult(
                PaymentStatus.Pending,
                $"mock-tx-pending-{Guid.NewGuid():N}",
                null),
            _ => throw new ArgumentOutOfRangeException(nameof(request.Scenario))
        };

        return Task.FromResult(result);
    }

    public Task<RefundProcessResult> ProcessRefundAsync(
        RefundProcessRequest request,
        CancellationToken cancellationToken = default)
    {
        return Task.FromResult(new RefundProcessResult(
            true,
            $"mock-rf-{Guid.NewGuid():N}",
            null));
    }
}
