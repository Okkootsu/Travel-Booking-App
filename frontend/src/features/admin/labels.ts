import { BookingStatus, PaymentStatus } from "@/features/bookings/types";
import { SupportedLocale } from "@/features/preferences/currency";
import { TranslationKey } from "@/features/preferences/translations";
import { BadgeTone } from "./components/AdminPrimitives";
import { HotelStatus, ReviewStatus } from "./types";

export function bookingStatusTone(status: BookingStatus): BadgeTone {
  switch (status) {
    case BookingStatus.Confirmed:
      return "teal";
    case BookingStatus.Pending:
    case BookingStatus.RefundPending:
      return "amber";
    case BookingStatus.Failed:
      return "red";
    default:
      return "slate";
  }
}

export function bookingStatusKey(status: BookingStatus): TranslationKey {
  switch (status) {
    case BookingStatus.Pending:
      return "status.pending";
    case BookingStatus.Confirmed:
      return "status.confirmed";
    case BookingStatus.Cancelled:
      return "status.cancelled";
    case BookingStatus.Failed:
      return "status.failed";
    case BookingStatus.RefundPending:
      return "status.refundPending";
    case BookingStatus.Refunded:
      return "status.refunded";
    default:
      return "status.unknown";
  }
}

export function paymentStatusTone(status: PaymentStatus): BadgeTone {
  switch (status) {
    case PaymentStatus.Succeeded:
      return "teal";
    case PaymentStatus.Pending:
      return "amber";
    case PaymentStatus.Failed:
      return "red";
    default:
      return "slate";
  }
}

export function paymentStatusKey(status: PaymentStatus): TranslationKey {
  switch (status) {
    case PaymentStatus.Pending:
      return "payStatus.pending";
    case PaymentStatus.Succeeded:
      return "payStatus.succeeded";
    case PaymentStatus.Failed:
      return "payStatus.failed";
    case PaymentStatus.Refunded:
      return "payStatus.refunded";
    default:
      return "status.unknown";
  }
}

export function hotelStatusTone(status: HotelStatus): BadgeTone {
  switch (status) {
    case HotelStatus.Active:
      return "teal";
    case HotelStatus.Draft:
      return "amber";
    default:
      return "slate";
  }
}

export function hotelStatusKey(status: HotelStatus): TranslationKey {
  switch (status) {
    case HotelStatus.Active:
      return "admin.active";
    case HotelStatus.Draft:
      return "admin.draft";
    default:
      return "admin.inactive";
  }
}

export function reviewStatusTone(status: ReviewStatus): BadgeTone {
  return status === ReviewStatus.Published ? "teal" : "amber";
}

export function formatAdminDate(iso: string | null | undefined, locale: SupportedLocale): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatAdminDateTime(iso: string | null | undefined, locale: SupportedLocale): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function slugifyInput(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replaceAll("ğ", "g")
    .replaceAll("ü", "u")
    .replaceAll("ş", "s")
    .replaceAll("ı", "i")
    .replaceAll("ö", "o")
    .replaceAll("ç", "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
