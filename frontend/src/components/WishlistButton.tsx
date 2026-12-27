"use client";

import { wishlistApi } from "@/features/account/api";
import { WishlistItemType } from "@/features/account/types";
import { useAuth } from "@/features/auth/AuthContext";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ApiError } from "@/lib/api-client";
import { Heart } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

interface WishlistButtonProps {
  itemType: WishlistItemType;
  targetId: string;
  variant?: "icon" | "pill";
  className?: string;
}

const wishlistCache = new Map<string, Set<string>>();
let wishlistPromise: Promise<Set<string>> | null = null;

function getCacheKey(userId: string) {
  return userId;
}

function getTargetKey(itemType: WishlistItemType, targetId: string) {
  return `${itemType}:${targetId.toLowerCase()}`;
}

async function ensureWishlistLoaded(userId: string): Promise<Set<string>> {
  const key = getCacheKey(userId);
  const cached = wishlistCache.get(key);
  if (cached) return cached;

  if (!wishlistPromise) {
    wishlistPromise = wishlistApi
      .getMine()
      .then((items) => {
        const set = new Set(
          items.map((i) => getTargetKey(i.itemType, i.targetId)),
        );
        wishlistCache.set(key, set);
        return set;
      })
      .finally(() => {
        wishlistPromise = null;
      });
  }

  return wishlistPromise;
}

export function WishlistButton({
  itemType,
  targetId,
  variant = "icon",
  className = "",
}: WishlistButtonProps) {
  const { user, isAuthenticated } = useAuth();
  const { t } = usePreferences();
  const router = useRouter();
  const pathname = usePathname();
  const targetKey = getTargetKey(itemType, targetId);

  const [savedFlag, setSavedFlag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [justPopped, setJustPopped] = useState(false);
  const saved = isAuthenticated && user ? savedFlag : false;

  useEffect(() => {
    if (!isAuthenticated || !user) {
      return;
    }

    let cancelled = false;
    ensureWishlistLoaded(user.id)
      .then((set) => {
        if (!cancelled) setSavedFlag(set.has(targetKey));
      })
      .catch(() => {
        // Ignore silent preload failure
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user, targetKey]);

  const handleToggle = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isAuthenticated || !user) {
      toast(t("hotels.wishlistLogin"));
      router.push(`/login?redirect=${encodeURIComponent(pathname || "/")}`);
      return;
    }

    if (busy) return;
    setBusy(true);

    try {
      const set = await ensureWishlistLoaded(user.id);
      if (saved) {
        await wishlistApi.removeByTarget(itemType, targetId);
        set.delete(targetKey);
        setSavedFlag(false);
        toast.success(t("hotels.wishlistRemoved"));
      } else {
        await wishlistApi.add({ itemType, targetId });
        set.add(targetKey);
        setSavedFlag(true);
        setJustPopped(true);
        window.setTimeout(() => setJustPopped(false), 340);
        toast.success(t("hotels.wishlistAdded"));
      }
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : t("hotels.wishlistError"),
      );
    } finally {
      setBusy(false);
    }
  };

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={handleToggle}
        disabled={busy}
        aria-pressed={saved}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors active:scale-[0.97] cursor-pointer disabled:opacity-60 ${
          saved
            ? "border-rose-200 bg-rose-50 text-rose-600"
            : "border-[#E4E8EE] bg-white text-[#0F172A] hover:bg-[#F7F8FA]"
        } ${className}`}
      >
        <Heart
          className={`h-3.5 w-3.5 ${
            saved ? "fill-rose-500 text-rose-500" : ""
          } ${justPopped ? "voyago-heart-pop" : ""}`}
        />
        <span>{saved ? t("hotels.saved") : t("hotels.save")}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={busy}
      aria-label={saved ? t("hotels.wishlistRemoved") : t("hotels.save")}
      aria-pressed={saved}
      className={`flex h-8 w-8 items-center justify-center rounded-full bg-white/95 shadow-sm transition-colors hover:bg-white active:scale-90 cursor-pointer disabled:opacity-60 ${className}`}
    >
      <Heart
        className={`h-4 w-4 ${
          saved ? "fill-rose-500 text-rose-500" : "text-[#526074]"
        } ${justPopped ? "voyago-heart-pop" : ""}`}
      />
    </button>
  );
}
