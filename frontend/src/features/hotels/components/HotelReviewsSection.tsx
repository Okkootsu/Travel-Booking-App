"use client";

import { useAuth } from "@/features/auth/AuthContext";
import { bookingsApi } from "@/features/bookings/api";
import { BookingStatus, BookingType } from "@/features/bookings/types";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { reviewsApi } from "@/features/reviews/api";
import {
  HotelReview,
  HotelReviewsSummary,
} from "@/features/reviews/types";
import { ApiError } from "@/lib/api-client";
import { Loader2, Pencil, Star, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

interface HotelReviewsSectionProps {
  hotelId: string;
  hotelName: string;
  initialAverageRating: number;
  initialReviewCount: number;
}

function StarPicker({
  value,
  onChange,
}: {
  value: number;
  onChange: (rating: number) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          aria-label={`Rate ${star} out of 5`}
          onClick={() => onChange(star)}
          className="cursor-pointer p-0.5"
        >
          <Star
            className={`h-5 w-5 ${
              star <= value
                ? "fill-amber-400 text-amber-400"
                : "text-[#CBD5E1]"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

export default function HotelReviewsSection({
  hotelId,
  hotelName,
  initialAverageRating,
  initialReviewCount,
}: HotelReviewsSectionProps) {
  const { isAuthenticated } = useAuth();
  const { t } = usePreferences();
  const [summary, setSummary] = useState<HotelReviewsSummary | null>(null);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  const [eligibleBookingIdState, setEligibleBookingIdState] = useState<
    string | null
  >(null);
  const eligibleBookingId = isAuthenticated ? eligibleBookingIdState : null;
  const [showComposer, setShowComposer] = useState(false);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editTitle, setEditTitle] = useState("");
  const [editComment, setEditComment] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await reviewsApi.getHotelReviews(hotelId, page, 6);
        if (!cancelled) setSummary(data);
      } catch {
        // Ignore silent error
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [hotelId, page, reloadTick]);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const [confirmed, myReviews] = await Promise.all([
          bookingsApi.getMyBookings(BookingStatus.Confirmed),
          reviewsApi.getMine(),
        ]);
        if (cancelled) return;

        const reviewedBookingIds = new Set(myReviews.map((r) => r.bookingId));
        const match = confirmed.find(
          (b) =>
            b.bookingType === BookingType.Hotel &&
            b.hotelName === hotelName &&
            !reviewedBookingIds.has(b.id),
        );
        setEligibleBookingIdState(match?.id ?? null);
      } catch {
        // Ignore silent failure
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, hotelName, reloadTick]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eligibleBookingId) return;

    setSubmitting(true);
    try {
      await reviewsApi.create({
        bookingId: eligibleBookingId,
        rating,
        title: title.trim(),
        comment: comment.trim(),
      });
      toast.success(t("reviews.publishedToast"));
      setShowComposer(false);
      setTitle("");
      setComment("");
      setRating(5);
      setPage(1);
      setReloadTick((t) => t + 1);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : t("common.somethingWentWrong"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (review: HotelReview) => {
    setEditingReviewId(review.id);
    setEditRating(review.rating);
    setEditTitle(review.title);
    setEditComment(review.comment);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReviewId) return;

    setSubmitting(true);
    try {
      await reviewsApi.update(editingReviewId, {
        rating: editRating,
        title: editTitle.trim(),
        comment: editComment.trim(),
      });
      toast.success(t("reviews.updatedToast"));
      setEditingReviewId(null);
      setReloadTick((t) => t + 1);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : t("common.somethingWentWrong"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await reviewsApi.remove(id);
      toast.success(t("reviews.deletedToast"));
      setReloadTick((t) => t + 1);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : t("common.somethingWentWrong"),
      );
    }
  };

  const avgRating = summary?.totalCount
    ? summary.averageRating
    : initialAverageRating;
  const totalCount = summary?.totalCount ?? initialReviewCount;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="rounded-xl bg-[#0B3B59] px-3 py-1.5 font-display text-lg font-bold text-white tabular-nums">
            {avgRating.toFixed(1)}
          </span>
          <div>
            <p className="text-sm font-semibold text-[#0F172A]">
              {t("reviews.verifiedScore")}
            </p>
            <p className="text-xs text-[#526074] tabular-nums">
              {t("reviews.basedOn", {
                count: totalCount,
                unit: totalCount === 1 ? t("reviews.reviewOne") : t("reviews.reviewMany"),
              })}
            </p>
          </div>
        </div>

        {eligibleBookingId && !showComposer && (
          <button
            type="button"
            onClick={() => setShowComposer(true)}
            className="rounded-xl bg-[#0B3B59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#082D45] cursor-pointer"
          >
            {t("reviews.writeReview")}
          </button>
        )}
      </div>

      {summary && summary.totalCount > 0 && (
        <div className="grid grid-cols-1 gap-2 rounded-2xl border border-[#E4E8EE] bg-[#F7F8FA] p-4 sm:max-w-md">
          {summary.distribution.map((row) => {
            const pct =
              summary.totalCount > 0
                ? Math.round((row.count / summary.totalCount) * 100)
                : 0;
            return (
              <div
                key={row.rating}
                className="flex items-center gap-2.5 text-xs tabular-nums"
              >
                <span className="w-12 font-medium text-[#0F172A]">
                  {t("reviews.starLabel", { star: row.rating })}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E4E8EE]">
                  <div
                    style={{ width: `${pct}%` }}
                    className="h-full rounded-full bg-[#0E7C7B]"
                  />
                </div>
                <span className="w-8 text-right text-[#526074]">
                  {row.count}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {showComposer && (
        <form
          onSubmit={handleCreate}
          className="space-y-3 rounded-2xl border border-[#E4E8EE] bg-[#F7F8FA] p-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#0F172A]">
              {t("reviews.shareExperience")}
            </h3>
            <button
              type="button"
              onClick={() => setShowComposer(false)}
              className="text-xs font-medium text-[#526074] hover:text-[#0F172A] cursor-pointer"
            >
              {t("common.cancel")}
            </button>
          </div>
          <StarPicker value={rating} onChange={setRating} />
          <input
            type="text"
            required
            maxLength={120}
            placeholder={t("reviews.headlinePlaceholder")}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-[#E4E8EE] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:outline-none"
          />
          <textarea
            required
            rows={3}
            maxLength={2000}
            placeholder={t("reviews.commentPlaceholder")}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="w-full rounded-xl border border-[#E4E8EE] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B3B59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#082D45] disabled:opacity-60 cursor-pointer"
          >
            {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{t("reviews.publishReview")}</span>
          </button>
        </form>
      )}

      {isLoading ? (
        <p className="text-sm text-[#526074]">{t("reviews.loading")}</p>
      ) : summary && summary.reviews.items.length > 0 ? (
        <div className="space-y-3">
          {summary.reviews.items.map((review) =>
            editingReviewId === review.id ? (
              <form
                key={review.id}
                onSubmit={handleUpdate}
                className="space-y-3 rounded-2xl border border-[#0B3B59]/30 bg-[#F7F8FA] p-4"
              >
                <StarPicker value={editRating} onChange={setEditRating} />
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#E4E8EE] bg-white px-3 py-2 text-sm focus:border-[#0B3B59] focus:outline-none"
                />
                <textarea
                  required
                  rows={3}
                  maxLength={2000}
                  value={editComment}
                  onChange={(e) => setEditComment(e.target.value)}
                  className="w-full rounded-xl border border-[#E4E8EE] bg-white px-3 py-2 text-sm focus:border-[#0B3B59] focus:outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-[#0B3B59] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#082D45] cursor-pointer"
                  >
                    {t("common.saveChanges")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingReviewId(null)}
                    className="rounded-xl border border-[#E4E8EE] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#526074] cursor-pointer"
                  >
                    {t("common.cancel")}
                  </button>
                </div>
              </form>
            ) : (
              <article
                key={review.id}
                className="rounded-2xl border border-[#E4E8EE] bg-white p-4 space-y-2"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-0.5 text-amber-400">
                        {Array.from({ length: review.rating }, (_, idx) => (
                          <Star
                            key={idx}
                            className="h-3.5 w-3.5 fill-amber-400"
                          />
                        ))}
                      </span>
                      <span className="text-xs font-semibold text-[#0F172A]">
                        {review.authorDisplayName}
                      </span>
                      <span className="text-[11px] text-[#526074] tabular-nums">
                        {review.createdAtUtc.slice(0, 10)}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-sm font-bold text-[#0F172A]">
                      {review.title}
                    </h3>
                  </div>

                  {review.isOwnReview && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => startEdit(review)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#0B3B59] hover:underline cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>{t("common.edit")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(review.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>{t("common.delete")}</span>
                      </button>
                    </div>
                  )}
                </div>
                <p className="text-sm leading-relaxed text-[#526074]">
                  {review.comment}
                </p>
              </article>
            ),
          )}

          {summary.reviews.totalPages > 1 && (
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={!summary.reviews.hasPreviousPage}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-xl border border-[#E4E8EE] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] disabled:opacity-40 cursor-pointer"
              >
                {t("common.previous")}
              </button>
              <span className="text-xs text-[#526074] tabular-nums">
                {t("common.pageOf", {
                  page: summary.reviews.page,
                  total: summary.reviews.totalPages,
                })}
              </span>
              <button
                type="button"
                disabled={!summary.reviews.hasNextPage}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-xl border border-[#E4E8EE] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] disabled:opacity-40 cursor-pointer"
              >
                {t("common.next")}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#E4E8EE] bg-[#F7F8FA] p-5 text-sm text-[#526074]">
          {t("reviews.empty")}
        </div>
      )}
    </div>
  );
}
