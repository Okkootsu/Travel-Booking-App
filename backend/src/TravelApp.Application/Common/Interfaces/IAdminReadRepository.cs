using TravelApp.Application.Common.Models;
using TravelApp.Application.Features.Admin.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Common.Interfaces;

public interface IAdminReadRepository
{
    Task<AdminOverviewDto> GetOverviewAsync(CancellationToken ct = default);

    Task<PagedResult<AdminUserListItemDto>> GetUsersAsync(
        string? search,
        UserRole? role,
        bool? isActive,
        int page,
        int pageSize,
        CancellationToken ct = default);

    Task<AdminUserListItemDto?> GetUserByIdAsync(Guid userId, CancellationToken ct = default);

    Task<int> CountActiveAdminsAsync(CancellationToken ct = default);

    Task<PagedResult<AdminBookingListItemDto>> GetBookingsAsync(
        string? search,
        BookingType? bookingType,
        BookingStatus? status,
        int page,
        int pageSize,
        CancellationToken ct = default);

    Task<PagedResult<AdminPaymentListItemDto>> GetPaymentsAsync(
        string? search,
        PaymentStatus? status,
        int page,
        int pageSize,
        CancellationToken ct = default);

    Task<PagedResult<AdminReviewListItemDto>> GetReviewsAsync(
        string? search,
        ReviewStatus? status,
        int? rating,
        Guid? hotelId,
        int page,
        int pageSize,
        CancellationToken ct = default);

    Task<PagedResult<AdminHotelListItemDto>> GetHotelsAsync(
        string? search,
        HotelStatus? status,
        Guid? destinationId,
        PropertyType? propertyType,
        int page,
        int pageSize,
        CancellationToken ct = default);

    Task<AdminHotelDetailDto?> GetHotelDetailAsync(Guid hotelId, CancellationToken ct = default);

    Task<IReadOnlyList<AdminAmenityDto>> GetAmenitiesAsync(CancellationToken ct = default);

    Task<PagedResult<AdminDestinationListItemDto>> GetDestinationsAsync(
        string? search,
        bool? isFeatured,
        int page,
        int pageSize,
        CancellationToken ct = default);

    Task<AdminDestinationListItemDto?> GetDestinationByIdAsync(Guid destinationId, CancellationToken ct = default);

    Task<PagedResult<AdminAirlineDto>> GetAirlinesAsync(
        string? search,
        bool? isActive,
        int page,
        int pageSize,
        CancellationToken ct = default);

    Task<PagedResult<AdminAirportDto>> GetAirportsAsync(
        string? search,
        bool? isActive,
        Guid? cityId,
        int page,
        int pageSize,
        CancellationToken ct = default);

    Task<AdminAirportDto?> GetAirportByIdAsync(Guid airportId, CancellationToken ct = default);

    Task<IReadOnlyList<AdminCityLookupDto>> GetCitiesLookupAsync(CancellationToken ct = default);
}
