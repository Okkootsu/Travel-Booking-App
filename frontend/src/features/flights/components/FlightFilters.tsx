"use client";

import { Airline, FlightSortBy } from "@/features/flights/types";
import { SlidersHorizontal } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

interface FlightFiltersProps {
  airlines: Airline[];
}

const STOP_OPTIONS: { label: string; value: string }[] = [
  { label: "Any", value: "" },
  { label: "Direct only", value: "0" },
  { label: "Up to 1 stop", value: "1" },
];

const TIME_WINDOWS: { label: string; from: string; to: string }[] = [
  { label: "Any time", from: "", to: "" },
  { label: "Morning (05–11)", from: "5", to: "11" },
  { label: "Afternoon (12–17)", from: "12", to: "17" },
  { label: "Evening (18–23)", from: "18", to: "23" },
];

export default function FlightFilters({ airlines }: FlightFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramsString = searchParams.toString();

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

  const [prevParams, setPrevParams] = useState(paramsString);
  const [minPrice, setMinPrice] = useState(urlMinPrice);
  const [maxPrice, setMaxPrice] = useState(urlMaxPrice);
  const [maxDuration, setMaxDuration] = useState(urlMaxDuration);

  if (paramsString !== prevParams) {
    setPrevParams(paramsString);
    setMinPrice(urlMinPrice);
    setMaxPrice(urlMaxPrice);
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
      if (minPrice.trim()) p.set("minPrice", minPrice.trim());
      else p.delete("minPrice");

      if (maxPrice.trim()) p.set("maxPrice", maxPrice.trim());
      else p.delete("maxPrice");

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
          <span>Filters</span>
        </div>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-[#0B3B59] hover:underline cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>

      <div className="space-y-2">
        <label
          htmlFor="flight-sort"
          className="block text-xs font-semibold text-[#0F172A]"
        >
          Sort by
        </label>
        <select
          id="flight-sort"
          value={urlSortBy}
          onChange={(e) =>
            updateParams((p) => p.set("sortBy", e.target.value))
          }
          className="w-full rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3 py-2 text-xs font-medium text-[#0F172A] focus:border-[#0B3B59] focus:bg-white focus:outline-none"
        >
          <option value={String(FlightSortBy.PriceAsc)}>Lowest price</option>
          <option value={String(FlightSortBy.PriceDesc)}>Highest price</option>
          <option value={String(FlightSortBy.DurationAsc)}>Shortest duration</option>
          <option value={String(FlightSortBy.DepartureAsc)}>Earliest departure</option>
          <option value={String(FlightSortBy.ArrivalAsc)}>Earliest arrival</option>
        </select>
      </div>

      <div className="space-y-2 border-t border-[#E4E8EE] pt-4">
        <p className="text-xs font-semibold text-[#0F172A]">Stops</p>
        <div className="flex flex-wrap gap-1.5">
          {STOP_OPTIONS.map((opt) => {
            const active = urlMaxStops === opt.value;
            return (
              <button
                key={opt.label}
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
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2 border-t border-[#E4E8EE] pt-4">
        <p className="text-xs font-semibold text-[#0F172A]">Baggage</p>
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
          <span>Checked baggage included</span>
        </label>
      </div>

      <div className="space-y-2 border-t border-[#E4E8EE] pt-4">
        <p className="text-xs font-semibold text-[#0F172A]">
          Outbound departure (UTC)
        </p>
        <div className="flex flex-col gap-1.5">
          {TIME_WINDOWS.map((win) => {
            const active = urlDepFrom === win.from && urlDepTo === win.to;
            return (
              <button
                key={win.label}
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
                {win.label}
              </button>
            );
          })}
        </div>
      </div>

      <form
        onSubmit={applyRanges}
        className="space-y-3 border-t border-[#E4E8EE] pt-4"
      >
        <p className="text-xs font-semibold text-[#0F172A]">Price & duration</p>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            placeholder="Min USD"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            className="w-full rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-2.5 py-2 text-xs text-[#0F172A] tabular-nums focus:border-[#0B3B59] focus:bg-white focus:outline-none"
          />
          <input
            type="number"
            min={0}
            placeholder="Max USD"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-full rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-2.5 py-2 text-xs text-[#0F172A] tabular-nums focus:border-[#0B3B59] focus:bg-white focus:outline-none"
          />
        </div>
        <input
          type="number"
          min={30}
          max={3000}
          placeholder="Max leg duration (minutes)"
          value={maxDuration}
          onChange={(e) => setMaxDuration(e.target.value)}
          className="w-full rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-2.5 py-2 text-xs text-[#0F172A] tabular-nums focus:border-[#0B3B59] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          className="w-full rounded-xl bg-[#0B3B59] py-2 text-xs font-semibold text-white transition-colors hover:bg-[#082D45] cursor-pointer"
        >
          Apply filters
        </button>
      </form>

      {airlines.length > 0 && (
        <div className="space-y-2 border-t border-[#E4E8EE] pt-4">
          <p className="text-xs font-semibold text-[#0F172A]">Airlines</p>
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
