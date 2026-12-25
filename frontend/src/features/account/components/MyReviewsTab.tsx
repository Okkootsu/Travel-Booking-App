"use client";

import { bookingsApi } from "@/features/bookings/api";
import {
  BookingListItem,
  BookingStatus,
  BookingType,
} from "@/features/bookings/types";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { reviewsApi } from "@/features/reviews/api";
import { MyReview, ReviewStatus } from "@/features/reviews/types";
import { ApiError } from "@/lib/api-client";
import { Loader2, MessageSquare, Pencil, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

export default function MyReviewsTab() {
  const { t } = usePreferences();
  const [reviews, setReviews] = useState<MyReview[]>([]);
  const [eligibleBookings, setEligibleBookings] = useState<BookingListItem[]>(
    [],
  );
  const [isLoading, setIsLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);

  const [composingBookingId, setComposingBookingId] = useState<string | null>(
    null,
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [myReviews, confirmed] = await Promise.all([
          reviewsApi.getMine(),
          bookingsApi.getMyBookings(BookingStatus.Confirmed),
        ]);
        if (cancelled) return;
        const reviewedIds = new Set(myReviews.map((r) => r.bookingId));
        setReviews(myReviews);
        setEligibleBookings(
          confirmed.filter(
            (b) =>
              b.bookingType === BookingType.Hotel && !reviewedIds.has(b.id),
          ),
        );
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
  }, [reloadTick, t]);

  const handleSubmitNew = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!composingBookingId) return;
    setSaving(true);
    try {
      await reviewsApi.create({
        bookingId: composingBookingId,
        rating,
        title: title.trim(),
        comment: comment.trim(),
      });
      toast.success(t("reviews.publishedToast"));
      setComposingBookingId(null);
      setTitle("");
      setComment("");
      setRating(5);
      setReloadTick((tick) => tick + 1);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : t("common.somethingWentWrong"),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setSaving(true);
    try {
      await reviewsApi.update(editingId, {
        rating,
        title: title.trim(),
        comment: comment.trim(),
      });
      toast.success(t("reviews.updatedToast"));
      setEditingId(null);
      setReloadTick((tick) => tick + 1);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : t("common.somethingWentWrong"),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await reviewsApi.remove(id);
      toast.success(t("reviews.deletedToast"));
      setReloadTick((tick) => tick + 1);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : t("common.somethingWentWrong"),
      );
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-2xl bg-[#E4E8EE]/60"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {eligibleBookings.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-[#E4E8EE] bg-[#F7F8FA] p-5">
          <h2 className="font-display text-sm font-bold text-[#0F172A]">
            {t("reviews.confirmedReady")}
          </h2>
          <div className="space-y-2.5">
            {eligibleBookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E8EE] bg-white p-3.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#0F172A]">
                    {b.hotelName ?? t("dash.stay")}
                  </p>
                  <p className="text-[#526074] tabular-nums">
                    {b.bookingReference} • {b.checkIn} — {b.checkOut}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setComposingBookingId(b.id);
                    setRating(5);
                    setTitle("");
                    setComment("");
                  }}
                  className="rounded-xl bg-[#0B3B59] px-3 py-1.5 font-semibold text-white hover:bg-[#082D45] cursor-pointer"
                >
                  {t("reviews.writeReview")}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {(composingBookingId || editingId) && (
        <form
          onSubmit={editingId ? handleSubmitEdit : handleSubmitNew}
          className="space-y-3 rounded-2xl border border-[#0B3B59]/30 bg-white p-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#0F172A]">
              {editingId ? t("reviews.editReview") : t("reviews.writeReview")}
            </h3>
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setComposingBookingId(null);
              }}
              className="text-xs font-medium text-[#526074] cursor-pointer"
            >
              {t("common.cancel")}
            </button>
          </div>

          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="p-0.5 cursor-pointer"
              >
                <Star
                  className={`h-5 w-5 ${
                    star <= rating
                      ? "fill-amber-400 text-amber-400"
                      : "text-[#CBD5E1]"
                  }`}
                />
              </button>
            ))}
          </div>

          <input
            type="text"
            required
            maxLength={120}
            placeholder={t("reviews.headlinePlaceholder")}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2 text-sm focus:border-[#0B3B59] focus:bg-white focus:outline-none"
          />
          <textarea
            required
            rows={3}
            maxLength={2000}
            placeholder={t("reviews.commentPlaceholder")}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="w-full rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2 text-sm focus:border-[#0B3B59] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B3B59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#082D45] disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{editingId ? t("common.saveChanges") : t("reviews.publishReview")}</span>
          </button>
        </form>
      )}

      {reviews.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-[#E4E8EE] bg-[#F7F8FA] p-10 text-center text-sm text-[#526074]">
          <MessageSquare className="h-6 w-6 text-[#0B3B59]/60" />
          <p>{t("reviews.noMyReviews")}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <article
              key={review.id}
              className="overflow-hidden rounded-2xl border border-[#E4E8EE] bg-white"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E8EE] bg-[#F7F8FA] px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  {review.hotelImageUrl && (
                    <Link
                      href={`/hotels/${review.hotelId}`}
                      className="h-10 w-14 shrink-0 overflow-hidden rounded-lg border border-[#E4E8EE] bg-white"
                    >
                      <img
                        src={review.hotelImageUrl}
                        alt={review.hotelName}
                        className="h-full w-full object-cover"
                      />
                    </Link>
                  )}
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#526074]">
                      {t("reviews.reviewedStay")}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <Link
                        href={`/hotels/${review.hotelId}`}
                        className="truncate text-xs font-bold text-[#0B3B59] hover:underline"
                      >
                        {review.hotelName}
                      </Link>
                      <span className="text-[11px] text-[#526074] tabular-nums">
                        {review.bookingReference}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setComposingBookingId(null);
                      setEditingId(review.id);
                      setRating(review.rating);
                      setTitle(review.title);
                      setComment(review.comment);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B3B59] hover:underline cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>{t("common.edit")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(review.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{t("common.delete")}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2.5 bg-white p-5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: review.rating }, (_, i) => (
                      <Star key={i} className="h-4 w-4 fill-amber-400" />
                    ))}
                  </span>
                  <span className="text-xs font-semibold text-[#0F172A] tabular-nums">
                    {review.rating}.0 / 5
                  </span>
                  <span className="text-xs text-[#526074] tabular-nums">
                    {review.createdAtUtc.slice(0, 10)}
                  </span>
                  {review.status === ReviewStatus.Hidden && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                      {t("reviews.hiddenByMod")}
                    </span>
                  )}
                </div>

                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  {review.title}
                </h3>
                <p className="border-l-2 border-[#0E7C7B]/35 pl-3.5 text-sm leading-relaxed text-[#334155]">
                  {review.comment}
                </p>
                {review.moderationNote && (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    {t("reviews.moderatorNote", { note: review.moderationNote })}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
