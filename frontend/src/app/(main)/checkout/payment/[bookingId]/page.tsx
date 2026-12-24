"use client";

import { CheckoutPaymentSkeleton } from "@/components/Skeleton";
import { bookingsApi, paymentsApi } from "@/features/bookings/api";
import {
  BookingDetails,
  BookingStatus,
  BookingType,
  DemoPaymentScenario,
  getBookingStatusBadgeClass,
  getBookingStatusLabel,
  getPaymentStatusLabel,
} from "@/features/bookings/types";
import {
  ItineraryDirection,
  TripType,
  formatDuration,
  formatMoney,
  formatUtcDateShort,
  formatUtcTime,
  getCabinLabel,
  getCancellationSummary,
  getFareBadgeClass,
  getFareLabel,
  getPassengerTypeLabel,
} from "@/features/flights/types";
import { ApiError } from "@/lib/api-client";
import { Check, Info, Loader2, Plane } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import toast from "react-hot-toast";

const DEMO_SCENARIOS: {
  value: DemoPaymentScenario;
  title: string;
  description: string;
}[] = [
  {
    value: DemoPaymentScenario.Success,
    title: "Success — Confirm reservation",
    description:
      "Simulates an approved charge and immediately confirms your booking.",
  },
  {
    value: DemoPaymentScenario.Failed,
    title: "Failed — Declined payment",
    description:
      "Simulates a declined payment and marks the booking as failed.",
  },
  {
    value: DemoPaymentScenario.Pending,
    title: "Pending — Awaiting confirmation",
    description:
      "Leaves both payment and reservation in a pending state for later review.",
  },
];

function CheckoutPaymentContent() {
  const params = useParams<{ bookingId: string }>();
  const bookingId = params.bookingId;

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
              : "Unable to load reservation details.",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [bookingId]);

  const handleDemoCheckout = async () => {
    if (!booking) return;

    setIsProcessing(true);
    try {
      await paymentsApi.checkout({ bookingId: booking.id, scenario });
      const updated = await bookingsApi.getById(booking.id);
      setBooking(updated);

      if (updated.status === BookingStatus.Confirmed) {
        toast.success("Demo payment succeeded. Your reservation is confirmed.");
      } else if (updated.status === BookingStatus.Failed) {
        toast.error("Demo payment failed. Reservation was not confirmed.");
      } else {
        toast("Payment recorded as pending.");
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Payment processing failed.",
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
          <p>{error ?? "Reservation not found."}</p>
          <Link
            href="/dashboard"
            className="font-semibold text-[#0B3B59] hover:underline"
          >
            Go to my trips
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
            ? "1. Passenger details"
            : "1. Guest details"}
        </span>
        <span className="h-px w-6 bg-[#E4E8EE]" />
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B3B59] px-3 py-1 text-white">
          2. Demo payment & confirmation
        </span>
      </div>

      <div className="flex flex-col gap-5 rounded-2xl border border-[#E4E8EE] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E8EE] pb-4">
          <div>
            <p className="text-xs font-semibold text-[#526074]">
              Booking reference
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
            {getBookingStatusLabel(booking.status)}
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
                <span className="text-[#526074]">Room:</span>{" "}
                <span className="font-semibold">
                  {booking.hotelDetail.roomTypeName}
                </span>
              </p>
              <p className="text-xs text-[#0F172A]">
                <span className="text-[#526074]">Rate plan:</span>{" "}
                <span className="font-semibold">
                  {booking.hotelDetail.ratePlanName}
                </span>
              </p>
            </div>

            <div className="space-y-1.5 text-xs tabular-nums">
              <p>
                <span className="text-[#526074]">Stay dates:</span>{" "}
                <span className="font-semibold text-[#0F172A]">
                  {booking.hotelDetail.checkIn} to {booking.hotelDetail.checkOut}{" "}
                  ({booking.hotelDetail.nights}{" "}
                  {booking.hotelDetail.nights === 1 ? "night" : "nights"})
                </span>
              </p>
              <p>
                <span className="text-[#526074]">Occupancy:</span>{" "}
                <span className="font-semibold text-[#0F172A]">
                  {booking.hotelDetail.adults} adults,{" "}
                  {booking.hotelDetail.children} children,{" "}
                  {booking.hotelDetail.rooms}{" "}
                  {booking.hotelDetail.rooms === 1 ? "room" : "rooms"}
                </span>
              </p>
              <p>
                <span className="text-[#526074]">Subtotal:</span>{" "}
                <span className="font-medium text-[#0F172A]">
                  {booking.hotelDetail.baseSubtotal.amount}{" "}
                  {booking.hotelDetail.baseSubtotal.currency}
                </span>
              </p>
              <p>
                <span className="text-[#526074]">Taxes & fees:</span>{" "}
                <span className="font-medium text-[#0F172A]">
                  {booking.hotelDetail.taxesAndFees.amount}{" "}
                  {booking.hotelDetail.taxesAndFees.currency}
                </span>
              </p>
              <p className="pt-1 font-display text-base font-bold text-[#0F172A]">
                Total: {booking.totalAmount.amount}{" "}
                {booking.totalAmount.currency}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-[#E4E8EE] pt-4 text-xs sm:col-span-2 sm:grid-cols-2">
              {(() => {
                const maxGuests =
                  booking.hotelDetail.adults + booking.hotelDetail.children;
                const missingGuests = maxGuests - booking.guests.length;

                return (
                  <div className="space-y-1.5">
                    <p className="font-semibold text-[#0F172A] tabular-nums">
                      Guests ({booking.guests.length} / {maxGuests} listed)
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
                                Primary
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
                        No guest details recorded.
                      </p>
                    )}
                    {missingGuests > 0 && (
                      <p className="pt-1 text-[11px] text-amber-800 tabular-nums">
                        {missingGuests} additional{" "}
                        {missingGuests === 1 ? "guest" : "guests"} not listed —
                        details can be provided at check-in. Total covers all{" "}
                        {maxGuests} guests.
                      </p>
                    )}
                  </div>
                );
              })()}

              <div className="space-y-2">
                <p className="font-semibold text-[#0F172A]">
                  Contact & special requests
                </p>
                <div className="space-y-0.5 text-[#526074]">
                  <p>{booking.contactEmail}</p>
                  <p className="tabular-nums">{booking.contactPhone}</p>
                </div>
                {booking.specialRequests && (
                  <div className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] p-3 text-xs text-[#334155]">
                    <p className="font-semibold text-[#0F172A] mb-0.5">
                      Special requests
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
                    {booking.flightDetail.originCityName} (
                    {booking.flightDetail.originAirportCode}) to{" "}
                    {booking.flightDetail.destinationCityName} (
                    {booking.flightDetail.destinationAirportCode})
                  </p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getFareBadgeClass(
                      booking.flightDetail.fareDetails.fareType,
                    )}`}
                  >
                    {getFareLabel(booking.flightDetail.fareDetails.fareType)} fare
                  </span>
                </div>
                <p className="text-xs text-[#526074]">
                  {booking.flightDetail.tripType === TripType.RoundTrip
                    ? "Round-trip"
                    : "One-way"}{" "}
                  • {getCabinLabel(booking.flightDetail.cabinClass)} •{" "}
                  {booking.flightDetail.passengerCount}{" "}
                  {booking.flightDetail.passengerCount === 1
                    ? "passenger"
                    : "passengers"}
                </p>
                {booking.flightDetail.demoTicketReference && (
                  <p className="text-xs font-semibold text-[#0E7C7B] tabular-nums">
                    Demo e-ticket: {booking.flightDetail.demoTicketReference}
                  </p>
                )}
              </div>
              <p className="font-display text-lg font-bold text-[#0F172A] tabular-nums">
                {formatMoney(booking.totalAmount)}
              </p>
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
                          ? "Outbound"
                          : "Return"}
                      </span>
                      <span className="tabular-nums">
                        {formatUtcDateShort(first.departureAtUtc)} UTC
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
                      {formatDuration(itinerary.totalDurationMinutes)} •{" "}
                      {itinerary.stopsCount === 0
                        ? "Direct"
                        : `${itinerary.stopsCount} stop`}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-[#E4E8EE] pt-4 text-xs sm:grid-cols-2">
              <div className="space-y-1.5">
                <p className="font-semibold text-[#0F172A]">Passengers</p>
                {booking.flightDetail.passengers.map((p) => (
                  <p key={p.id} className="text-[#526074] tabular-nums">
                    <span className="font-medium text-[#0F172A]">
                      {p.firstName} {p.lastName}
                    </span>{" "}
                    — {getPassengerTypeLabel(p.passengerType)} (DOB{" "}
                    {p.dateOfBirth})
                  </p>
                ))}
                <p className="pt-1 text-[#526074]">
                  <span className="font-semibold text-[#0F172A]">Policy:</span>{" "}
                  {getCancellationSummary(booking.flightDetail.fareDetails)}
                </p>
              </div>

              <div className="space-y-1.5 tabular-nums">
                <p className="font-semibold text-[#0F172A]">
                  Fare breakdown by traveler
                </p>
                {booking.flightDetail.passengerFares.map((row) => (
                  <div
                    key={row.passengerType}
                    className="flex justify-between text-[#526074]"
                  >
                    <span>
                      {getPassengerTypeLabel(row.passengerType, row.count > 1)}{" "}
                      × {row.count}
                    </span>
                    <span className="font-medium text-[#0F172A]">
                      {formatMoney(row.lineTotal)}
                    </span>
                  </div>
                ))}
                <div className="border-t border-[#E4E8EE] pt-1.5 flex justify-between text-[#526074]">
                  <span>Base fare / Taxes</span>
                  <span>
                    {formatMoney(booking.flightDetail.baseFare)} /{" "}
                    {formatMoney(booking.flightDetail.taxesAndFees)}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 border-t border-[#E4E8EE] pt-4 text-xs sm:grid-cols-2">
              <div className="space-y-0.5 text-[#526074]">
                <p className="font-semibold text-[#0F172A] mb-1">Contact</p>
                <p>{booking.contactEmail}</p>
                <p className="tabular-nums">{booking.contactPhone}</p>
              </div>
              {booking.specialRequests && (
                <div className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] p-3 text-xs text-[#334155]">
                  <p className="font-semibold text-[#0F172A] mb-0.5">
                    Special requests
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
            <span>
              Demo checkout environment: no real card details are collected and no actual payment is charged.
            </span>
          </div>

          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            Choose a simulated payment outcome
          </h2>

          <div className="flex flex-col gap-2.5">
            {DEMO_SCENARIOS.map((item) => (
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
              Complete demo payment ({booking.totalAmount.amount}{" "}
              {booking.totalAmount.currency})
            </span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#E4E8EE] bg-white p-6 text-sm">
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            Payment summary
          </h2>
          {booking.latestPayment ? (
            <div className="space-y-1.5 text-xs">
              <p>
                <span className="text-[#526074]">Payment status:</span>{" "}
                <span className="font-semibold text-[#0F172A]">
                  {getPaymentStatusLabel(booking.latestPayment.status)}
                </span>
              </p>
              {booking.latestPayment.providerTransactionId && (
                <p>
                  <span className="text-[#526074]">Transaction ID:</span>{" "}
                  <span className="font-medium text-[#0F172A]">
                    {booking.latestPayment.providerTransactionId}
                  </span>
                </p>
              )}
              {booking.latestPayment.failureReason && (
                <p className="text-red-600">
                  <span className="font-semibold">Failure reason:</span>{" "}
                  {booking.latestPayment.failureReason}
                </p>
              )}
              {booking.latestPayment.refunds.length > 0 && (
                <p className="font-medium text-[#0E7C7B]">
                  Refunded: {booking.latestPayment.refunds[0].amount.amount}{" "}
                  {booking.latestPayment.refunds[0].amount.currency} (
                  {booking.latestPayment.refunds[0].providerRefundId})
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-[#526074]">No payment record on file.</p>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/dashboard"
              className="rounded-xl bg-[#0B3B59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#082D45]"
            >
              View my trips
            </Link>
            <Link
              href={booking.bookingType === BookingType.Flight ? "/flights" : "/hotels"}
              className="rounded-xl border border-[#E4E8EE] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F7F8FA]"
            >
              {booking.bookingType === BookingType.Flight
                ? "Browse more flights"
                : "Browse more stays"}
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
