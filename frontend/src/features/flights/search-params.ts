import { isValidDateString } from "@/features/hotels/search-params";
import {
  CabinClass,
  FlightLocationType,
  FlightOffer,
  FlightSearchCriteria,
  FlightSortBy,
  SearchFlightsParams,
  TripType,
} from "./types";

function getSingle(raw: string | string[] | undefined): string | undefined {
  return Array.isArray(raw) ? raw[0] : raw;
}

function parseIntInRange(
  raw: string | string[] | undefined,
  fallback: number,
  min: number,
  max: number,
): number {
  const val = getSingle(raw);
  if (!val) return fallback;
  const num = Number(val);
  if (!Number.isInteger(num) || num < min || num > max) return fallback;
  return num;
}

function parseOptionalIntInRange(
  raw: string | string[] | undefined,
  min: number,
  max: number,
): number | null {
  const val = getSingle(raw);
  if (!val || val.trim() === "") return null;
  const num = Number(val);
  if (!Number.isInteger(num) || num < min || num > max) return null;
  return num;
}

function parseOptionalNonNegNumber(
  raw: string | string[] | undefined,
): number | null {
  const val = getSingle(raw);
  if (!val || val.trim() === "") return null;
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function parseAirlineCodes(raw: string | string[] | undefined): string[] {
  if (!raw) return [];
  const items = (Array.isArray(raw) ? raw : [raw])
    .flatMap((s) => s.split(","))
    .map((s) => s.trim().toUpperCase())
    .filter((s) => s.length === 2);
  return Array.from(new Set(items));
}

export function getDefaultFlightDates(): {
  departureDate: string;
  returnDate: string;
} {
  const now = new Date();
  const dep = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 7),
  );
  const ret = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 14),
  );
  return {
    departureDate: dep.toISOString().split("T")[0],
    returnDate: ret.toISOString().split("T")[0],
  };
}

export function parseFlightsSearchParams(
  raw: Record<string, string | string[] | undefined>,
): SearchFlightsParams {
  const defaults = getDefaultFlightDates();
  const todayUtc = new Date().toISOString().split("T")[0];

  const tripTypeNum = parseIntInRange(raw.tripType, TripType.RoundTrip, 1, 2);
  const tripType = tripTypeNum as TripType;

  const originType = parseIntInRange(
    raw.originType,
    FlightLocationType.City,
    1,
    2,
  ) as FlightLocationType;

  const destinationType = parseIntInRange(
    raw.destinationType,
    FlightLocationType.City,
    1,
    2,
  ) as FlightLocationType;

  const originCode = (getSingle(raw.originCode) ?? "").trim().toUpperCase();
  const destinationCode = (getSingle(raw.destinationCode) ?? "")
    .trim()
    .toUpperCase();

  const rawDep = getSingle(raw.departureDate);
  const departureDate =
    isValidDateString(rawDep) && rawDep >= todayUtc
      ? rawDep
      : defaults.departureDate;

  let returnDate: string | null = null;
  if (tripType === TripType.RoundTrip) {
    const rawRet = getSingle(raw.returnDate);
    if (isValidDateString(rawRet) && rawRet >= departureDate) {
      returnDate = rawRet;
    } else {
      const base = new Date(`${departureDate}T00:00:00Z`);
      base.setUTCDate(base.getUTCDate() + 7);
      returnDate = base.toISOString().split("T")[0];
    }
  }

  let adults = parseIntInRange(raw.adults, 1, 1, 9);
  let children = parseIntInRange(raw.children, 0, 0, 8);
  let infants = parseIntInRange(raw.infants, 0, 0, 9);

  if (infants > adults) infants = adults;
  if (adults + children + infants > 9) {
    const overflow = adults + children + infants - 9;
    if (children >= overflow) {
      children -= overflow;
    } else {
      const rem = overflow - children;
      children = 0;
      infants = Math.max(0, infants - rem);
      if (adults + infants > 9) {
        adults = Math.max(1, 9 - infants);
      }
    }
  }

  const cabinClass = parseIntInRange(
    raw.cabinClass,
    CabinClass.Economy,
    1,
    4,
  ) as CabinClass;

  const sortBy = parseIntInRange(
    raw.sortBy,
    FlightSortBy.PriceAsc,
    1,
    5,
  ) as FlightSortBy;

  const airlineCodes = parseAirlineCodes(raw.airlineCodes);
  const minPrice = parseOptionalNonNegNumber(raw.minPrice);
  const maxPrice = parseOptionalNonNegNumber(raw.maxPrice);
  const maxStops = parseOptionalIntInRange(raw.maxStops, 0, 2);
  const departureHourFrom = parseOptionalIntInRange(raw.departureHourFrom, 0, 23);
  const departureHourTo = parseOptionalIntInRange(raw.departureHourTo, 0, 23);
  const arrivalHourFrom = parseOptionalIntInRange(raw.arrivalHourFrom, 0, 23);
  const arrivalHourTo = parseOptionalIntInRange(raw.arrivalHourTo, 0, 23);
  const maxDurationMinutes = parseOptionalIntInRange(
    raw.maxDurationMinutes,
    30,
    3000,
  );
  const checkedBaggageOnly =
    getSingle(raw.checkedBaggageOnly)?.toLowerCase() === "true";

  return {
    tripType,
    originType,
    originCode,
    destinationType,
    destinationCode,
    departureDate,
    returnDate,
    adults,
    children,
    infants,
    cabinClass,
    airlineCodes,
    minPrice,
    maxPrice,
    maxStops,
    departureHourFrom,
    departureHourTo,
    arrivalHourFrom,
    arrivalHourTo,
    maxDurationMinutes,
    checkedBaggageOnly,
    sortBy,
    page: parseIntInRange(raw.page, 1, 1, 1000),
    pageSize: parseIntInRange(raw.pageSize, 12, 1, 50),
  };
}

export function buildFlightCheckoutUrl(
  offer: FlightOffer,
  criteria: FlightSearchCriteria,
): string {
  const params = new URLSearchParams();
  params.set("offerId", offer.offerId);
  params.set("tripType", String(criteria.tripType));
  params.set("originType", String(criteria.originType));
  params.set("originCode", criteria.originCode);
  params.set("destinationType", String(criteria.destinationType));
  params.set("destinationCode", criteria.destinationCode);
  params.set("departureDate", criteria.departureDate);
  if (criteria.returnDate) {
    params.set("returnDate", criteria.returnDate);
  }
  params.set("adults", String(criteria.adults));
  params.set("children", String(criteria.children));
  params.set("infants", String(criteria.infants));
  params.set("cabinClass", String(criteria.cabinClass));
  params.set("expectedTotal", String(offer.totalPrice.amount));
  params.set("expectedCurrency", offer.totalPrice.currency);
  return `/checkout/flight?${params.toString()}`;
}
