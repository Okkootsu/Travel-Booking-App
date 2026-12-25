import { Money } from "@/types";

export enum TripType {
  OneWay = 1,
  RoundTrip = 2,
}

export enum CabinClass {
  Economy = 1,
  PremiumEconomy = 2,
  Business = 3,
  First = 4,
}

export enum PassengerType {
  Adult = 1,
  Child = 2,
  Infant = 3,
}

export enum BaggageType {
  Cabin = 1,
  Checked = 2,
}

export enum FlightFareType {
  Basic = 1,
  Standard = 2,
  Flex = 3,
}

export enum ItineraryDirection {
  Outbound = 1,
  Inbound = 2,
}

export enum FlightLocationType {
  City = 1,
  Airport = 2,
}

export enum FlightSortBy {
  PriceAsc = 1,
  PriceDesc = 2,
  DurationAsc = 3,
  DepartureAsc = 4,
  ArrivalAsc = 5,
}

export interface FlightLocationOption {
  locationType: FlightLocationType;
  code: string;
  name: string;
  cityName: string;
  countryName: string;
  countryCode: string;
  sublabel: string | null;
  airportCount: number;
}

export interface Airline {
  id: string;
  iataCode: string;
  icaoCode: string | null;
  name: string;
  logoUrl: string | null;
}

export interface FareDetails {
  fareType: FlightFareType;
  fareFamilyName: string;
  isRefundable: boolean;
  freeCancellationHoursBeforeDeparture: number | null;
  refundPenaltyPercentage: number;
  isChangeable: boolean;
  seatSelectionIncluded: boolean;
}

export interface BaggageAllowance {
  type: BaggageType;
  quantity: number;
  maxWeightKg: number | null;
  description: string | null;
}

export interface PassengerPriceBreakdown {
  passengerType: PassengerType;
  count: number;
  unitBaseFare: Money;
  unitTaxesAndFees: Money;
  unitTotal: Money;
  lineTotal: Money;
}

export interface FlightSegment {
  segmentOrder: number;
  marketingAirlineCode: string;
  marketingAirlineName: string;
  operatingAirlineCode: string | null;
  operatingAirlineName: string | null;
  flightNumber: string;
  originAirportCode: string;
  originAirportName: string;
  originCityName: string;
  destinationAirportCode: string;
  destinationAirportName: string;
  destinationCityName: string;
  departureAtUtc: string;
  arrivalAtUtc: string;
  durationMinutes: number;
  cabinClass: CabinClass;
  aircraftType: string | null;
}

export interface FlightItinerary {
  itineraryOrder: number;
  direction: ItineraryDirection;
  totalDurationMinutes: number;
  stopsCount: number;
  segments: FlightSegment[];
}

export interface FlightOffer {
  offerId: string;
  providerCode: string;
  tripType: TripType;
  cabinClass: CabinClass;
  expiresAtUtc: string;
  fareDetails: FareDetails;
  baseFare: Money;
  taxesAndFees: Money;
  totalPrice: Money;
  passengerBreakdowns: PassengerPriceBreakdown[];
  baggageAllowances: BaggageAllowance[];
  itineraries: FlightItinerary[];
}

export interface FlightSearchCriteria {
  tripType: TripType;
  originType: FlightLocationType;
  originCode: string;
  destinationType: FlightLocationType;
  destinationCode: string;
  departureDate: string;
  returnDate: string | null;
  adults: number;
  children: number;
  infants: number;
  cabinClass: CabinClass;
}

export interface SearchFlightsParams extends FlightSearchCriteria {
  airlineCodes?: string[];
  minPrice?: number | null;
  maxPrice?: number | null;
  maxStops?: number | null;
  departureHourFrom?: number | null;
  departureHourTo?: number | null;
  arrivalHourFrom?: number | null;
  arrivalHourTo?: number | null;
  maxDurationMinutes?: number | null;
  checkedBaggageOnly?: boolean;
  sortBy?: FlightSortBy;
  page?: number;
  pageSize?: number;
}

export interface VerifyFlightOfferPayload {
  offerId: string;
  criteria: FlightSearchCriteria;
  expectedTotalAmount?: number | null;
  expectedCurrency?: string | null;
}

export function getCabinLabel(cabin: CabinClass): string {
  switch (cabin) {
    case CabinClass.PremiumEconomy:
      return "Premium Economy";
    case CabinClass.Business:
      return "Business";
    case CabinClass.First:
      return "First Class";
    default:
      return "Economy";
  }
}

export function getPassengerTypeLabel(
  type: PassengerType,
  plural = false,
): string {
  switch (type) {
    case PassengerType.Child:
      return plural ? "Children" : "Child";
    case PassengerType.Infant:
      return plural ? "Infants" : "Infant";
    default:
      return plural ? "Adults" : "Adult";
  }
}

export function getFareLabel(fareType: FlightFareType): string {
  switch (fareType) {
    case FlightFareType.Basic:
      return "Basic";
    case FlightFareType.Flex:
      return "Flex";
    default:
      return "Standard";
  }
}

export function getFareBadgeClass(fareType: FlightFareType): string {
  switch (fareType) {
    case FlightFareType.Flex:
      return "bg-[#0E7C7B]/12 text-[#0E7C7B] border border-[#0E7C7B]/20";
    case FlightFareType.Standard:
      return "bg-amber-50 text-amber-800 border border-amber-200";
    default:
      return "bg-[#F7F8FA] text-[#526074] border border-[#E4E8EE]";
  }
}

export function getCancellationSummary(fare: FareDetails): string {
  if (!fare.isRefundable || fare.fareType === FlightFareType.Basic) {
    return "Non-refundable";
  }
  if (
    fare.fareType === FlightFareType.Flex &&
    fare.freeCancellationHoursBeforeDeparture != null
  ) {
    return `Free cancellation up to ${fare.freeCancellationHoursBeforeDeparture}h before departure (${fare.refundPenaltyPercentage}% fee after)`;
  }
  return `Refundable with ${fare.refundPenaltyPercentage}% penalty before departure`;
}

export function formatDuration(
  minutes: number,
  locale: "en" | "tr" = "en",
): string {
  const safe = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (locale === "tr") {
    if (hours === 0) return `${mins}dk`;
    if (mins === 0) return `${hours}sa`;
    return `${hours}sa ${mins}dk`;
  }
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function formatUtcTime(isoString: string): string {
  const date = new Date(isoString);
  const h = String(date.getUTCHours()).padStart(2, "0");
  const m = String(date.getUTCMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

export function formatUtcDateShort(
  isoString: string,
  locale: "en" | "tr" = "en",
): string {
  const monthsEn = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const monthsTr = [
    "Oca",
    "Şub",
    "Mar",
    "Nis",
    "May",
    "Haz",
    "Tem",
    "Ağu",
    "Eyl",
    "Eki",
    "Kas",
    "Ara",
  ];
  const date = new Date(isoString);
  if (locale === "tr") {
    return `${date.getUTCDate()} ${monthsTr[date.getUTCMonth()]}`;
  }
  return `${monthsEn[date.getUTCMonth()]} ${date.getUTCDate()}`;
}

export function formatDayOffset(depIso: string, arrIso: string): string {
  const dep = new Date(depIso);
  const arr = new Date(arrIso);
  const depDay = Date.UTC(
    dep.getUTCFullYear(),
    dep.getUTCMonth(),
    dep.getUTCDate(),
  );
  const arrDay = Date.UTC(
    arr.getUTCFullYear(),
    arr.getUTCMonth(),
    arr.getUTCDate(),
  );
  const diff = Math.round((arrDay - depDay) / 86_400_000);
  return diff > 0 ? `+${diff}` : "";
}

export function formatMoney(money: Money): string {
  return `${money.amount.toFixed(2)} ${money.currency}`;
}

export function getMinutesBetween(startIso: string, endIso: string): number {
  const diff = Date.parse(endIso) - Date.parse(startIso);
  return Math.max(0, Math.round(diff / 60_000));
}
