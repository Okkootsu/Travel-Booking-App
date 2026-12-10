"use client";

import StarRating from "@/components/StarRating";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { HotelSortBy, PropertyType } from "../types";
import {
  normalizeAmenityCode,
  parseAmenityCodes,
  parseNumberList,
} from "../search-params";
import { useEffect, useState } from "react";
import { X } from "lucide-react";

const PROPERTY_TYPE_OPTIONS = Object.keys(PropertyType)
  .filter((key) => !Number.isNaN(Number(key)))
  .map((key) => ({
    value: Number(key) as PropertyType,
    label: PropertyType[Number(key)].replace(/([A-Z])/g, " $1").trim(),
  }));

const SORT_OPTIONS: { value: HotelSortBy; label: string }[] = [
  { value: HotelSortBy.Recommended, label: "Önerilen" },
  { value: HotelSortBy.PriceAsc, label: "En Düşük Fiyat" },
  { value: HotelSortBy.PriceDesc, label: "En Yüksek Fiyat" },
  { value: HotelSortBy.RatingDesc, label: "En Yüksek Puan" },
  { value: HotelSortBy.ReviewsDesc, label: "En Çok Yorum" },
  { value: HotelSortBy.DistanceAsc, label: "Merkeze Yakınlık" },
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

  const urlMinPrice = searchParams.get("minPrice") ?? "";
  const urlMaxPrice = searchParams.get("maxPrice") ?? "";

  const [minPriceInput, setMinPriceInput] = useState(urlMinPrice);
  const [prevUrlMinPrice, setPrevUrlMinPrice] = useState(urlMinPrice);
  if (urlMinPrice !== prevUrlMinPrice) {
    setPrevUrlMinPrice(urlMinPrice);
    setMinPriceInput(urlMinPrice);
  }

  const [maxPriceInput, setMaxPriceInput] = useState(urlMaxPrice);
  const [prevUrlMaxPrice, setPrevUrlMaxPrice] = useState(urlMaxPrice);
  if (urlMaxPrice !== prevUrlMaxPrice) {
    setPrevUrlMaxPrice(urlMaxPrice);
    setMaxPriceInput(urlMaxPrice);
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
    if (trimmedMin === urlMinPrice && trimmedMax === urlMaxPrice) {
      return;
    }

    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());

      if (trimmedMin !== "" && Number(trimmedMin) >= 0) {
        params.set("minPrice", trimmedMin);
      } else {
        params.delete("minPrice");
      }

      if (trimmedMax !== "" && Number(trimmedMax) >= 0) {
        params.set("maxPrice", trimmedMax);
      } else {
        params.delete("maxPrice");
      }

      params.delete("page");
      const query = params.toString();
      router.push(query ? `${pathname}?${query}` : pathname);
    }, 400);

    return () => clearTimeout(timer);
  }, [minPriceInput, maxPriceInput, urlMinPrice, urlMaxPrice, pathname, router, searchParams]);

  const togglePropertyType = (type: PropertyType, checked: boolean) => {
    const next = checked
      ? Array.from(new Set([...selectedPropertyTypes, type]))
      : selectedPropertyTypes.filter((t) => t !== type);

    pushParams((params) => {
      params.delete("propertyTypes");
      next.forEach((item) => params.append("propertyTypes", item.toString()));
    });
  };

  const addAmenityCode = () => {
    const normalized = normalizeAmenityCode(amenityInput);
    if (!normalized) return;

    const next = Array.from(new Set([...selectedAmenityCodes, normalized]));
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
    <div className="rounded border-2 bg-slate-100 border-gray-200 w-75 h-full flex flex-col gap-4 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Filtreler</h2>
        <button
          type="button"
          onClick={clearFilters}
          className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
        >
          Filtreleri Temizle
        </button>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="sortBy" className="text-lg font-bold">
          Sıralama
        </label>
        <select
          id="sortBy"
          className="font-semibold bg-white rounded py-1.5 px-2 text-sm border border-slate-300"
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
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-2">
        <h2 className="text-lg font-bold">Fiyat Aralığı</h2>

        <div className="flex gap-4 text-sm pr-5 justify-end items-center">
          <label htmlFor="minPrice">En düşük fiyat:</label>
          <input
            type="number"
            id="minPrice"
            min={0}
            className="w-25 font-bold bg-white rounded py-1 px-2"
            placeholder="100"
            value={minPriceInput}
            onChange={(e) => setMinPriceInput(e.target.value)}
          />
        </div>

        <div className="flex gap-4 text-sm pr-5 justify-end items-center">
          <label htmlFor="maxPrice">En yüksek fiyat:</label>
          <input
            type="number"
            id="maxPrice"
            min={0}
            className="w-25 font-bold bg-white rounded py-1 px-2"
            placeholder="500"
            value={maxPriceInput}
            onChange={(e) => setMaxPriceInput(e.target.value)}
          />
        </div>
      </div>

      <div>
        <div className="flex gap-2 items-center">
          <h2 className="text-lg font-bold">Yıldız Sayısı:</h2>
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
      </div>

      <div>
        <div className="flex gap-2 flex-col">
          <h2 className="text-lg font-bold">Konaklama Türü</h2>

          {PROPERTY_TYPE_OPTIONS.map((typeOption) => {
            const inputId = `property-type-${typeOption.value}`;
            return (
              <div className="flex gap-2 items-center" key={typeOption.value}>
                <input
                  id={inputId}
                  type="checkbox"
                  value={typeOption.value}
                  checked={selectedPropertyTypes.includes(typeOption.value)}
                  onChange={(e) =>
                    togglePropertyType(typeOption.value, e.target.checked)
                  }
                />
                <label htmlFor={inputId}>{typeOption.label}</label>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <div className="flex gap-2 flex-col">
          <h2 className="text-lg font-bold">Olanaklar</h2>
          <div className="flex gap-4 flex-wrap">
            <div className="flex gap-2 items-center">
              <input
                placeholder="Örn: Free Wifi, Pool"
                className="border border-slate-300 rounded py-1 px-2 w-[80%] bg-white"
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
                className="bg-blue-500 text-white py-1 px-4 rounded hover:bg-blue-600 cursor-pointer"
                onClick={addAmenityCode}
              >
                Ekle
              </button>
            </div>
            <div className="flex gap-2 flex-wrap">
              {selectedAmenityCodes.map((code) => (
                <button
                  key={code}
                  type="button"
                  className="bg-blue-100 text-blue-800 py-1 px-3 rounded-full flex items-center gap-1 text-sm cursor-pointer hover:bg-blue-200"
                  onClick={() => removeAmenityCode(code)}
                >
                  <X className="w-3 h-3 text-red-500" />
                  <span>{code}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div>
        <div className="flex gap-4 items-center">
          <label htmlFor="freeCancellationOnly" className="font-bold text-lg">
            Ücretsiz İptal:
          </label>
          <select
            id="freeCancellationOnly"
            className="w-25 font-bold bg-white rounded py-1 px-2"
            value={freeCancellationOnly ? "true" : "false"}
            onChange={(e) =>
              pushParams((params) => {
                if (e.target.value === "true") {
                  params.set("freeCancellationOnly", "true");
                } else {
                  params.delete("freeCancellationOnly");
                }
              })
            }
          >
            <option value="false">Hepsi</option>
            <option value="true">Var</option>
          </select>
        </div>
      </div>
    </div>
  );
}
