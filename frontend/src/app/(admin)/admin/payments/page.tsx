"use client";

import { adminApi } from "@/features/admin/api";
import {
  AdminDrawer,
  AdminEmptyState,
  AdminFilterBar,
  AdminPageHeader,
  AdminPagination,
  AdminSelect,
  AdminStatusBadge,
  AdminTableSkeleton,
} from "@/features/admin/components/AdminPrimitives";
import {
  formatAdminDateTime,
  paymentStatusKey,
  paymentStatusTone,
} from "@/features/admin/labels";
import { AdminPaymentListItem } from "@/features/admin/types";
import { DemoPaymentScenario, PaymentStatus } from "@/features/bookings/types";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ApiError } from "@/lib/api-client";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import toast from "react-hot-toast";

function scenarioLabel(s: DemoPaymentScenario) {
  switch (s) {
    case DemoPaymentScenario.Success:
      return "Success";
    case DemoPaymentScenario.Failed:
      return "Failed";
    case DemoPaymentScenario.Pending:
      return "Pending";
    default:
      return String(s);
  }
}

function PaymentsContent() {
  const searchParams = useSearchParams();
  const { locale, currency, t, formatPrice } = usePreferences();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<AdminPaymentListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [selected, setSelected] = useState<AdminPaymentListItem | null>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await adminApi.getPayments({
          search: search.trim() || undefined,
          status: status ? (Number(status) as PaymentStatus) : null,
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
          toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, status, page, t]);

  return (
    <div>
      <AdminPageHeader
        title={t("admin.paymentsTitle")}
        subtitle={t("admin.paymentsSubtitle")}
      />

      <AdminFilterBar
        search={search}
        onSearchChange={(v) => {
          setPage(1);
          setSearch(v);
        }}
        searchPlaceholder={t("admin.paymentsSearchPlaceholder")}
      >
        <AdminSelect
          ariaLabel={t("admin.allStatuses")}
          value={status}
          onChange={(v) => {
            setPage(1);
            setStatus(v);
          }}
        >
          <option value="">{t("admin.allStatuses")}</option>
          <option value={String(PaymentStatus.Pending)}>{t("payStatus.pending")}</option>
          <option value={String(PaymentStatus.Succeeded)}>{t("payStatus.succeeded")}</option>
          <option value={String(PaymentStatus.Failed)}>{t("payStatus.failed")}</option>
          <option value={String(PaymentStatus.Refunded)}>{t("payStatus.refunded")}</option>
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
                  <th className="px-4 py-2.5">{t("admin.colAmount")}</th>
                  <th className="px-4 py-2.5">{t("admin.provider")}</th>
                  <th className="px-4 py-2.5">{t("admin.status")}</th>
                  <th className="px-4 py-2.5">{t("admin.colDate")}</th>
                  <th className="px-4 py-2.5 text-right">{t("admin.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F8FAFC]">
                    <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[#0B3B59] tabular-nums">
                      {item.bookingReference}
                    </td>
                    <td className="max-w-[200px] truncate px-4 py-3 text-xs text-[#0F172A]">
                      {item.customerEmail}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[#0F172A] tabular-nums">
                      {formatPrice(item.amount)}
                      {item.refunds.length > 0 && (
                        <span className="ml-1.5 text-[11px] font-normal text-[#0B5F5E]">
                          ({item.refunds.length} refund)
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-[#526074]">
                      {item.providerCode}
                    </td>
                    <td className="px-4 py-3">
                      <AdminStatusBadge
                        label={t(paymentStatusKey(item.status))}
                        tone={paymentStatusTone(item.status)}
                      />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-[#64748B] tabular-nums">
                      {formatAdminDateTime(item.createdAtUtc, locale)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(item)}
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
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected ? selected.bookingReference : t("admin.paymentDetail")}
        subtitle={selected?.customerEmail}
        headerActions={
          selected && (
            <AdminStatusBadge
              label={t(paymentStatusKey(selected.status))}
              tone={paymentStatusTone(selected.status)}
            />
          )
        }
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs text-[#64748B]">{t("admin.colAmount")}</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#0F172A] tabular-nums">
                {formatPrice(selected.amount)}
              </p>
              {currency !== selected.amount.currency && (
                <p className="mt-0.5 text-xs text-[#64748B] tabular-nums">
                  {t("admin.usdNote", {
                    amount: `${selected.amount.amount.toFixed(2)} ${selected.amount.currency}`,
                  })}
                </p>
              )}
            </div>

            <dl className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] text-xs">
              <div className="flex justify-between px-4 py-2.5">
                <dt className="text-[#64748B]">{t("admin.provider")}</dt>
                <dd className="font-medium text-[#0F172A]">{selected.providerCode}</dd>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <dt className="text-[#64748B]">{t("payment.txId")}</dt>
                <dd className="font-medium text-[#0F172A] tabular-nums">
                  {selected.providerTransactionId ?? "—"}
                </dd>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <dt className="text-[#64748B]">{t("admin.scenario")}</dt>
                <dd className="font-medium text-[#0F172A]">
                  {scenarioLabel(selected.demoScenario)}
                </dd>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <dt className="text-[#64748B]">{t("admin.colDate")}</dt>
                <dd className="font-medium text-[#0F172A] tabular-nums">
                  {formatAdminDateTime(selected.processedAtUtc ?? selected.createdAtUtc, locale)} UTC
                </dd>
              </div>
              {selected.failureReason && (
                <div className="px-4 py-2.5 text-red-700">
                  <span className="font-semibold">{t("payment.failureReason")} </span>
                  {selected.failureReason}
                </div>
              )}
            </dl>

            <section>
              <h3 className="mb-2 font-display text-sm font-bold text-[#0F172A]">
                {t("admin.refundsTitle")}
              </h3>
              {selected.refunds.length === 0 ? (
                <p className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs text-[#526074]">
                  {t("admin.noRefunds")}
                </p>
              ) : (
                <ul className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] text-xs">
                  {selected.refunds.map((r) => (
                    <li key={r.id} className="space-y-1 px-4 py-3">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#0B5F5E] tabular-nums">
                          {formatPrice(r.amount)}
                        </span>
                        <span className="text-[#64748B] tabular-nums">
                          {formatAdminDateTime(r.processedAtUtc, locale)} UTC
                        </span>
                      </div>
                      <p className="text-[#0F172A]">{r.reason}</p>
                      {r.providerRefundId && (
                        <p className="text-[11px] text-[#64748B] tabular-nums">
                          {r.providerRefundId}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </AdminDrawer>
    </div>
  );
}

export default function AdminPaymentsPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton />}>
      <PaymentsContent />
    </Suspense>
  );
}
