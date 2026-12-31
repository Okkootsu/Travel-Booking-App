"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import {
  getDefaultDateRange,
  isValidDateString,
} from "@/features/hotels/search-params";
import { SupportedLocale } from "@/features/preferences/currency";
import { usePreferences } from "@/features/preferences/PreferencesContext";

const MONTH_NAMES: Record<SupportedLocale, readonly string[]> = {
  en: [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ],
  tr: [
    "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
    "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
  ],
};

const MONTH_SHORT: Record<SupportedLocale, readonly string[]> = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  tr: ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"],
};

const WEEKDAY_SHORT: Record<SupportedLocale, readonly string[]> = {
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
  tr: ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"],
};

const WEEKDAY_HEADER: Record<SupportedLocale, readonly string[]> = {
  en: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"],
  tr: ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pz"],
};

interface DateParts {
  year: number;
  month: number; // 0-indexed (0..11)
  day: number; // 1..31
}

function parseDateParts(value?: string | null): DateParts | null {
  if (!isValidDateString(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  return { year: y, month: m - 1, day: d };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatDateParts(year: number, month: number, day: number): string {
  return `${year}-${pad2(month + 1)}-${pad2(day)}`;
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function getDaysInMonth(year: number, month: number): number {
  if (month === 1) return isLeapYear(year) ? 29 : 28;
  const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return days[month];
}

// Pure Sakamoto algorithm -> Monday-first index (0 = Mon .. 6 = Sun).
// Avoids `new Date()` during render so Next.js cacheComponents prerendering stays pure.
function getMondayFirstWeekday(year: number, month: number, day: number): number {
  const offsets = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
  const adjustedYear = month + 1 < 3 ? year - 1 : year;
  const sundayFirst =
    (adjustedYear +
      Math.floor(adjustedYear / 4) -
      Math.floor(adjustedYear / 100) +
      Math.floor(adjustedYear / 400) +
      offsets[month] +
      day) %
    7;
  return (sundayFirst + 6) % 7;
}

export function addUtcDays(dateStr: string, days: number): string {
  const parts = parseDateParts(dateStr);
  if (!parts) return dateStr;
  let { year, month, day } = parts;
  day += days;
  while (day > getDaysInMonth(year, month)) {
    day -= getDaysInMonth(year, month);
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
  }
  while (day < 1) {
    month -= 1;
    if (month < 0) {
      month = 11;
      year -= 1;
    }
    day += getDaysInMonth(year, month);
  }
  return formatDateParts(year, month, day);
}

function formatDisplayDate(
  value: string,
  variant: "segment" | "compact",
  locale: SupportedLocale,
): string | null {
  const parts = parseDateParts(value);
  if (!parts) return null;
  const monthLabel = MONTH_SHORT[locale][parts.month];
  if (variant === "compact") {
    return locale === "tr"
      ? `${parts.day} ${monthLabel} ${parts.year}`
      : `${monthLabel} ${parts.day}, ${parts.year}`;
  }
  const weekday = WEEKDAY_SHORT[locale][getMondayFirstWeekday(parts.year, parts.month, parts.day)];
  return locale === "tr"
    ? `${weekday}, ${parts.day} ${monthLabel}`
    : `${weekday}, ${monthLabel} ${parts.day}`;
}

export interface DatePickerProps {
  id?: string;
  name?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  minDate?: string;
  rangeStart?: string;
  rangeEnd?: string;
  placeholder?: string;
  variant?: "segment" | "compact";
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  align?: "left" | "right";
}

export function DatePicker({
  id,
  name,
  label,
  value,
  onChange,
  minDate,
  rangeStart,
  rangeEnd,
  placeholder,
  variant = "segment",
  isOpen: controlledOpen,
  onOpenChange,
  align = "left",
}: DatePickerProps) {
  const { locale } = usePreferences();
  const effectivePlaceholder = placeholder ?? (locale === "tr" ? "Tarih seç" : "Select date");
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const containerRef = useRef<HTMLDivElement>(null);

  const [internalOpen, setInternalOpen] = useState(false);
  const [runtimeToday, setRuntimeToday] = useState<string>("");
  const [viewMonthState, setViewMonthState] = useState<{
    year: number;
    month: number;
  } | null>(null);

  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;

  const setOpen = (next: boolean) => {
    if (next) {
      const today = getDefaultDateRange().checkIn;
      setRuntimeToday(today);
      const anchor =
        parseDateParts(value) ??
        parseDateParts(minDate) ??
        parseDateParts(rangeStart) ??
        parseDateParts(today)!;
      setViewMonthState({ year: anchor.year, month: anchor.month });
    }
    if (!isControlled) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
  };

  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        if (!isControlled) {
          setInternalOpen(false);
        }
        onOpenChange?.(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (!isControlled) {
          setInternalOpen(false);
        }
        onOpenChange?.(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isControlled, onOpenChange]);

  const effectiveMinDate =
    minDate && runtimeToday
      ? minDate > runtimeToday
        ? minDate
        : runtimeToday
      : minDate || runtimeToday || "";

  const fallbackAnchor =
    parseDateParts(value) ??
    parseDateParts(effectiveMinDate) ??
    parseDateParts(rangeStart) ?? { year: 2026, month: 0, day: 1 };

  const viewYear = viewMonthState?.year ?? fallbackAnchor.year;
  const viewMonth = viewMonthState?.month ?? fallbackAnchor.month;

  const minParts = parseDateParts(effectiveMinDate);
  const isAtMinMonth =
    minParts !== null &&
    (viewYear < minParts.year ||
      (viewYear === minParts.year && viewMonth <= minParts.month));

  const goToPrevMonth = () => {
    if (isAtMinMonth) return;
    if (viewMonth === 0) {
      setViewMonthState({ year: viewYear - 1, month: 11 });
    } else {
      setViewMonthState({ year: viewYear, month: viewMonth - 1 });
    }
  };

  const goToNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonthState({ year: viewYear + 1, month: 0 });
    } else {
      setViewMonthState({ year: viewYear, month: viewMonth + 1 });
    }
  };

  const handleSelectDay = (dateStr: string) => {
    onChange(dateStr);
    setOpen(false);
  };

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const leadingEmptyDays = getMondayFirstWeekday(viewYear, viewMonth, 1);
  const formattedValue = formatDisplayDate(value, variant, locale);

  return (
    <div ref={containerRef} className="relative w-full">
      {name ? <input type="hidden" name={name} value={value} /> : null}

      {variant === "segment" ? (
        <button
          id={fieldId}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          onClick={() => setOpen(!isOpen)}
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-[#F7F8FA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3B59]/25"
        >
          <Calendar className="h-4 w-4 shrink-0 text-[#0B3B59]" />
          <div className="min-w-0 flex-1">
            <span className="block text-[11px] font-semibold text-[#526074]">
              {label}
            </span>
            <span
              className={`block truncate text-sm font-medium tabular-nums ${
                formattedValue ? "text-[#0F172A]" : "text-[#94A3B8]"
              }`}
            >
              {formattedValue ?? effectivePlaceholder}
            </span>
          </div>
        </button>
      ) : (
        <div className="flex flex-col gap-1">
          <label
            htmlFor={fieldId}
            className="text-[11px] font-semibold text-[#526074]"
          >
            {label}
          </label>
          <button
            id={fieldId}
            type="button"
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            onClick={() => setOpen(!isOpen)}
            className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border bg-white px-2.5 py-1.5 text-left text-xs font-medium tabular-nums transition-colors focus:outline-none ${
              isOpen
                ? "border-[#0B3B59] ring-2 ring-[#0B3B59]/10"
                : "border-[#E4E8EE] hover:border-[#0B3B59]/50"
            }`}
          >
            <span
              className={`truncate ${
                formattedValue ? "text-[#0F172A]" : "text-[#94A3B8]"
              }`}
            >
              {formattedValue ?? effectivePlaceholder}
            </span>
            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#0B3B59]" />
          </button>
        </div>
      )}

      {isOpen && (
        <div
          role="dialog"
          aria-label={`${label} calendar`}
          className={`voyago-panel-reveal absolute top-full z-50 mt-2.5 w-[296px] rounded-2xl border border-[#E4E8EE] bg-white p-4 shadow-xl ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={goToPrevMonth}
              disabled={isAtMinMonth}
              aria-label={locale === "tr" ? "Önceki ay" : "Previous month"}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E4E8EE] text-[#0F172A] transition-colors hover:bg-[#F7F8FA] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <span className="font-display text-sm font-bold text-[#0F172A]">
              {MONTH_NAMES[locale][viewMonth]} {viewYear}
            </span>

            <button
              type="button"
              onClick={goToNextMonth}
              aria-label={locale === "tr" ? "Sonraki ay" : "Next month"}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E4E8EE] text-[#0F172A] transition-colors hover:bg-[#F7F8FA]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-1.5 grid grid-cols-7 text-center">
            {WEEKDAY_HEADER[locale].map((weekday) => (
              <span
                key={weekday}
                className="py-1 text-[11px] font-semibold uppercase tracking-wide text-[#526074]"
              >
                {weekday}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-y-1 text-center">
            {Array.from({ length: leadingEmptyDays }).map((_, idx) => (
              <span key={`empty-${idx}`} aria-hidden="true" />
            ))}

            {Array.from({ length: daysInMonth }, (_, idx) => idx + 1).map(
              (day) => {
                const dateStr = formatDateParts(viewYear, viewMonth, day);
                const isDisabled =
                  effectiveMinDate !== "" && dateStr < effectiveMinDate;
                const isSelected = dateStr === value;
                const isRangeEndpoint =
                  (rangeStart !== "" && dateStr === rangeStart) ||
                  (rangeEnd !== "" && dateStr === rangeEnd);
                const isInRange =
                  Boolean(rangeStart && rangeEnd) &&
                  dateStr > (rangeStart as string) &&
                  dateStr < (rangeEnd as string);
                const isToday = runtimeToday !== "" && dateStr === runtimeToday;

                let cellStyle =
                  "text-[#0F172A] hover:bg-[#F7F8FA] hover:text-[#0B3B59]";

                if (isDisabled) {
                  cellStyle =
                    "cursor-not-allowed text-[#CBD5E1] line-through decoration-[#CBD5E1]/60 opacity-60";
                } else if (isSelected) {
                  cellStyle = "bg-[#0B3B59] font-semibold text-white shadow-sm";
                } else if (isRangeEndpoint) {
                  cellStyle =
                    "bg-[#0E7C7B] font-semibold text-white shadow-sm";
                } else if (isInRange) {
                  cellStyle =
                    "bg-[#0E7C7B]/12 font-medium text-[#0B3B59] hover:bg-[#0E7C7B]/20";
                } else if (isToday) {
                  cellStyle =
                    "font-semibold text-[#0E7C7B] ring-1 ring-inset ring-[#0E7C7B]/40 hover:bg-[#0E7C7B]/10";
                }

                return (
                  <button
                    key={dateStr}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleSelectDay(dateStr)}
                    aria-label={
                      formatDisplayDate(dateStr, "compact", locale) ?? dateStr
                    }
                    aria-pressed={isSelected}
                    className={`mx-auto flex h-9 w-9 items-center justify-center rounded-lg text-xs tabular-nums transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3B59]/30 ${
                      isDisabled ? "" : "cursor-pointer"
                    } ${cellStyle}`}
                  >
                    {day}
                  </button>
                );
              },
            )}
          </div>
        </div>
      )}
    </div>
  );
}
