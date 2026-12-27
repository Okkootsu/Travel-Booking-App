"use client";

import { addUtcDays } from "@/components/DatePicker";
import { Skeleton } from "@/components/Skeleton";
import { hotelsApi } from "@/features/hotels/api";
import {
  getDefaultDateRange,
  isValidDateString,
} from "@/features/hotels/search-params";
import {
  DestinationListItem,
  HotelSearchItem,
  HotelSortBy,
} from "@/features/hotels/types";
import {
  localizeCity,
  localizeCountry,
} from "@/features/preferences/catalog";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { Building2, MapPin, Star, X } from "lucide-react";
import { ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";

interface SuggestionResult {
  key: string;
  destinations: DestinationListItem[];
  hotels: HotelSearchItem[];
  failed: boolean;
}

type FlatOption =
  | {
      kind: "destination";
      id: string;
      selectValue: string;
      item: DestinationListItem;
    }
  | {
      kind: "hotel";
      id: string;
      selectValue: string;
      item: HotelSearchItem;
    };

export interface DestinationAutocompleteProps {
  id?: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  onSelect?: (value: string, kind: "destination" | "hotel") => void;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  checkIn?: string;
  checkOut?: string;
}

function renderHighlightedText(text: string, query: string): ReactNode {
  const trimmed = query.trim();
  if (!trimmed) return text;

  const matchIndex = text.toLowerCase().indexOf(trimmed.toLowerCase());
  if (matchIndex === -1) return text;

  const end = matchIndex + trimmed.length;
  return (
    <>
      {text.slice(0, matchIndex)}
      <mark className="rounded bg-[#0E7C7B]/15 px-0.5 font-semibold text-[#0B3B59]">
        {text.slice(matchIndex, end)}
      </mark>
      {text.slice(end)}
    </>
  );
}

export function DestinationAutocomplete({
  id,
  name,
  value,
  onChange,
  onSelect,
  isOpen,
  onOpenChange,
  checkIn,
  checkOut,
}: DestinationAutocompleteProps) {
  const { locale, t } = usePreferences();
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const listboxId = `${inputId}-listbox`;

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [recommendedResult, setRecommendedResult] =
    useState<SuggestionResult | null>(null);
  const [searchResult, setSearchResult] = useState<SuggestionResult | null>(
    null,
  );
  const [highlightState, setHighlightState] = useState<{
    key: string;
    index: number;
  }>({ key: "", index: -1 });

  const trimmed = value.trim();
  const currentKey = trimmed.toLowerCase();
  const activeResult = currentKey === "" ? recommendedResult : searchResult;
  const isLoading = isOpen && activeResult?.key !== currentKey;

  const options = useMemo<FlatOption[]>(() => {
    if (!activeResult || activeResult.key !== currentKey) return [];

    const destOptions: FlatOption[] = activeResult.destinations.map((dest) => ({
      kind: "destination",
      id: `dest-${dest.id}`,
      selectValue: localizeCity(dest.name, locale),
      item: dest,
    }));

    const hotelOptions: FlatOption[] = activeResult.hotels.map((hotel) => ({
      kind: "hotel",
      id: `hotel-${hotel.id}`,
      selectValue: hotel.name,
      item: hotel,
    }));

    return [...destOptions, ...hotelOptions];
  }, [activeResult, currentKey, locale]);

  const highlightedIndex =
    isOpen &&
    highlightState.key === currentKey &&
    highlightState.index >= 0 &&
    highlightState.index < options.length
      ? highlightState.index
      : -1;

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

    if (currentKey === "" && recommendedResult !== null) {
      return;
    }

    const controller = new AbortController();

    const runFetch = async () => {
      const defaults = getDefaultDateRange();
      const queryCheckIn = isValidDateString(checkIn)
        ? checkIn
        : defaults.checkIn;
      const queryCheckOut =
        isValidDateString(checkOut) && checkOut > queryCheckIn
          ? checkOut
          : addUtcDays(queryCheckIn, 1);

      const isEmpty = currentKey === "";

      const [destResponse, hotelResponse] = await Promise.allSettled([
        hotelsApi.getDestinations(
          isEmpty
            ? { featuredOnly: true, limit: 5 }
            : { search: trimmed, limit: 5 },
          { signal: controller.signal },
        ),
        hotelsApi.searchHotels(
          isEmpty
            ? {
                checkIn: queryCheckIn,
                checkOut: queryCheckOut,
                sortBy: HotelSortBy.RatingDesc,
                page: 1,
                pageSize: 4,
              }
            : {
                destination: trimmed,
                checkIn: queryCheckIn,
                checkOut: queryCheckOut,
                sortBy: HotelSortBy.RatingDesc,
                page: 1,
                pageSize: 5,
              },
          { signal: controller.signal },
        ),
      ]);

      if (controller.signal.aborted) return;

      const destinations =
        destResponse.status === "fulfilled" ? destResponse.value : [];
      const hotels =
        hotelResponse.status === "fulfilled" ? hotelResponse.value.items : [];
      const failed =
        destResponse.status === "rejected" && hotelResponse.status === "rejected";

      const nextResult: SuggestionResult = {
        key: currentKey,
        destinations,
        hotels,
        failed,
      };

      if (isEmpty) {
        setRecommendedResult(nextResult);
      } else {
        setSearchResult(nextResult);
      }
    };

    if (currentKey === "") {
      void runFetch();
      return () => {
        controller.abort();
      };
    }

    const timer = window.setTimeout(() => {
      void runFetch();
    }, 200);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, currentKey, trimmed, checkIn, checkOut, recommendedResult]);

  const openDropdown = () => {
    if (currentKey === "" && recommendedResult?.failed) {
      setRecommendedResult(null);
    }
    if (!isOpen) {
      onOpenChange(true);
    }
  };

  const selectOption = (option: FlatOption) => {
    onChange(option.selectValue);
    setHighlightState({ key: option.selectValue.trim().toLowerCase(), index: -1 });
    onOpenChange(false);
    onSelect?.(option.selectValue, option.kind);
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
      const nextIndex =
        highlightedIndex < options.length - 1 ? highlightedIndex + 1 : 0;
      setHighlightState({ key: currentKey, index: nextIndex });
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen || options.length === 0) return;
      const nextIndex =
        highlightedIndex > 0 ? highlightedIndex - 1 : options.length - 1;
      setHighlightState({ key: currentKey, index: nextIndex });
      return;
    }

    if (event.key === "Enter" && isOpen && highlightedIndex >= 0) {
      event.preventDefault();
      const selected = options[highlightedIndex];
      if (selected) {
        selectOption(selected);
      }
    }
  };

  const destOptions = options.filter(
    (option): option is Extract<FlatOption, { kind: "destination" }> =>
      option.kind === "destination",
  );
  const hotelOptions = options.filter(
    (option): option is Extract<FlatOption, { kind: "hotel" }> =>
      option.kind === "hotel",
  );

  const activeDescendantId =
    highlightedIndex >= 0 && options[highlightedIndex]
      ? `${inputId}-option-${options[highlightedIndex].id}`
      : undefined;

  return (
    <div
      ref={containerRef}
      onBlur={(event) => {
        if (!containerRef.current?.contains(event.relatedTarget as Node | null)) {
          onOpenChange(false);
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
        <MapPin className="h-4 w-4 shrink-0 text-[#0B3B59]" />
        <div className="min-w-0 flex-1 text-left">
          <label
            htmlFor={inputId}
            className="block cursor-text text-[11px] font-semibold text-[#526074]"
          >
            {t("hotelSearch.whereTo")}
          </label>
          <input
            ref={inputRef}
            id={inputId}
            name={name}
            type="text"
            autoComplete="off"
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={listboxId}
            aria-autocomplete="list"
            aria-activedescendant={activeDescendantId}
            placeholder={t("hotelSearch.placeholder")}
            value={value}
            onFocus={openDropdown}
            onChange={(event) => {
              const nextValue = event.target.value;
              setHighlightState({
                key: nextValue.trim().toLowerCase(),
                index: -1,
              });
              onChange(nextValue);
              if (!isOpen) onOpenChange(true);
            }}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent text-sm font-medium text-[#0F172A] placeholder:text-[#526074]/70 focus:outline-none"
          />
        </div>

        {value.length > 0 && (
          <button
            type="button"
            aria-label={t("hotelSearch.clearDest")}
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => {
              event.stopPropagation();
              setHighlightState({ key: "", index: -1 });
              onChange("");
              if (recommendedResult?.failed) {
                setRecommendedResult(null);
              }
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
          aria-label="Destination and property suggestions"
          className="voyago-panel-reveal absolute left-0 top-full z-50 mt-2.5 w-full overflow-hidden rounded-2xl border border-[#E4E8EE] bg-white shadow-xl shadow-slate-900/10 sm:w-[390px]"
        >
          <div className="max-h-[380px] overflow-y-auto p-2">
            {isLoading ? (
              <div
                role="status"
                aria-label="Loading destination suggestions"
                className="space-y-1.5 p-1"
              >
                <span className="sr-only">Loading suggestions...</span>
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
              <div className="px-3 py-5 text-center">
                <p className="text-xs font-semibold text-[#0F172A]">
                  {t("hotelSearch.unavailable")}
                </p>
                <p className="mt-1 text-xs text-[#526074]">
                  {t("hotelSearch.unavailableHint")}
                </p>
              </div>
            ) : options.length === 0 ? (
              <div className="px-3 py-5 text-center">
                <p className="text-xs font-semibold text-[#0F172A]">
                  {t("hotelSearch.noMatches")}
                </p>
                <p className="mt-1 text-xs text-[#526074]">
                  {t("hotelSearch.noMatchesHint")}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {destOptions.length > 0 && (
                  <div>
                    <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#526074]">
                      {currentKey === ""
                        ? t("hotelSearch.popularDestinations")
                        : t("hotelSearch.destinations")}
                    </p>
                    <div className="space-y-0.5">
                      {destOptions.map((option) => {
                        const globalIndex = options.indexOf(option);
                        const isActive = globalIndex === highlightedIndex;
                        const dest = option.item;

                        return (
                          <button
                            key={option.id}
                            id={`${inputId}-option-${option.id}`}
                            type="button"
                            role="option"
                            aria-selected={isActive}
                            onMouseDown={(event) => event.preventDefault()}
                            onMouseEnter={() =>
                              setHighlightState({
                                key: currentKey,
                                index: globalIndex,
                              })
                            }
                            onClick={() => selectOption(option)}
                            className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                              isActive ? "bg-[#F7F8FA]" : "hover:bg-[#F7F8FA]"
                            }`}
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B3B59]/8 text-[#0B3B59]">
                              <MapPin className="h-4 w-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-[#0F172A]">
                                {renderHighlightedText(
                                  localizeCity(dest.name, locale),
                                  value,
                                )}
                              </p>
                              <p className="truncate text-xs text-[#526074]">
                                {renderHighlightedText(
                                  localizeCountry(dest.country, locale),
                                  value,
                                )}
                              </p>
                            </div>
                            <span className="shrink-0 rounded-full bg-[#F7F8FA] px-2 py-0.5 text-[11px] font-semibold text-[#526074] tabular-nums">
                              {dest.activeHotelCount}{" "}
                              {dest.activeHotelCount === 1
                                ? t("hotelSearch.stayOne")
                                : t("hotelSearch.stayMany")}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {hotelOptions.length > 0 && (
                  <div
                    className={
                      destOptions.length > 0
                        ? "border-t border-[#E4E8EE] pt-2"
                        : ""
                    }
                  >
                    <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#526074]">
                      {currentKey === ""
                        ? t("hotelSearch.topRatedStays")
                        : t("hotelSearch.properties")}
                    </p>
                    <div className="space-y-0.5">
                      {hotelOptions.map((option) => {
                        const globalIndex = options.indexOf(option);
                        const isActive = globalIndex === highlightedIndex;
                        const hotel = option.item;

                        return (
                          <button
                            key={option.id}
                            id={`${inputId}-option-${option.id}`}
                            type="button"
                            role="option"
                            aria-selected={isActive}
                            onMouseDown={(event) => event.preventDefault()}
                            onMouseEnter={() =>
                              setHighlightState({
                                key: currentKey,
                                index: globalIndex,
                              })
                            }
                            onClick={() => selectOption(option)}
                            className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                              isActive ? "bg-[#F7F8FA]" : "hover:bg-[#F7F8FA]"
                            }`}
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0E7C7B]/10 text-[#0E7C7B]">
                              <Building2 className="h-4 w-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-[#0F172A]">
                                {renderHighlightedText(hotel.name, value)}
                              </p>
                              <p className="truncate text-xs text-[#526074]">
                                {localizeCity(hotel.city, locale)},{" "}
                                {localizeCountry(hotel.country, locale)} •{" "}
                                {t("reviews.starLabel", { star: hotel.starRating })}
                              </p>
                            </div>
                            {hotel.averageRating > 0 && (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0B3B59] px-1.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
                                <Star className="h-2.5 w-2.5 fill-current" />
                                {hotel.averageRating.toFixed(1)}
                              </span>
                            )}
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
