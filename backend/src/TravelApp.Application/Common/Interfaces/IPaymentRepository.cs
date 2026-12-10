using TravelApp.Domain.Entities;

namespace TravelApp.Application.Common.Interfaces;

public interface IPaymentRepository
{
    Task AddAsync(Payment payment, CancellationToken cancellationToken = default);

    Task<Payment?> GetByIdWithRefundsAsync(
        Guid paymentId,
        CancellationToken cancellationToken = default);

    Task<Payment?> GetLatestByBookingIdWithRefundsAsync(
        Guid bookingId,
        CancellationToken cancellationToken = default);
}
