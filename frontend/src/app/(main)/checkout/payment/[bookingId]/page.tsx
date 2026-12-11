"use client";

import { bookingsApi, paymentsApi } from "@/features/bookings/api";
import {
  BookingDetails,
  BookingStatus,
  DemoPaymentScenario,
  getBookingStatusBadgeClass,
  getBookingStatusLabel,
  getPaymentStatusLabel,
} from "@/features/bookings/types";
import { ApiError } from "@/lib/api-client";
import { Loader2 } from "lucide-react";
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
    title: "SUCCESS — Başarılı Ödeme",
    description: "Ödeme onaylanır, rezervasyon durumu Confirmed olur.",
  },
  {
    value: DemoPaymentScenario.Failed,
    title: "FAILED — Başarısız Ödeme",
    description: "Ödeme reddedilir, rezervasyon Failed olur ve oda stoğu açılır.",
  },
  {
    value: DemoPaymentScenario.Pending,
    title: "PENDING — Bekleyen Ödeme",
    description: "Ödeme ve rezervasyon beklemede kalır.",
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
              : "Rezervasyon detayları yüklenemedi.",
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
        toast.success("Demo ödeme başarılı! Rezervasyonunuz onaylandı.");
      } else if (updated.status === BookingStatus.Failed) {
        toast.error("Demo ödeme başarısız oldu. Rezervasyon onaylanmadı.");
      } else {
        toast("Ödeme beklemede.");
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Ödeme işlemi başarısız.",
      );
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-8 flex items-center justify-center gap-2 text-slate-600">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span>Rezervasyon yükleniyor...</span>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="max-w-3xl mx-auto p-8">
        <div className="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-700 flex flex-col gap-3">
          <p>{error ?? "Rezervasyon bulunamadı."}</p>
          <Link href="/dashboard" className="text-blue-600 font-semibold hover:underline">
            Rezervasyonlarıma Dön
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 flex flex-col gap-6">
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-semibold uppercase text-slate-400">
              Rezervasyon Referansı
            </p>
            <h1 className="text-2xl font-bold text-slate-900">
              {booking.bookingReference}
            </h1>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${getBookingStatusBadgeClass(
              booking.status,
            )}`}
          >
            {getBookingStatusLabel(booking.status)}
          </span>
        </div>

        {booking.hotelDetail && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="flex flex-col gap-1">
              <p className="font-bold text-base text-slate-900">
                {booking.hotelDetail.hotelName}
              </p>
              <p className="text-slate-600">{booking.hotelDetail.hotelAddress}</p>
              <p>
                <span className="font-semibold">Oda:</span>{" "}
                {booking.hotelDetail.roomTypeName}
              </p>
              <p>
                <span className="font-semibold">Plan:</span>{" "}
                {booking.hotelDetail.ratePlanName}
              </p>
            </div>

            <div className="flex flex-col gap-1">
              <p>
                <span className="font-semibold">Tarih:</span>{" "}
                {booking.hotelDetail.checkIn} → {booking.hotelDetail.checkOut} (
                {booking.hotelDetail.nights} gece)
              </p>
              <p>
                <span className="font-semibold">Misafir / Oda:</span>{" "}
                {booking.hotelDetail.adults} Yetişkin,{" "}
                {booking.hotelDetail.children} Çocuk, {booking.hotelDetail.rooms} Oda
              </p>
              <p>
                <span className="font-semibold">Ara Toplam:</span>{" "}
                {booking.hotelDetail.baseSubtotal.amount}{" "}
                {booking.hotelDetail.baseSubtotal.currency}
              </p>
              <p>
                <span className="font-semibold">Vergi ve Ücretler:</span>{" "}
                {booking.hotelDetail.taxesAndFees.amount}{" "}
                {booking.hotelDetail.taxesAndFees.currency}
              </p>
              <p className="text-base font-bold text-slate-900">
                Toplam: {booking.totalAmount.amount} {booking.totalAmount.currency}
              </p>
            </div>
          </div>
        )}
      </div>

      {booking.status === BookingStatus.Pending ? (
        <div className="rounded-lg border border-blue-200 bg-white p-6 shadow-sm flex flex-col gap-4">
          <div className="rounded bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
            Bu bir demo ödeme simülasyonudur. Gerçek kart bilgisi alınmaz ve gerçek ödeme yapılmaz.
          </div>

          <h2 className="text-lg font-bold text-slate-900">
            Demo Ödeme Senaryosu Seçin
          </h2>

          <div className="flex flex-col gap-2">
            {DEMO_SCENARIOS.map((item) => (
              <label
                key={item.value}
                className={`flex items-start gap-3 rounded border p-3 cursor-pointer ${
                  scenario === item.value
                    ? "border-blue-600 bg-blue-50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="demoScenario"
                  checked={scenario === item.value}
                  onChange={() => setScenario(item.value)}
                  className="mt-1"
                />
                <div>
                  <p className="text-sm font-bold text-slate-900">{item.title}</p>
                  <p className="text-xs text-slate-600">{item.description}</p>
                </div>
              </label>
            ))}
          </div>

          <button
            type="button"
            disabled={isProcessing}
            onClick={handleDemoCheckout}
            className="rounded-lg bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
          >
            {isProcessing && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              Demo Ödemeyi Tamamla ({booking.totalAmount.amount}{" "}
              {booking.totalAmount.currency})
            </span>
          </button>
        </div>
      ) : (
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm flex flex-col gap-3 text-sm">
          <h2 className="text-lg font-bold text-slate-900">Ödeme Özeti</h2>
          {booking.latestPayment ? (
            <>
              <p>
                <span className="font-semibold">Ödeme Durumu:</span>{" "}
                {getPaymentStatusLabel(booking.latestPayment.status)}
              </p>
              {booking.latestPayment.providerTransactionId && (
                <p>
                  <span className="font-semibold">İşlem No:</span>{" "}
                  {booking.latestPayment.providerTransactionId}
                </p>
              )}
              {booking.latestPayment.failureReason && (
                <p className="text-red-600">
                  <span className="font-semibold">Hata Nedeni:</span>{" "}
                  {booking.latestPayment.failureReason}
                </p>
              )}
              {booking.latestPayment.refunds.length > 0 && (
                <p className="text-emerald-700">
                  <span className="font-semibold">İade:</span>{" "}
                  {booking.latestPayment.refunds[0].amount.amount}{" "}
                  {booking.latestPayment.refunds[0].amount.currency} (
                  {booking.latestPayment.refunds[0].providerRefundId})
                </p>
              )}
            </>
          ) : (
            <p className="text-slate-600">Ödeme kaydı bulunmuyor.</p>
          )}

          <div className="flex gap-3 pt-2">
            <Link
              href="/dashboard"
              className="rounded bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Rezervasyonlarıma Git
            </Link>
            <Link
              href="/hotels"
              className="rounded border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Yeni Arama Yap
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CheckoutPaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-sm text-slate-500">
          Ödeme sayfası yükleniyor...
        </div>
      }
    >
      <CheckoutPaymentContent />
    </Suspense>
  );
}
