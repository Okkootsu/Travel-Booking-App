"use client";

import StarRating from "@/components/StarRating";
import {
  localizeAmenity,
  resolveAmenityCodeFromInput,
} from "@/features/preferences/catalog";
import { convertFromUsd, convertToUsd } from "@/features/preferences/currency";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  normalizeAmenityCode,
  parseAmenityCodes,
  parseNumberList,
} from "../search-params";
import { HotelSortBy, PropertyType } from "../types";
import { TranslationKey } from "@/features/preferences/translations";

const PROPERTY_TYPE_OPTIONS: { value: PropertyType; key: TranslationKey }[] = [
  { value: PropertyType.Hotel, key: "hotels.typeHotel" },
  { value: PropertyType.Resort, key: "hotels.typeResort" },
  { value: PropertyType.Apartment, key: "hotels.typeApartment" },
  { value: PropertyType.Villa, key: "hotels.typeVilla" },
  { value: PropertyType.BoutiqueHotel, key: "hotels.typeBoutiqueHotel" },
  { value: PropertyType.Hostel, key: "hotels.typeHostel" },
];

const SORT_OPTIONS: { value: HotelSortBy; key: TranslationKey }[] = [
  { value: HotelSortBy.Recommended, key: "hotels.sortRecommended" },
  { value: HotelSortBy.PriceAsc, key: "hotels.sortPriceAsc" },
  { value: HotelSortBy.PriceDesc, key: "hotels.sortPriceDesc" },
  { value: HotelSortBy.RatingDesc, key: "hotels.sortRatingDesc" },
  { value: HotelSortBy.ReviewsDesc, key: "hotels.sortReviewsDesc" },
  { value: HotelSortBy.DistanceAsc, key: "hotels.sortDistanceAsc" },
];

const QUICK_AMENITIES: { code: string; labelEn: string; labelTr: string }[] = [
  { code: "free-wifi", labelEn: "Free Wi-Fi", labelTr: "Ücretsiz Wi-Fi" },
  { code: "swimming-pool", labelEn: "Pool", labelTr: "Havuz" },
  { code: "spa-wellness", labelEn: "Spa", labelTr: "Spa" },
  { code: "restaurant", labelEn: "Restaurant", labelTr: "Restoran" },
  { code: "free-parking", labelEn: "Free parking", labelTr: "Ücretsiz otopark" },
  { code: "beachfront", labelEn: "Beachfront", labelTr: "Denize sıfır" },
];

const FILTER_PARAM_KEYS = [
  "minPrice",
  "maxPrice",
  "starRatings",
  "propertyTypes",
  "amenityCodes",
  "freeCancellationOnly",
  "sortBy",
  "page",
];

export default function HotelFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { locale, currency, t } = usePreferences();

  const urlMinPrice = searchParams.get("minPrice") ?? "";
  const urlMaxPrice = searchParams.get("maxPrice") ?? "";

  const displayMinFromUrl = urlMinPrice
    ? String(Math.round(convertFromUsd(Number(urlMinPrice), currency)))
    : "";
  const displayMaxFromUrl = urlMaxPrice
    ? String(Math.round(convertFromUsd(Number(urlMaxPrice), currency)))
    : "";

  const minSyncKey = `${urlMinPrice}|${currency}`;
  const [minPriceInput, setMinPriceInput] = useState(displayMinFromUrl);
  const [prevMinSyncKey, setPrevMinSyncKey] = useState(minSyncKey);
  if (minSyncKey !== prevMinSyncKey) {
    setPrevMinSyncKey(minSyncKey);
    setMinPriceInput(displayMinFromUrl);
  }

  const maxSyncKey = `${urlMaxPrice}|${currency}`;
  const [maxPriceInput, setMaxPriceInput] = useState(displayMaxFromUrl);
  const [prevMaxSyncKey, setPrevMaxSyncKey] = useState(maxSyncKey);
  if (maxSyncKey !== prevMaxSyncKey) {
    setPrevMaxSyncKey(maxSyncKey);
    setMaxPriceInput(displayMaxFromUrl);
  }

  const [amenityInput, setAmenityInput] = useState("");

  const selectedStarRating =
    parseNumberList(searchParams.getAll("starRatings")).find(
      (r) => r >= 1 && r <= 5,
    ) ?? 0;

  const selectedPropertyTypes = parseNumberList(
    searchParams.getAll("propertyTypes"),
  ).filter((t): t is PropertyType => t in PropertyType);

  const selectedAmenityCodes = parseAmenityCodes(
    searchParams.getAll("amenityCodes"),
  );

  const freeCancellationOnly =
    searchParams.get("freeCancellationOnly") === "true";

  const rawSortBy = searchParams.get("sortBy");
  const parsedSortBy =
    rawSortBy !== null && rawSortBy !== "" ? Number(rawSortBy) : NaN;
  const sortBy =
    Number.isInteger(parsedSortBy) && parsedSortBy in HotelSortBy
      ? (parsedSortBy as HotelSortBy)
      : HotelSortBy.Recommended;

  const pushParams = (mutate: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams.toString());
    mutate(params);
    params.delete("page");
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  useEffect(() => {
    const trimmedMin = minPriceInput.trim();
    const trimmedMax = maxPriceInput.trim();
    if (trimmedMin === displayMinFromUrl && trimmedMax === displayMaxFromUrl) {
      return;
    }

    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());

      if (trimmedMin !== "" && Number(trimmedMin) >= 0) {
        params.set(
          "minPrice",
          String(convertToUsd(Number(trimmedMin), currency)),
        );
      } else {
        params.delete("minPrice");
      }

      if (trimmedMax !== "" && Number(trimmedMax) >= 0) {
        params.set(
          "maxPrice",
          String(convertToUsd(Number(trimmedMax), currency)),
        );
      } else {
        params.delete("maxPrice");
      }

      params.delete("page");
      const query = params.toString();
      router.push(query ? `${pathname}?${query}` : pathname);
    }, 400);

    return () => clearTimeout(timer);
  }, [
    minPriceInput,
    maxPriceInput,
    displayMinFromUrl,
    displayMaxFromUrl,
    currency,
    pathname,
    router,
    searchParams,
  ]);

  const togglePropertyType = (type: PropertyType, checked: boolean) => {
    const next = checked
      ? Array.from(new Set([...selectedPropertyTypes, type]))
      : selectedPropertyTypes.filter((t) => t !== type);

    pushParams((params) => {
      params.delete("propertyTypes");
      next.forEach((item) => params.append("propertyTypes", item.toString()));
    });
  };

  const toggleAmenityCode = (code: string) => {
    const normalized = normalizeAmenityCode(code);
    if (!normalized) return;

    const exists = selectedAmenityCodes.includes(normalized);
    const next = exists
      ? selectedAmenityCodes.filter((c) => c !== normalized)
      : [...selectedAmenityCodes, normalized];

    pushParams((params) => {
      params.delete("amenityCodes");
      next.forEach((c) => params.append("amenityCodes", c));
    });
  };

  const addAmenityCode = () => {
    const resolved = resolveAmenityCodeFromInput(amenityInput);
    if (!resolved) return;

    const next = Array.from(new Set([...selectedAmenityCodes, resolved]));
    setAmenityInput("");

    pushParams((params) => {
      params.delete("amenityCodes");
      next.forEach((code) => params.append("amenityCodes", code));
    });
  };

  const removeAmenityCode = (codeToRemove: string) => {
    const next = selectedAmenityCodes.filter((c) => c !== codeToRemove);

    pushParams((params) => {
      params.delete("amenityCodes");
      next.forEach((code) => params.append("amenityCodes", code));
    });
  };

  const clearFilters = () => {
    const params = new URLSearchParams(searchParams.toString());
    FILTER_PARAM_KEYS.forEach((key) => params.delete(key));
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  return (
    <aside className="rounded-2xl border border-[#E4E8EE] bg-white p-5 flex flex-col gap-5">
      <div className="flex items-center justify-between border-b border-[#E4E8EE] pb-3.5">
        <div className="flex items-center gap-2 text-[#0F172A]">
          <SlidersHorizontal className="h-4 w-4 text-[#0B3B59]" />
          <h2 className="font-display text-base font-bold">{t("hotels.filtersTitle")}</h2>
        </div>
        <button
          type="button"
          onClick={clearFilters}
          className="text-xs font-semibold text-[#0B3B59] hover:underline cursor-pointer"
        >
          {t("common.resetAll")}
        </button>
      </div>

      <div className="flex flex-col gap-2">
        <label
          htmlFor="sortBy"
          className="font-display text-sm font-bold text-[#0F172A]"
        >
          {t("hotels.sortBy")}
        </label>
        <select
          id="sortBy"
          className="w-full rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3 py-2 text-sm font-medium text-[#0F172A] focus:border-[#0B3B59] focus:outline-none"
          value={sortBy}
          onChange={(e) => {
            const nextSort = Number(e.target.value) as HotelSortBy;
            pushParams((params) => {
              if (nextSort === HotelSortBy.Recommended) {
                params.delete("sortBy");
              } else {
                params.set("sortBy", nextSort.toString());
              }
            });
          }}
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {t(opt.key)}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-[#E4E8EE] pt-4">
        <h3 className="font-display text-sm font-bold text-[#0F172A]">
          {t("hotels.nightlyBudget", { currency })}
        </h3>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label
              htmlFor="minPrice"
              className="mb-1 block text-xs text-[#526074]"
            >
              {t("hotels.min")}
            </label>
            <input
              type="number"
              id="minPrice"
              min={0}
              className="w-full rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3 py-1.5 text-sm font-medium text-[#0F172A] tabular-nums focus:border-[#0B3B59] focus:bg-white focus:outline-none"
              placeholder={String(Math.round(convertFromUsd(50, currency)))}
              value={minPriceInput}
              onChange={(e) => setMinPriceInput(e.target.value)}
            />
          </div>

          <div>
            <label
              htmlFor="maxPrice"
              className="mb-1 block text-xs text-[#526074]"
            >
              {t("hotels.max")}
            </label>
            <input
              type="number"
              id="maxPrice"
              min={0}
              className="w-full rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3 py-1.5 text-sm font-medium text-[#0F172A] tabular-nums focus:border-[#0B3B59] focus:bg-white focus:outline-none"
              placeholder={String(Math.round(convertFromUsd(500, currency)))}
              value={maxPriceInput}
              onChange={(e) => setMaxPriceInput(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 border-t border-[#E4E8EE] pt-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-[#0F172A]">
            {t("hotels.starRating")}
          </h3>
          {selectedStarRating > 0 && (
            <span className="text-xs font-medium text-[#526074]">
              {t("reviews.starLabel", { star: selectedStarRating })}
            </span>
          )}
        </div>
        <StarRating
          value={selectedStarRating}
          onRate={(rating) =>
            pushParams((params) => {
              params.delete("starRatings");
              if (rating > 0) {
                params.set("starRatings", rating.toString());
              }
            })
          }
        />
      </div>

      <div className="flex flex-col gap-2.5 border-t border-[#E4E8EE] pt-4">
        <h3 className="font-display text-sm font-bold text-[#0F172A]">
          {t("hotels.propertyType")}
        </h3>

        <div className="flex flex-col gap-2">
          {PROPERTY_TYPE_OPTIONS.map((typeOption) => {
            const inputId = `property-type-${typeOption.value}`;
            return (
              <label
                htmlFor={inputId}
                key={typeOption.value}
                className="flex items-center gap-2.5 text-sm text-[#0F172A] cursor-pointer"
              >
                <input
                  id={inputId}
                  type="checkbox"
                  value={typeOption.value}
                  checked={selectedPropertyTypes.includes(typeOption.value)}
                  onChange={(e) =>
                    togglePropertyType(typeOption.value, e.target.checked)
                  }
                  className="h-4 w-4 rounded border-[#E4E8EE] accent-[#0B3B59] cursor-pointer"
                />
                <span>{t(typeOption.key)}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t border-[#E4E8EE] pt-4">
        <h3 className="font-display text-sm font-bold text-[#0F172A]">
          {t("hotels.amenities")}
        </h3>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_AMENITIES.map((item) => {
            const active = selectedAmenityCodes.includes(item.code);
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => toggleAmenityCode(item.code)}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "border-[#0B3B59] bg-[#0B3B59] text-white"
                    : "border-[#E4E8EE] bg-[#F7F8FA] text-[#526074] hover:text-[#0F172A]"
                }`}
              >
                {locale === "tr" ? item.labelTr : item.labelEn}
              </button>
            );
          })}
        </div>

        <div className="flex gap-2">
          <input
            placeholder={t("hotels.amenityPlaceholder")}
            className="min-w-0 flex-1 rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3 py-1.5 text-xs text-[#0F172A] placeholder:text-[#526074]/70 focus:border-[#0B3B59] focus:bg-white focus:outline-none"
            value={amenityInput}
            onChange={(e) => setAmenityInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addAmenityCode();
              }
            }}
          />
          <button
            type="button"
            className="rounded-xl border border-[#E4E8EE] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B3B59] hover:bg-[#F7F8FA] cursor-pointer"
            onClick={addAmenityCode}
          >
            {t("common.add")}
          </button>
        </div>

        {selectedAmenityCodes.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {selectedAmenityCodes.map((code) => (
              <button
                key={code}
                type="button"
                className="inline-flex items-center gap-1 rounded-full border border-[#0E7C7B]/30 bg-[#0E7C7B]/10 px-2.5 py-1 text-xs font-medium text-[#0E7C7B] hover:bg-[#0E7C7B]/15 cursor-pointer"
                onClick={() => removeAmenityCode(code)}
              >
                <span>{localizeAmenity(code, locale)}</span>
                <X className="h-3 w-3" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-[#E4E8EE] pt-4">
        <label
          htmlFor="freeCancellationOnly"
          className="flex items-center justify-between gap-3 cursor-pointer"
        >
          <div>
            <span className="block font-display text-sm font-bold text-[#0F172A]">
              {t("hotels.freeCancellationOnly")}
            </span>
            <span className="text-xs text-[#526074]">
              {t("hotels.showRefundable")}
            </span>
          </div>
          <input
            id="freeCancellationOnly"
            type="checkbox"
            checked={freeCancellationOnly}
            onChange={(e) =>
              pushParams((params) => {
                if (e.target.checked) {
                  params.set("freeCancellationOnly", "true");
                } else {
                  params.delete("freeCancellationOnly");
                }
              })
            }
            className="h-4 w-4 rounded border-[#E4E8EE] accent-[#0E7C7B] cursor-pointer"
          />
        </label>
      </div>
    </aside>
  );
}
