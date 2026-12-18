using TravelApp.Application.Features.Bookings.Models;
using TravelApp.Application.Features.Flights.Models;
using TravelApp.Application.Features.Hotels.Models;
using TravelApp.Application.Features.Payments.Models;
using TravelApp.Domain.Entities;

namespace TravelApp.Application.Features.Bookings;

internal static class BookingMappingExtensions
{
    public static BookingDetailsDto ToDetailsDto(this Booking booking, Payment? latestPayment)
    {
        HotelBookingSnapshotDto? hotelDetailDto = null;
        if (booking.HotelDetail is { } hd)
        {
            hotelDetailDto = new HotelBookingSnapshotDto(
                hd.HotelId,
                hd.RoomTypeId,
                hd.StayDates.CheckIn,
                hd.StayDates.CheckOut,
                hd.StayDates.Nights,
                hd.Adults,
                hd.Children,
                hd.Rooms,
                hd.HotelNameSnapshot,
                hd.HotelAddressSnapshot,
                hd.RoomTypeNameSnapshot,
                hd.RatePlanCodeSnapshot,
                hd.RatePlanNameSnapshot,
                hd.MealPlanSnapshot,
                new CancellationPolicyDto(
                    hd.CancellationPolicy.Type,
                    hd.CancellationPolicy.FreeCancellationDaysBeforeCheckIn,
                    hd.CancellationPolicy.PenaltyPercentage),
                new MoneyDto(hd.BaseSubtotal.Amount, hd.BaseSubtotal.Currency),
                new MoneyDto(hd.TaxesAndFees.Amount, hd.TaxesAndFees.Currency),
                new MoneyDto(hd.TotalPrice.Amount, hd.TotalPrice.Currency),
                hd.ProviderCode,
                hd.OfferId);
        }

        var guests = booking.Guests
            .OrderByDescending(g => g.IsPrimaryGuest)
            .ThenBy(g => g.FirstName)
            .Select(g => new BookingGuestDto(g.Id, g.FirstName, g.LastName, g.Email, g.IsPrimaryGuest))
            .ToList();

        FlightBookingSnapshotDto? flightDetailDto = null;
        if (booking.FlightDetail is { } fd)
        {
            var fareDetails = new FareDetailsDto(
                fd.FareDetails.FareType,
                fd.FareDetails.FareFamilyName,
                fd.FareDetails.IsRefundable,
                fd.FareDetails.FreeCancellationHoursBeforeDeparture,
                fd.FareDetails.RefundPenaltyPercentage,
                fd.FareDetails.IsChangeable,
                fd.FareDetails.SeatSelectionIncluded);

            var passengerFares = fd.PassengerFares
                .OrderBy(pf => pf.PassengerType)
                .Select(pf => new PassengerPriceBreakdownDto(
                    pf.PassengerType,
                    pf.Count,
                    new MoneyDto(pf.UnitBaseFare.Amount, pf.UnitBaseFare.Currency),
                    new MoneyDto(pf.UnitTaxesAndFees.Amount, pf.UnitTaxesAndFees.Currency),
                    new MoneyDto(pf.UnitTotal.Amount, pf.UnitTotal.Currency),
                    new MoneyDto(pf.LineTotal.Amount, pf.LineTotal.Currency)))
                .ToList();

            var baggages = fd.BaggageAllowances
                .OrderBy(b => b.Type)
                .Select(b => new BaggageAllowanceDto(b.Type, b.Quantity, b.MaxWeightKg, b.Description))
                .ToList();

            var itineraries = fd.Itineraries
                .OrderBy(i => i.ItineraryOrder)
                .Select(i => new FlightItineraryDto(
                    i.ItineraryOrder,
                    i.Direction,
                    i.TotalDurationMinutes,
                    i.StopsCount,
                    i.Segments
                        .OrderBy(s => s.SegmentOrder)
                        .Select(s => new FlightSegmentDto(
                            s.SegmentOrder,
                            s.MarketingAirlineCode,
                            s.MarketingAirlineName,
                            s.OperatingAirlineCode,
                            s.OperatingAirlineName,
                            s.FlightNumber,
                            s.OriginAirportCode,
                            s.OriginAirportName,
                            s.OriginCityName,
                            s.DestinationAirportCode,
                            s.DestinationAirportName,
                            s.DestinationCityName,
                            s.DepartureAtUtc,
                            s.ArrivalAtUtc,
                            s.DurationMinutes,
                            s.CabinClass,
                            s.AircraftType))
                        .ToList()))
                .ToList();

            var passengers = fd.Passengers
                .OrderByDescending(p => p.IsPrimaryPassenger)
                .ThenBy(p => p.PassengerType)
                .ThenBy(p => p.FirstName)
                .Select(p => new BookingPassengerDto(
                    p.Id,
                    p.PassengerType,
                    p.FirstName,
                    p.LastName,
                    p.DateOfBirth,
                    p.Email,
                    p.IsPrimaryPassenger))
                .ToList();

            flightDetailDto = new FlightBookingSnapshotDto(
                fd.TripType,
                fd.CabinClass,
                fd.ProviderCode,
                fd.OfferId,
                fd.DemoTicketReference,
                fd.OriginAirportCode,
                fd.OriginCityName,
                fd.DestinationAirportCode,
                fd.DestinationCityName,
                fd.DepartureAtUtc,
                fd.ReturnDepartureAtUtc,
                fd.PrimaryAirlineCode,
                fd.PrimaryAirlineName,
                fd.PassengerCount,
                fd.OutboundStops,
                fareDetails,
                new MoneyDto(fd.BaseFare.Amount, fd.BaseFare.Currency),
                new MoneyDto(fd.TaxesAndFees.Amount, fd.TaxesAndFees.Currency),
                new MoneyDto(fd.TotalPrice.Amount, fd.TotalPrice.Currency),
                passengerFares,
                baggages,
                itineraries,
                passengers);
        }

        return new BookingDetailsDto(
            booking.Id,
            booking.BookingReference,
            booking.BookingType,
            booking.Status,
            new MoneyDto(booking.TotalAmount.Amount, booking.TotalAmount.Currency),
            booking.ContactEmail,
            booking.ContactPhone,
            booking.SpecialRequests,
            booking.CreatedAtUtc,
            booking.ConfirmedAtUtc,
            booking.CancelledAtUtc,
            booking.CancellationReason,
            hotelDetailDto,
            guests,
            latestPayment?.ToDto(),
            flightDetailDto);
    }

    public static PaymentDto ToDto(this Payment payment)
    {
        var refunds = payment.Refunds
            .OrderByDescending(r => r.CreatedAtUtc)
            .Select(r => new RefundDto(
                r.Id,
                new MoneyDto(r.Amount.Amount, r.Amount.Currency),
                r.Status,
                r.Reason,
                r.ProviderRefundId,
                r.ProcessedAtUtc))
            .ToList();

        return new PaymentDto(
            payment.Id,
            payment.BookingId,
            new MoneyDto(payment.Amount.Amount, payment.Amount.Currency),
            payment.Status,
            payment.ProviderCode,
            payment.ProviderTransactionId,
            payment.DemoScenario,
            payment.FailureReason,
            payment.CreatedAtUtc,
            payment.ProcessedAtUtc,
            refunds);
    }
}
