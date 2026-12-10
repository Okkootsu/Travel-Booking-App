using MediatR;
using TravelApp.Application.Common.Exceptions;
using TravelApp.Application.Common.Interfaces;
using TravelApp.Application.Features.Bookings.Models;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Domain.Entities;
using TravelApp.Domain.Enums;
using TravelApp.Domain.ValueObjects;

namespace TravelApp.Application.Features.Bookings.Commands.CreateHotelBooking;

public class CreateHotelBookingCommandHandler : IRequestHandler<CreateHotelBookingCommand, BookingDetailsDto>
{
    private readonly ICurrentUserService _currentUserService;
    private readonly IHotelReadRepository _hotelReadRepository;
    private readonly IHotelOfferProvider _hotelOfferProvider;
    private readonly IBookingRepository _bookingRepository;
    private readonly IUnitOfWork _unitOfWork;

    public CreateHotelBookingCommandHandler(
        ICurrentUserService currentUserService,
        IHotelReadRepository hotelReadRepository,
        IHotelOfferProvider hotelOfferProvider,
        IBookingRepository bookingRepository,
        IUnitOfWork unitOfWork)
    {
        _currentUserService = currentUserService;
        _hotelReadRepository = hotelReadRepository;
        _hotelOfferProvider = hotelOfferProvider;
        _bookingRepository = bookingRepository;
        _unitOfWork = unitOfWork;
    }

    public async Task<BookingDetailsDto> Handle(
        CreateHotelBookingCommand request,
        CancellationToken cancellationToken)
    {
        var userId = _currentUserService.UserId
            ?? throw new UnauthorizedAccessException("Authentication is required to create a booking.");

        var hotel = await _hotelReadRepository.GetHotelDetailsByIdOrSlugAsync(
            request.HotelId.ToString(),
            cancellationToken)
            ?? throw new NotFoundException("Hotel", request.HotelId);

        if (hotel.RoomTypes.All(r => r.Id != request.RoomTypeId))
            throw new NotFoundException("RoomType", request.RoomTypeId);

        var stayDates = DateRange.Create(request.CheckIn, request.CheckOut);

        return await _unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            var totalRoomCount = await _bookingRepository.LockRoomTypeAndGetTotalRoomCountAsync(
                request.RoomTypeId,
                ct) ?? throw new NotFoundException("RoomType", request.RoomTypeId);

            var verification = await _hotelOfferProvider.VerifyOfferAsync(
                new OfferVerificationRequest(
                    request.OfferId,
                    hotel.Id,
                    request.RoomTypeId,
                    request.RatePlanCode,
                    stayDates,
                    request.Adults,
                    request.Children,
                    request.Rooms),
                ct);

            if (!verification.IsValid || verification.VerifiedOffer is null)
            {
                throw new InvalidOperationException(
                    verification.FailureReason ?? "Selected offer is no longer available.");
            }

            var overlappingBooked = await _bookingRepository.GetOverlappingBookedRoomsCountAsync(
                request.RoomTypeId,
                request.CheckIn,
                request.CheckOut,
                ct);

            if (overlappingBooked + request.Rooms > totalRoomCount)
            {
                throw new InvalidOperationException(
                    "Not enough rooms available for the selected dates.");
            }

            var offer = verification.VerifiedOffer;
            var cancellationPolicy = offer.CancellationPolicy.Type switch
            {
                CancellationType.FreeCancellation => CancellationPolicy.FreeCancellation(
                    offer.CancellationPolicy.FreeCancellationDaysBeforeCheckIn ?? 0),
                CancellationType.PartialRefund => CancellationPolicy.PartialRefund(
                    offer.CancellationPolicy.PenaltyPercentage ?? 50m),
                _ => CancellationPolicy.NonRefundable()
            };

            var hotelAddressSnapshot = string.Join(
                ", ",
                new[] { hotel.Street, hotel.District, hotel.City, hotel.Country }
                    .Where(s => !string.IsNullOrWhiteSpace(s)));

            var booking = Booking.CreateHotelBooking(
                userId,
                request.ContactEmail,
                request.ContactPhone,
                request.SpecialRequests,
                hotel.Id,
                request.RoomTypeId,
                stayDates,
                request.Adults,
                request.Children,
                request.Rooms,
                hotel.Name,
                hotelAddressSnapshot,
                offer.RoomTypeName,
                offer.RatePlanCode,
                offer.RatePlanName,
                offer.MealPlan,
                cancellationPolicy,
                Money.Create(offer.BaseSubtotal.Amount, offer.BaseSubtotal.Currency),
                Money.Create(offer.TaxesAndFees.Amount, offer.TaxesAndFees.Currency),
                Money.Create(offer.TotalPrice.Amount, offer.TotalPrice.Currency),
                "Mock",
                offer.OfferId,
                request.Guests.Select(g => (g.FirstName, g.LastName, g.Email, g.IsPrimary)));

            await _bookingRepository.AddAsync(booking, ct);
            await _unitOfWork.SaveChangesAsync(ct);

            return booking.ToDetailsDto(null);
        }, cancellationToken);
    }
}
