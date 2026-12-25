"use client";

import { wishlistApi } from "@/features/account/api";
import { WishlistItem, WishlistItemType } from "@/features/account/types";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ApiError } from "@/lib/api-client";
import { Heart, MapPin, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

export default function WishlistTab() {
  const { t } = usePreferences();
  const [filter, setFilter] = useState<WishlistItemType | null>(null);
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await wishlistApi.getMine(filter);
        if (!cancelled) setItems(data);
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
  }, [filter, t]);

  const handleRemove = async (id: string) => {
    setRemovingId(id);
    try {
      await wishlistApi.remove(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      toast.success(t("wish.removedToast"));
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : t("common.somethingWentWrong"),
      );
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { label: t("wish.allSaved"), value: null },
          { label: t("wish.stays"), value: WishlistItemType.Hotel },
          { label: t("wish.destinations"), value: WishlistItemType.Destination },
        ].map((tab) => (
          <button
            key={tab.label}
            type="button"
            onClick={() => {
              setIsLoading(true);
              setFilter(tab.value);
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              filter === tab.value
                ? "bg-[#0B3B59] text-white"
                : "border border-[#E4E8EE] bg-[#F7F8FA] text-[#526074] hover:text-[#0F172A]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-2xl bg-[#E4E8EE]/60"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-[#E4E8EE] bg-[#F7F8FA] p-10 text-center text-sm text-[#526074]">
          <Heart className="h-6 w-6 text-[#0B3B59]/60" />
          <p>{t("wish.empty")}</p>
          <Link
            href="/hotels"
            className="rounded-xl bg-[#0B3B59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#082D45]"
          >
            {t("footer.exploreStays")}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const href =
              item.itemType === WishlistItemType.Hotel
                ? `/hotels/${item.targetId}`
                : `/hotels?destination=${encodeURIComponent(item.slug ?? item.title)}`;

            return (
              <div
                key={item.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#E4E8EE] bg-white"
              >
                <Link href={href} className="block aspect-[16/10] bg-[#F7F8FA]">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-[#526074]">
                      {t("hotels.noImage")}
                    </div>
                  )}
                </Link>

                <div className="flex flex-1 flex-col gap-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[11px] font-semibold text-[#0E7C7B]">
                        {item.itemType === WishlistItemType.Hotel
                          ? t("wish.savedStay")
                          : t("wish.savedDest")}
                      </span>
                      <Link
                        href={href}
                        className="block truncate font-display text-sm font-bold text-[#0F172A] hover:text-[#0B3B59]"
                      >
                        {item.title}
                      </Link>
                      {item.subtitle && (
                        <p className="flex items-center gap-1 truncate text-xs text-[#526074]">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span>{item.subtitle}</span>
                        </p>
                      )}
                    </div>
                    {item.averageRating != null && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0B3B59] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                        <Star className="h-3 w-3 fill-current" />
                        {item.averageRating.toFixed(1)}
                      </span>
                    )}
                  </div>

                  {item.note && (
                    <p className="rounded-lg bg-[#F7F8FA] px-2.5 py-1.5 text-xs text-[#526074]">
                      {item.note}
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-between border-t border-[#E4E8EE] pt-2.5">
                    <Link
                      href={href}
                      className="text-xs font-semibold text-[#0B3B59] hover:underline"
                    >
                      {t("common.viewDetails")}
                    </Link>
                    <button
                      type="button"
                      disabled={removingId === item.id}
                      onClick={() => handleRemove(item.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{t("common.remove")}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
