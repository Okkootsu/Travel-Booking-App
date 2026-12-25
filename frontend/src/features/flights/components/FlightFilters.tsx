"use client";

import { Airline, FlightSortBy } from "@/features/flights/types";
import { convertFromUsd, convertToUsd } from "@/features/preferences/currency";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { TranslationKey } from "@/features/preferences/translations";
import { SlidersHorizontal } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

interface FlightFiltersProps {
  airlines: Airline[];
}

const STOP_OPTIONS: { key: TranslationKey; value: string }[] = [
  { key: "flights.any", value: "" },
  { key: "flights.directOnly", value: "0" },
  { key: "flights.upToOneStop", value: "1" },
];

const TIME_WINDOWS: { key: TranslationKey; from: string; to: string }[] = [
  { key: "flights.anyTime", from: "", to: "" },
  { key: "flights.morning", from: "5", to: "11" },
  { key: "flights.afternoon", from: "12", to: "17" },
  { key: "flights.evening", from: "18", to: "23" },
];

export default function FlightFilters({ airlines }: FlightFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramsString = searchParams.toString();
  const { currency, t } = usePreferences();

  const urlSortBy = searchParams.get("sortBy") ?? String(FlightSortBy.PriceAsc);
  const urlMaxStops = searchParams.get("maxStops") ?? "";
  const urlMinPrice = searchParams.get("minPrice") ?? "";
  const urlMaxPrice = searchParams.get("maxPrice") ?? "";
  const urlMaxDuration = searchParams.get("maxDurationMinutes") ?? "";
  const urlCheckedOnly = searchParams.get("checkedBaggageOnly") === "true";
  const urlDepFrom = searchParams.get("departureHourFrom") ?? "";
  const urlDepTo = searchParams.get("departureHourTo") ?? "";
  const urlAirlines = searchParams
    .getAll("airlineCodes")
    .flatMap((c) => c.split(","))
    .map((c) => c.trim().toUpperCase())
    .filter(Boolean);

  const displayMinPrice = urlMinPrice
    ? String(Math.round(convertFromUsd(Number(urlMinPrice), currency)))
    : "";
  const displayMaxPrice = urlMaxPrice
    ? String(Math.round(convertFromUsd(Number(urlMaxPrice), currency)))
    : "";
  const syncKey = `${paramsString}|${currency}`;

  const [prevSyncKey, setPrevSyncKey] = useState(syncKey);
  const [minPrice, setMinPrice] = useState(displayMinPrice);
  const [maxPrice, setMaxPrice] = useState(displayMaxPrice);
  const [maxDuration, setMaxDuration] = useState(urlMaxDuration);

  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    setMinPrice(displayMinPrice);
    setMaxPrice(displayMaxPrice);
    setMaxDuration(urlMaxDuration);
  }

  const updateParams = (mutate: (params: URLSearchParams) => void) => {
    const next = new URLSearchParams(paramsString);
    mutate(next);
    next.set("page", "1");
    router.push(`/flights?${next.toString()}`);
  };

  const toggleAirline = (code: string) => {
    const normalized = code.toUpperCase();
    const exists = urlAirlines.includes(normalized);
    const nextList = exists
      ? urlAirlines.filter((c) => c !== normalized)
      : [...urlAirlines, normalized];

    updateParams((p) => {
      p.delete("airlineCodes");
      nextList.forEach((item) => p.append("airlineCodes", item));
    });
  };

  const resetFilters = () => {
    updateParams((p) => {
      p.delete("airlineCodes");
      p.delete("minPrice");
      p.delete("maxPrice");
      p.delete("maxStops");
      p.delete("departureHourFrom");
      p.delete("departureHourTo");
      p.delete("arrivalHourFrom");
      p.delete("arrivalHourTo");
      p.delete("maxDurationMinutes");
      p.delete("checkedBaggageOnly");
      p.set("sortBy", String(FlightSortBy.PriceAsc));
    });
  };

  const applyRanges = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams((p) => {
      if (minPrice.trim() && Number(minPrice.trim()) >= 0) {
        p.set(
          "minPrice",
          String(convertToUsd(Number(minPrice.trim()), currency)),
        );
      } else {
        p.delete("minPrice");
      }

      if (maxPrice.trim() && Number(maxPrice.trim()) >= 0) {
        p.set(
          "maxPrice",
          String(convertToUsd(Number(maxPrice.trim()), currency)),
        );
      } else {
        p.delete("maxPrice");
      }

      if (maxDuration.trim()) p.set("maxDurationMinutes", maxDuration.trim());
      else p.delete("maxDurationMinutes");
    });
  };

  const hasActiveFilters = Boolean(
    urlMaxStops ||
      urlMinPrice ||
      urlMaxPrice ||
      urlMaxDuration ||
      urlCheckedOnly ||
      urlDepFrom ||
      urlDepTo ||
      urlAirlines.length > 0,
  );

  return (
    <aside className="rounded-2xl border border-[#E4E8EE] bg-white p-5 space-y-5">
      <div className="flex items-center justify-between border-b border-[#E4E8EE] pb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
          <SlidersHorizontal className="h-4 w-4 text-[#0B3B59]" />
          <span>{t("hotels.filtersTitle")}</span>
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-[#0B3B59] hover:underline cursor-pointer"
          >
            {t("common.reset")}
          </button>
        )}
      </div>

      <div className="space-y-2">
        <label
          htmlFor="flight-sort"
          className="block text-xs font-semibold text-[#0F172A]"
        >
          {t("hotels.sortBy")}
        </label>
        <select
          id="flight-sort"
          value={urlSortBy}
          onChange={(e) =>
            updateParams((p) => p.set("sortBy", e.target.value))
          }
          className="w-full rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3 py-2 text-xs font-medium text-[#0F172A] focus:border-[#0B3B59] focus:bg-white focus:outline-none"
        >
          <option value={String(FlightSortBy.PriceAsc)}>{t("flights.sortPriceAsc")}</option>
          <option value={String(FlightSortBy.PriceDesc)}>{t("flights.sortPriceDesc")}</option>
          <option value={String(FlightSortBy.DurationAsc)}>{t("flights.sortDurationAsc")}</option>
          <option value={String(FlightSortBy.DepartureAsc)}>{t("flights.sortDepartureAsc")}</option>
          <option value={String(FlightSortBy.ArrivalAsc)}>{t("flights.sortArrivalAsc")}</option>
        </select>
      </div>

      <div className="space-y-2 border-t border-[#E4E8EE] pt-4">
        <p className="text-xs font-semibold text-[#0F172A]">{t("flights.stops")}</p>
        <div className="flex flex-wrap gap-1.5">
          {STOP_OPTIONS.map((opt) => {
            const active = urlMaxStops === opt.value;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() =>
                  updateParams((p) => {
                    if (opt.value) p.set("maxStops", opt.value);
                    else p.delete("maxStops");
                  })
                }
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0B3B59] text-white"
                    : "border border-[#E4E8EE] bg-[#F7F8FA] text-[#526074] hover:text-[#0F172A]"
                }`}
              >
                {t(opt.key)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2 border-t border-[#E4E8EE] pt-4">
        <p className="text-xs font-semibold text-[#0F172A]">{t("flights.baggage")}</p>
        <label className="flex items-center gap-2 text-xs text-[#0F172A] cursor-pointer">
          <input
            type="checkbox"
            checked={urlCheckedOnly}
            onChange={(e) =>
              updateParams((p) => {
                if (e.target.checked) p.set("checkedBaggageOnly", "true");
                else p.delete("checkedBaggageOnly");
              })
            }
            className="h-4 w-4 rounded accent-[#0B3B59]"
          />
          <span>{t("flights.checkedBagIncluded")}</span>
        </label>
      </div>

      <div className="space-y-2 border-t border-[#E4E8EE] pt-4">
        <p className="text-xs font-semibold text-[#0F172A]">
          {t("flights.outboundDepUtc")}
        </p>
        <div className="flex flex-col gap-1.5">
          {TIME_WINDOWS.map((win) => {
            const active = urlDepFrom === win.from && urlDepTo === win.to;
            return (
              <button
                key={win.key}
                type="button"
                onClick={() =>
                  updateParams((p) => {
                    if (win.from) p.set("departureHourFrom", win.from);
                    else p.delete("departureHourFrom");
                    if (win.to) p.set("departureHourTo", win.to);
                    else p.delete("departureHourTo");
                  })
                }
                className={`rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-[#0B3B59] text-white"
                    : "border border-[#E4E8EE] bg-[#F7F8FA] text-[#526074] hover:text-[#0F172A]"
                }`}
              >
                {t(win.key)}
              </button>
            );
          })}
        </div>
      </div>

      <form
        onSubmit={applyRanges}
        className="space-y-3 border-t border-[#E4E8EE] pt-4"
      >
        <p className="text-xs font-semibold text-[#0F172A]">{t("flights.priceDuration")}</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            placeholder={`${t("hotels.min")} ${currency}`}
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="w-full rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-2.5 py-2 text-xs text-[#0F172A] tabular-nums focus:border-[#0B3B59] focus:bg-white focus:outline-none"
          />
          <input
            type="number"
            min={0}
            placeholder={`${t("hotels.max")} ${currency}`}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-full rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-2.5 py-2 text-xs text-[#0F172A] tabular-nums focus:border-[#0B3B59] focus:bg-white focus:outline-none"
          />
        </div>
        <input
          type="number"
          min={30}
          max={3000}
          placeholder={t("flights.maxLegDuration")}
          value={maxDuration}
          onChange={(e) => setMaxDuration(e.target.value)}
          className="w-full rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-2.5 py-2 text-xs text-[#0F172A] tabular-nums focus:border-[#0B3B59] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          className="w-full rounded-xl bg-[#0B3B59] py-2 text-xs font-semibold text-white transition-colors hover:bg-[#082D45] cursor-pointer"
        >
          {t("common.applyFilters")}
        </button>
      </form>

      {airlines.length > 0 && (
        <div className="space-y-2 border-t border-[#E4E8EE] pt-4">
          <p className="text-xs font-semibold text-[#0F172A]">{t("flights.airlines")}</p>
          <div className="max-h-48 space-y-1.5 overflow-y-auto p-1">
            {airlines.map((airline) => {
              const checked = urlAirlines.includes(
                airline.iataCode.toUpperCase(),
              );
              return (
                <label
                  key={airline.id}
                  className="flex items-center justify-between gap-2 text-xs text-[#0F172A] cursor-pointer"
                >
                  <span className="flex items-center gap-2 truncate">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleAirline(airline.iataCode)}
                      className="h-3.5 w-3.5 rounded accent-[#0B3B59]"
                    />
                    <span className="truncate">{airline.name}</span>
                  </span>
                  <span className="shrink-0 text-[11px] font-semibold text-[#526074] tabular-nums">
                    {airline.iataCode}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
