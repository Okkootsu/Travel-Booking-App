"use client";

import { useAuth } from "@/features/auth/AuthContext";
import { bookingsApi } from "@/features/bookings/api";
import {
  BookingListItem,
  BookingStatus,
  getBookingStatusBadgeClass,
  getBookingStatusLabel,
} from "@/features/bookings/types";
import { ApiError } from "@/lib/api-client";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

const STATUS_TABS: { label: string; value: BookingStatus | null }[] = [
  { label: "Tümü", value: null },
  { label: "Onaylandı", value: BookingStatus.Confirmed },
  { label: "Ödeme Bekliyor", value: BookingStatus.Pending },
  { label: "İade Edildi", value: BookingStatus.Refunded },
  { label: "İptal", value: BookingStatus.Cancelled },
  { label: "Başarısız", value: BookingStatus.Failed },
];

export default function Dashboard() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const [statusFilter, setStatusFilter] = useState<BookingStatus | null>(null);
  const [bookings, setBookings] = useState<BookingListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = await bookingsApi.getMyBookings(statusFilter);
        if (!cancelled) setBookings(data);
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError
              ? err.message
              : "Rezervasyonlar yüklenemedi.",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [statusFilter, reloadTick]);

  const handleLogout = () => {
    logout();
    router.push("/");
    router.refresh();
  };

  const handleCancel = async (bookingId: string) => {
    setCancellingId(bookingId);
    try {
      const result = await bookingsApi.cancel(bookingId, "Kullanıcı tarafından iptal edildi");
      if (result.refundedAmount.amount > 0) {
        toast.success(
          `Rezervasyon iptal edildi. İade: ${result.refundedAmount.amount} ${result.refundedAmount.currency}`,
        );
      } else {
        toast.success("Rezervasyon iptal edildi.");
      }
      setReloadTick((t) => t + 1);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Rezervasyon iptal edilemedi.",
      );
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto w-full px-4 py-8 flex flex-col gap-6 flex-1">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Hesabım & Rezervasyonlarım</h1>
          <p className="text-sm text-slate-600">E-posta: {user?.email}</p>
        </div>
        <button
          type="button"
          className="bg-red-600 hover:bg-red-700 text-white text-sm font-semibold cursor-pointer transition rounded px-4 py-2"
          onClick={handleLogout}
        >
          Çıkış Yap
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.label}
            type="button"
            onClick={() => {
              setIsLoading(true);
              setStatusFilter(tab.value);
            }}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer transition ${
              statusFilter === tab.value
                ? "bg-slate-900 text-white"
                : "bg-slate-200 text-slate-700 hover:bg-slate-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-slate-500 text-sm">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Rezervasyonlar yükleniyor...</span>
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 flex flex-col items-center gap-3">
          <p>Henüz bu kategoride bir rezervasyonunuz bulunmuyor.</p>
          <Link
            href="/hotels"
            className="rounded bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Otel Ara
          </Link>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {bookings.map((booking) => {
            const canCancel =
              booking.status === BookingStatus.Pending ||
              booking.status === BookingStatus.Confirmed;

            return (
              <div
                key={booking.id}
                className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">
                      {booking.bookingReference}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${getBookingStatusBadgeClass(
                        booking.status,
                      )}`}
                    >
                      {getBookingStatusLabel(booking.status)}
                    </span>
                  </div>
                  <p className="font-semibold text-slate-800">
                    {booking.hotelName ?? "Konaklama"} — {booking.roomTypeName ?? ""}
                  </p>
                  {booking.checkIn && booking.checkOut && (
                    <p className="text-xs text-slate-500">
                      {booking.checkIn} → {booking.checkOut} • {booking.rooms ?? 1} Oda
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <p className="font-bold text-slate-900">
                    {booking.totalAmount.amount} {booking.totalAmount.currency}
                  </p>

                  <Link
                    href={`/checkout/payment/${booking.id}`}
                    className={`rounded px-3 py-1.5 text-xs font-semibold ${
                      booking.status === BookingStatus.Pending
                        ? "bg-blue-600 text-white hover:bg-blue-700"
                        : "border border-slate-300 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {booking.status === BookingStatus.Pending
                      ? "Ödemeyi Tamamla"
                      : "Detaylar"}
                  </Link>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="rounded border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60 cursor-pointer"
                    >
                      {cancellingId === booking.id ? "İptal Ediliyor..." : "İptal Et"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
