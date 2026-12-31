"use client";

import { Skeleton } from "@/components/Skeleton";
import { flightsApi } from "@/features/flights/api";
import {
  FlightLocationOption,
  FlightLocationType,
} from "@/features/flights/types";
import {
  localizeAirportName,
  localizeCity,
  localizeCountry,
  localizeFlightSublabel,
} from "@/features/preferences/catalog";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { Building2, Plane, X } from "lucide-react";
import { ReactNode, useEffect, useId, useRef, useState } from "react";

export interface SelectedFlightLocation {
  locationType: FlightLocationType;
  code: string;
  label: string;
}

interface FlightLocationAutocompleteProps {
  id?: string;
  label: string;
  placeholder?: string;
  icon: "origin" | "destination";
  value: SelectedFlightLocation | null;
  onChange: (value: SelectedFlightLocation | null) => void;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect?: (selected: SelectedFlightLocation) => void;
}

interface LookupResult {
  key: string;
  items: FlightLocationOption[];
  failed: boolean;
}

function renderHighlight(text: string, query: string): ReactNode {
  const trimmed = query.trim();
  if (!trimmed) return text;
  const idx = text.toLowerCase().indexOf(trimmed.toLowerCase());
  if (idx === -1) return text;
  const end = idx + trimmed.length;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-[#0E7C7B]/15 px-0.5 font-semibold text-[#0B3B59]">
        {text.slice(idx, end)}
      </mark>
      {text.slice(end)}
    </>
  );
}

export function FlightLocationAutocomplete({
  id,
  label,
  placeholder = "City or airport",
  icon,
  value,
  onChange,
  isOpen,
  onOpenChange,
  onSelect,
}: FlightLocationAutocompleteProps) {
  const { locale, t } = usePreferences();
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const listboxId = `${inputId}-listbox`;

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [queryText, setQueryText] = useState(value?.label ?? "");
  const [prevValueKey, setPrevValueKey] = useState(
    value ? `${value.locationType}:${value.code}:${value.label}` : "",
  );

  const currentValueKey = value
    ? `${value.locationType}:${value.code}:${value.label}`
    : "";
  if (currentValueKey !== prevValueKey) {
    setPrevValueKey(currentValueKey);
    setQueryText(value?.label ?? "");
  }

  const [defaultResult, setDefaultResult] = useState<LookupResult | null>(null);
  const [searchResult, setSearchResult] = useState<LookupResult | null>(null);
  const [highlightIndex, setHighlightIndex] = useState(-1);

  const trimmed = queryText.trim();
  const queryKey = trimmed.toLowerCase();
  const activeResult = queryKey === "" ? defaultResult : searchResult;
  const isLoading = isOpen && activeResult?.key !== queryKey;
  const options =
    activeResult && activeResult.key === queryKey ? activeResult.items : [];

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        onOpenChange(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [isOpen, onOpenChange]);

  useEffect(() => {
    if (!isOpen) return;
    if (queryKey === "" && defaultResult !== null && !defaultResult.failed) {
      return;
    }

    const controller = new AbortController();

    const run = async () => {
      try {
        const items = await flightsApi.searchLocations(
          queryKey === "" ? undefined : trimmed,
          12,
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        const next: LookupResult = { key: queryKey, items, failed: false };
        if (queryKey === "") setDefaultResult(next);
        else setSearchResult(next);
      } catch {
        if (controller.signal.aborted) return;
        const next: LookupResult = { key: queryKey, items: [], failed: true };
        if (queryKey === "") setDefaultResult(next);
        else setSearchResult(next);
      }
    };

    if (queryKey === "") {
      void run();
      return () => controller.abort();
    }

    const timer = window.setTimeout(() => {
      void run();
    }, 180);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, queryKey, trimmed, defaultResult]);

  const openDropdown = () => {
    if (queryKey === "" && defaultResult?.failed) {
      setDefaultResult(null);
    }
    if (!isOpen) onOpenChange(true);
  };

  const selectOption = (opt: FlightLocationOption) => {
    const cityLabel = localizeCity(opt.cityName, locale);
    const selected: SelectedFlightLocation = {
      locationType: opt.locationType,
      code: opt.code.toUpperCase(),
      label:
        opt.locationType === FlightLocationType.City
          ? `${cityLabel} (${opt.code})`
          : `${cityLabel} — ${opt.code}`,
    };
    setQueryText(selected.label);
    setPrevValueKey(
      `${selected.locationType}:${selected.code}:${selected.label}`,
    );
    setHighlightIndex(-1);
    onChange(selected);
    onOpenChange(false);
    onSelect?.(selected);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      if (isOpen) {
        event.preventDefault();
        onOpenChange(false);
      }
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!isOpen) {
        openDropdown();
        return;
      }
      if (options.length === 0) return;
      setHighlightIndex((prev) => (prev < options.length - 1 ? prev + 1 : 0));
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen || options.length === 0) return;
      setHighlightIndex((prev) => (prev > 0 ? prev - 1 : options.length - 1));
      return;
    }

    if (event.key === "Enter" && isOpen && highlightIndex >= 0) {
      event.preventDefault();
      const selected = options[highlightIndex];
      if (selected) selectOption(selected);
    }
  };

  const cities = options.filter(
    (o) => o.locationType === FlightLocationType.City,
  );
  const airports = options.filter(
    (o) => o.locationType === FlightLocationType.Airport,
  );

  return (
    <div
      ref={containerRef}
      onBlur={(e) => {
        if (!containerRef.current?.contains(e.relatedTarget as Node | null)) {
          onOpenChange(false);
          if (value && queryText !== value.label) {
            setQueryText(value.label);
          }
        }
      }}
      className="relative flex w-full items-center"
    >
      <div
        onClick={() => {
          inputRef.current?.focus();
          openDropdown();
        }}
        className="flex w-full cursor-text items-center gap-3 rounded-xl px-3.5 py-2.5 transition-colors hover:bg-[#F7F8FA]"
      >
        <Plane
          className={`h-4 w-4 shrink-0 text-[#0B3B59] ${
            icon === "destination" ? "rotate-90" : ""
          }`}
        />
        <div className="min-w-0 flex-1 text-left">
          <label
            htmlFor={inputId}
            className="block cursor-text text-[11px] font-semibold text-[#526074]"
          >
            {label}
          </label>
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            autoComplete="off"
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={listboxId}
            aria-autocomplete="list"
            placeholder={placeholder}
            value={queryText}
            onFocus={openDropdown}
            onChange={(e) => {
              const next = e.target.value;
              setQueryText(next);
              setHighlightIndex(-1);
              if (value) {
                onChange(null);
                setPrevValueKey("");
              }
              if (!isOpen) onOpenChange(true);
            }}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-sm font-medium text-[#0F172A] placeholder:text-[#526074]/70 focus:outline-none"
          />
        </div>

        {(queryText.length > 0 || value) && (
          <button
            type="button"
            aria-label={`Clear ${label.toLowerCase()}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              setQueryText("");
              setPrevValueKey("");
              setHighlightIndex(-1);
              onChange(null);
              if (defaultResult?.failed) setDefaultResult(null);
              onOpenChange(true);
              inputRef.current?.focus();
            }}
            className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#526074] transition-colors hover:bg-[#E4E8EE] hover:text-[#0F172A]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={`${label} suggestions`}
          className="voyago-panel-reveal absolute left-0 top-full z-50 mt-2.5 w-full overflow-hidden rounded-2xl border border-[#E4E8EE] bg-white shadow-xl shadow-slate-900/10 sm:w-[360px]"
        >
          <div className="max-h-[340px] overflow-y-auto p-2">
            {isLoading ? (
              <div className="space-y-1.5 p-1">
                {[0, 1, 2, 3].map((row) => (
                  <div
                    key={row}
                    className="flex items-center gap-3 rounded-xl px-2.5 py-2"
                  >
                    <Skeleton className="h-9 w-9 shrink-0 rounded-xl" />
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-36" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                ))}
              </div>
            ) : activeResult?.failed ? (
              <div className="px-3 py-5 text-center text-xs text-[#526074]">
                <p className="font-semibold text-[#0F172A]">
                  {t("flights.catalogUnavailable")}
                </p>
              </div>
            ) : options.length === 0 ? (
              <div className="px-3 py-5 text-center text-xs text-[#526074]">
                <p className="font-semibold text-[#0F172A]">
                  {t("flights.noLocations")}
                </p>
                <p className="mt-1">
                  {t("flights.noLocationsHint")}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {cities.length > 0 && (
                  <div>
                    <p className="px-2.5 py-1 text-[11px] font-semibold text-[#526074]">
                      {t("flights.cities")}
                    </p>
                    <div className="space-y-0.5">
                      {cities.map((opt) => {
                        const globalIndex = options.indexOf(opt);
                        const isActive = globalIndex === highlightIndex;
                        return (
                          <button
                            key={`city-${opt.code}`}
                            type="button"
                            role="option"
                            aria-selected={isActive}
                            onMouseDown={(e) => e.preventDefault()}
                            onMouseEnter={() => setHighlightIndex(globalIndex)}
                            onClick={() => selectOption(opt)}
                            className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                              isActive ? "bg-[#F7F8FA]" : "hover:bg-[#F7F8FA]"
                            }`}
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B3B59]/8 text-[#0B3B59]">
                              <Building2 className="h-4 w-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-[#0F172A]">
                                {renderHighlight(
                                  localizeCity(opt.cityName, locale),
                                  queryText,
                                )}
                              </p>
                              <p className="truncate text-xs text-[#526074]">
                                {localizeFlightSublabel(opt.sublabel, locale) ??
                                  localizeCountry(opt.countryName, locale)}
                              </p>
                            </div>
                            <span className="shrink-0 rounded-lg bg-[#F7F8FA] border border-[#E4E8EE] px-2 py-0.5 text-[11px] font-bold text-[#0B3B59] tabular-nums">
                              {opt.code}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {airports.length > 0 && (
                  <div
                    className={
                      cities.length > 0
                        ? "border-t border-[#E4E8EE] pt-2"
                        : ""
                    }
                  >
                    <p className="px-2.5 py-1 text-[11px] font-semibold text-[#526074]">
                      {t("flights.airports")}
                    </p>
                    <div className="space-y-0.5">
                      {airports.map((opt) => {
                        const globalIndex = options.indexOf(opt);
                        const isActive = globalIndex === highlightIndex;
                        return (
                          <button
                            key={`apt-${opt.code}`}
                            type="button"
                            role="option"
                            aria-selected={isActive}
                            onMouseDown={(e) => e.preventDefault()}
                            onMouseEnter={() => setHighlightIndex(globalIndex)}
                            onClick={() => selectOption(opt)}
                            className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                              isActive ? "bg-[#F7F8FA]" : "hover:bg-[#F7F8FA]"
                            }`}
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0E7C7B]/10 text-[#0E7C7B]">
                              <Plane className="h-4 w-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-[#0F172A]">
                                {renderHighlight(
                                  localizeAirportName(opt.name, locale),
                                  queryText,
                                )}
                              </p>
                              <p className="truncate text-xs text-[#526074]">
                                {localizeCity(opt.cityName, locale)},{" "}
                                {localizeCountry(opt.countryName, locale)}
                              </p>
                            </div>
                            <span className="shrink-0 rounded-lg bg-[#F7F8FA] border border-[#E4E8EE] px-2 py-0.5 text-[11px] font-bold text-[#0F172A] tabular-nums">
                              {opt.code}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
