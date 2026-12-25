"use client";

import { CheckoutPaymentSkeleton } from "@/components/Skeleton";
import { bookingsApi, paymentsApi } from "@/features/bookings/api";
import {
  BookingDetails,
  BookingStatus,
  BookingType,
  DemoPaymentScenario,
  PaymentStatus,
  getBookingStatusBadgeClass,
} from "@/features/bookings/types";
import {
  CabinClass,
  FlightFareType,
  ItineraryDirection,
  PassengerType,
  TripType,
  formatDuration,
  formatUtcDateShort,
  formatUtcTime,
  getFareBadgeClass,
} from "@/features/flights/types";
import {
  localizeCity,
  localizeRatePlan,
  localizeRoomName,
} from "@/features/preferences/catalog";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ApiError } from "@/lib/api-client";
import { Check, Info, Loader2, Plane } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import toast from "react-hot-toast";

function CheckoutPaymentContent() {
  const params = useParams<{ bookingId: string }>();
  const bookingId = params.bookingId;
  const { locale, currency, t, formatPrice } = usePreferences();

  const statusLabel = (status: BookingStatus) => {
    switch (status) {
      case BookingStatus.Pending:
        return t("status.pending");
      case BookingStatus.Confirmed:
        return t("status.confirmed");
      case BookingStatus.Cancelled:
        return t("status.cancelled");
      case BookingStatus.Failed:
        return t("status.failed");
      case BookingStatus.RefundPending:
        return t("status.refundPending");
      case BookingStatus.Refunded:
        return t("status.refunded");
      default:
        return t("status.unknown");
    }
  };

  const paymentStatusLabel = (status: PaymentStatus) => {
    switch (status) {
      case PaymentStatus.Succeeded:
        return t("payStatus.succeeded");
      case PaymentStatus.Failed:
        return t("payStatus.failed");
      case PaymentStatus.Refunded:
        return t("payStatus.refunded");
      default:
        return t("payStatus.pending");
    }
  };

  const paxLabel = (type: PassengerType, plural = false) => {
    switch (type) {
      case PassengerType.Child:
        return plural ? t("flights.paxChildren") : t("flights.paxChild");
      case PassengerType.Infant:
        return plural ? t("flights.paxInfants") : t("flights.paxInfant");
      default:
        return plural ? t("flights.paxAdults") : t("flights.paxAdult");
    }
  };

  const cabinLabel = (cabin: CabinClass) => {
    switch (cabin) {
      case CabinClass.PremiumEconomy:
        return t("flights.cabinPremium");
      case CabinClass.Business:
        return t("flights.cabinBusiness");
      case CabinClass.First:
        return t("flights.cabinFirst");
      default:
        return t("flights.cabinEconomy");
    }
  };

  const fareLabel = (fareType: FlightFareType) => {
    switch (fareType) {
      case FlightFareType.Flex:
        return t("flights.fareFlex");
      case FlightFareType.Standard:
        return t("flights.fareStandard");
      default:
        return t("flights.fareBasic");
    }
  };

  const cancelSummary = (f: NonNullable<BookingDetails["flightDetail"]>["fareDetails"]) => {
    if (!f.isRefundable || f.fareType === FlightFareType.Basic) {
      return t("flights.nonRefundable");
    }
    if (
      f.fareType === FlightFareType.Flex &&
      f.freeCancellationHoursBeforeDeparture != null
    ) {
      return t("flights.cancelFlex", {
        hours: f.freeCancellationHoursBeforeDeparture,
        fee: f.refundPenaltyPercentage,
      });
    }
    return t("flights.cancelStandard", {
      fee: f.refundPenaltyPercentage,
    });
  };

  const scenarios = [
    {
      value: DemoPaymentScenario.Success,
      title: t("payment.scenarioSuccessTitle"),
      description: t("payment.scenarioSuccessDesc"),
    },
    {
      value: DemoPaymentScenario.Failed,
      title: t("payment.scenarioFailedTitle"),
      description: t("payment.scenarioFailedDesc"),
    },
    {
      value: DemoPaymentScenario.Pending,
      title: t("payment.scenarioPendingTitle"),
      description: t("payment.scenarioPendingDesc"),
    },
  ];

  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scenario, setScenario] = useState<DemoPaymentScenario>(
    DemoPaymentScenario.Success,
  );
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (!bookingId) return;

    let cancelled = false;
    (async () => {
      try {
        const data = await bookingsApi.getById(bookingId);
        if (!cancelled) setBooking(data);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? err.message
              : t("common.somethingWentWrong"),
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [bookingId, t]);

  const handleDemoCheckout = async () => {
    if (!booking) return;

    setIsProcessing(true);
    try {
      await paymentsApi.checkout({ bookingId: booking.id, scenario });
      const updated = await bookingsApi.getById(booking.id);
      setBooking(updated);

      if (updated.status === BookingStatus.Confirmed) {
        toast.success(t("payment.toastConfirmed"));
      } else if (updated.status === BookingStatus.Failed) {
        toast.error(t("payment.toastFailed"));
      } else {
        toast(t("payment.toastPending"));
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : t("common.somethingWentWrong"),
      );
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return <CheckoutPaymentSkeleton />;
  }

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          <p>{error ?? t("common.somethingWentWrong")}</p>
          <Link
            href="/dashboard"
            className="font-semibold text-[#0B3B59] hover:underline"
          >
            {t("payment.viewMyTrips")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#526074]">
        <span className="inline-flex items-center gap-1 rounded-full bg-[#0E7C7B]/12 px-3 py-1 text-[#0E7C7B]">
          <Check className="h-3.5 w-3.5" />
          {booking.bookingType === BookingType.Flight
            ? t("checkout.stepPassenger")
            : t("checkout.stepGuest")}
        </span>
        <span className="h-px w-6 bg-[#E4E8EE]" />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B3B59] px-3 py-1 text-white">
          {t("checkout.stepPaymentConfirm")}
        </span>
      </div>

      <div className="flex flex-col gap-5 rounded-2xl border border-[#E4E8EE] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E8EE] pb-4">
          <div>
            <p className="text-xs font-semibold text-[#526074]">
              {t("payment.bookingRef")}
            </p>
            <h1 className="font-display text-2xl font-bold text-[#0F172A] tabular-nums">
              {booking.bookingReference}
            </h1>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${getBookingStatusBadgeClass(
              booking.status,
            )}`}
          >
            {statusLabel(booking.status)}
          </span>
        </div>

        {booking.hotelDetail && (
          <div className="grid grid-cols-1 gap-6 text-sm sm:grid-cols-2">
            <div className="space-y-1.5">
              <p className="font-display text-base font-bold text-[#0F172A]">
                {booking.hotelDetail.hotelName}
              </p>
              <p className="text-xs text-[#526074]">
                {booking.hotelDetail.hotelAddress}
              </p>
              <p className="text-xs text-[#0F172A]">
                <span className="text-[#526074]">{t("checkout.room")}:</span>{" "}
                <span className="font-semibold">
                  {localizeRoomName(booking.hotelDetail.roomTypeName, locale)}
                </span>
              </p>
              <p className="text-xs text-[#0F172A]">
                <span className="text-[#526074]">{t("checkout.ratePlan")}:</span>{" "}
                <span className="font-semibold">
                  {localizeRatePlan(
                    null,
                    booking.hotelDetail.ratePlanName,
                    locale,
                  )}
                </span>
              </p>
            </div>

            <div className="space-y-1.5 text-xs tabular-nums">
              <p>
                <span className="text-[#526074]">{t("payment.stayDates")}</span>{" "}
                <span className="font-semibold text-[#0F172A]">
                  {booking.hotelDetail.checkIn} — {booking.hotelDetail.checkOut}{" "}
                  (
                  {t("payment.nights", {
                    count: booking.hotelDetail.nights,
                    unit:
                      booking.hotelDetail.nights === 1
                        ? t("payment.nightOne")
                        : t("payment.nightMany"),
                  })}
                  )
                </span>
              </p>
              <p>
                <span className="text-[#526074]">{t("checkout.occupancy")}:</span>{" "}
                <span className="font-semibold text-[#0F172A]">
                  {booking.hotelDetail.adults} {t("hotelSearch.adultMany")},{" "}
                  {booking.hotelDetail.children} {t("hotelSearch.childMany")},{" "}
                  {booking.hotelDetail.rooms} {t("hotelSearch.roomMany")}
                </span>
              </p>
              <p>
                <span className="text-[#526074]">{t("checkout.roomSubtotal")}:</span>{" "}
                <span className="font-medium text-[#0F172A]">
                  {formatPrice(booking.hotelDetail.baseSubtotal)}
                </span>
              </p>
              <p>
                <span className="text-[#526074]">{t("checkout.taxesAndFees")}:</span>{" "}
                <span className="font-medium text-[#0F172A]">
                  {formatPrice(booking.hotelDetail.taxesAndFees)}
                </span>
              </p>
              <p className="pt-1 font-display text-base font-bold text-[#0F172A]">
                {t("checkout.total")}: {formatPrice(booking.totalAmount)}
              </p>
              {currency !== booking.totalAmount.currency && (
                <p className="text-[11px] text-[#526074]">
                  {t("checkout.originalCharge", {
                    amount: `${booking.totalAmount.amount.toFixed(2)} ${booking.totalAmount.currency}`,
                  })}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-[#E4E8EE] pt-4 text-xs sm:col-span-2 sm:grid-cols-2">
              {(() => {
                const maxGuests =
                  booking.hotelDetail.adults + booking.hotelDetail.children;
                const missingGuests = maxGuests - booking.guests.length;

                return (
                  <div className="space-y-1.5">
                    <p className="font-semibold text-[#0F172A] tabular-nums">
                      {t("checkout.guestsListed", {
                        count: booking.guests.length,
                        max: maxGuests,
                      })}
                    </p>
                    {booking.guests.length > 0 ? (
                      <ul className="space-y-1">
                        {booking.guests.map((guest) => (
                          <li
                            key={guest.id}
                            className="flex flex-wrap items-center gap-1.5 text-[#526074]"
                          >
                            <span className="font-medium text-[#0F172A]">
                              {guest.firstName} {guest.lastName}
                            </span>
                            {guest.isPrimaryGuest && (
                              <span className="rounded-full bg-[#0E7C7B]/12 px-2 py-0.5 text-[10px] font-semibold text-[#0E7C7B]">
                                {t("common.primary")}
                              </span>
                            )}
                            {guest.email && (
                              <span className="text-[11px] text-[#526074]">
                                {guest.email}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[#526074]">
                        {t("payment.noGuestDetails")}
                      </p>
                    )}
                    {missingGuests > 0 && (
                      <p className="pt-1 text-[11px] text-amber-800 tabular-nums">
                        {t("payment.unlistedNote", {
                          count: missingGuests,
                          unit: missingGuests === 1 ? "guest" : "guests",
                          max: maxGuests,
                        })}
                      </p>
                    )}
                  </div>
                );
              })()}

              <div className="space-y-2">
                <p className="font-semibold text-[#0F172A]">
                  {t("payment.contactAndRequests")}
                </p>
                <div className="space-y-0.5 text-[#526074]">
                  <p>{booking.contactEmail}</p>
                  <p className="tabular-nums">{booking.contactPhone}</p>
                </div>
                {booking.specialRequests && (
                  <div className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] p-3 text-xs text-[#334155]">
                    <p className="font-semibold text-[#0F172A] mb-0.5">
                      {t("checkout.specialRequestsLabel")}
                    </p>
                    <p>{booking.specialRequests}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {booking.flightDetail && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-base font-bold text-[#0F172A] tabular-nums">
                    {localizeCity(booking.flightDetail.originCityName, locale)} (
                    {booking.flightDetail.originAirportCode}) —{" "}
                    {localizeCity(booking.flightDetail.destinationCityName, locale)} (
                    {booking.flightDetail.destinationAirportCode})
                  </p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getFareBadgeClass(
                      booking.flightDetail.fareDetails.fareType,
                    )}`}
                  >
                    {t("flights.fareLabel", {
                      fare: fareLabel(booking.flightDetail.fareDetails.fareType),
                    })}
                  </span>
                </div>
                <p className="text-xs text-[#526074]">
                  {booking.flightDetail.tripType === TripType.RoundTrip
                    ? t("flights.roundTrip")
                    : t("flights.oneWay")}{" "}
                  • {cabinLabel(booking.flightDetail.cabinClass)} •{" "}
                  {booking.flightDetail.passengerCount}{" "}
                  {booking.flightDetail.passengerCount === 1
                    ? t("flights.travelerOne")
                    : t("flights.travelerMany")}
                </p>
                {booking.flightDetail.demoTicketReference && (
                  <p className="text-xs font-semibold text-[#0E7C7B] tabular-nums">
                    {t("payment.demoEticket")}{" "}
                    {booking.flightDetail.demoTicketReference}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="font-display text-lg font-bold text-[#0F172A] tabular-nums">
                  {formatPrice(booking.totalAmount)}
                </p>
                {currency !== booking.totalAmount.currency && (
                  <p className="text-[11px] text-[#526074] tabular-nums">
                    {t("checkout.originalCharge", {
                      amount: `${booking.totalAmount.amount.toFixed(2)} ${booking.totalAmount.currency}`,
                    })}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {booking.flightDetail.itineraries.map((itinerary) => {
                const first = itinerary.segments[0];
                const last = itinerary.segments[itinerary.segments.length - 1];
                return (
                  <div
                    key={itinerary.itineraryOrder}
                    className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] p-3.5 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#526074]">
                      <span>
                        {itinerary.direction === ItineraryDirection.Outbound
                          ? t("flights.outbound")
                          : t("flights.inbound")}
                      </span>
                      <span className="tabular-nums">
                        {formatUtcDateShort(first.departureAtUtc, locale)} UTC
                      </span>
                    </div>
                    <p className="flex items-center gap-1.5 font-semibold text-[#0F172A] tabular-nums">
                      <span>
                        {formatUtcTime(first.departureAtUtc)}{" "}
                        {first.originAirportCode}
                      </span>
                      <Plane className="h-3.5 w-3.5 text-[#0E7C7B]" />
                      <span>
                        {formatUtcTime(last.arrivalAtUtc)}{" "}
                        {last.destinationAirportCode}
                      </span>
                    </p>
                    <p className="text-[#526074] tabular-nums">
                      {first.marketingAirlineName} •{" "}
                      {formatDuration(itinerary.totalDurationMinutes, locale)} •{" "}
                      {itinerary.stopsCount === 0
                        ? t("flights.direct")
                        : t("flights.stopVia", {
                            count: itinerary.stopsCount,
                            code: first.destinationAirportCode,
                          })}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-[#E4E8EE] pt-4 text-xs sm:grid-cols-2">
              <div className="space-y-1.5">
                <p className="font-semibold text-[#0F172A]">
                  {t("checkout.passengersCount", {
                    count: booking.flightDetail.passengers.length,
                  })}
                </p>
                {booking.flightDetail.passengers.map((p) => (
                  <p key={p.id} className="text-[#526074] tabular-nums">
                    <span className="font-medium text-[#0F172A]">
                      {p.firstName} {p.lastName}
                    </span>{" "}
                    — {paxLabel(p.passengerType)} ({p.dateOfBirth})
                  </p>
                ))}
                <p className="pt-1 text-[#526074]">
                  {cancelSummary(booking.flightDetail.fareDetails)}
                </p>
              </div>

              <div className="space-y-1.5 tabular-nums">
                <p className="font-semibold text-[#0F172A]">
                  {t("flights.priceBreakdown")}
                </p>
                {booking.flightDetail.passengerFares.map((row) => (
                  <div
                    key={row.passengerType}
                    className="flex justify-between text-[#526074]"
                  >
                    <span>
                      {paxLabel(row.passengerType, row.count > 1)} × {row.count}
                    </span>
                    <span className="font-medium text-[#0F172A]">
                      {formatPrice(row.lineTotal)}
                    </span>
                  </div>
                ))}
                <div className="border-t border-[#E4E8EE] pt-1.5 flex justify-between text-[#526074]">
                  <span>
                    {t("checkout.baseFare")} / {t("checkout.taxesAndFees")}
                  </span>
                  <span>
                    {formatPrice(booking.flightDetail.baseFare)} /{" "}
                    {formatPrice(booking.flightDetail.taxesAndFees)}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-[#E4E8EE] pt-4 text-xs sm:grid-cols-2">
              <div className="space-y-0.5 text-[#526074]">
                <p className="font-semibold text-[#0F172A] mb-1">
                  {t("payment.contact")}
                </p>
                <p>{booking.contactEmail}</p>
                <p className="tabular-nums">{booking.contactPhone}</p>
              </div>
              {booking.specialRequests && (
                <div className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] p-3 text-xs text-[#334155]">
                  <p className="font-semibold text-[#0F172A] mb-0.5">
                    {t("checkout.specialRequestsLabel")}
                  </p>
                  <p>{booking.specialRequests}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {booking.status === BookingStatus.Pending ? (
        <div className="flex flex-col gap-5 rounded-2xl border border-[#E4E8EE] bg-white p-6">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>{t("payment.demoNotice")}</span>
          </div>

          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            {t("payment.chooseOutcome")}
          </h2>

          <div className="flex flex-col gap-2.5">
            {scenarios.map((item) => (
              <label
                key={item.value}
                className={`flex items-start gap-3 rounded-xl border p-3.5 transition-colors cursor-pointer ${
                  scenario === item.value
                    ? "border-[#0B3B59] bg-[#F7F8FA]"
                    : "border-[#E4E8EE] hover:bg-[#F7F8FA]/60"
                }`}
              >
                <input
                  type="radio"
                  name="demoScenario"
                  checked={scenario === item.value}
                  onChange={() => setScenario(item.value)}
                  className="mt-1 accent-[#0B3B59]"
                />
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#526074]">{item.description}</p>
                </div>
              </label>
            ))}
          </div>

          <button
            type="button"
            disabled={isProcessing}
            onClick={handleDemoCheckout}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#0B3B59] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#082D45] disabled:opacity-60 cursor-pointer tabular-nums"
          >
            {isProcessing && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {t("payment.completeDemoPayment", {
                amount: formatPrice(booking.totalAmount),
              })}
            </span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#E4E8EE] bg-white p-6 text-sm">
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            {t("payment.summary")}
          </h2>
          {booking.latestPayment ? (
            <div className="space-y-1.5 text-xs">
              <p>
                <span className="text-[#526074]">{t("payment.statusLabel")}</span>{" "}
                <span className="font-semibold text-[#0F172A]">
                  {paymentStatusLabel(booking.latestPayment.status)}
                </span>
              </p>
              {booking.latestPayment.providerTransactionId && (
                <p>
                  <span className="text-[#526074]">{t("payment.txId")}</span>{" "}
                  <span className="font-medium text-[#0F172A]">
                    {booking.latestPayment.providerTransactionId}
                  </span>
                </p>
              )}
              {booking.latestPayment.failureReason && (
                <p className="text-red-600">
                  <span className="font-semibold">{t("payment.failureReason")}</span>{" "}
                  {booking.latestPayment.failureReason}
                </p>
              )}
              {booking.latestPayment.refunds.length > 0 && (
                <p className="font-medium text-[#0E7C7B]">
                  {t("payment.refunded")}{" "}
                  {formatPrice(booking.latestPayment.refunds[0].amount)} (
                  {booking.latestPayment.refunds[0].providerRefundId})
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#526074]">{t("payment.noRecord")}</p>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/dashboard"
              className="rounded-xl bg-[#0B3B59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#082D45]"
            >
              {t("payment.viewMyTrips")}
            </Link>
            <Link
              href={booking.bookingType === BookingType.Flight ? "/flights" : "/hotels"}
              className="rounded-xl border border-[#E4E8EE] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F7F8FA]"
            >
              {booking.bookingType === BookingType.Flight
                ? t("payment.browseMoreFlights")
                : t("payment.browseMoreStays")}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CheckoutPaymentPage() {
  return (
    <Suspense fallback={<CheckoutPaymentSkeleton />}>
      <CheckoutPaymentContent />
    </Suspense>
  );
}
