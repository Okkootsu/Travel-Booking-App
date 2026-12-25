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
import { ApiError } from "@/lib/api-client";
import { Ban, Check, Info, Loader2, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import toast from "react-hot-toast";

function getMealPlanText(mealPlan: MealPlan): string {
  switch (mealPlan) {
    case MealPlan.RoomOnly:
      return "Room only";
    case MealPlan.BreakfastIncluded:
      return "Breakfast included";
    case MealPlan.HalfBoard:
      return "Half board";
    case MealPlan.FullBoard:
      return "Full board";
    case MealPlan.AllInclusive:
      return "All-inclusive";
    default:
      return "Standard plan";
  }
}

function getCancellationText(offer: RoomOffer): string {
  const p = offer.cancellationPolicy;
  if (p.type === CancellationType.FreeCancellation) {
    return p.freeCancellationDaysBeforeCheckIn != null
      ? `Free cancellation up to ${p.freeCancellationDaysBeforeCheckIn} days before check-in`
      : "Free cancellation";
  }
  if (p.type === CancellationType.PartialRefund) {
    return `Partial refund (${p.penaltyPercentage ?? 0}% fee)`;
  }
  return "Non-refundable";
}

function CheckoutHotelContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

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

      toast.success("Reservation created. Continue to demo payment.");
      router.push(`/checkout/payment/${booking.id}`);
    } catch (err) {
      let message = "Could not create reservation.";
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
          <p>Missing reservation parameters. Please select a property and room rate first.</p>
          <Link
            href="/hotels"
            className="font-semibold text-[#0B3B59] hover:underline"
          >
            Browse stays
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
          <p>{loadError ?? "Offer could not be loaded."}</p>
          <Link
            href={hotelId ? `/hotels/${hotelId}` : "/hotels"}
            className="font-semibold text-[#0B3B59] hover:underline"
          >
            Back to property
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[#526074]">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B3B59] px-3 py-1 text-white">
          1. Guest details
        </span>
        <span className="h-px w-6 bg-[#E4E8EE]" />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E8EE] bg-[#F7F8FA] px-3 py-1">
          2. Demo payment
        </span>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-6 rounded-2xl border border-[#E4E8EE] bg-white p-6 lg:col-span-2"
        >
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0F172A]">
              Enter guest details
            </h1>
            <p className="mt-1 text-sm text-[#526074]">
              Your booking reference will be generated before simulated checkout.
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
                Contact email
              </label>
              <input
                id="contactEmail"
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="you@example.com"
                className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="contactPhone"
                className="text-xs font-semibold text-[#0F172A]"
              >
                Phone number
              </label>
              <input
                id="contactPhone"
                type="tel"
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+1 555 010 2030"
                className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-[#E4E8EE] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F172A] tabular-nums">
                  Guests ({guests.length} / {maxGuests} listed)
                </h2>
                <p className="text-xs text-[#526074] tabular-nums">
                  Up to {maxGuests} {maxGuests === 1 ? "guest" : "guests"} for this stay ({stayAdults}{" "}
                  {stayAdults === 1 ? "adult" : "adults"}
                  {stayChildren > 0
                    ? `, ${stayChildren} ${stayChildren === 1 ? "child" : "children"}`
                    : ""}
                  ).
                </p>
              </div>
              <button
                type="button"
                disabled={guests.length >= maxGuests}
                onClick={addGuest}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4E8EE] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B3B59] hover:bg-[#F7F8FA] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add guest</span>
              </button>
            </div>

            {guests.map((guest, index) => (
              <div
                key={index}
                className="flex flex-col gap-3 rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#526074]">
                    {index === 0 ? "Primary guest" : `Guest ${index + 1}`}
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
                        <option value="">Fill from saved...</option>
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
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    placeholder="First name"
                    value={guest.firstName}
                    onChange={(e) =>
                      updateGuest(index, { firstName: e.target.value })
                    }
                    className="rounded-xl border border-[#E4E8EE] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Last name"
                    value={guest.lastName}
                    onChange={(e) =>
                      updateGuest(index, { lastName: e.target.value })
                    }
                    className="rounded-xl border border-[#E4E8EE] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:outline-none"
                  />
                  <input
                    type="email"
                    placeholder="Email (optional)"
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
                      {maxGuests - guests.length} additional{" "}
                      {maxGuests - guests.length === 1 ? "guest" : "guests"} not
                      listed.
                    </span>{" "}
                    Only the primary guest is required now. Your total covers
                    all {maxGuests} selected guests — you can add names now or
                    provide them at check-in.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addGuest}
                  className="shrink-0 font-semibold text-[#0B3B59] hover:underline cursor-pointer"
                >
                  Add guest
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1.5 border-t border-[#E4E8EE] pt-5">
            <label
              htmlFor="specialRequests"
              className="text-xs font-semibold text-[#0F172A]"
            >
              Special requests (optional)
            </label>
            <textarea
              id="specialRequests"
              rows={3}
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
              placeholder="Late arrival, quiet floor, crib preference..."
              className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#0B3B59] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#082D45] disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Continue to payment</span>
          </button>
        </form>

        <aside className="h-fit rounded-2xl border border-[#E4E8EE] bg-white p-6 flex flex-col gap-4 lg:sticky lg:top-24">
          <div>
            <p className="text-xs font-semibold text-[#526074]">
              Reservation summary
            </p>
            <h2 className="mt-0.5 font-display text-lg font-bold text-[#0F172A]">
              {hotel.name}
            </h2>
            <p className="text-xs text-[#526074]">
              {hotel.city}, {hotel.country}
            </p>
          </div>

          <div className="flex flex-col gap-2 border-t border-[#E4E8EE] pt-4 text-xs text-[#0F172A]">
            <div className="flex justify-between gap-2">
              <span className="text-[#526074]">Room</span>
              <span className="font-semibold text-right">
                {selectedOffer.roomTypeName}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#526074]">Rate plan</span>
              <span className="font-semibold text-right">
                {selectedOffer.ratePlanName}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#526074]">Meal plan</span>
              <span className="font-semibold text-right">
                {getMealPlanText(selectedOffer.mealPlan)}
              </span>
            </div>
            <div className="flex justify-between gap-2 tabular-nums">
              <span className="text-[#526074]">Dates</span>
              <span className="font-semibold text-right">
                {stayCheckIn} to {stayCheckOut}
              </span>
            </div>
            <div className="flex justify-between gap-2 tabular-nums">
              <span className="text-[#526074]">Occupancy</span>
              <span className="font-semibold text-right">
                {stayAdults} adults, {stayChildren} children, {stayRooms}{" "}
                {stayRooms === 1 ? "room" : "rooms"}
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
              <span>Room subtotal</span>
              <span>
                {selectedOffer.baseSubtotal.amount}{" "}
                {selectedOffer.baseSubtotal.currency}
              </span>
            </div>
            <div className="flex justify-between text-[#526074]">
              <span>Taxes & fees</span>
              <span>
                {selectedOffer.taxesAndFees.amount}{" "}
                {selectedOffer.taxesAndFees.currency}
              </span>
            </div>
            <div className="mt-2 flex justify-between border-t border-[#E4E8EE] pt-3 font-display text-base font-bold text-[#0F172A]">
              <span>Total</span>
              <span>
                {selectedOffer.totalPrice.amount}{" "}
                {selectedOffer.totalPrice.currency}
              </span>
            </div>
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
