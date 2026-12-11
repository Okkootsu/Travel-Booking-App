"use client";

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
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";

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
      return "Sadece Oda";
    case MealPlan.BreakfastIncluded:
      return "Kahvaltı Dahil";
    case MealPlan.HalfBoard:
      return "Yarım Pansiyon";
    case MealPlan.FullBoard:
      return "Tam Pansiyon";
    case MealPlan.AllInclusive:
      return "Her Şey Dahil";
    default:
      return "Standart Plan";
  }
}

function getCancellationLabel(policy: CancellationPolicy): string {
  switch (policy.type) {
    case CancellationType.FreeCancellation:
      return policy.freeCancellationDaysBeforeCheckIn != null
        ? `Girişten ${policy.freeCancellationDaysBeforeCheckIn} gün öncesine kadar ücretsiz iptal`
        : "Ücretsiz İptal";
    case CancellationType.PartialRefund:
      return policy.penaltyPercentage != null
        ? `Kısmi İade (%${policy.penaltyPercentage} kesinti)`
        : "Kısmi İade";
    case CancellationType.NonRefundable:
      return "İade Edilmez";
    default:
      return "Standart İptal Koşulu";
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
      toast.error("Lütfen geçerli bir giriş ve çıkış tarihi seçin.");
      return;
    }

    if (checkIn < minDate) {
      toast.error("Giriş tarihi bugünden önce olamaz.");
      return;
    }

    if (checkOut <= checkIn) {
      toast.error("Çıkış tarihi giriş tarihinden sonra olmalıdır.");
      return;
    }

    const nights = Math.round(
      (Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) /
        86_400_000,
    );
    if (nights > 30) {
      toast.error("Konaklama süresi en fazla 30 gece olabilir.");
      return;
    }

    if (adults < 1 || adults > 20 || children < 0 || children > 10 || rooms < 1 || rooms > 10) {
      toast.error("Lütfen geçerli misafir ve oda sayısı girin.");
      return;
    }

    const query = buildStayQueryString({ checkIn, checkOut, adults, children, rooms });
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
    <div className="flex flex-col gap-4">
      <form
        onSubmit={handleUpdateOffers}
        className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm"
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="offer-checkin" className="text-xs font-semibold text-slate-600">
            Check-in
          </label>
          <input
            id="offer-checkin"
            type="date"
            min={todayUtc || undefined}
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
            className="rounded border border-slate-300 bg-white px-2 py-1"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="offer-checkout" className="text-xs font-semibold text-slate-600">
            Check-out
          </label>
          <input
            id="offer-checkout"
            type="date"
            min={checkIn || todayUtc || undefined}
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
            className="rounded border border-slate-300 bg-white px-2 py-1"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="offer-adults" className="text-xs font-semibold text-slate-600">
            Yetişkin
          </label>
          <input
            id="offer-adults"
            type="number"
            min={1}
            max={20}
            value={adults}
            onChange={(e) => setAdults(Math.max(1, Number(e.target.value) || 1))}
            className="w-16 rounded border border-slate-300 bg-white px-2 py-1"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="offer-children" className="text-xs font-semibold text-slate-600">
            Çocuk
          </label>
          <input
            id="offer-children"
            type="number"
            min={0}
            max={10}
            value={children}
            onChange={(e) => setChildren(Math.max(0, Number(e.target.value) || 0))}
            className="w-16 rounded border border-slate-300 bg-white px-2 py-1"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="offer-rooms" className="text-xs font-semibold text-slate-600">
            Oda
          </label>
          <input
            id="offer-rooms"
            type="number"
            min={1}
            max={10}
            value={rooms}
            onChange={(e) => setRooms(Math.max(1, Number(e.target.value) || 1))}
            className="w-16 rounded border border-slate-300 bg-white px-2 py-1"
          />
        </div>

        <button
          type="submit"
          className="rounded bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-700 cursor-pointer"
        >
          Teklifleri Güncelle
        </button>
      </form>

      {offerError ? (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {offerError}
        </div>
      ) : offers.length === 0 ? (
        <div className="rounded border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          Seçilen tarihler ve misafir sayısı için müsait oda teklifi bulunamadı.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {roomTypes.map((room) => {
            const roomOffers = offersByRoomType.get(room.id) ?? [];
            if (roomOffers.length === 0) return null;

            return (
              <div
                key={room.id}
                className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm flex flex-col gap-3"
              >
                <div className="flex flex-col gap-1 border-b border-slate-100 pb-2">
                  <h3 className="text-base font-bold text-slate-900">{room.name}</h3>
                  <p className="text-sm text-slate-600">{room.description}</p>
                  <p className="text-xs text-slate-500">
                    {room.bedConfiguration}
                    {room.sizeSqm ? ` • ${room.sizeSqm} m²` : ""}
                    {` • Maks. ${room.maxTotalGuests} misafir (${room.maxAdults} yetişkin, ${room.maxChildren} çocuk)`}
                  </p>
                  {room.amenities.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {room.amenities.map((amenity) => (
                        <span
                          key={amenity.id}
                          className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                        >
                          {amenity.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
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

                    return (
                      <div
                        key={offer.offerId}
                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded border border-slate-200 bg-slate-50 p-3"
                      >
                        <div className="flex flex-col gap-1">
                          <span className="font-semibold text-sm text-slate-900">
                            {offer.ratePlanName}
                          </span>
                          <div className="flex flex-wrap gap-2 text-xs">
                            <span className="rounded bg-blue-100 px-2 py-0.5 font-medium text-blue-800">
                              {getMealPlanLabel(offer.mealPlan)}
                            </span>
                            <span
                              className={`rounded px-2 py-0.5 font-medium ${
                                offer.cancellationPolicy.type === CancellationType.FreeCancellation
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-slate-200 text-slate-700"
                              }`}
                            >
                              {getCancellationLabel(offer.cancellationPolicy)}
                            </span>
                            <span className="text-slate-500">
                              {offer.availableRoomCount} oda müsait
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-4">
                          <div className="text-left sm:text-right">
                            <p className="text-xs text-slate-500">
                              {offer.nightlyPrice.amount} {offer.nightlyPrice.currency} / gece
                            </p>
                            <p className="text-base font-bold text-slate-900">
                              {offer.totalPrice.amount} {offer.totalPrice.currency}
                            </p>
                            <p className="text-xs text-slate-500">
                              Vergi ve ücretler dahil ({offer.taxesAndFees.amount}{" "}
                              {offer.taxesAndFees.currency})
                            </p>
                          </div>

                          <Link
                            href={`/checkout/hotel?${checkoutParams.toString()}`}
                            className="rounded bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
                          >
                            Rezerve Et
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
