"use client";

import { CheckoutFlightSkeleton } from "@/components/Skeleton";
import { savedPassengersApi, usersApi } from "@/features/account/api";
import { SavedPassenger } from "@/features/account/types";
import { useAuth } from "@/features/auth/AuthContext";
import { bookingsApi } from "@/features/bookings/api";
import { BookingPassengerInput } from "@/features/bookings/types";
import { flightsApi } from "@/features/flights/api";
import {
  BaggageType,
  CabinClass,
  FlightFareType,
  FlightLocationType,
  FlightOffer,
  FlightSearchCriteria,
  ItineraryDirection,
  PassengerType,
  TripType,
  formatDuration,
  formatUtcDateShort,
  formatUtcTime,
  getFareBadgeClass,
} from "@/features/flights/types";
import { isValidDateString } from "@/features/hotels/search-params";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ApiError } from "@/lib/api-client";
import { Ban, Check, Info, Loader2, Plane, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

function buildInitialPassengers(
  adults: number,
  children: number,
  infants: number,
): BookingPassengerInput[] {
  const list: BookingPassengerInput[] = [];
  for (let i = 0; i < adults; i++) {
    list.push({
      passengerType: PassengerType.Adult,
      firstName: "",
      lastName: "",
      dateOfBirth: "",
      email: null,
      isPrimary: i === 0,
    });
  }
  for (let i = 0; i < children; i++) {
    list.push({
      passengerType: PassengerType.Child,
      firstName: "",
      lastName: "",
      dateOfBirth: "",
      email: null,
      isPrimary: false,
    });
  }
  for (let i = 0; i < infants; i++) {
    list.push({
      passengerType: PassengerType.Infant,
      firstName: "",
      lastName: "",
      dateOfBirth: "",
      email: null,
      isPrimary: false,
    });
  }
  return list;
}

function CheckoutFlightContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { locale, currency, t, formatPrice } = usePreferences();

  const ageHint = (type: PassengerType) => {
    switch (type) {
      case PassengerType.Child:
        return t("checkout.ageChild");
      case PassengerType.Infant:
        return t("checkout.ageInfant");
      default:
        return t("checkout.ageAdult");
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

  const cancelSummary = (f: FlightOffer["fareDetails"]) => {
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

  const offerId = searchParams.get("offerId") ?? "";
  const tripType = (Number(searchParams.get("tripType") ?? "1") || 1) as TripType;
  const originType = (Number(searchParams.get("originType") ?? "1") ||
    1) as FlightLocationType;
  const originCode = (searchParams.get("originCode") ?? "").trim().toUpperCase();
  const destinationType = (Number(searchParams.get("destinationType") ?? "1") ||
    1) as FlightLocationType;
  const destinationCode = (searchParams.get("destinationCode") ?? "")
    .trim()
    .toUpperCase();
  const departureDate = searchParams.get("departureDate") ?? "";
  const returnDate = searchParams.get("returnDate") || null;
  const adults = Math.max(1, Number(searchParams.get("adults") ?? "1") || 1);
  const children = Math.max(0, Number(searchParams.get("children") ?? "0") || 0);
  const infants = Math.max(0, Number(searchParams.get("infants") ?? "0") || 0);
  const cabinClass = (Number(searchParams.get("cabinClass") ?? "1") ||
    1) as CabinClass;
  const rawExpectedTotal = searchParams.get("expectedTotal");
  const expectedTotalAmount = rawExpectedTotal ? Number(rawExpectedTotal) : null;
  const expectedCurrency = searchParams.get("expectedCurrency") || null;

  const hasRequiredParams = Boolean(
    offerId &&
      originCode &&
      destinationCode &&
      isValidDateString(departureDate) &&
      (tripType === TripType.OneWay || isValidDateString(returnDate)),
  );

  const criteria = useMemo<FlightSearchCriteria>(
    () => ({
      tripType,
      originType,
      originCode,
      destinationType,
      destinationCode,
      departureDate,
      returnDate: tripType === TripType.RoundTrip ? returnDate : null,
      adults,
      children,
      infants,
      cabinClass,
    }),
    [
      tripType,
      originType,
      originCode,
      destinationType,
      destinationCode,
      departureDate,
      returnDate,
      adults,
      children,
      infants,
      cabinClass,
    ],
  );

  const [offer, setOffer] = useState<FlightOffer | null>(null);
  const [isLoading, setIsLoading] = useState(hasRequiredParams);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [contactEmail, setContactEmail] = useState(user?.email ?? "");
  const [prevUserEmail, setPrevUserEmail] = useState(user?.email ?? "");
  if ((user?.email ?? "") !== prevUserEmail) {
    const nextEmail = user?.email ?? "";
    setPrevUserEmail(nextEmail);
    if (!contactEmail) setContactEmail(nextEmail);
  }

  const [contactPhone, setContactPhone] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  const [passengers, setPassengers] = useState<BookingPassengerInput[]>(() =>
    buildInitialPassengers(adults, children, infants),
  );
  const [savedTravelers, setSavedTravelers] = useState<SavedPassenger[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    (async () => {
      const [travelersResult, profileResult] = await Promise.allSettled([
        savedPassengersApi.getMine(),
        usersApi.getProfile(),
      ]);

      if (cancelled) return;

      if (travelersResult.status === "fulfilled") {
        const list = travelersResult.value;
        setSavedTravelers(list);

        const defaultTraveler = list.find((p) => p.isDefault);
        if (defaultTraveler) {
          setPassengers((prev) => {
            const targetIdx = prev.findIndex(
              (p) =>
                p.passengerType === defaultTraveler.passengerType &&
                !p.firstName.trim() &&
                !p.lastName.trim(),
            );
            if (targetIdx === -1) return prev;
            return prev.map((p, idx) =>
              idx === targetIdx
                ? {
                    ...p,
                    firstName: defaultTraveler.firstName,
                    lastName: defaultTraveler.lastName,
                    dateOfBirth: defaultTraveler.dateOfBirth,
                    email: defaultTraveler.email ?? p.email,
                  }
                : p,
            );
          });
        }
      }

      if (profileResult.status === "fulfilled") {
        const profile = profileResult.value;
        if (profile.phoneNumber) {
          setContactPhone((prev) => prev || profile.phoneNumber || "");
        }
        if (profile.email) {
          setContactEmail((prev) => prev || profile.email);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!hasRequiredParams) return;

    let cancelled = false;
    (async () => {
      try {
        const verified = await flightsApi.verifyOffer({
          offerId,
          criteria,
          expectedTotalAmount:
            expectedTotalAmount != null && Number.isFinite(expectedTotalAmount)
              ? expectedTotalAmount
              : null,
          expectedCurrency,
        });
        if (!cancelled) setOffer(verified);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof ApiError
              ? err.message
              : "This flight offer is no longer available. Please run a new search.",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hasRequiredParams, offerId, criteria, expectedTotalAmount, expectedCurrency]);

  const updatePassenger = (
    index: number,
    patch: Partial<BookingPassengerInput>,
  ) => {
    setPassengers((prev) =>
      prev.map((p, i) => (i === index ? { ...p, ...patch } : p)),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!offer) return;

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const booking = await bookingsApi.createFlightBooking({
        offerId: offer.offerId,
        tripType: criteria.tripType,
        originType: criteria.originType,
        originCode: criteria.originCode,
        destinationType: criteria.destinationType,
        destinationCode: criteria.destinationCode,
        departureDate: criteria.departureDate,
        returnDate: criteria.returnDate,
        cabinClass: criteria.cabinClass,
        expectedTotalAmount: offer.totalPrice.amount,
        expectedCurrency: offer.totalPrice.currency,
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        specialRequests: specialRequests.trim() || null,
        passengers: passengers.map((p, index) => ({
          passengerType: p.passengerType,
          firstName: p.firstName.trim(),
          lastName: p.lastName.trim(),
          dateOfBirth: p.dateOfBirth,
          email: p.email?.trim() || null,
          isPrimary: index === 0 ? true : p.isPrimary,
        })),
      });

      toast.success(t("checkout.flightCreatedToast"));
      router.push(`/checkout/payment/${booking.id}`);
    } catch (err) {
      let message = t("common.somethingWentWrong");
      if (err instanceof ApiError) {
        if (err.errors) {
          const firstKey = Object.keys(err.errors)[0];
          message = err.errors[firstKey]?.[0] ?? err.message;
        } else {
          message = err.message;
        }
      }
      setSubmitError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!hasRequiredParams) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          <p>{t("checkout.missingFlightParams")}</p>
          <Link
            href="/flights"
            className="font-semibold text-[#0B3B59] hover:underline"
          >
            {t("footer.exploreFlights")}
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return <CheckoutFlightSkeleton />;
  }

  if (loadError || !offer) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          <p>{loadError ?? t("common.somethingWentWrong")}</p>
          <Link
            href="/flights"
            className="font-semibold text-[#0B3B59] hover:underline"
          >
            {t("checkout.backToFlights")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#526074]">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B3B59] px-3 py-1 text-white">
          {t("checkout.stepPassenger")}
        </span>
        <span className="h-px w-6 bg-[#E4E8EE]" />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E8EE] bg-[#F7F8FA] px-3 py-1">
          {t("checkout.stepPayment")}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-6 rounded-2xl border border-[#E4E8EE] bg-white p-6 lg:col-span-2"
        >
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0F172A]">
              {t("checkout.enterPassengerDetails")}
            </h1>
            <p className="mt-1 text-sm text-[#526074]">
              {t("checkout.passengerSubtitle")}
            </p>
          </div>

          {submitError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
              {submitError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="contactEmail"
                className="text-xs font-semibold text-[#0F172A]"
              >
                {t("checkout.contactEmail")}
              </label>
              <input
                id="contactEmail"
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder={t("auth.emailPlaceholder")}
                className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="contactPhone"
                className="text-xs font-semibold text-[#0F172A]"
              >
                {t("checkout.phoneNumber")}
              </label>
              <input
                id="contactPhone"
                type="tel"
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+90 555 010 2030"
                className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-[#E4E8EE] pt-5">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              {t("checkout.passengersCount", { count: passengers.length })}
            </h2>

            {passengers.map((passenger, index) => (
              <div
                key={index}
                className="flex flex-col gap-3 rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#0F172A]">
                    {index === 0
                      ? `${t("checkout.primaryPassenger")} — ${paxLabel(passenger.passengerType)}`
                      : `${t("checkout.passengerN", { n: index + 1 })} — ${paxLabel(passenger.passengerType)}`}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {savedTravelers.length > 0 && (
                      <select
                        aria-label={`Fill passenger ${index + 1} from saved travelers`}
                        value=""
                        onChange={(e) => {
                          const picked = savedTravelers.find(
                            (st) => st.id === e.target.value,
                          );
                          if (!picked) return;
                          updatePassenger(index, {
                            firstName: picked.firstName,
                            lastName: picked.lastName,
                            dateOfBirth: picked.dateOfBirth,
                            email: picked.email ?? passenger.email,
                          });
                        }}
                        className="rounded-lg border border-[#E4E8EE] bg-white px-2 py-1 text-[11px] font-medium text-[#0B3B59] focus:border-[#0B3B59] focus:outline-none"
                      >
                        <option value="">{t("checkout.fillFromSaved")}</option>
                        {savedTravelers.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.firstName} {st.lastName} (
                            {paxLabel(st.passengerType)})
                          </option>
                        ))}
                      </select>
                    )}
                    <span className="text-[11px] font-medium text-[#526074]">
                      {ageHint(passenger.passengerType)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    placeholder={t("checkout.firstName")}
                    value={passenger.firstName}
                    onChange={(e) =>
                      updatePassenger(index, { firstName: e.target.value })
                    }
                    className="rounded-xl border border-[#E4E8EE] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder={t("checkout.lastName")}
                    value={passenger.lastName}
                    onChange={(e) =>
                      updatePassenger(index, { lastName: e.target.value })
                    }
                    className="rounded-xl border border-[#E4E8EE] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:outline-none"
                  />
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor={`dob-${index}`}
                      className="text-[11px] font-semibold text-[#526074]"
                    >
                      {t("checkout.dateOfBirth")}
                    </label>
                    <input
                      id={`dob-${index}`}
                      type="date"
                      required
                      value={passenger.dateOfBirth}
                      onChange={(e) =>
                        updatePassenger(index, { dateOfBirth: e.target.value })
                      }
                      className="rounded-xl border border-[#E4E8EE] bg-white px-3 py-2 text-sm text-[#0F172A] tabular-nums focus:border-[#0B3B59] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor={`email-${index}`}
                      className="text-[11px] font-semibold text-[#526074]"
                    >
                      {t("checkout.emailOptional")}
                    </label>
                    <input
                      id={`email-${index}`}
                      type="email"
                      placeholder={t("auth.emailPlaceholder")}
                      value={passenger.email ?? ""}
                      onChange={(e) =>
                        updatePassenger(index, { email: e.target.value })
                      }
                      className="rounded-xl border border-[#E4E8EE] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-1.5 border-t border-[#E4E8EE] pt-5">
            <label
              htmlFor="specialRequests"
              className="text-xs font-semibold text-[#0F172A]"
            >
              {t("checkout.specialRequests")}
            </label>
            <textarea
              id="specialRequests"
              rows={2}
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
              placeholder={t("checkout.flightRequestsPlaceholder")}
              className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#0B3B59] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#082D45] disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{t("checkout.continueToPayment")}</span>
          </button>
        </form>

        <aside className="flex h-fit flex-col gap-4 rounded-2xl border border-[#E4E8EE] bg-white p-6 lg:sticky lg:top-24">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#526074]">
                {t("checkout.flightSummary")}
              </p>
              <h2 className="mt-0.5 font-display text-lg font-bold text-[#0F172A] tabular-nums">
                {offer.itineraries[0].segments[0].originAirportCode} —{" "}
                {
                  offer.itineraries[0].segments[
                    offer.itineraries[0].segments.length - 1
                  ].destinationAirportCode
                }
              </h2>
              <p className="text-xs text-[#526074]">
                {offer.tripType === TripType.RoundTrip
                  ? t("flights.roundTrip")
                  : t("flights.oneWay")}{" "}
                • {cabinLabel(offer.cabinClass)}
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getFareBadgeClass(
                offer.fareDetails.fareType,
              )}`}
            >
              {fareLabel(offer.fareDetails.fareType)}
            </span>
          </div>

          <div className="space-y-2.5 border-t border-[#E4E8EE] pt-4 text-xs">
            {offer.itineraries.map((itinerary) => {
              const first = itinerary.segments[0];
              const last = itinerary.segments[itinerary.segments.length - 1];
              return (
                <div
                  key={itinerary.itineraryOrder}
                  className="rounded-xl bg-[#F7F8FA] border border-[#E4E8EE] p-3 space-y-1"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#526074]">
                    <span>
                      {itinerary.direction === ItineraryDirection.Outbound
                        ? t("flights.outbound")
                        : t("flights.inbound")}
                    </span>
                    <span className="tabular-nums">
                      {formatUtcDateShort(first.departureAtUtc, locale)}
                    </span>
                  </div>
                  <p className="flex items-center gap-1.5 font-semibold text-[#0F172A] tabular-nums">
                    <span>
                      {formatUtcTime(first.departureAtUtc)}{" "}
                      {first.originAirportCode}
                    </span>
                    <Plane className="h-3 w-3 text-[#0E7C7B]" />
                    <span>
                      {formatUtcTime(last.arrivalAtUtc)}{" "}
                      {last.destinationAirportCode}
                    </span>
                  </p>
                  <p className="text-[11px] text-[#526074] tabular-nums">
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

          <div className="space-y-1 border-t border-[#E4E8EE] pt-3 text-xs text-[#526074]">
            {offer.baggageAllowances.map((bag) => (
              <p key={bag.type}>
                <span className="font-semibold text-[#0F172A]">
                  {bag.type === BaggageType.Cabin
                    ? t("flights.baggageCabin")
                    : t("flights.baggageChecked")}
                </span>{" "}
                {bag.type === BaggageType.Cabin
                  ? bag.quantity > 0
                    ? t("flights.cabinBag", {
                        qty: bag.quantity,
                        kg: bag.maxWeightKg ?? 8,
                      })
                    : t("flights.noCheckedBag")
                  : bag.quantity > 0
                    ? t("flights.checkedBag", {
                        qty: bag.quantity,
                        kg: bag.maxWeightKg ?? 20,
                      })
                    : t("flights.noCheckedBag")}
              </p>
            ))}
          </div>

          {(() => {
            const isFlex = offer.fareDetails.freeCancellationHoursBeforeDeparture != null;
            const isRefundable = offer.fareDetails.isRefundable;
            const style = !isRefundable
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : isFlex
                ? "border-[#0E7C7B]/20 bg-[#0E7C7B]/8 text-[#0E7C7B]"
                : "border-amber-200 bg-amber-50 text-amber-800";
            const Icon = !isRefundable ? Ban : isFlex ? ShieldCheck : Info;
            return (
              <div
                className={`flex items-start gap-2 rounded-xl border p-3 text-xs font-medium ${style}`}
              >
                <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{cancelSummary(offer.fareDetails)}</span>
              </div>
            );
          })()}

          <div className="flex flex-col gap-2 border-t border-[#E4E8EE] pt-4 text-xs tabular-nums">
            <p className="font-semibold text-[#0F172A]">
              {t("flights.priceBreakdown")}
            </p>
            {offer.passengerBreakdowns.map((row) => (
              <div key={row.passengerType} className="space-y-0.5">
                <div className="flex justify-between font-medium text-[#0F172A]">
                  <span>
                    {paxLabel(row.passengerType, row.count > 1)} × {row.count}
                  </span>
                  <span>{formatPrice(row.lineTotal)}</span>
                </div>
                <p className="text-[11px] text-[#526074]">
                  {t("flights.baseTaxesEach", {
                    base: formatPrice(row.unitBaseFare),
                    taxes: formatPrice(row.unitTaxesAndFees),
                  })}
                </p>
              </div>
            ))}

            <div className="mt-2 flex flex-col gap-1 border-t border-[#E4E8EE] pt-3 text-xs text-[#526074]">
              <div className="flex justify-between">
                <span>{t("checkout.baseFare")}</span>
                <span>{formatPrice(offer.baseFare)}</span>
              </div>
              <div className="flex justify-between">
                <span>{t("checkout.taxesAndFees")}</span>
                <span>{formatPrice(offer.taxesAndFees)}</span>
              </div>
            </div>

            <div className="mt-1 flex justify-between border-t border-[#E4E8EE] pt-3 font-display text-base font-bold text-[#0F172A]">
              <span>{t("checkout.total")}</span>
              <span>{formatPrice(offer.totalPrice)}</span>
            </div>
            {currency !== offer.totalPrice.currency && (
              <p className="text-[11px] text-[#526074] text-right">
                {t("checkout.originalCharge", {
                  amount: `${offer.totalPrice.amount.toFixed(2)} ${offer.totalPrice.currency}`,
                })}
              </p>
            )}
          </div>

          <p className="flex items-center gap-1.5 text-[11px] text-[#0E7C7B]">
            <Check className="h-3.5 w-3.5 shrink-0" />
            <span>{t("checkout.liveVerified")}</span>
          </p>
        </aside>
      </div>
    </div>
  );
}

export default function CheckoutFlightPage() {
  return (
    <Suspense fallback={<CheckoutFlightSkeleton />}>
      <CheckoutFlightContent />
    </Suspense>
  );
}
