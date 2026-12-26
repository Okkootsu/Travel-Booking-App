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
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  AdminSelect,
  AdminStatusBadge,
  AdminTableSkeleton,
} from "@/features/admin/components/AdminPrimitives";
import {
  formatAdminDate,
  reviewStatusTone,
} from "@/features/admin/labels";
import { AdminReviewListItem, ReviewStatus } from "@/features/admin/types";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ApiError } from "@/lib/api-client";
import { Loader2, Star, Trash2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import toast from "react-hot-toast";

function ReviewsContent() {
  const searchParams = useSearchParams();
  const { locale, t } = usePreferences();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [rating, setRating] = useState("");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [items, setItems] = useState<AdminReviewListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const [selected, setSelected] = useState<AdminReviewListItem | null>(null);
  const [note, setNote] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await adminApi.getReviews({
          search: search.trim() || undefined,
          status: status ? (Number(status) as ReviewStatus) : null,
          rating: rating ? Number(rating) : null,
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
  }, [search, status, rating, page, reloadTick, t]);

  const openReview = (review: AdminReviewListItem) => {
    setSelected(review);
    setNote(review.moderationNote ?? "");
    setConfirmDelete(false);
  };

  const handleModerate = async (targetStatus: ReviewStatus) => {
    if (!selected) return;
    setIsSaving(true);
    try {
      await adminApi.moderateReview(selected.id, {
        status: targetStatus,
        moderationNote: note.trim() || null,
      });
      toast.success(t("admin.reviewModeratedToast"));
      setSelected(null);
      setReloadTick((x) => x + 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    setIsSaving(true);
    try {
      await adminApi.deleteReview(selected.id);
      toast.success(t("admin.reviewDeletedToast"));
      setSelected(null);
      setReloadTick((x) => x + 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div>
      <AdminPageHeader
        title={t("admin.reviewsTitle")}
        subtitle={t("admin.reviewsSubtitle")}
      />

      <AdminFilterBar
        search={search}
        onSearchChange={(v) => {
          setPage(1);
          setSearch(v);
        }}
        searchPlaceholder={t("admin.reviewsSearchPlaceholder")}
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
          <option value={String(ReviewStatus.Published)}>{t("admin.published")}</option>
          <option value={String(ReviewStatus.Hidden)}>{t("admin.hidden")}</option>
        </AdminSelect>
        <AdminSelect
          ariaLabel={t("admin.allRatings")}
          value={rating}
          onChange={(v) => {
            setPage(1);
            setRating(v);
          }}
        >
          <option value="">{t("admin.allRatings")}</option>
          {[5, 4, 3, 2, 1].map((r) => (
            <option key={r} value={String(r)}>
              {t("reviews.starLabel", { star: r })}
            </option>
          ))}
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
                  <th className="px-4 py-2.5">{t("admin.fieldDestination")} / Hotel</th>
                  <th className="px-4 py-2.5">{t("admin.colCustomer")}</th>
                  <th className="px-4 py-2.5">Rating</th>
                  <th className="px-4 py-2.5">{t("admin.status")}</th>
                  <th className="px-4 py-2.5">{t("admin.colDate")}</th>
                  <th className="px-4 py-2.5 text-right">{t("admin.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-[#F8FAFC]">
                    <td className="max-w-[260px] px-4 py-3 text-xs">
                      <p className="truncate font-semibold text-[#0F172A]">{item.hotelName}</p>
                      <p className="truncate text-[#526074]">{item.title}</p>
                    </td>
                    <td className="max-w-[180px] px-4 py-3 text-xs">
                      <p className="truncate font-medium text-[#0F172A]">
                        {item.authorName ?? item.authorEmail}
                      </p>
                      <p className="truncate text-[#64748B] tabular-nums">
                        {item.bookingReference}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[#0F172A] tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {item.rating}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <AdminStatusBadge
                        label={
                          item.status === ReviewStatus.Published
                            ? t("admin.published")
                            : t("admin.hidden")
                        }
                        tone={reviewStatusTone(item.status)}
                      />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-[#64748B] tabular-nums">
                      {formatAdminDate(item.createdAtUtc, locale)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openReview(item)}
                        className="cursor-pointer rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-semibold text-[#0B3B59] hover:bg-[#F4F6F9]"
                      >
                        {t("admin.manage")}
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
        title={t("admin.reviewDetail")}
        subtitle={selected ? `${selected.hotelName} · ${selected.bookingReference}` : undefined}
        headerActions={
          selected && (
            <AdminStatusBadge
              label={
                selected.status === ReviewStatus.Published
                  ? t("admin.published")
                  : t("admin.hidden")
              }
              tone={reviewStatusTone(selected.status)}
            />
          )
        }
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < selected.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-[#CBD5E1]"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs text-[#64748B] tabular-nums">
                  {formatAdminDate(selected.createdAtUtc, locale)}
                </span>
              </div>
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                {selected.title}
              </h3>
              <p className="whitespace-pre-wrap text-sm text-[#334155]">
                {selected.comment}
              </p>
              <p className="pt-1 text-xs text-[#64748B]">
                {selected.authorName ? `${selected.authorName} (${selected.authorEmail})` : selected.authorEmail}
              </p>
            </div>

            <div>
              <label className={adminLabelClass} htmlFor="mod-note">
                {t("admin.moderationNote")}
              </label>
              <textarea
                id="mod-note"
                rows={3}
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t("admin.moderationNotePlaceholder")}
                className={adminInputClass}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleModerate(ReviewStatus.Published)}
                  className={adminPrimaryBtnClass}
                >
                  {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{t("admin.publishReview")}</span>
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleModerate(ReviewStatus.Hidden)}
                  className={adminSecondaryBtnClass}
                >
                  {t("admin.hideReview")}
                </button>
              </div>

              {confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleDelete}
                    className={adminDangerBtnClass}
                  >
                    {t("admin.confirmDelete")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="cursor-pointer text-xs text-[#526074] hover:underline"
                  >
                    {t("common.cancel")}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className={adminDangerBtnClass}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t("common.delete")}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </AdminDrawer>
    </div>
  );
}

export default function AdminReviewsPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton />}>
      <ReviewsContent />
    </Suspense>
  );
}
