"use client";

import {
  localizeAmenity,
  resolveAmenityCodeFromInput,
} from "@/features/preferences/catalog";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { Check } from "lucide-react";
import { useMemo } from "react";

const DEFAULT_VISIBLE_COUNT = 3;
const MAX_MATCHED_VISIBLE = 6;

export function HotelCardAmenities({
  amenityCodes,
  selectedAmenityCodes = [],
}: {
  amenityCodes: string[];
  selectedAmenityCodes?: string[];
}) {
  const { locale, t } = usePreferences();

  const { matched, ordered, defaultVisibleCount } = useMemo(() => {
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const code of amenityCodes) {
      const normalized = code.trim().toLowerCase();
      if (!normalized || seen.has(normalized)) continue;
      seen.add(normalized);
      unique.push(normalized);
    }

    const selectedSet = new Set<string>();
    for (const raw of selectedAmenityCodes) {
      const trimmed = raw.trim().toLowerCase();
      if (!trimmed) continue;
      selectedSet.add(trimmed);
      const resolved = resolveAmenityCodeFromInput(trimmed);
      if (resolved) selectedSet.add(resolved);
    }

    const nextMatched: string[] = [];
    const nextOthers: string[] = [];
    for (const code of unique) {
      if (selectedSet.has(code)) {
        nextMatched.push(code);
      } else {
        nextOthers.push(code);
      }
    }

    const count = Math.max(
      DEFAULT_VISIBLE_COUNT,
      Math.min(nextMatched.length, MAX_MATCHED_VISIBLE),
    );

    return {
      matched: new Set(nextMatched),
      ordered: [...nextMatched, ...nextOthers],
      defaultVisibleCount: count,
    };
  }, [amenityCodes, selectedAmenityCodes]);

  if (ordered.length === 0) return null;

  const hiddenCount = Math.max(0, ordered.length - defaultVisibleCount);
  const visibleCodes = ordered.slice(0, defaultVisibleCount);

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {visibleCodes.map((code) => {
        const isMatched = matched.has(code);
        return (
          <span
            key={code}
            className={
              isMatched
                ? "inline-flex items-center gap-1 rounded-md border border-[#0E7C7B]/35 bg-[#0E7C7B]/12 px-2 py-0.5 text-[11px] font-semibold text-[#0B5F5E]"
                : "rounded-md border border-[#E4E8EE] bg-[#F7F8FA] px-2 py-0.5 text-[11px] font-medium text-[#526074]"
            }
          >
            {isMatched && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
            <span>{localizeAmenity(code, locale)}</span>
          </span>
        );
      })}

      {hiddenCount > 0 && (
        <span className="px-1 py-0.5 text-[11px] font-medium text-[#526074]">
          {t("hotels.moreAmenities", { count: hiddenCount })}
        </span>
      )}
    </div>
  );
}
