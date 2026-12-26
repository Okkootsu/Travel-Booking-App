"use client";

import { adminApi } from "@/features/admin/api";
import {
  adminDangerBtnClass,
  AdminDrawer,
  AdminEmptyState,
  AdminFilterBar,
  adminInputClass,
  adminLabelClass,
  AdminPageHeader,
  AdminPagination,
  AdminSelect,
  AdminStatusBadge,
  AdminTableSkeleton,
} from "@/features/admin/components/AdminPrimitives";
import {
  bookingStatusKey,
  bookingStatusTone,
  formatAdminDate,
  formatAdminDateTime,
  paymentStatusKey,
  paymentStatusTone,
} from "@/features/admin/labels";
import { AdminBookingListItem } from "@/features/admin/types";
import {
  BookingDetails,
  BookingStatus,
  BookingType,
} from "@/features/bookings/types";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ApiError } from "@/lib/api-client";
import { Building2, Loader2, Plane } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import toast from "react-hot-toast";

function BookingsContent() {
  const searchParams = useSearchParams();
  const { locale, currency, t, formatPrice } = usePreferences();

  const [search, setSearch] = useState(searchParams.get("ref") ?? "");
  const [bookingType, setBookingType] = useState<string>(searchParams.get("type") ?? "");
  const [status, setStatus] = useState<string>(searchParams.get("status") ?? "");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [items, setItems] = useState<AdminBookingListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<BookingDetails | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await adminApi.getBookings({
          search: search.trim() || undefined,
          bookingType: bookingType ? (Number(bookingType) as BookingType) : null,
          status: status ? (Number(status) as BookingStatus) : null,
          page,
          pageSize: 15,
        });
        if (!cancelled) {
          setItems(res.items);
          setTotalCount(res.totalCount);
          setTotalPages(res.totalPages);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : t("common.somethingWentWrong"),
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, bookingType, status, page, reloadTick, t]);

  const openDetail = async (id: string) => {
    setSelectedId(id);
    setDetail(null);
    setCancelReason("");
    setIsDetailLoading(true);
    try {
      const data = await adminApi.getBookingById(id);
      setDetail(data);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
      setSelectedId(null);
    } finally {
      setIsDetailLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!detail) return;
    setIsCancelling(true);
    try {
      const res = await adminApi.cancelBooking(
        detail.id,
        cancelReason || "Cancelled by administrator",
      );
      if (res.refundedAmount.amount > 0) {
        toast.success(
          t("admin.bookingCancelledRefundToast", {
            amount: formatPrice(res.refundedAmount),
          }),
        );
      } else {
        toast.success(t("admin.bookingCancelledToast"));
      }
      const updated = await adminApi.getBookingById(detail.id);
      setDetail(updated);
      setCancelReason("");
      setReloadTick((x) => x + 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    } finally {
      setIsCancelling(false);
    }
  };

  const canCancel =
    detail &&
    (detail.status === BookingStatus.Pending ||
      detail.status === BookingStatus.Confirmed);

  return (
    <div>
      <AdminPageHeader
        title={t("admin.bookingsTitle")}
        subtitle={t("admin.bookingsSubtitle")}
      />

      <AdminFilterBar
        search={search}
        onSearchChange={(v) => {
          setPage(1);
          setSearch(v);
        }}
        searchPlaceholder={t("admin.bookingsSearchPlaceholder")}
      >
        <AdminSelect
          ariaLabel={t("admin.allTypes")}
          value={bookingType}
          onChange={(v) => {
            setPage(1);
            setBookingType(v);
          }}
        >
          <option value="">{t("admin.allTypes")}</option>
          <option value={String(BookingType.Hotel)}>{t("dash.stay")}</option>
          <option value={String(BookingType.Flight)}>{t("dash.flight")}</option>
        </AdminSelect>
        <AdminSelect
          ariaLabel={t("admin.allStatuses")}
          value={status}
          onChange={(v) => {
            setPage(1);
            setStatus(v);
          }}
        >
          <option value="">{t("admin.allStatuses")}</option>
          <option value={String(BookingStatus.Pending)}>{t("status.pending")}</option>
          <option value={String(BookingStatus.Confirmed)}>{t("status.confirmed")}</option>
          <option value={String(BookingStatus.RefundPending)}>{t("status.refundPending")}</option>
          <option value={String(BookingStatus.Refunded)}>{t("status.refunded")}</option>
          <option value={String(BookingStatus.Cancelled)}>{t("status.cancelled")}</option>
          <option value={String(BookingStatus.Failed)}>{t("status.failed")}</option>
        </AdminSelect>
      </AdminFilterBar>

      <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
        {isLoading ? (
          <AdminTableSkeleton />
        ) : items.length === 0 ? (
          <AdminEmptyState />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#526074]">
                <tr>
                  <th className="px-4 py-2.5">{t("admin.colReference")}</th>
                  <th className="px-4 py-2.5">{t("admin.colCustomer")}</th>
                  <th className="px-4 py-2.5">{t("admin.colItem")}</th>
                  <th className="px-4 py-2.5">{t("admin.colAmount")}</th>
                  <th className="px-4 py-2.5">{t("admin.colPayment")}</th>
                  <th className="px-4 py-2.5">{t("admin.status")}</th>
                  <th className="px-4 py-2.5">{t("admin.colDate")}</th>
                  <th className="px-4 py-2.5 text-right">{t("admin.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F8FAFC]">
                    <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[#0B3B59] tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        {item.bookingType === BookingType.Flight ? (
                          <Plane className="h-3.5 w-3.5 text-[#0E7C7B]" />
                        ) : (
                          <Building2 className="h-3.5 w-3.5 text-[#0B3B59]" />
                        )}
                        {item.bookingReference}
                      </span>
                    </td>
                    <td className="max-w-[180px] truncate px-4 py-3 text-xs">
                      <p className="truncate font-medium text-[#0F172A]">
                        {item.customerName ?? item.customerEmail}
                      </p>
                      {item.customerName && (
                        <p className="truncate text-[#64748B]">{item.customerEmail}</p>
                      )}
                    </td>
                    <td className="max-w-[240px] truncate px-4 py-3 text-xs">
                      <p className="truncate font-medium text-[#0F172A]">{item.summaryTitle}</p>
                      {item.subTitle && (
                        <p className="truncate text-[#64748B]">{item.subTitle}</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[#0F172A] tabular-nums">
                      {formatPrice(item.totalAmount)}
                    </td>
                    <td className="px-4 py-3">
                      {item.latestPaymentStatus ? (
                        <AdminStatusBadge
                          label={t(paymentStatusKey(item.latestPaymentStatus))}
                          tone={paymentStatusTone(item.latestPaymentStatus)}
                        />
                      ) : (
                        <span className="text-xs text-[#94A3B8]">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <AdminStatusBadge
                        label={t(bookingStatusKey(item.status))}
                        tone={bookingStatusTone(item.status)}
                      />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-[#64748B] tabular-nums">
                      {formatAdminDate(item.createdAtUtc, locale)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openDetail(item.id)}
                        className="cursor-pointer rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-semibold text-[#0B3B59] hover:bg-[#F4F6F9]"
                      >
                        {t("admin.inspect")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <AdminPagination
          page={page}
          totalPages={totalPages}
          totalCount={totalCount}
          onPageChange={setPage}
        />
      </div>

      <AdminDrawer
        open={selectedId !== null}
        onClose={() => setSelectedId(null)}
        title={detail ? detail.bookingReference : t("admin.bookingDetail")}
        subtitle={
          detail
            ? `${detail.bookingType === BookingType.Flight ? t("dash.flight") : t("dash.stay")} · ${formatAdminDateTime(detail.createdAtUtc, locale)} UTC`
            : undefined
        }
        headerActions={
          detail && (
            <AdminStatusBadge
              label={t(bookingStatusKey(detail.status))}
              tone={bookingStatusTone(detail.status)}
            />
          )
        }
      >
        {isDetailLoading || !detail ? (
          <div className="flex items-center justify-center py-12 text-[#526074]">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : (
          <div className="space-y-6 text-sm">
            <section className="grid grid-cols-2 gap-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div>
                <p className="text-xs text-[#64748B]">{t("checkout.total")}</p>
                <p className="font-display text-lg font-bold text-[#0F172A] tabular-nums">
                  {formatPrice(detail.totalAmount)}
                </p>
                {currency !== detail.totalAmount.currency && (
                  <p className="text-[11px] text-[#64748B] tabular-nums">
                    {t("admin.usdNote", {
                      amount: `${detail.totalAmount.amount.toFixed(2)} ${detail.totalAmount.currency}`,
                    })}
                  </p>
                )}
              </div>
              <div>
                <p className="text-xs text-[#64748B]">{t("payment.contact")}</p>
                <p className="truncate font-medium text-[#0F172A]">{detail.contactEmail}</p>
                <p className="text-xs text-[#526074] tabular-nums">{detail.contactPhone}</p>
              </div>
            </section>

            {detail.hotelDetail && (
              <section className="space-y-2">
                <h3 className="font-display text-sm font-bold text-[#0F172A]">
                  {detail.hotelDetail.hotelName}
                </h3>
                <p className="text-xs text-[#526074]">{detail.hotelDetail.hotelAddress}</p>
                <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#E2E8F0] p-3 text-xs">
                  <div>
                    <span className="text-[#64748B]">{t("checkout.room")}: </span>
                    <span className="font-medium text-[#0F172A]">
                      {detail.hotelDetail.roomTypeName}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B]">{t("checkout.ratePlan")}: </span>
                    <span className="font-medium text-[#0F172A]">
                      {detail.hotelDetail.ratePlanName}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B]">{t("checkout.dates")}: </span>
                    <span className="font-medium text-[#0F172A] tabular-nums">
                      {detail.hotelDetail.checkIn} – {detail.hotelDetail.checkOut} (
                      {detail.hotelDetail.nights})
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B]">{t("checkout.occupancy")}: </span>
                    <span className="font-medium text-[#0F172A] tabular-nums">
                      {detail.hotelDetail.adults}A / {detail.hotelDetail.children}C /{" "}
                      {detail.hotelDetail.rooms}R
                    </span>
                  </div>
                </div>
                {detail.guests.length > 0 && (
                  <ul className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] text-xs">
                    {detail.guests.map((g) => (
                      <li key={g.id} className="flex items-center justify-between px-3 py-2">
                        <span className="font-medium text-[#0F172A]">
                          {g.firstName} {g.lastName}
                          {g.isPrimaryGuest ? ` (${t("common.primary")})` : ""}
                        </span>
                        <span className="text-[#64748B]">{g.email ?? "—"}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {detail.flightDetail && (
              <section className="space-y-2">
                <h3 className="font-display text-sm font-bold text-[#0F172A]">
                  {detail.flightDetail.originCityName} ({detail.flightDetail.originAirportCode})
                  {" – "}
                  {detail.flightDetail.destinationCityName} (
                  {detail.flightDetail.destinationAirportCode})
                </h3>
                <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#E2E8F0] p-3 text-xs">
                  <div>
                    <span className="text-[#64748B]">{t("flights.airlines")}: </span>
                    <span className="font-medium text-[#0F172A]">
                      {detail.flightDetail.primaryAirlineName}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B]">{t("payment.demoEticket")} </span>
                    <span className="font-semibold text-[#0B3B59] tabular-nums">
                      {detail.flightDetail.demoTicketReference ?? "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B]">{t("flights.departure")}: </span>
                    <span className="font-medium text-[#0F172A] tabular-nums">
                      {formatAdminDateTime(detail.flightDetail.departureAtUtc, locale)} UTC
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B]">{t("flights.return")}: </span>
                    <span className="font-medium text-[#0F172A] tabular-nums">
                      {detail.flightDetail.returnDepartureAtUtc
                        ? `${formatAdminDateTime(detail.flightDetail.returnDepartureAtUtc, locale)} UTC`
                        : "—"}
                    </span>
                  </div>
                </div>
                {detail.flightDetail.passengers.length > 0 && (
                  <ul className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] text-xs">
                    {detail.flightDetail.passengers.map((p) => (
                      <li key={p.id} className="flex items-center justify-between px-3 py-2">
                        <span className="font-medium text-[#0F172A]">
                          {p.firstName} {p.lastName}
                          {p.isPrimaryPassenger ? ` (${t("common.primary")})` : ""}
                        </span>
                        <span className="text-[#64748B] tabular-nums">{p.dateOfBirth}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            {detail.specialRequests && (
              <section className="rounded-lg border border-[#E2E8F0] p-3 text-xs">
                <p className="font-medium text-[#526074]">{t("checkout.specialRequestsLabel")}</p>
                <p className="mt-1 text-[#0F172A]">{detail.specialRequests}</p>
              </section>
            )}

            {detail.latestPayment && (
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-[#0F172A]">
                    {t("payment.summary")}
                  </h3>
                  <AdminStatusBadge
                    label={t(paymentStatusKey(detail.latestPayment.status))}
                    tone={paymentStatusTone(detail.latestPayment.status)}
                  />
                </div>
                <div className="rounded-lg border border-[#E2E8F0] p-3 text-xs space-y-1">
                  <p>
                    <span className="text-[#64748B]">{t("payment.txId")} </span>
                    <span className="font-medium text-[#0F172A] tabular-nums">
                      {detail.latestPayment.providerTransactionId ?? "—"}
                    </span>
                  </p>
                  {detail.latestPayment.failureReason && (
                    <p className="text-red-700">{detail.latestPayment.failureReason}</p>
                  )}
                  {detail.latestPayment.refunds.map((r) => (
                    <p key={r.id} className="text-[#0B5F5E] tabular-nums">
                      {t("payment.refunded")} {formatPrice(r.amount)} ({r.reason})
                    </p>
                  ))}
                </div>
              </section>
            )}

            {detail.cancellationReason && (
              <section className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <span className="font-semibold">{t("admin.cancelReason")}: </span>
                {detail.cancellationReason}
              </section>
            )}

            {canCancel && (
              <section className="border-t border-[#E2E8F0] pt-4 space-y-3">
                <div>
                  <label className={adminLabelClass} htmlFor="cancel-reason">
                    {t("admin.cancelReason")}
                  </label>
                  <input
                    id="cancel-reason"
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder={t("admin.cancelReasonPlaceholder")}
                    className={adminInputClass}
                  />
                </div>
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={handleCancel}
                  className={adminDangerBtnClass}
                >
                  {isCancelling && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{t("admin.cancelAction")}</span>
                </button>
              </section>
            )}
          </div>
        )}
      </AdminDrawer>
    </div>
  );
}

export default function AdminBookingsPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton />}>
      <BookingsContent />
    </Suspense>
  );
}
