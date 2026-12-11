using TravelApp.Domain.Common;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Domain.Entities;

public class Payment : AggregateRoot
{
    private readonly List<Refund> _refunds = new();

    public Guid BookingId { get; private set; }
    public Guid UserId { get; private set; }
    public Money Amount { get; private set; } = null!;
    public PaymentStatus Status { get; private set; }
    public string ProviderCode { get; private set; } = null!;
    public string? ProviderTransactionId { get; private set; }
    public DemoPaymentScenario DemoScenario { get; private set; }
    public string? FailureReason { get; private set; }
    public DateTime? ProcessedAtUtc { get; private set; }

    public IReadOnlyCollection<Refund> Refunds => _refunds.AsReadOnly();

    private Payment() { }

    public Payment(
        Guid bookingId,
        Guid userId,
        Money amount,
        string providerCode,
        DemoPaymentScenario demoScenario)
    {
        if (bookingId == Guid.Empty)
            throw new DomainException("BookingId is required.");

        if (userId == Guid.Empty)
            throw new DomainException("UserId is required.");

        if (amount is null || amount.Amount <= 0)
            throw new DomainException("Payment amount must be greater than zero.");

        if (string.IsNullOrWhiteSpace(providerCode))
            throw new DomainException("ProviderCode is required.");

        BookingId = bookingId;
        UserId = userId;
        Amount = amount.Copy();
        ProviderCode = providerCode.Trim();
        DemoScenario = demoScenario;
        Status = PaymentStatus.Pending;
    }

    public void MarkSucceeded(string providerTransactionId, DateTime utcNow)
    {
        if (Status != PaymentStatus.Pending)
            throw new DomainException($"Only pending payments can succeed. Current status: {Status}.");

        if (string.IsNullOrWhiteSpace(providerTransactionId))
            throw new DomainException("ProviderTransactionId is required.");

        Status = PaymentStatus.Succeeded;
        ProviderTransactionId = providerTransactionId.Trim();
        ProcessedAtUtc = utcNow;
        UpdatedAtUtc = utcNow;
    }

    public void MarkFailed(string failureReason, DateTime utcNow)
    {
        if (Status != PaymentStatus.Pending)
            throw new DomainException($"Only pending payments can fail. Current status: {Status}.");

        if (string.IsNullOrWhiteSpace(failureReason))
            throw new DomainException("FailureReason is required.");

        Status = PaymentStatus.Failed;
        FailureReason = failureReason.Trim();
        ProcessedAtUtc = utcNow;
        UpdatedAtUtc = utcNow;
    }

    public Refund RecordRefund(
        Money refundAmount,
        string reason,
        string providerRefundId,
        DateTime utcNow)
    {
        if (Status != PaymentStatus.Succeeded)
            throw new DomainException($"Only succeeded payments can be refunded. Current status: {Status}.");

        if (refundAmount is null || refundAmount.Amount <= 0)
            throw new DomainException("Refund amount must be greater than zero.");

        if (!string.Equals(refundAmount.Currency, Amount.Currency, StringComparison.Ordinal))
            throw new DomainException($"Refund currency '{refundAmount.Currency}' does not match payment currency '{Amount.Currency}'.");

        var refundedTotal = _refunds
            .Where(r => r.Status == RefundStatus.Succeeded)
            .Sum(r => r.Amount.Amount);

        if (refundedTotal + refundAmount.Amount > Amount.Amount)
            throw new DomainException("Total refunded amount cannot exceed the original payment amount.");

        var refund = new Refund(Id, refundAmount, reason);
        refund.MarkSucceeded(providerRefundId, utcNow);
        _refunds.Add(refund);

        Status = PaymentStatus.Refunded;
        UpdatedAtUtc = utcNow;

        return refund;
    }
}
