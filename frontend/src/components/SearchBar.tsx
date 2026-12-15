"use client";

import { addUtcDays, DatePicker } from "@/components/DatePicker";
import {
  getDefaultDateRange,
  isValidDateString,
} from "@/features/hotels/search-params";
import { MapPin, Minus, Plus, Search, Users } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

type ActivePopover = "none" | "checkIn" | "checkOut" | "guests";

interface SearchBarProps {
  defaultCheckIn?: string;
  defaultCheckOut?: string;
}

export function SearchBar({
  defaultCheckIn = "",
  defaultCheckOut = "",
}: SearchBarProps) {
  const [activePopover, setActivePopover] = useState<ActivePopover>("none");
  const guestsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activePopover !== "guests") return;

    function handlePointerDown(event: MouseEvent) {
      if (
        guestsRef.current &&
        !guestsRef.current.contains(event.target as Node)
      ) {
        setActivePopover("none");
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActivePopover("none");
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activePopover]);

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchParamsString = searchParams.toString();

  const urlDestination = searchParams.get("destination") ?? "";
  const urlCheckIn = searchParams.get("checkIn") ?? defaultCheckIn;
  const urlCheckOut = searchParams.get("checkOut") ?? defaultCheckOut;
  const urlAdults = Math.max(1, Number(searchParams.get("adults") ?? "2") || 2);
  const urlChildren = Math.max(
    0,
    Number(searchParams.get("children") ?? "0") || 0,
  );
  const urlRooms = Math.max(1, Number(searchParams.get("rooms") ?? "1") || 1);

  const [destination, setDestination] = useState(urlDestination);
  const [checkIn, setCheckIn] = useState(urlCheckIn);
  const [checkOut, setCheckOut] = useState(urlCheckOut);
  const [adults, setAdults] = useState(urlAdults);
  const [children, setChildren] = useState(urlChildren);
  const [rooms, setRooms] = useState(urlRooms);
  const [prevSearchParamsString, setPrevSearchParamsString] =
    useState(searchParamsString);

  if (searchParamsString !== prevSearchParamsString) {
    setPrevSearchParamsString(searchParamsString);
    setDestination(urlDestination);
    setCheckIn(urlCheckIn);
    setCheckOut(urlCheckOut);
    setAdults(urlAdults);
    setChildren(urlChildren);
    setRooms(urlRooms);
  }

  const validateSearch = (): string | null => {
    const todayUtc = getDefaultDateRange().checkIn;

    if (!isValidDateString(checkIn) || !isValidDateString(checkOut)) {
      return "Please select valid check-in and check-out dates.";
    }

    if (checkIn < todayUtc) {
      return "Check-in date cannot be in the past.";
    }

    if (checkOut <= checkIn) {
      return "Check-out date must be after check-in date.";
    }

    const nights = Math.round(
      (Date.parse(`${checkOut}T00:00:00Z`) -
        Date.parse(`${checkIn}T00:00:00Z`)) /
        86_400_000,
    );
    if (nights > 30) {
      return "Maximum stay duration is 30 nights.";
    }

    if (adults < 1 || adults > 20) {
      return "Adults must be between 1 and 20.";
    }

    if (children < 0 || children > 10) {
      return "Children must be between 0 and 10.";
    }

    if (rooms < 1 || rooms > 10) {
      return "Rooms must be between 1 and 10.";
    }

    return null;
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();

    const validationError = validateSearch();
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setActivePopover("none");

    const params = pathname.startsWith("/hotels")
      ? new URLSearchParams(searchParamsString)
      : new URLSearchParams();

    const trimmedDestination = destination.trim();
    if (trimmedDestination) {
      params.set("destination", trimmedDestination);
    } else {
      params.delete("destination");
    }

    params.set("checkIn", checkIn);
    params.set("checkOut", checkOut);
    params.set("adults", adults.toString());
    params.set("children", children.toString());
    params.set("rooms", rooms.toString());
    params.set("page", "1");

    router.push(`/hotels?${params.toString()}`);
  };

  const guestSummary = `${adults} ${adults === 1 ? "adult" : "adults"}, ${children} ${
    children === 1 ? "child" : "children"
  }, ${rooms} ${rooms === 1 ? "room" : "rooms"}`;

  return (
    <form
      onSubmit={handleSearch}
      className="w-full max-w-5xl rounded-2xl border border-[#E4E8EE] bg-white p-2 shadow-lg shadow-slate-900/10"
    >
      <div className="grid grid-cols-1 items-stretch divide-y divide-[#E4E8EE] lg:grid-cols-[1.35fr_1fr_1fr_1.35fr_auto] lg:divide-x lg:divide-y-0">
        <div className="flex items-center gap-3 px-3.5 py-2.5">
          <MapPin className="h-4 w-4 shrink-0 text-[#0B3B59]" />
          <div className="min-w-0 flex-1 text-left">
            <label
              htmlFor="search-destination"
              className="block text-[11px] font-semibold text-[#526074]"
            >
              Where to
            </label>
            <input
              type="text"
              name="destination"
              id="search-destination"
              className="w-full bg-transparent text-sm font-medium text-[#0F172A] placeholder:text-[#526074]/70 focus:outline-none"
              placeholder="City, country, or property"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center">
          <DatePicker
            id="checkin"
            name="checkIn"
            label="Check-in"
            variant="segment"
            value={checkIn}
            minDate={defaultCheckIn || undefined}
            rangeStart={checkIn}
            rangeEnd={checkOut}
            isOpen={activePopover === "checkIn"}
            onOpenChange={(open) =>
              setActivePopover(open ? "checkIn" : "none")
            }
            onChange={(nextCheckIn) => {
              setCheckIn(nextCheckIn);
              if (!checkOut || checkOut <= nextCheckIn) {
                setCheckOut(addUtcDays(nextCheckIn, 1));
              }
              setActivePopover("checkOut");
            }}
          />
        </div>

        <div className="flex items-center">
          <DatePicker
            id="checkout"
            name="checkOut"
            label="Check-out"
            variant="segment"
            value={checkOut}
            minDate={
              checkIn
                ? addUtcDays(checkIn, 1)
                : defaultCheckIn
                  ? addUtcDays(defaultCheckIn, 1)
                  : undefined
            }
            rangeStart={checkIn}
            rangeEnd={checkOut}
            isOpen={activePopover === "checkOut"}
            onOpenChange={(open) =>
              setActivePopover(open ? "checkOut" : "none")
            }
            onChange={(nextCheckOut) => {
              setCheckOut(nextCheckOut);
              setActivePopover("none");
            }}
          />
        </div>

        <div ref={guestsRef} className="relative flex items-center">
          <button
            id="guests-trigger"
            type="button"
            aria-haspopup="dialog"
            aria-expanded={activePopover === "guests"}
            onClick={() =>
              setActivePopover((prev) =>
                prev === "guests" ? "none" : "guests",
              )
            }
            className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-[#F7F8FA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3B59]/25"
          >
            <Users className="h-4 w-4 shrink-0 text-[#0B3B59]" />
            <div className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold text-[#526074]">
                Guests & rooms
              </span>
              <span className="block truncate text-sm font-medium text-[#0F172A]">
                {guestSummary}
              </span>
            </div>
          </button>

          {activePopover === "guests" && (
            <div className="absolute left-0 top-full z-50 mt-3 w-72 rounded-2xl border border-[#E4E8EE] bg-white p-4 shadow-xl shadow-slate-900/10">
              <div className="flex flex-col gap-3.5 text-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-[#0F172A]">Adults</p>
                    <p className="text-xs text-[#526074]">Ages 13 or above</p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      aria-label="Decrease adults"
                      onClick={() => setAdults((v) => Math.max(1, v - 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E4E8EE] text-[#0F172A] hover:bg-[#F7F8FA] cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center font-semibold tabular-nums">
                      {adults}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase adults"
                      onClick={() => setAdults((v) => Math.min(20, v + 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E4E8EE] text-[#0F172A] hover:bg-[#F7F8FA] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#E4E8EE] pt-3">
                  <div>
                    <p className="font-semibold text-[#0F172A]">Children</p>
                    <p className="text-xs text-[#526074]">Ages 0 to 12</p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      aria-label="Decrease children"
                      onClick={() => setChildren((v) => Math.max(0, v - 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E4E8EE] text-[#0F172A] hover:bg-[#F7F8FA] cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center font-semibold tabular-nums">
                      {children}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase children"
                      onClick={() => setChildren((v) => Math.min(10, v + 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E4E8EE] text-[#0F172A] hover:bg-[#F7F8FA] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-[#E4E8EE] pt-3">
                  <div>
                    <p className="font-semibold text-[#0F172A]">Rooms</p>
                    <p className="text-xs text-[#526074]">Separate units</p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      aria-label="Decrease rooms"
                      onClick={() => setRooms((v) => Math.max(1, v - 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E4E8EE] text-[#0F172A] hover:bg-[#F7F8FA] cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-6 text-center font-semibold tabular-nums">
                      {rooms}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase rooms"
                      onClick={() => setRooms((v) => Math.min(10, v + 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E4E8EE] text-[#0F172A] hover:bg-[#F7F8FA] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActivePopover("none")}
                  className="mt-1 rounded-lg bg-[#F7F8FA] py-1.5 text-xs font-semibold text-[#0B3B59] hover:bg-[#E4E8EE]/60 cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center pt-2 lg:pl-2 lg:pt-0">
          <button
            type="submit"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B3B59] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#082D45] cursor-pointer lg:w-auto"
          >
            <Search className="h-4 w-4" />
            <span>Search</span>
          </button>
        </div>
      </div>
    </form>
  );
}
