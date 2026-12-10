import {
  GetRoomOffersParams,
  HotelSortBy,
  PropertyType,
  SearchHotelsParams,
} from "./types";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function formatUtcDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

export function getDefaultDateRange(): { checkIn: string; checkOut: string } {
  const now = new Date();
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  const tomorrowUtc = new Date(todayUtc);
  tomorrowUtc.setUTCDate(todayUtc.getUTCDate() + 1);

  return {
    checkIn: formatUtcDate(todayUtc),
    checkOut: formatUtcDate(tomorrowUtc),
  };
}

export function isValidDateString(value?: string | null): value is string {
  if (!value || !DATE_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function normalizeAmenityCode(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function parseNumberList(raw: string | string[] | undefined): number[] {
  if (!raw) return [];

  const parts = (Array.isArray(raw) ? raw : [raw])
    .flatMap((item) => item.split(","))
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .map(Number)
    .filter((num) => Number.isInteger(num));

  return Array.from(new Set(parts));
}

export function parseStringList(raw: string | string[] | undefined): string[] {
  if (!raw) return [];

  const parts = (Array.isArray(raw) ? raw : [raw])
    .flatMap((item) => item.split(","))
    .map((item) => item.trim().toLowerCase())
    .filter((item) => item.length > 0);

  return Array.from(new Set(parts));
}

export function parseAmenityCodes(raw: string | string[] | undefined): string[] {
  if (!raw) return [];

  const parts = (Array.isArray(raw) ? raw : [raw])
    .flatMap((item) => item.split(","))
    .map(normalizeAmenityCode)
    .filter((item) => item.length > 0);

  return Array.from(new Set(parts));
}

function getSingleValue(raw: string | string[] | undefined): string | undefined {
  return Array.isArray(raw) ? raw[0] : raw;
}

function parseOptionalNonNegativeNumber(
  raw: string | string[] | undefined,
): number | null {
  const value = getSingleValue(raw);
  if (!value || value.trim() === "") return null;

  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function parsePositiveInt(
  raw: string | string[] | undefined,
  fallback: number,
  min = 1,
): number {
  const value = getSingleValue(raw);
  if (!value || value.trim() === "") return fallback;

  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= min ? parsed : fallback;
}

export function parseRoomOffersSearchParams(
  raw: Record<string, string | string[] | undefined>,
): GetRoomOffersParams {
  const defaults = getDefaultDateRange();
  const rawCheckIn = getSingleValue(raw.checkIn);
  const rawCheckOut = getSingleValue(raw.checkOut);

  let checkIn = defaults.checkIn;
  let checkOut = defaults.checkOut;

  if (isValidDateString(rawCheckIn) && isValidDateString(rawCheckOut)) {
    checkIn = rawCheckIn;
    checkOut = rawCheckOut;
  }

  return {
    checkIn,
    checkOut,
    adults: parsePositiveInt(raw.adults, 2, 1),
    children: parsePositiveInt(raw.children, 0, 0),
    rooms: parsePositiveInt(raw.rooms, 1, 1),
  };
}

export function buildStayQueryString(params: {
  checkIn: string;
  checkOut: string;
  adults?: number;
  children?: number;
  rooms?: number;
}): string {
  const query = new URLSearchParams();
  query.set("checkIn", params.checkIn);
  query.set("checkOut", params.checkOut);
  if (params.adults != null) query.set("adults", params.adults.toString());
  if (params.children != null) query.set("children", params.children.toString());
  if (params.rooms != null) query.set("rooms", params.rooms.toString());
  return query.toString();
}

export function parseHotelsSearchParams(
  raw: Record<string, string | string[] | undefined>,
): SearchHotelsParams {
  const stayParams = parseRoomOffersSearchParams(raw);
  const destinationValue = getSingleValue(raw.destination)?.trim();
  const starRatings = parseNumberList(raw.starRatings).filter(
    (r) => r >= 1 && r <= 5,
  );
  const propertyTypes = parseNumberList(raw.propertyTypes).filter(
    (t): t is PropertyType => t in PropertyType,
  );
  const amenityCodes = parseAmenityCodes(raw.amenityCodes);

  const rawSortBy = getSingleValue(raw.sortBy);
  const parsedSortBy =
    rawSortBy !== undefined && rawSortBy !== "" ? Number(rawSortBy) : NaN;
  const sortBy =
    Number.isInteger(parsedSortBy) && parsedSortBy in HotelSortBy
      ? (parsedSortBy as HotelSortBy)
      : HotelSortBy.Recommended;

  return {
    destination: destinationValue ? destinationValue : null,
    checkIn: stayParams.checkIn,
    checkOut: stayParams.checkOut,
    adults: stayParams.adults,
    children: stayParams.children,
    rooms: stayParams.rooms,
    minPrice: parseOptionalNonNegativeNumber(raw.minPrice),
    maxPrice: parseOptionalNonNegativeNumber(raw.maxPrice),
    starRatings: starRatings.length > 0 ? starRatings : null,
    propertyTypes: propertyTypes.length > 0 ? propertyTypes : null,
    amenityCodes: amenityCodes.length > 0 ? amenityCodes : null,
    freeCancellationOnly: getSingleValue(raw.freeCancellationOnly) === "true",
    sortBy,
    page: parsePositiveInt(raw.page, 1, 1),
    pageSize: parsePositiveInt(raw.pageSize, 12, 1),
  };
}
