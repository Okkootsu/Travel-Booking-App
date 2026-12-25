"use client";

import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

interface PaginationControlsProps {
  page: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export default function PaginationControls({
  page,
  totalPages,
  hasPreviousPage,
  hasNextPage,
}: PaginationControlsProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { t } = usePreferences();

  const buildPageHref = (targetPage: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", targetPage.toString());
    return `${pathname}?${params.toString()}`;
  };

  return (
    <div className="flex items-center justify-center gap-2 pt-4">
      {hasPreviousPage ? (
        <Link
          className="inline-flex items-center gap-1 rounded-xl border border-[#E4E8EE] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F7F8FA] transition-colors"
          href={buildPageHref(page - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
          <span>{t("common.previous")}</span>
        </Link>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2 text-xs font-semibold text-[#526074]/50 cursor-not-allowed">
          <ChevronLeft className="h-4 w-4" />
          <span>{t("common.previous")}</span>
        </span>
      )}

      <span className="px-3 py-2 text-xs font-medium text-[#526074] tabular-nums">
        {t("common.pageOf", { page, total: totalPages })}
      </span>

      {hasNextPage ? (
        <Link
          className="inline-flex items-center gap-1 rounded-xl border border-[#E4E8EE] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F7F8FA] transition-colors"
          href={buildPageHref(page + 1)}
        >
          <span>{t("common.next")}</span>
          <ChevronRight className="h-4 w-4" />
        </Link>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2 text-xs font-semibold text-[#526074]/50 cursor-not-allowed">
          <span>{t("common.next")}</span>
          <ChevronRight className="h-4 w-4" />
        </span>
      )}
    </div>
  );
}
