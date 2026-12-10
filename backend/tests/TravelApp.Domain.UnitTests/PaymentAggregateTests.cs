using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;
using TravelApp.Domain.Exceptions;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Domain.UnitTests;

public class PaymentAggregateTests
{
    [Fact]
    public void MarkSucceeded_And_MarkFailed_ShouldTransitionFromPendingOnly()
    {
        var now = DateTime.UtcNow;
        var succeededPayment = new Payment(
            Guid.NewGuid(),
            Guid.NewGuid(),
            Money.Create(250m, "USD"),
            "MockPayment",
            DemoPaymentScenario.Success);

        succeededPayment.MarkSucceeded("mock-tx-1", now);

        Assert.Equal(PaymentStatus.Succeeded, succeededPayment.Status);
        Assert.Equal("mock-tx-1", succeededPayment.ProviderTransactionId);
        Assert.Throws<DomainException>(() => succeededPayment.MarkFailed("Late fail", now));

        var failedPayment = new Payment(
            Guid.NewGuid(),
            Guid.NewGuid(),
            Money.Create(250m, "USD"),
            "MockPayment",
            DemoPaymentScenario.Failed);

        failedPayment.MarkFailed("Insufficient funds", now);

        Assert.Equal(PaymentStatus.Failed, failedPayment.Status);
        Assert.Throws<DomainException>(() => failedPayment.MarkSucceeded("mock-tx-2", now));
    }

    [Fact]
    public void RecordRefund_OnSucceededPayment_ShouldCreateRefundAndMarkPaymentRefunded()
    {
        var now = DateTime.UtcNow;
        var payment = new Payment(
            Guid.NewGuid(),
            Guid.NewGuid(),
            Money.Create(300m, "USD"),
            "MockPayment",
            DemoPaymentScenario.Success);

        Assert.Throws<DomainException>(() =>
            payment.RecordRefund(Money.Create(100m, "USD"), "Not paid yet", "rf-1", now));

        payment.MarkSucceeded("tx-100", now);

        Assert.Throws<DomainException>(() =>
            payment.RecordRefund(Money.Create(100m, "EUR"), "Wrong currency", "rf-2", now));

        Assert.Throws<DomainException>(() =>
            payment.RecordRefund(Money.Create(350m, "USD"), "Over limit", "rf-3", now));

        var refund = payment.RecordRefund(Money.Create(300m, "USD"), "User cancelled", "rf-4", now);

        Assert.Equal(PaymentStatus.Refunded, payment.Status);
        Assert.Single(payment.Refunds);
        Assert.Equal(RefundStatus.Succeeded, refund.Status);
        Assert.Equal(300m, refund.Amount.Amount);
    }
}
