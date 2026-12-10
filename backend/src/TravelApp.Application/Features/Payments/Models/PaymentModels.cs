using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Payments.Models;

public sealed record PaymentProcessRequest(
    Guid BookingId,
    string BookingReference,
    MoneyDto Amount,
    DemoPaymentScenario Scenario);

public sealed record PaymentProcessResult(
    PaymentStatus Status,
    string? ProviderTransactionId,
    string? FailureReason);

public sealed record RefundProcessRequest(
    Guid PaymentId,
    string ProviderTransactionId,
    MoneyDto Amount,
    string Reason);

public sealed record RefundProcessResult(
    bool Succeeded,
    string? ProviderRefundId,
    string? FailureReason);

public sealed record RefundDto(
    Guid Id,
    MoneyDto Amount,
    RefundStatus Status,
    string Reason,
    string? ProviderRefundId,
    DateTime? ProcessedAtUtc);

public sealed record PaymentDto(
    Guid Id,
    Guid BookingId,
    MoneyDto Amount,
    PaymentStatus Status,
    string ProviderCode,
    string? ProviderTransactionId,
    DemoPaymentScenario DemoScenario,
    string? FailureReason,
    DateTime CreatedAtUtc,
    DateTime? ProcessedAtUtc,
    IReadOnlyList<RefundDto> Refunds);
