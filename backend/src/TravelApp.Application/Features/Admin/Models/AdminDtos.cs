using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Application.Features.Payments.Models;
using TravelApp.Domain.Enums;

namespace TravelApp.Application.Features.Admin.Models;

public sealed record AdminStatusCountDto(
    BookingStatus Status,
    int Count);

public sealed record AdminOverviewDto(
    int TotalBookings,
    int ConfirmedBookings,
    int PendingBookings,
    int CancelledOrRefundedBookings,
    int HotelBookingsCount,
    int FlightBookingsCount,
    decimal GrossRevenueUsd,
    decimal RefundedTotalUsd,
    decimal NetRevenueUsd,
    int TotalUsers,
    int ActiveUsers,
    int SuspendedUsers,
    int TotalHotels,
    int ActiveHotels,
    int DraftHotels,
    int TotalDestinations,
    int TotalAirlines,
    int TotalAirports,
    int TotalReviews,
    int HiddenReviews,
    int FailedPaymentsCount,
    IReadOnlyList<AdminStatusCountDto> BookingsByStatus,
    IReadOnlyList<AdminBookingListItemDto> RecentBookings,
    IReadOnlyList<AdminPaymentListItemDto> RecentPayments);

public sealed record AdminUserListItemDto(
    Guid Id,
    string Email,
    string? FirstName,
    string? LastName,
    string? PhoneNumber,
    UserRole Role,
    bool IsActive,
    string PreferredCurrency,
    int BookingsCount,
    int ReviewsCount,
    DateTime CreatedAtUtc);

public sealed record AdminBookingListItemDto(
    Guid Id,
    string BookingReference,
    BookingType BookingType,
    BookingStatus Status,
    MoneyDto TotalAmount,
    string CustomerEmail,
    string? CustomerName,
    string SummaryTitle,
    string? SubTitle,
    DateTime? StartDateUtc,
    DateTime CreatedAtUtc,
    PaymentStatus? LatestPaymentStatus);

public sealed record AdminPaymentListItemDto(
    Guid Id,
    Guid BookingId,
    string BookingReference,
    BookingType BookingType,
    string CustomerEmail,
    MoneyDto Amount,
    PaymentStatus Status,
    string ProviderCode,
    string? ProviderTransactionId,
    DemoPaymentScenario DemoScenario,
    string? FailureReason,
    DateTime? ProcessedAtUtc,
    DateTime CreatedAtUtc,
    IReadOnlyList<RefundDto> Refunds);

public sealed record AdminReviewListItemDto(
    Guid Id,
    Guid HotelId,
    string HotelName,
    string HotelSlug,
    Guid BookingId,
    string BookingReference,
    Guid UserId,
    string AuthorEmail,
    string? AuthorName,
    int Rating,
    string Title,
    string Comment,
    ReviewStatus Status,
    string? ModerationNote,
    DateTime CreatedAtUtc,
    DateTime? UpdatedAtUtc);

public sealed record AdminHotelListItemDto(
    Guid Id,
    string Name,
    string Slug,
    Guid DestinationId,
    string DestinationName,
    string Country,
    PropertyType PropertyType,
    int StarRating,
    HotelStatus Status,
    int RoomTypesCount,
    int ActiveRoomTypesCount,
    decimal? MinNightlyPriceUsd,
    decimal AverageRating,
    int ReviewCount,
    string? PrimaryImageUrl,
    DateTime? UpdatedAtUtc);

public sealed record AdminHotelDetailDto(
    Guid Id,
    Guid DestinationId,
    string DestinationName,
    string Name,
    string Slug,
    string Description,
    PropertyType PropertyType,
    int StarRating,
    string Country,
    string City,
    string? District,
    string Street,
    string? PostalCode,
    double Latitude,
    double Longitude,
    string CheckInTime,
    string CheckOutTime,
    HotelStatus Status,
    decimal AverageRating,
    int ReviewCount,
    IReadOnlyList<AdminRoomTypeDto> RoomTypes,
    IReadOnlyList<AdminHotelImageDto> Images,
    IReadOnlyList<Guid> AmenityIds);

public sealed record AdminRoomTypeDto(
    Guid Id,
    string Name,
    string Description,
    int MaxAdults,
    int MaxChildren,
    int MaxTotalGuests,
    int? SizeSqm,
    string BedConfiguration,
    decimal BaseNightlyPriceUsd,
    string Currency,
    int TotalRoomCount,
    bool IsActive,
    IReadOnlyList<Guid> AmenityIds);

public sealed record AdminHotelImageDto(
    Guid Id,
    Guid? RoomTypeId,
    string Url,
    string AltText,
    int SortOrder,
    bool IsPrimary);

public sealed record AdminAmenityDto(
    Guid Id,
    string Code,
    string Name,
    AmenityCategory Category,
    AmenityScope Scope,
    string IconKey);

public sealed record AdminDestinationListItemDto(
    Guid Id,
    string Name,
    string Country,
    string CountryCode,
    string Slug,
    double Latitude,
    double Longitude,
    string? Description,
    string? ImageUrl,
    bool IsFeatured,
    int HotelsCount);

public sealed record AdminAirlineDto(
    Guid Id,
    string Name,
    string IataCode,
    string? IcaoCode,
    string? LogoUrl,
    bool IsActive);

public sealed record AdminAirportDto(
    Guid Id,
    Guid CityId,
    string CityName,
    string CountryName,
    string CountryIsoCode,
    string Name,
    string IataCode,
    string? IcaoCode,
    string TimeZoneId,
    double Latitude,
    double Longitude,
    bool IsActive);

public sealed record AdminCityLookupDto(
    Guid Id,
    string Name,
    string? IataCode,
    string CountryName,
    string CountryIsoCode);
