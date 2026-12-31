"use client";

import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useEffect, useState } from "react";

export function AdminPageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-[#526074]">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </div>
  );
}

export type BadgeTone = "teal" | "navy" | "amber" | "red" | "slate";

export function AdminStatusBadge({
  label,
  tone = "slate",
}: {
  label: string;
  tone?: BadgeTone;
}) {
  const classes =
    tone === "teal"
      ? "bg-[#0E7C7B]/12 text-[#0B5F5E] border-[#0E7C7B]/20"
      : tone === "navy"
        ? "bg-[#0B3B59]/10 text-[#0B3B59] border-[#0B3B59]/15"
        : tone === "amber"
          ? "bg-amber-50 text-amber-800 border-amber-200"
          : tone === "red"
            ? "bg-red-50 text-red-700 border-red-200"
            : "bg-[#F4F6F9] text-[#526074] border-[#E2E8F0]";

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${classes}`}
    >
      {label}
    </span>
  );
}

export function AdminDrawer({
  open,
  title,
  subtitle,
  width = "lg",
  headerActions,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  width?: "md" | "lg" | "xl";
  headerActions?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const { t } = usePreferences();
  const [rendered, setRendered] = useState(open);
  const [closing, setClosing] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setRendered(true);
      setClosing(false);
    } else if (rendered) {
      setClosing(true);
    }
  }

  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => {
      setRendered(false);
      setClosing(false);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [closing]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!rendered) return null;

  const widthClass =
    width === "xl" ? "max-w-3xl" : width === "md" ? "max-w-lg" : "max-w-2xl";

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div
        className={`fixed inset-0 bg-[#0F172A]/35 ${
          closing ? "voyago-backdrop-out" : "voyago-backdrop-in"
        }`}
        onClick={onClose}
      />
      <div
        className={`relative z-10 flex h-full w-full ${widthClass} flex-col border-l border-[#E2E8F0] bg-white shadow-xl ${
          closing ? "voyago-drawer-out-right" : "voyago-drawer-in-right"
        }`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] px-6 py-4">
          <div className="min-w-0">
            <h2 className="truncate font-display text-lg font-bold text-[#0F172A]">
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 truncate text-xs text-[#526074]">{subtitle}</p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {headerActions}
            <button
              type="button"
              onClick={onClose}
              aria-label={t("admin.close")}
              className="cursor-pointer rounded-md border border-[#E2E8F0] p-1.5 text-[#526074] hover:bg-[#F4F6F9] hover:text-[#0F172A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function AdminFilterBar({
  search,
  onSearchChange,
  searchPlaceholder,
  children,
}: {
  search: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2.5 rounded-lg border border-[#E2E8F0] bg-white p-3">
      <div className="relative min-w-[220px] flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] py-1.5 pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:bg-white focus:outline-none"
        />
      </div>
      {children}
    </div>
  );
}

export function AdminSelect({
  value,
  onChange,
  children,
  ariaLabel,
}: {
  value: string;
  onChange: (val: string) => void;
  children: React.ReactNode;
  ariaLabel?: string;
}) {
  return (
    <select
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="cursor-pointer rounded-md border border-[#E2E8F0] bg-white px-3 py-1.5 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:outline-none"
    >
      {children}
    </select>
  );
}

export function AdminPagination({
  page,
  totalPages,
  totalCount,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  totalCount: number;
  onPageChange: (nextPage: number) => void;
}) {
  const { t } = usePreferences();
  const safeTotalPages = Math.max(1, totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs text-[#526074]">
      <span className="tabular-nums">{t("admin.totalRecords", { count: totalCount })}</span>
      <div className="flex items-center gap-2">
        <span className="tabular-nums">
          {t("common.pageOf", { page, total: safeTotalPages })}
        </span>
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 font-medium text-[#0F172A] hover:bg-[#F4F6F9] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>{t("common.previous")}</span>
        </button>
        <button
          type="button"
          disabled={page >= safeTotalPages}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 font-medium text-[#0F172A] hover:bg-[#F4F6F9] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <span>{t("common.next")}</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function AdminTableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="divide-y divide-[#E2E8F0] p-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 py-3">
          <div className="h-4 w-24 animate-pulse rounded bg-[#E2E8F0]" />
          <div className="h-4 flex-1 animate-pulse rounded bg-[#F1F5F9]" />
          <div className="h-4 w-20 animate-pulse rounded bg-[#E2E8F0]" />
          <div className="h-6 w-16 animate-pulse rounded-full bg-[#F1F5F9]" />
        </div>
      ))}
    </div>
  );
}

export function AdminEmptyState({ message }: { message?: string }) {
  const { t } = usePreferences();
  return (
    <div className="px-6 py-12 text-center text-sm text-[#526074]">
      {message ?? t("admin.noResults")}
    </div>
  );
}

export const adminInputClass =
  "w-full rounded-md border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:outline-none";

export const adminLabelClass = "block text-xs font-medium text-[#334155] mb-1";

export const adminPrimaryBtnClass =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#0B3B59] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#082D45] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60";

export const adminSecondaryBtnClass =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#E2E8F0] bg-white px-3 py-1.5 text-sm font-medium text-[#0F172A] hover:bg-[#F4F6F9] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60";

export const adminDangerBtnClass =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60";
