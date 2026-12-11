"use client";

import { useAuth } from "@/features/auth/AuthContext";
import { bookingsApi } from "@/features/bookings/api";
import { BookingGuestInput } from "@/features/bookings/types";
import { hotelsApi } from "@/features/hotels/api";
import { isValidDateString } from "@/features/hotels/search-params";
import {
  CancellationType,
  HotelDetails,
  MealPlan,
  RoomOffer,
} from "@/features/hotels/types";
import { ApiError } from "@/lib/api-client";
import { Loader2, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import toast from "react-hot-toast";

function getMealPlanText(mealPlan: MealPlan): string {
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
      return "Standart";
  }
}

function getCancellationText(offer: RoomOffer): string {
  const p = offer.cancellationPolicy;
  if (p.type === CancellationType.FreeCancellation) {
    return p.freeCancellationDaysBeforeCheckIn != null
      ? `Girişten ${p.freeCancellationDaysBeforeCheckIn} gün öncesine kadar ücretsiz iptal`
      : "Ücretsiz İptal";
  }
  if (p.type === CancellationType.PartialRefund) {
    return `Kısmi İade (%${p.penaltyPercentage ?? 0} kesinti)`;
  }
  return "İade Edilmez";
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

  const stayParams = {
    checkIn: rawCheckIn,
    checkOut: rawCheckOut,
    adults: Number.isInteger(rawAdults) && rawAdults >= 1 ? rawAdults : 2,
    children: Number.isInteger(rawChildren) && rawChildren >= 0 ? rawChildren : 0,
    rooms: Number.isInteger(rawRooms) && rawRooms >= 1 ? rawRooms : 1,
  };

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
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const stayCheckIn = stayParams.checkIn;
  const stayCheckOut = stayParams.checkOut;
  const stayAdults = stayParams.adults;
  const stayChildren = stayParams.children;
  const stayRooms = stayParams.rooms;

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
            "Seçilen oda teklifi artık müsait değil. Lütfen otel sayfasından güncel bir teklif seçin.",
          );
        }

        setHotel(hotelData);
        setSelectedOffer(match);
      } catch (err) {
        if (cancelled) return;
        setLoadError(
          err instanceof ApiError
            ? err.message
            : "Rezervasyon bilgileri yüklenirken hata oluştu.",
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
    setGuests((prev) => [
      ...prev,
      { firstName: "", lastName: "", email: null, isPrimary: false },
    ]);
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

  const updateGuest = (
    index: number,
    patch: Partial<BookingGuestInput>,
  ) => {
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
        checkIn: stayParams.checkIn,
        checkOut: stayParams.checkOut,
        adults: stayParams.adults ?? 2,
        children: stayParams.children ?? 0,
        rooms: stayParams.rooms ?? 1,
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

      toast.success("Rezervasyon oluşturuldu. Ödeme adımına yönlendiriliyorsunuz...");
      router.push(`/checkout/payment/${booking.id}`);
    } catch (err) {
      let message = "Rezervasyon oluşturulamadı.";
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
      <div className="max-w-3xl mx-auto p-8">
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700 flex flex-col gap-3">
          <p>Eksik rezervasyon parametreleri. Lütfen önce bir otel ve oda teklifi seçin.</p>
          <Link href="/hotels" className="text-blue-600 font-semibold hover:underline">
            Otellere Dön
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto p-8 flex items-center justify-center gap-2 text-slate-600">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span>Teklif doğrulanıyor...</span>
      </div>
    );
  }

  if (loadError || !hotel || !selectedOffer) {
    return (
      <div className="max-w-3xl mx-auto p-8">
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-sm text-red-700 flex flex-col gap-3">
          <p>{loadError ?? "Teklif yüklenemedi."}</p>
          <Link
            href={hotelId ? `/hotels/${hotelId}` : "/hotels"}
            className="text-blue-600 font-semibold hover:underline"
          >
            Otele Geri Dön
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-2 flex flex-col gap-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Rezervasyon Bilgileri
          </h1>
          <p className="text-sm text-slate-500">
            Misafir ve iletişim bilgilerini doldurun; sonraki adımda demo ödemeyi tamamlayacaksınız.
          </p>
        </div>

        {submitError && (
          <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {submitError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <label htmlFor="contactEmail" className="text-sm font-semibold text-slate-700">
              İletişim E-posta
            </label>
            <input
              id="contactEmail"
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="ornek@email.com"
              className="rounded border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="contactPhone" className="text-sm font-semibold text-slate-700">
              Telefon Numarası
            </label>
            <input
              id="contactPhone"
              type="tel"
              required
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+90 555 000 00 00"
              className="rounded border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">Misafirler</h2>
            <button
              type="button"
              onClick={addGuest}
              className="flex items-center gap-1 rounded border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Misafir Ekle
            </button>
          </div>

          {guests.map((guest, index) => (
            <div
              key={index}
              className="rounded border border-slate-200 bg-slate-50 p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">
                  {index === 0 ? "Ana Misafir" : `Misafir ${index + 1}`}
                </span>
                {index > 0 && (
                  <button
                    type="button"
                    onClick={() => removeGuest(index)}
                    className="text-xs text-red-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Kaldır
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Ad"
                  value={guest.firstName}
                  onChange={(e) => updateGuest(index, { firstName: e.target.value })}
                  className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Soyad"
                  value={guest.lastName}
                  onChange={(e) => updateGuest(index, { lastName: e.target.value })}
                  className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
                <input
                  type="email"
                  placeholder="E-posta (opsiyonel)"
                  value={guest.email ?? ""}
                  onChange={(e) => updateGuest(index, { email: e.target.value })}
                  className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="specialRequests" className="text-sm font-semibold text-slate-700">
            Özel İstekler (Opsiyonel)
          </label>
          <textarea
            id="specialRequests"
            rows={3}
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
            placeholder="Geç check-in, yüksek kat vb."
            className="rounded border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
        >
          {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Ödeme Adımına Devam Et</span>
        </button>
      </form>

      <aside className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm h-fit flex flex-col gap-4">
        <div>
          <p className="text-xs font-semibold uppercase text-slate-400">
            Rezervasyon Özeti
          </p>
          <h2 className="text-lg font-bold text-slate-900">{hotel.name}</h2>
          <p className="text-sm text-slate-600">
            {hotel.city}, {hotel.country}
          </p>
        </div>

        <div className="border-t border-slate-100 pt-3 text-sm flex flex-col gap-1.5">
          <p>
            <span className="font-semibold">Oda:</span> {selectedOffer.roomTypeName}
          </p>
          <p>
            <span className="font-semibold">Plan:</span> {selectedOffer.ratePlanName}
          </p>
          <p>
            <span className="font-semibold">Yemek:</span>{" "}
            {getMealPlanText(selectedOffer.mealPlan)}
          </p>
          <p>
            <span className="font-semibold">Tarih:</span> {stayParams.checkIn} →{" "}
            {stayParams.checkOut}
          </p>
          <p>
            <span className="font-semibold">Misafir / Oda:</span>{" "}
            {stayParams.adults} Yetişkin, {stayParams.children} Çocuk,{" "}
            {stayParams.rooms} Oda
          </p>
          <p className="text-xs text-emerald-700 font-medium pt-1">
            {getCancellationText(selectedOffer)}
          </p>
        </div>

        <div className="border-t border-slate-100 pt-3 text-sm flex flex-col gap-1">
          <div className="flex justify-between text-slate-600">
            <span>Konaklama Ara Toplam</span>
            <span>
              {selectedOffer.baseSubtotal.amount} {selectedOffer.baseSubtotal.currency}
            </span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Vergi ve Ücretler</span>
            <span>
              {selectedOffer.taxesAndFees.amount} {selectedOffer.taxesAndFees.currency}
            </span>
          </div>
          <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-100 mt-1">
            <span>Toplam</span>
            <span>
              {selectedOffer.totalPrice.amount} {selectedOffer.totalPrice.currency}
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}

export default function CheckoutHotelPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-slate-500">
          Rezervasyon sayfası yükleniyor...
        </div>
      }
    >
      <CheckoutHotelContent />
    </Suspense>
  );
}
