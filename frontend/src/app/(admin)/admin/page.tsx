"use client";

import { adminApi } from "@/features/admin/api";
import {
  AdminPageHeader,
  AdminStatusBadge,
} from "@/features/admin/components/AdminPrimitives";
import {
  bookingStatusKey,
  bookingStatusTone,
  formatAdminDate,
  paymentStatusKey,
  paymentStatusTone,
} from "@/features/admin/labels";
import { AdminOverview } from "@/features/admin/types";
import { BookingStatus, BookingType } from "@/features/bookings/types";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ApiError } from "@/lib/api-client";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronRight,
  Plane,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

const STATUS_BAR_COLORS: Record<BookingStatus, string> = {
  [BookingStatus.Confirmed]: "bg-[#0E7C7B]",
  [BookingStatus.Pending]: "bg-amber-400",
  [BookingStatus.RefundPending]: "bg-amber-600",
  [BookingStatus.Refunded]: "bg-slate-400",
  [BookingStatus.Cancelled]: "bg-slate-300",
  [BookingStatus.Failed]: "bg-red-500",
};

export default function AdminOverviewPage() {
  const { locale, currency, t, formatPrice } = usePreferences();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await adminApi.getOverview();
        if (!cancelled) setData(res);
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : t("common.somethingWentWrong"),
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [t]);

  if (isLoading) {
    return (
      <div className="space-y-5">
        <div className="h-8 w-56 animate-pulse rounded bg-[#E2E8F0]" />
        <div className="h-28 w-full animate-pulse rounded-lg border border-[#E2E8F0] bg-white" />
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="h-80 animate-pulse rounded-lg border border-[#E2E8F0] bg-white lg:col-span-8" />
          <div className="h-80 animate-pulse rounded-lg border border-[#E2E8F0] bg-white lg:col-span-4" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <AdminPageHeader
        title={t("admin.overviewTitle")}
        subtitle={t("common.somethingWentWrong")}
      />
    );
  }

  const netMoney = { amount: data.netRevenueUsd, currency: "USD" };
  const grossMoney = { amount: data.grossRevenueUsd, currency: "USD" };
  const refundMoney = { amount: data.refundedTotalUsd, currency: "USD" };

  const attentionItems = [
    {
      count: data.hiddenReviews,
      label: t("admin.queueHiddenReviews"),
      href: "/admin/reviews?status=2",
    },
    {
      count: data.draftHotels,
      label: t("admin.queueDraftHotels"),
      href: "/admin/hotels?status=1",
    },
    {
      count: data.failedPaymentsCount,
      label: t("admin.queueFailedPayments"),
      href: "/admin/payments?status=3",
    },
    {
      count: data.suspendedUsers,
      label: t("admin.queueSuspendedUsers"),
      href: "/admin/users?isActive=false",
    },
  ].filter((item) => item.count > 0);

  const totalForBar = Math.max(1, data.totalBookings);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={t("admin.overviewTitle")}
        subtitle={t("admin.overviewSubtitle")}
      />

      {/* Unified hairline KPI Command Strip */}
      <section className="grid grid-cols-1 divide-y divide-[#E2E8F0] overflow-hidden rounded-lg border border-[#E2E8F0] bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        <div className="p-5 sm:border-b sm:border-r lg:border-b-0 lg:border-r-0 border-[#E2E8F0]">
          <p className="text-xs font-medium text-[#526074]">{t("admin.kpiNetRevenue")}</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
            {formatPrice(netMoney)}
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            {t("admin.kpiGrossSub", {
              gross: formatPrice(grossMoney),
              refunded: formatPrice(refundMoney),
            })}
          </p>
          {currency !== "USD" && (
            <p className="mt-0.5 text-[11px] text-[#94A3B8] tabular-nums">
              USD ${data.netRevenueUsd.toFixed(2)}
            </p>
          )}
        </div>

        <div className="p-5 sm:border-b lg:border-b-0 border-[#E2E8F0]">
          <p className="text-xs font-medium text-[#526074]">{t("admin.kpiBookings")}</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
            {data.totalBookings}
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            {t("admin.kpiBookingsSub", {
              hotels: data.hotelBookingsCount,
              flights: data.flightBookingsCount,
            })}
          </p>
        </div>

        <div className="p-5 sm:border-r lg:border-r-0 border-[#E2E8F0]">
          <p className="text-xs font-medium text-[#526074]">{t("admin.kpiInventory")}</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
            {data.activeHotels}
            <span className="ml-1.5 text-sm font-medium text-[#64748B]">
              / {data.totalHotels}
            </span>
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            {t("admin.kpiInventorySub", {
              drafts: data.draftHotels,
              dests: data.totalDestinations,
            })}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-[#526074]">{t("admin.kpiCommunity")}</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
            {data.activeUsers}
            <span className="ml-1.5 text-sm font-medium text-[#64748B]">
              / {data.totalUsers}
            </span>
          </p>
          <p className="mt-1 text-xs text-[#64748B] tabular-nums">
            {t("admin.kpiCommunitySub", {
              users: data.totalUsers,
              reviews: data.totalReviews,
            })}
          </p>
        </div>
      </section>

      {/* Asymmetric operational workspace */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left 8 cols */}
        <div className="space-y-5 lg:col-span-8">
          <section className="rounded-lg border border-[#E2E8F0] bg-white p-5">
            <h2 className="font-display text-sm font-bold text-[#0F172A]">
              {t("admin.statusBreakdown")}
            </h2>
            <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
              {data.bookingsByStatus
                .filter((s) => s.count > 0)
                .map((segment) => (
                  <div
                    key={segment.status}
                    style={{ width: `${(segment.count / totalForBar) * 100}%` }}
                    className={STATUS_BAR_COLORS[segment.status]}
                    title={`${t(bookingStatusKey(segment.status))}: ${segment.count}`}
                  />
                ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
              {data.bookingsByStatus.map((segment) => (
                <div key={segment.status} className="flex items-center gap-2 text-xs">
                  <span
                    className={`h-2.5 w-2.5 rounded-sm ${STATUS_BAR_COLORS[segment.status]}`}
                  />
                  <span className="text-[#526074]">{t(bookingStatusKey(segment.status))}</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums">
                    {segment.count}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
              <h2 className="font-display text-sm font-bold text-[#0F172A]">
                {t("admin.recentBookings")}
              </h2>
              <Link
                href="/admin/bookings"
                className="text-xs font-semibold text-[#0E7C7B] hover:underline"
              >
                {t("admin.viewAll")}
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#526074]">
                  <tr>
                    <th className="px-5 py-2.5">{t("admin.colReference")}</th>
                    <th className="px-4 py-2.5">{t("admin.colItem")}</th>
                    <th className="px-4 py-2.5">{t("admin.colAmount")}</th>
                    <th className="px-4 py-2.5">{t("admin.status")}</th>
                    <th className="px-5 py-2.5 text-right">{t("admin.colDate")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {data.recentBookings.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-sm text-[#526074]">
                        {t("admin.noResults")}
                      </td>
                    </tr>
                  ) : (
                    data.recentBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-[#F8FAFC]">
                        <td className="whitespace-nowrap px-5 py-3">
                          <Link
                            href={`/admin/bookings?ref=${encodeURIComponent(b.bookingReference)}`}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B3B59] hover:underline tabular-nums"
                          >
                            {b.bookingType === BookingType.Flight ? (
                              <Plane className="h-3.5 w-3.5 text-[#0E7C7B]" />
                            ) : (
                              <Building2 className="h-3.5 w-3.5 text-[#0B3B59]" />
                            )}
                            <span>{b.bookingReference}</span>
                          </Link>
                        </td>
                        <td className="max-w-[240px] truncate px-4 py-3 text-xs text-[#0F172A]">
                          <p className="truncate font-medium">{b.summaryTitle}</p>
                          <p className="truncate text-[#64748B]">{b.customerEmail}</p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[#0F172A] tabular-nums">
                          {formatPrice(b.totalAmount)}
                        </td>
                        <td className="px-4 py-3">
                          <AdminStatusBadge
                            label={t(bookingStatusKey(b.status))}
                            tone={bookingStatusTone(b.status)}
                          />
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-right text-xs text-[#64748B] tabular-nums">
                          {formatAdminDate(b.createdAtUtc, locale)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right 4 cols */}
        <div className="space-y-5 lg:col-span-4">
          <section className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
            <div className="border-b border-[#E2E8F0] px-5 py-3.5">
              <h2 className="font-display text-sm font-bold text-[#0F172A]">
                {t("admin.needsAttention")}
              </h2>
            </div>
            {attentionItems.length === 0 ? (
              <div className="flex items-center gap-2.5 px-5 py-5 text-sm text-[#0B5F5E]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{t("admin.allClear")}</span>
              </div>
            ) : (
              <ul className="divide-y divide-[#E2E8F0]">
                {attentionItems.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="flex items-center justify-between px-5 py-3 text-sm hover:bg-[#F8FAFC]"
                    >
                      <span className="flex items-center gap-2 text-[#0F172A]">
                        <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                        <span>{item.label}</span>
                      </span>
                      <span className="flex items-center gap-1.5 font-semibold text-[#0B3B59] tabular-nums">
                        <span>{item.count}</span>
                        <ChevronRight className="h-3.5 w-3.5 text-[#94A3B8]" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-lg border border-[#E2E8F0] bg-white p-5">
            <h2 className="font-display text-sm font-bold text-[#0F172A]">
              {t("admin.catalogFootprint")}
            </h2>
            <dl className="mt-3 divide-y divide-[#E2E8F0] text-sm">
              <div className="flex items-center justify-between py-2">
                <dt className="text-[#526074]">{t("admin.destinationsLabel")}</dt>
                <dd className="font-semibold text-[#0F172A] tabular-nums">
                  {data.totalDestinations}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-[#526074]">{t("admin.airlinesLabel")}</dt>
                <dd className="font-semibold text-[#0F172A] tabular-nums">
                  {data.totalAirlines}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-[#526074]">{t("admin.airportsLabel")}</dt>
                <dd className="font-semibold text-[#0F172A] tabular-nums">
                  {data.totalAirports}
                </dd>
              </div>
            </dl>
          </section>

          <section className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-3.5">
              <h2 className="font-display text-sm font-bold text-[#0F172A]">
                {t("admin.recentPayments")}
              </h2>
              <Link
                href="/admin/payments"
                className="text-xs font-semibold text-[#0E7C7B] hover:underline"
              >
                {t("admin.viewAll")}
              </Link>
            </div>
            <ul className="divide-y divide-[#E2E8F0]">
              {data.recentPayments.length === 0 ? (
                <li className="px-5 py-6 text-center text-xs text-[#526074]">
                  {t("admin.noResults")}
                </li>
              ) : (
                data.recentPayments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#0F172A] tabular-nums">
                        {p.bookingReference}
                      </p>
                      <p className="truncate text-[11px] text-[#64748B]">{p.customerEmail}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-xs font-semibold text-[#0F172A] tabular-nums">
                        {formatPrice(p.amount)}
                      </p>
                      <div className="mt-0.5">
                        <AdminStatusBadge
                          label={t(paymentStatusKey(p.status))}
                          tone={paymentStatusTone(p.status)}
                        />
                      </div>
                    </div>
                  </li>
                ))
              )}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
