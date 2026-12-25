"use client";

import { CheckoutHotelSkeleton } from "@/components/Skeleton";
import { savedPassengersApi, usersApi } from "@/features/account/api";
import { SavedPassenger } from "@/features/account/types";
import { useAuth } from "@/features/auth/AuthContext";
import { bookingsApi } from "@/features/bookings/api";
import { BookingGuestInput } from "@/features/bookings/types";
import { getPassengerTypeLabel } from "@/features/flights/types";
import { hotelsApi } from "@/features/hotels/api";
import { isValidDateString } from "@/features/hotels/search-params";
import {
  CancellationType,
  HotelDetails,
  MealPlan,
  RoomOffer,
} from "@/features/hotels/types";
import {
  localizeCity,
  localizeCountry,
  localizeRatePlan,
  localizeRoomName,
} from "@/features/preferences/catalog";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ApiError } from "@/lib/api-client";
import { Ban, Check, Info, Loader2, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import toast from "react-hot-toast";

function CheckoutHotelContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { locale, currency, t, formatPrice } = usePreferences();

  const getMealPlanText = (mealPlan: MealPlan): string => {
    switch (mealPlan) {
      case MealPlan.RoomOnly:
        return t("hotels.mealRoomOnly");
      case MealPlan.BreakfastIncluded:
        return t("hotels.mealBreakfast");
      case MealPlan.HalfBoard:
        return t("hotels.mealHalfBoard");
      case MealPlan.FullBoard:
        return t("hotels.mealFullBoard");
      case MealPlan.AllInclusive:
        return t("hotels.mealAllInclusive");
      default:
        return t("hotels.mealRoomOnly");
    }
  };

  const getCancellationText = (offer: RoomOffer): string => {
    const p = offer.cancellationPolicy;
    if (p.type === CancellationType.FreeCancellation) {
      return p.freeCancellationDaysBeforeCheckIn != null
        ? t("hotels.freeCancelDays", { days: p.freeCancellationDaysBeforeCheckIn })
        : t("hotels.freeCancellation");
    }
    if (p.type === CancellationType.PartialRefund) {
      return t("hotels.partialRefundFee", { fee: p.penaltyPercentage ?? 0 });
    }
    return t("hotels.nonRefundable");
  };

  const hotelId = searchParams.get("hotelId") ?? "";
  const roomTypeId = searchParams.get("roomTypeId") ?? "";
  const ratePlanCode = searchParams.get("ratePlanCode") ?? "";
  const offerId = searchParams.get("offerId") ?? "";

  const rawCheckIn = searchParams.get("checkIn") ?? "";
  const rawCheckOut = searchParams.get("checkOut") ?? "";
  const rawAdults = Number(searchParams.get("adults") ?? "2");
  const rawChildren = Number(searchParams.get("children") ?? "0");
  const rawRooms = Number(searchParams.get("rooms") ?? "1");

  const stayCheckIn = rawCheckIn;
  const stayCheckOut = rawCheckOut;
  const stayAdults =
    Number.isInteger(rawAdults) && rawAdults >= 1 ? rawAdults : 2;
  const stayChildren =
    Number.isInteger(rawChildren) && rawChildren >= 0 ? rawChildren : 0;
  const stayRooms =
    Number.isInteger(rawRooms) && rawRooms >= 1 ? rawRooms : 1;
  const maxGuests = stayAdults + stayChildren;

  const hasRequiredParams = Boolean(
    hotelId &&
      roomTypeId &&
      ratePlanCode &&
      offerId &&
      isValidDateString(rawCheckIn) &&
      isValidDateString(rawCheckOut),
  );

  const [hotel, setHotel] = useState<HotelDetails | null>(null);
  const [selectedOffer, setSelectedOffer] = useState<RoomOffer | null>(null);
  const [isLoading, setIsLoading] = useState(hasRequiredParams);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [contactEmail, setContactEmail] = useState(user?.email ?? "");
  const [prevUserEmail, setPrevUserEmail] = useState(user?.email ?? "");
  if ((user?.email ?? "") !== prevUserEmail) {
    const nextEmail = user?.email ?? "";
    setPrevUserEmail(nextEmail);
    if (!contactEmail) {
      setContactEmail(nextEmail);
    }
  }

  const [contactPhone, setContactPhone] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  const [guests, setGuests] = useState<BookingGuestInput[]>([
    { firstName: "", lastName: "", email: null, isPrimary: true },
  ]);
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
          setGuests((prev) => {
            if (
              prev.length === 0 ||
              prev[0].firstName.trim() ||
              prev[0].lastName.trim()
            ) {
              return prev;
            }
            return prev.map((g, idx) =>
              idx === 0
                ? {
                    ...g,
                    firstName: defaultTraveler.firstName,
                    lastName: defaultTraveler.lastName,
                    email: defaultTraveler.email ?? g.email,
                  }
                : g,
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
        const [hotelData, offers] = await Promise.all([
          hotelsApi.getByIdOrSlug(hotelId),
          hotelsApi.getRoomOffers(hotelId, {
            checkIn: stayCheckIn,
            checkOut: stayCheckOut,
            adults: stayAdults,
            children: stayChildren,
            rooms: stayRooms,
          }),
        ]);

        if (cancelled) return;

        const match =
          offers.find((o) => o.offerId === offerId) ??
          offers.find(
            (o) =>
              o.roomTypeId === roomTypeId &&
              o.ratePlanCode.toLowerCase() === ratePlanCode.toLowerCase(),
          ) ??
          null;

        if (!match) {
          setLoadError(
            "This room offer is no longer available. Please return to the property page and choose an active rate.",
          );
        }

        setHotel(hotelData);
        setSelectedOffer(match);
      } catch (err) {
        if (cancelled) return;
        setLoadError(
          err instanceof ApiError
            ? err.message
            : "Unable to load reservation details right now.",
        );
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    hasRequiredParams,
    hotelId,
    roomTypeId,
    ratePlanCode,
    offerId,
    stayCheckIn,
    stayCheckOut,
    stayAdults,
    stayChildren,
    stayRooms,
  ]);

  const addGuest = () => {
    if (guests.length >= maxGuests) return;
    setGuests((prev) => {
      if (prev.length >= maxGuests) return prev;
      return [
        ...prev,
        { firstName: "", lastName: "", email: null, isPrimary: false },
      ];
    });
  };

  const removeGuest = (index: number) => {
    if (guests.length <= 1) return;
    setGuests((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (!next.some((g) => g.isPrimary) && next.length > 0) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return next;
    });
  };

  const updateGuest = (index: number, patch: Partial<BookingGuestInput>) => {
    setGuests((prev) =>
      prev.map((g, i) => (i === index ? { ...g, ...patch } : g)),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hotel || !selectedOffer) return;

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const booking = await bookingsApi.createHotelBooking({
        hotelId: hotel.id,
        roomTypeId: selectedOffer.roomTypeId,
        ratePlanCode: selectedOffer.ratePlanCode,
        offerId: selectedOffer.offerId,
        checkIn: stayCheckIn,
        checkOut: stayCheckOut,
        adults: stayAdults,
        children: stayChildren,
        rooms: stayRooms,
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
        specialRequests: specialRequests.trim() || null,
        guests: guests.map((g, index) => ({
          firstName: g.firstName.trim(),
          lastName: g.lastName.trim(),
          email: g.email?.trim() || null,
          isPrimary: index === 0 ? true : g.isPrimary,
        })),
      });

      toast.success(t("checkout.hotelCreatedToast"));
      router.push(`/checkout/payment/${booking.id}`);
    } catch (err) {
      let message = t("common.somethingWentWrong");
      if (err instanceof ApiError) {
        if (err.errors) {
          const firstKey = Object.keys(err.errors)[0];
          message = err.errors[firstKey][0];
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
          <p>{t("checkout.missingHotelParams")}</p>
          <Link
            href="/hotels"
            className="font-semibold text-[#0B3B59] hover:underline"
          >
            {t("home.browseAllStays")}
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return <CheckoutHotelSkeleton />;
  }

  if (loadError || !hotel || !selectedOffer) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          <p>{loadError ?? t("common.somethingWentWrong")}</p>
          <Link
            href={hotelId ? `/hotels/${hotelId}` : "/hotels"}
            className="font-semibold text-[#0B3B59] hover:underline"
          >
            {t("checkout.backToProperty")}
          </Link>
        </div>
      </div>
    );
  }

  const childrenPart =
    stayChildren > 0
      ? `, ${stayChildren} ${stayChildren === 1 ? t("hotelSearch.childOne") : t("hotelSearch.childMany")}`
      : "";

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#526074]">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B3B59] px-3 py-1 text-white">
          {t("checkout.stepGuest")}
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
              {t("checkout.enterGuestDetails")}
            </h1>
            <p className="mt-1 text-sm text-[#526074]">
              {t("checkout.guestSubtitle")}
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A] tabular-nums">
                  {t("checkout.guestsListed", { count: guests.length, max: maxGuests })}
                </h2>
                <p className="text-xs text-[#526074] tabular-nums">
                  {t("checkout.guestsHint", { max: maxGuests, adults: stayAdults, childrenPart })}
                </p>
              </div>
              <button
                type="button"
                disabled={guests.length >= maxGuests}
                onClick={addGuest}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E8EE] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B3B59] hover:bg-[#F7F8FA] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{t("checkout.addGuest")}</span>
              </button>
            </div>

            {guests.map((guest, index) => (
              <div
                key={index}
                className="flex flex-col gap-3 rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#526074]">
                    {index === 0 ? t("checkout.primaryGuest") : t("checkout.guestN", { n: index + 1 })}
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    {savedTravelers.length > 0 && (
                      <select
                        aria-label={`Fill guest ${index + 1} from saved travelers`}
                        value=""
                        onChange={(e) => {
                          const picked = savedTravelers.find(
                            (st) => st.id === e.target.value,
                          );
                          if (!picked) return;
                          updateGuest(index, {
                            firstName: picked.firstName,
                            lastName: picked.lastName,
                            email: picked.email ?? guest.email,
                          });
                        }}
                        className="rounded-lg border border-[#E4E8EE] bg-white px-2 py-1 text-[11px] font-medium text-[#0B3B59] focus:border-[#0B3B59] focus:outline-none"
                      >
                        <option value="">{t("checkout.fillFromSaved")}</option>
                        {savedTravelers.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.firstName} {st.lastName} (
                            {getPassengerTypeLabel(st.passengerType)})
                          </option>
                        ))}
                      </select>
                    )}
                    {index > 0 && (
                      <button
                        type="button"
                        onClick={() => removeGuest(index)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>{t("common.remove")}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    placeholder={t("checkout.firstName")}
                    value={guest.firstName}
                    onChange={(e) =>
                      updateGuest(index, { firstName: e.target.value })
                    }
                    className="rounded-xl border border-[#E4E8EE] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder={t("checkout.lastName")}
                    value={guest.lastName}
                    onChange={(e) =>
                      updateGuest(index, { lastName: e.target.value })
                    }
                    className="rounded-xl border border-[#E4E8EE] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:outline-none"
                  />
                  <input
                    type="email"
                    placeholder={t("checkout.emailOptional")}
                    value={guest.email ?? ""}
                    onChange={(e) =>
                      updateGuest(index, { email: e.target.value })
                    }
                    className="rounded-xl border border-[#E4E8EE] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:outline-none"
                  />
                </div>
              </div>
            ))}

            {guests.length < maxGuests && (
              <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-900">
                <div className="flex items-start gap-2">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                  <p className="leading-relaxed">
                    <span className="font-semibold tabular-nums">
                      {t("checkout.unlistedGuests", {
                        count: maxGuests - guests.length,
                        unit: maxGuests - guests.length === 1 ? "guest" : "guests",
                      })}
                    </span>{" "}
                    {t("checkout.unlistedGuestsDesc", { max: maxGuests })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addGuest}
                  className="shrink-0 font-semibold text-[#0B3B59] hover:underline cursor-pointer"
                >
                  {t("checkout.addGuest")}
                </button>
              </div>
            )}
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
              rows={3}
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
              placeholder={t("checkout.hotelRequestsPlaceholder")}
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

        <aside className="h-fit rounded-2xl border border-[#E4E8EE] bg-white p-6 flex flex-col gap-4 lg:sticky lg:top-24">
          <div>
            <p className="text-xs font-semibold text-[#526074]">
              {t("checkout.reservationSummary")}
            </p>
            <h2 className="mt-0.5 font-display text-lg font-bold text-[#0F172A]">
              {hotel.name}
            </h2>
            <p className="text-xs text-[#526074]">
              {localizeCity(hotel.city, locale)},{" "}
              {localizeCountry(hotel.country, locale)}
            </p>
          </div>

          <div className="flex flex-col gap-2 border-t border-[#E4E8EE] pt-4 text-xs text-[#0F172A]">
            <div className="flex justify-between gap-2">
              <span className="text-[#526074]">{t("checkout.room")}</span>
              <span className="font-semibold text-right">
                {localizeRoomName(selectedOffer.roomTypeName, locale)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#526074]">{t("checkout.ratePlan")}</span>
              <span className="font-semibold text-right">
                {localizeRatePlan(
                  selectedOffer.ratePlanCode,
                  selectedOffer.ratePlanName,
                  locale,
                )}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#526074]">{t("checkout.mealPlan")}</span>
              <span className="font-semibold text-right">
                {getMealPlanText(selectedOffer.mealPlan)}
              </span>
            </div>
            <div className="flex justify-between gap-2 tabular-nums">
              <span className="text-[#526074]">{t("checkout.dates")}</span>
              <span className="font-semibold text-right">
                {stayCheckIn} — {stayCheckOut}
              </span>
            </div>
            <div className="flex justify-between gap-2 tabular-nums">
              <span className="text-[#526074]">{t("checkout.occupancy")}</span>
              <span className="font-semibold text-right">
                {stayAdults} {t("hotelSearch.adultMany")}, {stayChildren}{" "}
                {t("hotelSearch.childMany")}, {stayRooms}{" "}
                {t("hotelSearch.roomMany")}
              </span>
            </div>
          </div>

          {(() => {
            const policyType = selectedOffer.cancellationPolicy.type;
            const styleMap: Record<
              CancellationType,
              { wrapper: string; Icon: typeof Check }
            > = {
              [CancellationType.FreeCancellation]: {
                wrapper: "border-[#0E7C7B]/20 bg-[#0E7C7B]/8 text-[#0E7C7B]",
                Icon: Check,
              },
              [CancellationType.PartialRefund]: {
                wrapper: "border-amber-200 bg-amber-50 text-amber-800",
                Icon: Info,
              },
              [CancellationType.NonRefundable]: {
                wrapper: "border-rose-200 bg-rose-50 text-rose-700",
                Icon: Ban,
              },
            };
            const { wrapper, Icon } =
              styleMap[policyType] ?? styleMap[CancellationType.NonRefundable];

            return (
              <div
                className={`flex items-start gap-2 rounded-xl border p-3 text-xs font-medium ${wrapper}`}
              >
                <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{getCancellationText(selectedOffer)}</span>
              </div>
            );
          })()}

          <div className="flex flex-col gap-1.5 border-t border-[#E4E8EE] pt-4 text-sm tabular-nums">
            <div className="flex justify-between text-[#526074]">
              <span>{t("checkout.roomSubtotal")}</span>
              <span>{formatPrice(selectedOffer.baseSubtotal)}</span>
            </div>
            <div className="flex justify-between text-[#526074]">
              <span>{t("checkout.taxesAndFees")}</span>
              <span>{formatPrice(selectedOffer.taxesAndFees)}</span>
            </div>
            <div className="mt-2 flex justify-between border-t border-[#E4E8EE] pt-3 font-display text-base font-bold text-[#0F172A]">
              <span>{t("checkout.total")}</span>
              <span>{formatPrice(selectedOffer.totalPrice)}</span>
            </div>
            {currency !== selectedOffer.totalPrice.currency && (
              <p className="text-[11px] text-[#526074] text-right">
                {t("checkout.originalCharge", {
                  amount: `${selectedOffer.totalPrice.amount.toFixed(2)} ${selectedOffer.totalPrice.currency}`,
                })}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function CheckoutHotelPage() {
  return (
    <Suspense fallback={<CheckoutHotelSkeleton />}>
      <CheckoutHotelContent />
    </Suspense>
  );
}
