using TravelApp.Domain.Common;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Domain.Entities;

public class Refund : BaseEntity
{
    public Guid PaymentId { get; private set; }
    public Money Amount { get; private set; } = null!;
    public RefundStatus Status { get; private set; }
    public string Reason { get; private set; } = null!;
    public string? ProviderRefundId { get; private set; }
    public DateTime? ProcessedAtUtc { get; private set; }

    private Refund() { }

    internal Refund(Guid paymentId, Money amount, string reason)
    {
        if (paymentId == Guid.Empty)
            throw new DomainException("PaymentId is required.");

        if (amount is null || amount.Amount <= 0)
            throw new DomainException("Refund amount must be greater than zero.");

        if (string.IsNullOrWhiteSpace(reason))
            throw new DomainException("Refund reason is required.");

        PaymentId = paymentId;
        Amount = amount.Copy();
        Reason = reason.Trim();
        Status = RefundStatus.Pending;
    }

    internal void MarkSucceeded(string providerRefundId, DateTime utcNow)
    {
        if (string.IsNullOrWhiteSpace(providerRefundId))
            throw new DomainException("ProviderRefundId is required.");

        Status = RefundStatus.Succeeded;
        ProviderRefundId = providerRefundId.Trim();
        ProcessedAtUtc = utcNow;
        UpdatedAtUtc = utcNow;
    }

    internal void MarkFailed(DateTime utcNow)
    {
        Status = RefundStatus.Failed;
        ProcessedAtUtc = utcNow;
        UpdatedAtUtc = utcNow;
    }
}
