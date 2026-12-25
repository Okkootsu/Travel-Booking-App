"use client";

import { DashboardTripsSkeleton } from "@/components/Skeleton";
import MyReviewsTab from "@/features/account/components/MyReviewsTab";
import ProfileTab from "@/features/account/components/ProfileTab";
import SavedPassengersTab from "@/features/account/components/SavedPassengersTab";
import WishlistTab from "@/features/account/components/WishlistTab";
import { useAuth } from "@/features/auth/AuthContext";
import { bookingsApi } from "@/features/bookings/api";
import {
  BookingListItem,
  BookingStatus,
  BookingType,
  getBookingStatusBadgeClass,
} from "@/features/bookings/types";
import {
  CabinClass,
  FlightFareType,
  formatUtcDateShort,
} from "@/features/flights/types";
import {
  localizeCity,
  localizeRoomName,
} from "@/features/preferences/catalog";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { TranslationKey } from "@/features/preferences/translations";
import { ApiError } from "@/lib/api-client";
import {
  Building2,
  Calendar,
  Heart,
  LogOut,
  MessageSquare,
  Plane,
  User as UserIcon,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import toast from "react-hot-toast";

type DashboardTab = "trips" | "wishlist" | "passengers" | "reviews" | "profile";

const ACCOUNT_TABS: {
  key: DashboardTab;
  labelKey: TranslationKey;
  Icon: typeof Calendar;
}[] = [
  { key: "trips", labelKey: "dash.trips", Icon: Calendar },
  { key: "wishlist", labelKey: "dash.wishlist", Icon: Heart },
  { key: "passengers", labelKey: "dash.passengers", Icon: Users },
  { key: "reviews", labelKey: "dash.reviews", Icon: MessageSquare },
  { key: "profile", labelKey: "dash.profile", Icon: UserIcon },
];

const STATUS_TABS: { labelKey: TranslationKey; value: BookingStatus | null }[] = [
  { labelKey: "dash.all", value: null },
  { labelKey: "status.confirmed", value: BookingStatus.Confirmed },
  { labelKey: "status.pending", value: BookingStatus.Pending },
  { labelKey: "status.refunded", value: BookingStatus.Refunded },
  { labelKey: "status.cancelled", value: BookingStatus.Cancelled },
  { labelKey: "status.failed", value: BookingStatus.Failed },
];

function DashboardContent() {
  const { user, logout } = useAuth();
  const { locale, t, formatPrice } = usePreferences();
  const router = useRouter();
  const searchParams = useSearchParams();

  const statusLabel = (status: BookingStatus) => {
    switch (status) {
      case BookingStatus.Pending:
        return t("status.pending");
      case BookingStatus.Confirmed:
        return t("status.confirmed");
      case BookingStatus.Cancelled:
        return t("status.cancelled");
      case BookingStatus.Failed:
        return t("status.failed");
      case BookingStatus.RefundPending:
        return t("status.refundPending");
      case BookingStatus.Refunded:
        return t("status.refunded");
      default:
        return t("status.unknown");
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

  const rawTab = searchParams.get("tab");
  const activeTab: DashboardTab =
    rawTab === "wishlist" ||
    rawTab === "passengers" ||
    rawTab === "reviews" ||
    rawTab === "profile"
      ? rawTab
      : "trips";

  const [statusFilter, setStatusFilter] = useState<BookingStatus | null>(null);
  const [bookings, setBookings] = useState<BookingListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    if (activeTab !== "trips") return;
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
              : t("common.somethingWentWrong"),
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeTab, statusFilter, reloadTick, t]);

  const handleLogout = () => {
    logout();
    router.push("/");
    router.refresh();
  };

  const handleCancel = async (bookingId: string) => {
    setCancellingId(bookingId);
    try {
      const result = await bookingsApi.cancel(
        bookingId,
        "Cancelled by traveler",
      );
      if (result.refundedAmount.amount > 0) {
        toast.success(
          t("dash.cancelledRefundToast", {
            amount: formatPrice(result.refundedAmount),
          }),
        );
      } else {
        toast.success(t("dash.cancelledToast"));
      }
      setReloadTick((tick) => tick + 1);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : t("common.somethingWentWrong"),
      );
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E4E8EE] bg-white p-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0F172A]">
            {t(
              ACCOUNT_TABS.find((tab) => tab.key === activeTab)?.labelKey ??
                "dash.trips",
            )}
          </h1>
          <p className="mt-0.5 text-sm text-[#526074]">
            {t("dash.signedInAs")}{" "}
            <span className="font-medium text-[#0F172A]">{user?.email}</span>
          </p>
        </div>
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-xl border border-[#E4E8EE] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F7F8FA] cursor-pointer"
          onClick={handleLogout}
        >
          <LogOut className="h-3.5 w-3.5 text-[#526074]" />
          <span>{t("dash.signOut")}</span>
        </button>
      </div>

      <nav
        aria-label="Account sections"
        className="flex flex-wrap gap-2 border-b border-[#E4E8EE] pb-3"
      >
        {ACCOUNT_TABS.map(({ key, labelKey, Icon }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() =>
                router.push(key === "trips" ? "/dashboard" : `/dashboard?tab=${key}`)
              }
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                isActive
                  ? "bg-[#0B3B59] text-white"
                  : "border border-[#E4E8EE] bg-white text-[#526074] hover:bg-[#F7F8FA] hover:text-[#0F172A]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t(labelKey)}</span>
            </button>
          );
        })}
      </nav>

      {activeTab === "wishlist" ? (
        <WishlistTab />
      ) : activeTab === "passengers" ? (
        <SavedPassengersTab />
      ) : activeTab === "reviews" ? (
        <MyReviewsTab />
      ) : activeTab === "profile" ? (
        <ProfileTab />
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.labelKey}
            type="button"
            onClick={() => {
              setIsLoading(true);
              setStatusFilter(tab.value);
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === tab.value
                ? "bg-[#0B3B59] text-white"
                : "border border-[#E4E8EE] bg-[#F7F8FA] text-[#526074] hover:text-[#0F172A]"
            }`}
          >
            {t(tab.labelKey)}
          </button>
        ))}
      </div>

      {isLoading ? (
        <DashboardTripsSkeleton />
      ) : bookings.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#E4E8EE] bg-[#F7F8FA] p-10 text-center text-sm text-[#526074]">
          <p>{t("dash.noBookings")}</p>
          <Link
            href="/hotels"
            className="rounded-xl bg-[#0B3B59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#082D45]"
          >
            {t("footer.exploreStays")}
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
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E4E8EE] bg-white p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F7F8FA] border border-[#E4E8EE] px-2 py-0.5 text-[11px] font-semibold text-[#0B3B59]">
                      {booking.bookingType === BookingType.Flight ? (
                        <>
                          <Plane className="h-3 w-3" />
                          <span>{t("dash.flight")}</span>
                        </>
                      ) : (
                        <>
                          <Building2 className="h-3 w-3" />
                          <span>{t("dash.stay")}</span>
                        </>
                      )}
                    </span>
                    <span className="text-xs font-bold text-[#0F172A] tabular-nums">
                      {booking.bookingReference}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${getBookingStatusBadgeClass(
                        booking.status,
                      )}`}
                    >
                      {statusLabel(booking.status)}
                    </span>
                  </div>
                  {booking.bookingType === BookingType.Flight &&
                  booking.flightSummary ? (
                    <>
                      <p className="font-display text-base font-bold text-[#0F172A] tabular-nums">
                        {localizeCity(booking.flightSummary.originCityName, locale)} (
                        {booking.flightSummary.originAirportCode}) —{" "}
                        {localizeCity(booking.flightSummary.destinationCityName, locale)} (
                        {booking.flightSummary.destinationAirportCode})
                      </p>
                      <p className="flex flex-wrap items-center gap-1.5 text-xs text-[#526074] tabular-nums">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>
                          {formatUtcDateShort(
                            booking.flightSummary.departureAtUtc,
                            locale,
                          )}
                          {booking.flightSummary.returnDepartureAtUtc
                            ? ` – ${formatUtcDateShort(booking.flightSummary.returnDepartureAtUtc, locale)}`
                            : ""}
                          {" • "}
                          {booking.flightSummary.primaryAirlineName} •{" "}
                          {fareLabel(booking.flightSummary.fareType)} •{" "}
                          {cabinLabel(booking.flightSummary.cabinClass)} •{" "}
                          {booking.flightSummary.passengerCount}{" "}
                          {booking.flightSummary.passengerCount === 1
                            ? t("flights.travelerOne")
                            : t("flights.travelerMany")}
                          {booking.flightSummary.demoTicketReference
                            ? ` • ${booking.flightSummary.demoTicketReference}`
                            : ""}
                        </span>
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-display text-base font-bold text-[#0F172A]">
                        {booking.hotelName ?? t("dash.stay")}
                        {booking.roomTypeName
                          ? ` — ${localizeRoomName(booking.roomTypeName, locale)}`
                          : ""}
                      </p>
                      {booking.checkIn && booking.checkOut && (
                        <p className="flex items-center gap-1.5 text-xs text-[#526074] tabular-nums">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>
                            {booking.checkIn} — {booking.checkOut} •{" "}
                            {booking.rooms ?? 1}{" "}
                            {(booking.rooms ?? 1) === 1
                              ? t("hotelSearch.roomOne")
                              : t("hotelSearch.roomMany")}
                          </span>
                        </p>
                      )}
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                  <p className="font-display text-base font-bold text-[#0F172A] tabular-nums">
                    {formatPrice(booking.totalAmount)}
                  </p>

                  <Link
                    href={`/checkout/payment/${booking.id}`}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                      booking.status === BookingStatus.Pending
                        ? "bg-[#0B3B59] text-white hover:bg-[#082D45]"
                        : "border border-[#E4E8EE] bg-white text-[#0F172A] hover:bg-[#F7F8FA]"
                    }`}
                  >
                    {booking.status === BookingStatus.Pending
                      ? t("dash.completePayment")
                      : t("common.viewDetails")}
                  </Link>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => handleCancel(booking.id)}
                      className="rounded-xl border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60 cursor-pointer"
                    >
                      {cancellingId === booking.id
                        ? t("dash.cancelling")
                        : t("dash.cancelBooking")}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
        </>
      )}
    </div>
  );
}

export default function Dashboard() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
          <DashboardTripsSkeleton />
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
