"use client";

import { getDefaultDateRange, isValidDateString } from "@/features/hotels/search-params";
import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";

interface SearchBarProps {
  defaultCheckIn?: string;
  defaultCheckOut?: string;
}

export function SearchBar({
  defaultCheckIn = "",
  defaultCheckOut = "",
}: SearchBarProps) {
  const [isOpen, setIsOpen] = useState(false);

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchParamsString = searchParams.toString();

  const urlDestination = searchParams.get("destination") ?? "";
  const urlCheckIn = searchParams.get("checkIn") ?? defaultCheckIn;
  const urlCheckOut = searchParams.get("checkOut") ?? defaultCheckOut;
  const urlAdults = Math.max(1, Number(searchParams.get("adults") ?? "2") || 2);
  const urlChildren = Math.max(0, Number(searchParams.get("children") ?? "0") || 0);
  const urlRooms = Math.max(1, Number(searchParams.get("rooms") ?? "1") || 1);

  const [destination, setDestination] = useState(urlDestination);
  const [checkIn, setCheckIn] = useState(urlCheckIn);
  const [checkOut, setCheckOut] = useState(urlCheckOut);
  const [adults, setAdults] = useState(urlAdults);
  const [children, setChildren] = useState(urlChildren);
  const [rooms, setRooms] = useState(urlRooms);
  const [prevSearchParamsString, setPrevSearchParamsString] = useState(searchParamsString);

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
      return "Lütfen geçerli bir giriş ve çıkış tarihi seçin.";
    }

    if (checkIn < todayUtc) {
      return "Giriş tarihi bugünden önce olamaz.";
    }

    if (checkOut <= checkIn) {
      return "Çıkış tarihi giriş tarihinden sonra olmalıdır.";
    }

    const nights = Math.round(
      (Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) /
        86_400_000,
    );
    if (nights > 30) {
      return "Konaklama süresi en fazla 30 gece olabilir.";
    }

    if (adults < 1 || adults > 20) {
      return "Yetişkin sayısı 1 ile 20 arasında olmalıdır.";
    }

    if (children < 0 || children > 10) {
      return "Çocuk sayısı 0 ile 10 arasında olmalıdır.";
    }

    if (rooms < 1 || rooms > 10) {
      return "Oda sayısı 1 ile 10 arasında olmalıdır.";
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

    setIsOpen(false);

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

  return (
    <form
      onSubmit={handleSearch}
      className="mt-4 bg-slate-50 border-2 border-slate-200 rounded-lg p-2 flex flex-col sm:flex-row gap-4 items-center w-max"
    >
      <div className="bg-slate-100 border-gray-300 rounded-md">
        <label
          htmlFor="search-destination"
          className="text-sm pl-3 font-medium text-gray-700 flex items-start"
        >
          Konum
        </label>

        <input
          type="text"
          name="destination"
          id="search-destination"
          className="block w-64 py-2 pl-3 pr-4 sm:text-sm"
          placeholder="Konaklayacağınız yeri girin..."
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
        />
      </div>

      <div className="*:cursor-pointer hover:bg-slate-200 text-slate-700 font-bold py-2 px-4 rounded-md">
        <label
          htmlFor="checkin"
          className="text-sm pl-3 font-medium text-gray-700 flex items-start"
        >
          Check-in tarihi
        </label>

        <input
          type="date"
          name="checkIn"
          id="checkin"
          min={defaultCheckIn || undefined}
          className="focus:ring-indigo-500 focus:border-indigo-500 block w-full pl-3 sm:text-sm border-gray-300 rounded-md"
          value={checkIn}
          onChange={(e) => setCheckIn(e.target.value)}
        />
      </div>

      <div className="*:cursor-pointer hover:bg-slate-200 text-slate-700 font-bold py-2 px-4 rounded-md">
        <label
          htmlFor="checkout"
          className="text-sm pl-3 font-medium text-gray-700 flex items-start"
        >
          Check-out tarihi
        </label>

        <input
          type="date"
          name="checkOut"
          id="checkout"
          min={checkIn || defaultCheckIn || undefined}
          className="focus:ring-indigo-500 focus:border-indigo-500 block w-full pl-3 sm:text-sm border-gray-300 rounded-md"
          value={checkOut}
          onChange={(e) => setCheckOut(e.target.value)}
        />
      </div>

      <div className="relative">
        <label
          htmlFor="guests-trigger"
          className="text-sm pl-3 font-medium text-gray-700 flex items-start"
        >
          Konuk ve oda sayısı
        </label>

        <button
          id="guests-trigger"
          type="button"
          className={`hover:bg-slate-200 text-slate-700 font-bold py-2 px-4 cursor-pointer rounded-md ${isOpen ? "bg-slate-200" : ""}`}
          onClick={() => setIsOpen((prev) => !prev)}
        >
          {adults} Yetişkin, {children} Çocuk, {rooms} Oda
        </button>

        {isOpen && (
          <div className="absolute rounded bg-slate-100 border border-slate-200 top-18 z-50 p-6 py-4 flex flex-col gap-4 *:gap-8 *:whitespace-nowrap shadow-md">
            <div className="flex items-center justify-between">
              <label htmlFor="adults" className="font-bold">
                Yetişkin:
              </label>
              <input
                id="adults"
                name="adults"
                type="number"
                min={1}
                max={20}
                className="font-semibold border rounded border-slate-300 bg-white px-2 py-1 w-18"
                value={adults}
                onChange={(e) => setAdults(Math.max(1, Number(e.target.value) || 1))}
              />
            </div>

            <div className="flex items-center justify-between">
              <label htmlFor="children" className="font-bold">
                Çocuk:
              </label>
              <input
                id="children"
                name="children"
                type="number"
                min={0}
                max={10}
                className="font-semibold border rounded border-slate-300 bg-white px-2 py-1 w-18"
                value={children}
                onChange={(e) => setChildren(Math.max(0, Number(e.target.value) || 0))}
              />
            </div>

            <div className="flex items-center justify-between">
              <label htmlFor="rooms" className="font-bold">
                Oda sayısı:
              </label>
              <input
                id="rooms"
                name="rooms"
                type="number"
                min={1}
                max={10}
                className="font-semibold border rounded border-slate-300 bg-white px-2 py-1 w-18"
                value={rooms}
                onChange={(e) => setRooms(Math.max(1, Number(e.target.value) || 1))}
              />
            </div>
          </div>
        )}
      </div>

      <div>
        <button
          type="submit"
          className="bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 cursor-pointer rounded-md flex items-center"
        >
          <Search className="w-4 h-4 mr-2 inline-block" />
          Ara
        </button>
      </div>
    </form>
  );
}
