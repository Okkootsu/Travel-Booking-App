"use client";

import { addUtcDays, DatePicker } from "@/components/DatePicker";
import { BedDouble, Check, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import {
  buildStayQueryString,
  getDefaultDateRange,
  isValidDateString,
} from "../search-params";
import {
  CancellationPolicy,
  CancellationType,
  GetRoomOffersParams,
  MealPlan,
  RoomOffer,
  RoomTypeDetails,
} from "../types";

interface RoomOffersSectionProps {
  roomTypes: RoomTypeDetails[];
  offers: RoomOffer[];
  offerError: string | null;
  initialParams: GetRoomOffersParams;
  todayUtc: string;
}

function getMealPlanLabel(mealPlan: MealPlan): string {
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

function getCancellationLabel(policy: CancellationPolicy): string {
  switch (policy.type) {
    case CancellationType.FreeCancellation:
      return policy.freeCancellationDaysBeforeCheckIn != null
        ? `Free cancellation up to ${policy.freeCancellationDaysBeforeCheckIn} days before check-in`
        : "Free cancellation";
    case CancellationType.PartialRefund:
      return policy.penaltyPercentage != null
        ? `Partial refund (${policy.penaltyPercentage}% fee)`
        : "Partial refund";
    case CancellationType.NonRefundable:
      return "Non-refundable";
    default:
      return "Standard policy";
  }
}

export default function RoomOffersSection({
  roomTypes,
  offers,
  offerError,
  initialParams,
  todayUtc,
}: RoomOffersSectionProps) {
  const router = useRouter();
  const pathname = usePathname();

  const initialKey = JSON.stringify(initialParams);
  const [prevInitialKey, setPrevInitialKey] = useState(initialKey);

  const [checkIn, setCheckIn] = useState(initialParams.checkIn);
  const [checkOut, setCheckOut] = useState(initialParams.checkOut);
  const [adults, setAdults] = useState(initialParams.adults ?? 2);
  const [children, setChildren] = useState(initialParams.children ?? 0);
  const [rooms, setRooms] = useState(initialParams.rooms ?? 1);

  if (initialKey !== prevInitialKey) {
    setPrevInitialKey(initialKey);
    setCheckIn(initialParams.checkIn);
    setCheckOut(initialParams.checkOut);
    setAdults(initialParams.adults ?? 2);
    setChildren(initialParams.children ?? 0);
    setRooms(initialParams.rooms ?? 1);
  }

  const handleUpdateOffers = (e: React.FormEvent) => {
    e.preventDefault();
    const minDate = todayUtc || getDefaultDateRange().checkIn;

    if (!isValidDateString(checkIn) || !isValidDateString(checkOut)) {
      toast.error("Please select valid check-in and check-out dates.");
      return;
    }

    if (checkIn < minDate) {
      toast.error("Check-in date cannot be in the past.");
      return;
    }

    if (checkOut <= checkIn) {
      toast.error("Check-out date must be after check-in date.");
      return;
    }

    const nights = Math.round(
      (Date.parse(`${checkOut}T00:00:00Z`) -
        Date.parse(`${checkIn}T00:00:00Z`)) /
        86_400_000,
    );
    if (nights > 30) {
      toast.error("Maximum stay duration is 30 nights.");
      return;
    }

    if (
      adults < 1 ||
      adults > 20 ||
      children < 0 ||
      children > 10 ||
      rooms < 1 ||
      rooms > 10
    ) {
      toast.error("Please enter valid guest and room counts.");
      return;
    }

    const query = buildStayQueryString({
      checkIn,
      checkOut,
      adults,
      children,
      rooms,
    });
    router.push(`${pathname}?${query}`, { scroll: false });
  };

  const offersByRoomType = new Map<string, RoomOffer[]>();
  for (const offer of offers) {
    const group = offersByRoomType.get(offer.roomTypeId);
    if (group) {
      group.push(offer);
    } else {
      offersByRoomType.set(offer.roomTypeId, [offer]);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <form
        onSubmit={handleUpdateOffers}
        className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E4E8EE] bg-[#F7F8FA] p-4 text-sm sm:grid-cols-6 sm:items-end"
      >
        <DatePicker
          id="offer-checkin"
          label="Check-in"
          variant="compact"
          value={checkIn}
          minDate={todayUtc || undefined}
          rangeStart={checkIn}
          rangeEnd={checkOut}
          onChange={(nextCheckIn) => {
            setCheckIn(nextCheckIn);
            if (!checkOut || checkOut <= nextCheckIn) {
              setCheckOut(addUtcDays(nextCheckIn, 1));
            }
          }}
        />

        <DatePicker
          id="offer-checkout"
          label="Check-out"
          variant="compact"
          value={checkOut}
          minDate={
            checkIn
              ? addUtcDays(checkIn, 1)
              : todayUtc
                ? addUtcDays(todayUtc, 1)
                : undefined
          }
          rangeStart={checkIn}
          rangeEnd={checkOut}
          onChange={setCheckOut}
        />

        <div className="flex flex-col gap-1">
          <label
            htmlFor="offer-adults"
            className="text-[11px] font-semibold text-[#526074]"
          >
            Adults
          </label>
          <input
            id="offer-adults"
            type="number"
            min={1}
            max={20}
            value={adults}
            onChange={(e) => setAdults(Math.max(1, Number(e.target.value) || 1))}
            className="rounded-xl border border-[#E4E8EE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] tabular-nums focus:border-[#0B3B59] focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="offer-children"
            className="text-[11px] font-semibold text-[#526074]"
          >
            Children
          </label>
          <input
            id="offer-children"
            type="number"
            min={0}
            max={10}
            value={children}
            onChange={(e) =>
              setChildren(Math.max(0, Number(e.target.value) || 0))
            }
            className="rounded-xl border border-[#E4E8EE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] tabular-nums focus:border-[#0B3B59] focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="offer-rooms"
            className="text-[11px] font-semibold text-[#526074]"
          >
            Rooms
          </label>
          <input
            id="offer-rooms"
            type="number"
            min={1}
            max={10}
            value={rooms}
            onChange={(e) => setRooms(Math.max(1, Number(e.target.value) || 1))}
            className="rounded-xl border border-[#E4E8EE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] tabular-nums focus:border-[#0B3B59] focus:outline-none"
          />
        </div>

        <button
          type="submit"
          className="col-span-2 rounded-xl bg-[#0B3B59] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#082D45] cursor-pointer sm:col-span-1"
        >
          Update prices
        </button>
      </form>

      {offerError ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {offerError}
        </div>
      ) : offers.length === 0 ? (
        <div className="rounded-2xl border border-[#E4E8EE] bg-[#F7F8FA] p-6 text-sm text-[#526074]">
          No room offers are available for the selected dates and guest count.
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {roomTypes.map((room) => {
            const roomOffers = offersByRoomType.get(room.id) ?? [];
            if (roomOffers.length === 0) return null;

            return (
              <div
                key={room.id}
                className="overflow-hidden rounded-2xl border border-[#E4E8EE] bg-white"
              >
                <div className="border-b border-[#E4E8EE] bg-[#F7F8FA] p-4 space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#0F172A]">
                      {room.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#526074]">
                      <span className="inline-flex items-center gap-1">
                        <BedDouble className="h-3.5 w-3.5 text-[#0B3B59]" />
                        {room.bedConfiguration}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-[#0B3B59]" />
                        Up to {room.maxTotalGuests} guests
                      </span>
                      {room.sizeSqm && (
                        <span className="tabular-nums">{room.sizeSqm} m²</span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-[#526074]">
                    {room.description}
                  </p>

                  {room.amenities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {room.amenities.map((amenity) => (
                        <span
                          key={amenity.id}
                          className="inline-flex items-center gap-1 rounded-md border border-[#E4E8EE] bg-white px-2 py-0.5 text-[11px] font-medium text-[#526074]"
                        >
                          <Check className="h-3 w-3 text-[#0E7C7B]" />
                          {amenity.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="divide-y divide-[#E4E8EE]">
                  {roomOffers.map((offer) => {
                    const checkoutParams = new URLSearchParams({
                      hotelId: offer.hotelId,
                      roomTypeId: offer.roomTypeId,
                      ratePlanCode: offer.ratePlanCode,
                      offerId: offer.offerId,
                      checkIn: initialParams.checkIn,
                      checkOut: initialParams.checkOut,
                      adults: (initialParams.adults ?? 2).toString(),
                      children: (initialParams.children ?? 0).toString(),
                      rooms: (initialParams.rooms ?? 1).toString(),
                    });

                    const isFreeCancel =
                      offer.cancellationPolicy.type ===
                      CancellationType.FreeCancellation;

                    return (
                      <div
                        key={offer.offerId}
                        className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1.5">
                          <p className="text-sm font-semibold text-[#0F172A]">
                            {offer.ratePlanName}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="rounded-md border border-[#E4E8EE] bg-[#F7F8FA] px-2 py-0.5 font-medium text-[#0F172A]">
                              {getMealPlanLabel(offer.mealPlan)}
                            </span>
                            <span
                              className={`rounded-md px-2 py-0.5 font-medium ${
                                isFreeCancel
                                  ? "bg-[#0E7C7B]/10 text-[#0E7C7B]"
                                  : "bg-[#F7F8FA] text-[#526074]"
                              }`}
                            >
                              {getCancellationLabel(offer.cancellationPolicy)}
                            </span>
                            <span className="text-[#526074] tabular-nums">
                              {offer.availableRoomCount}{" "}
                              {offer.availableRoomCount === 1
                                ? "room left"
                                : "rooms left"}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-5 sm:justify-end">
                          <div className="text-left sm:text-right tabular-nums">
                            <p className="text-xs text-[#526074]">
                              {offer.nightlyPrice.amount}{" "}
                              {offer.nightlyPrice.currency} / night
                            </p>
                            <p className="font-display text-lg font-bold text-[#0F172A]">
                              {offer.totalPrice.amount}{" "}
                              {offer.totalPrice.currency}
                            </p>
                            <p className="text-[11px] text-[#526074]">
                              Includes {offer.taxesAndFees.amount}{" "}
                              {offer.taxesAndFees.currency} taxes & fees
                            </p>
                          </div>

                          <Link
                            href={`/checkout/hotel?${checkoutParams.toString()}`}
                            className="shrink-0 rounded-xl bg-[#0B3B59] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#082D45] whitespace-nowrap"
                          >
                            Reserve
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
