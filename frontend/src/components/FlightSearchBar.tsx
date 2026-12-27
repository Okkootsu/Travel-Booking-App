"use client";

import { addUtcDays, DatePicker } from "@/components/DatePicker";
import {
  FlightLocationAutocomplete,
  SelectedFlightLocation,
} from "@/components/FlightLocationAutocomplete";
import { getDefaultFlightDates } from "@/features/flights/search-params";
import {
  CabinClass,
  FlightLocationType,
  TripType,
} from "@/features/flights/types";
import { isValidDateString } from "@/features/hotels/search-params";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ArrowLeftRight, Minus, Plus, Search, Users } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

type ActivePopover =
  | "none"
  | "origin"
  | "destination"
  | "departure"
  | "return"
  | "passengers";

interface FlightSearchBarProps {
  defaultDepartureDate?: string;
  defaultReturnDate?: string;
}

const MAX_TOTAL_PASSENGERS = 9;

function buildInitialLocation(
  typeParam: string | null,
  codeParam: string | null,
): SelectedFlightLocation | null {
  const code = codeParam?.trim().toUpperCase();
  if (!code) return null;
  const locationType =
    typeParam === String(FlightLocationType.Airport)
      ? FlightLocationType.Airport
      : FlightLocationType.City;
  return {
    locationType,
    code,
    label: code,
  };
}

export function FlightSearchBar({
  defaultDepartureDate,
  defaultReturnDate,
}: FlightSearchBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramsString = searchParams.toString();
  const { t } = usePreferences();

  const cabinLabel = (cabin: CabinClass) => {
    switch (cabin) {
      case CabinClass.PremiumEconomy:
        return t("flights.cabinPremium");
      case CabinClass.Business:
        return t("flights.cabinBusiness");
      case CabinClass.First:
        return t("flights.cabinFirst");
      default:
        return t("flights.cabinEconomy");
    }
  };

  const [activePopover, setActivePopover] = useState<ActivePopover>("none");
  const passengersRef = useRef<HTMLDivElement>(null);

  const defaults = getDefaultFlightDates();
  const initialDep = defaultDepartureDate || defaults.departureDate;
  const initialRet = defaultReturnDate || defaults.returnDate;

  const urlTripType =
    searchParams.get("tripType") === String(TripType.OneWay)
      ? TripType.OneWay
      : TripType.RoundTrip;
  const urlOrigin = buildInitialLocation(
    searchParams.get("originType"),
    searchParams.get("originCode"),
  );
  const urlDestination = buildInitialLocation(
    searchParams.get("destinationType"),
    searchParams.get("destinationCode"),
  );
  const urlDep = searchParams.get("departureDate") || initialDep;
  const urlRet = searchParams.get("returnDate") || initialRet;
  const urlAdults = Math.min(
    9,
    Math.max(1, Number(searchParams.get("adults") ?? "1") || 1),
  );
  const urlChildren = Math.min(
    8,
    Math.max(0, Number(searchParams.get("children") ?? "0") || 0),
  );
  const urlInfants = Math.min(
    urlAdults,
    Math.max(0, Number(searchParams.get("infants") ?? "0") || 0),
  );
  const rawCabin = Number(searchParams.get("cabinClass") ?? "1");
  const urlCabin =
    rawCabin >= 1 && rawCabin <= 4 ? (rawCabin as CabinClass) : CabinClass.Economy;

  const [tripType, setTripType] = useState<TripType>(urlTripType);
  const [origin, setOrigin] = useState<SelectedFlightLocation | null>(urlOrigin);
  const [destination, setDestination] =
    useState<SelectedFlightLocation | null>(urlDestination);
  const [departureDate, setDepartureDate] = useState(urlDep);
  const [returnDate, setReturnDate] = useState(urlRet);
  const [adults, setAdults] = useState(urlAdults);
  const [children, setChildren] = useState(urlChildren);
  const [infants, setInfants] = useState(urlInfants);
  const [cabinClass, setCabinClass] = useState<CabinClass>(urlCabin);
  const [prevParamsString, setPrevParamsString] = useState(paramsString);

  if (paramsString !== prevParamsString) {
    setPrevParamsString(paramsString);
    setTripType(urlTripType);
    if (urlOrigin) setOrigin(urlOrigin);
    if (urlDestination) setDestination(urlDestination);
    setDepartureDate(urlDep);
    setReturnDate(urlRet);
    setAdults(urlAdults);
    setChildren(urlChildren);
    setInfants(urlInfants);
    setCabinClass(urlCabin);
  }

  useEffect(() => {
    if (activePopover !== "passengers") return;

    function handlePointerDown(event: MouseEvent) {
      if (
        passengersRef.current &&
        !passengersRef.current.contains(event.target as Node)
      ) {
        setActivePopover("none");
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setActivePopover("none");
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activePopover]);

  const totalPassengers = adults + children + infants;
  const minTodayUtc = new Date().toISOString().split("T")[0];

  const handleSwap = () => {
    const prevOrigin = origin;
    setOrigin(destination);
    setDestination(prevOrigin);
  };

  const handleAdultsChange = (delta: number) => {
    const next = adults + delta;
    if (next < 1) return;
    if (delta > 0 && totalPassengers >= MAX_TOTAL_PASSENGERS) return;
    setAdults(next);
    if (infants > next) setInfants(next);
  };

  const handleChildrenChange = (delta: number) => {
    const next = children + delta;
    if (next < 0) return;
    if (delta > 0 && totalPassengers >= MAX_TOTAL_PASSENGERS) return;
    setChildren(next);
  };

  const handleInfantsChange = (delta: number) => {
    const next = infants + delta;
    if (next < 0 || next > adults) return;
    if (delta > 0 && totalPassengers >= MAX_TOTAL_PASSENGERS) return;
    setInfants(next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!origin) {
      toast.error(t("flights.errOrigin"));
      setActivePopover("origin");
      return;
    }

    if (!destination) {
      toast.error(t("flights.errDest"));
      setActivePopover("destination");
      return;
    }

    if (
      origin.locationType === destination.locationType &&
      origin.code === destination.code
    ) {
      toast.error(t("flights.errSame"));
      return;
    }

    if (!isValidDateString(departureDate) || departureDate < minTodayUtc) {
      toast.error(t("flights.errDep"));
      return;
    }

    if (tripType === TripType.RoundTrip) {
      if (!isValidDateString(returnDate) || returnDate < departureDate) {
        toast.error(t("flights.errRet"));
        return;
      }
    }

    if (adults < 1 || totalPassengers > MAX_TOTAL_PASSENGERS || infants > adults) {
      toast.error(t("flights.errPax"));
      return;
    }

    setActivePopover("none");

    const params = new URLSearchParams();
    params.set("tripType", String(tripType));
    params.set("originType", String(origin.locationType));
    params.set("originCode", origin.code);
    params.set("destinationType", String(destination.locationType));
    params.set("destinationCode", destination.code);
    params.set("departureDate", departureDate);
    if (tripType === TripType.RoundTrip) {
      params.set("returnDate", returnDate);
    }
    params.set("adults", String(adults));
    params.set("children", String(children));
    params.set("infants", String(infants));
    params.set("cabinClass", String(cabinClass));
    params.set("page", "1");

    router.push(`/flights?${params.toString()}`);
  };

  const passengerSummary = `${totalPassengers} ${
    totalPassengers === 1
      ? t("flights.travelerOne")
      : t("flights.travelerMany")
  }, ${cabinLabel(cabinClass)}`;

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-5xl rounded-2xl border border-[#E4E8EE] bg-white p-3 shadow-lg shadow-slate-900/10"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E8EE] px-1 pb-2.5 mb-2">
        <div className="inline-flex rounded-xl bg-[#F7F8FA] p-1 border border-[#E4E8EE]">
          <button
            type="button"
            onClick={() => setTripType(TripType.RoundTrip)}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              tripType === TripType.RoundTrip
                ? "bg-[#0B3B59] text-white"
                : "text-[#526074] hover:text-[#0F172A]"
            }`}
          >
            {t("flights.roundTrip")}
          </button>
          <button
            type="button"
            onClick={() => setTripType(TripType.OneWay)}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              tripType === TripType.OneWay
                ? "bg-[#0B3B59] text-white"
                : "text-[#526074] hover:text-[#0F172A]"
            }`}
          >
            {t("flights.oneWay")}
          </button>
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-[#526074]">
          <span>{t("flights.cabin")}</span>
          <select
            aria-label={t("flights.cabin")}
            value={cabinClass}
            onChange={(e) => setCabinClass(Number(e.target.value) as CabinClass)}
            className="rounded-lg border border-[#E4E8EE] bg-[#F7F8FA] px-2.5 py-1 text-xs font-semibold text-[#0F172A] focus:border-[#0B3B59] focus:bg-white focus:outline-none"
          >
            <option value={CabinClass.Economy}>{t("flights.cabinEconomy")}</option>
            <option value={CabinClass.PremiumEconomy}>{t("flights.cabinPremium")}</option>
            <option value={CabinClass.Business}>{t("flights.cabinBusiness")}</option>
            <option value={CabinClass.First}>{t("flights.cabinFirst")}</option>
          </select>
        </label>
      </div>

      <div
        className={`grid grid-cols-1 items-stretch divide-y divide-[#E4E8EE] lg:divide-x lg:divide-y-0 ${
          tripType === TripType.RoundTrip
            ? "lg:grid-cols-[1.4fr_auto_1.4fr_0.95fr_0.95fr_1.2fr_auto]"
            : "lg:grid-cols-[1.3fr_auto_1.3fr_1.1fr_1.25fr_auto]"
        }`}
      >
        <div className="flex items-center">
          <FlightLocationAutocomplete
            id="flight-origin"
            label={t("flights.from")}
            placeholder={t("flights.cityOrAirport")}
            icon="origin"
            value={origin}
            onChange={setOrigin}
            isOpen={activePopover === "origin"}
            onOpenChange={(open) => setActivePopover(open ? "origin" : "none")}
            onSelect={() => {
              if (!destination) setActivePopover("destination");
              else setActivePopover("none");
            }}
          />
        </div>

        <div className="hidden lg:flex items-center justify-center px-1 border-r-0!">
          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap origin and destination"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E4E8EE] bg-[#F7F8FA] text-[#0B3B59] transition-colors hover:bg-[#E4E8EE]/70 cursor-pointer"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center">
          <FlightLocationAutocomplete
            id="flight-destination"
            label={t("flights.to")}
            placeholder={t("flights.cityOrAirport")}
            icon="destination"
            value={destination}
            onChange={setDestination}
            isOpen={activePopover === "destination"}
            onOpenChange={(open) =>
              setActivePopover(open ? "destination" : "none")
            }
            onSelect={() => setActivePopover("departure")}
          />
        </div>

        <div className="flex items-center">
          <DatePicker
            id="flight-departure"
            name="departureDate"
            label={t("flights.departure")}
            variant="segment"
            value={departureDate}
            minDate={minTodayUtc}
            rangeStart={departureDate}
            rangeEnd={tripType === TripType.RoundTrip ? returnDate : departureDate}
            isOpen={activePopover === "departure"}
            onOpenChange={(open) =>
              setActivePopover(open ? "departure" : "none")
            }
            onChange={(nextDep) => {
              setDepartureDate(nextDep);
              if (
                tripType === TripType.RoundTrip &&
                (!returnDate || returnDate < nextDep)
              ) {
                setReturnDate(addUtcDays(nextDep, 7));
              }
              setActivePopover(
                tripType === TripType.RoundTrip ? "return" : "none",
              );
            }}
          />
        </div>

        {tripType === TripType.RoundTrip && (
          <div className="flex items-center">
            <DatePicker
              id="flight-return"
              name="returnDate"
              label={t("flights.return")}
              variant="segment"
              value={returnDate}
              minDate={departureDate || minTodayUtc}
              rangeStart={departureDate}
              rangeEnd={returnDate}
              isOpen={activePopover === "return"}
              onOpenChange={(open) => setActivePopover(open ? "return" : "none")}
              onChange={(nextRet) => {
                setReturnDate(nextRet);
                setActivePopover("none");
              }}
            />
          </div>
        )}

        <div ref={passengersRef} className="relative flex items-center">
          <button
            id="flight-passengers-trigger"
            type="button"
            aria-haspopup="dialog"
            aria-expanded={activePopover === "passengers"}
            onClick={() =>
              setActivePopover((prev) =>
                prev === "passengers" ? "none" : "passengers",
              )
            }
            className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-[#F7F8FA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3B59]/25"
          >
            <Users className="h-4 w-4 shrink-0 text-[#0B3B59]" />
            <div className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold text-[#526074]">
                {t("flights.travelersCabin")}
              </span>
              <span className="block truncate text-sm font-medium text-[#0F172A]">
                {passengerSummary}
              </span>
            </div>
          </button>

          {activePopover === "passengers" && (
            <div className="voyago-panel-reveal absolute right-0 top-full z-50 mt-3 w-80 rounded-2xl border border-[#E4E8EE] bg-white p-4 shadow-xl shadow-slate-900/10">
              <div className="flex flex-col gap-3.5 text-sm">
                <PassengerRow
                  title={t("flights.paxAdults")}
                  subtitle={t("flights.adultsHint")}
                  value={adults}
                  disableMinus={adults <= 1}
                  disablePlus={totalPassengers >= MAX_TOTAL_PASSENGERS}
                  onMinus={() => handleAdultsChange(-1)}
                  onPlus={() => handleAdultsChange(1)}
                />
                <div className="border-t border-[#E4E8EE] pt-3">
                  <PassengerRow
                    title={t("flights.children")}
                    subtitle={t("flights.childrenHint")}
                    value={children}
                    disableMinus={children <= 0}
                    disablePlus={totalPassengers >= MAX_TOTAL_PASSENGERS}
                    onMinus={() => handleChildrenChange(-1)}
                    onPlus={() => handleChildrenChange(1)}
                  />
                </div>
                <div className="border-t border-[#E4E8EE] pt-3">
                  <PassengerRow
                    title={t("flights.infants")}
                    subtitle={t("flights.infantsHint")}
                    value={infants}
                    disableMinus={infants <= 0}
                    disablePlus={
                      infants >= adults || totalPassengers >= MAX_TOTAL_PASSENGERS
                    }
                    onMinus={() => handleInfantsChange(-1)}
                    onPlus={() => handleInfantsChange(1)}
                  />
                </div>

                <p className="text-[11px] text-[#526074]">
                  {t("flights.passengerCapHint")}
                </p>

                <button
                  type="button"
                  onClick={() => setActivePopover("none")}
                  className="rounded-lg bg-[#F7F8FA] py-1.5 text-xs font-semibold text-[#0B3B59] hover:bg-[#E4E8EE]/60 cursor-pointer"
                >
                  {t("common.done")}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center pt-2 lg:pl-2 lg:pt-0">
          <button
            type="submit"
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B3B59] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#082D45] cursor-pointer lg:w-auto"
          >
            <Search className="h-4 w-4" />
            <span>{t("common.search")}</span>
          </button>
        </div>
      </div>
    </form>
  );
}

interface PassengerRowProps {
  title: string;
  subtitle: string;
  value: number;
  disableMinus: boolean;
  disablePlus: boolean;
  onMinus: () => void;
  onPlus: () => void;
}

function PassengerRow({
  title,
  subtitle,
  value,
  disableMinus,
  disablePlus,
  onMinus,
  onPlus,
}: PassengerRowProps) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="font-semibold text-[#0F172A]">{title}</p>
        <p className="text-xs text-[#526074]">{subtitle}</p>
      </div>
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          aria-label={`Decrease ${title.toLowerCase()}`}
          disabled={disableMinus}
          onClick={onMinus}
          className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E4E8EE] text-[#0F172A] hover:bg-[#F7F8FA] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="w-6 text-center font-semibold tabular-nums">
          {value}
        </span>
        <button
          type="button"
          aria-label={`Increase ${title.toLowerCase()}`}
          disabled={disablePlus}
          onClick={onPlus}
          className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E4E8EE] text-[#0F172A] hover:bg-[#F7F8FA] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
