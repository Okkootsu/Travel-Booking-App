import {
  BaggageAllowance,
  CabinClass,
  FareDetails,
  FlightFareType,
  FlightItinerary,
  FlightLocationType,
  PassengerPriceBreakdown,
  PassengerType,
  TripType,
} from "@/features/flights/types";
import { CancellationPolicy, MealPlan } from "@/features/hotels/types";
import { Money } from "@/types";

export enum BookingType {
  Hotel = 1,
  Flight = 2,
}

export enum BookingStatus {
  Pending = 1,
  Confirmed = 2,
  Cancelled = 3,
  Failed = 4,
  RefundPending = 5,
  Refunded = 6,
}

export enum PaymentStatus {
  Pending = 1,
  Succeeded = 2,
  Failed = 3,
  Refunded = 4,
}

export enum RefundStatus {
  Pending = 1,
  Succeeded = 2,
  Failed = 3,
}

export enum DemoPaymentScenario {
  Success = 1,
  Failed = 2,
  Pending = 3,
}

export interface BookingGuestInput {
  firstName: string;
  lastName: string;
  email: string | null;
  isPrimary: boolean;
}

export interface BookingPassengerInput {
  passengerType: PassengerType;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  email: string | null;
  isPrimary: boolean;
}

export interface CreateFlightBookingPayload {
  offerId: string;
  tripType: TripType;
  originType: FlightLocationType;
  originCode: string;
  destinationType: FlightLocationType;
  destinationCode: string;
  departureDate: string;
  returnDate: string | null;
  cabinClass: CabinClass;
  expectedTotalAmount: number | null;
  expectedCurrency: string | null;
  contactEmail: string;
  contactPhone: string;
  specialRequests: string | null;
  passengers: BookingPassengerInput[];
}

export interface BookingPassenger {
  id: string;
  passengerType: PassengerType;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  email: string | null;
  isPrimaryPassenger: boolean;
}

export interface FlightBookingListSummary {
  tripType: TripType;
  cabinClass: CabinClass;
  originAirportCode: string;
  originCityName: string;
  destinationAirportCode: string;
  destinationCityName: string;
  departureAtUtc: string;
  returnDepartureAtUtc: string | null;
  primaryAirlineCode: string;
  primaryAirlineName: string;
  passengerCount: number;
  outboundStops: number;
  fareType: FlightFareType;
  demoTicketReference: string | null;
}

export interface FlightBookingSnapshot {
  tripType: TripType;
  cabinClass: CabinClass;
  providerCode: string;
  offerId: string;
  demoTicketReference: string | null;
  originAirportCode: string;
  originCityName: string;
  destinationAirportCode: string;
  destinationCityName: string;
  departureAtUtc: string;
  returnDepartureAtUtc: string | null;
  primaryAirlineCode: string;
  primaryAirlineName: string;
  passengerCount: number;
  outboundStops: number;
  fareDetails: FareDetails;
  baseFare: Money;
  taxesAndFees: Money;
  totalPrice: Money;
  passengerFares: PassengerPriceBreakdown[];
  baggageAllowances: BaggageAllowance[];
  itineraries: FlightItinerary[];
  passengers: BookingPassenger[];
}

export interface CreateHotelBookingPayload {
  hotelId: string;
  roomTypeId: string;
  ratePlanCode: string;
  offerId: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  rooms: number;
  contactEmail: string;
  contactPhone: string;
  specialRequests: string | null;
  guests: BookingGuestInput[];
}

export interface BookingGuest {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  isPrimaryGuest: boolean;
}

export interface HotelBookingSnapshot {
  hotelId: string;
  roomTypeId: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  adults: number;
  children: number;
  rooms: number;
  hotelName: string;
  hotelAddress: string;
  roomTypeName: string;
  ratePlanCode: string;
  ratePlanName: string;
  mealPlan: MealPlan;
  cancellationPolicy: CancellationPolicy;
  baseSubtotal: Money;
  taxesAndFees: Money;
  totalPrice: Money;
  providerCode: string;
  offerId: string;
}

export interface Refund {
  id: string;
  amount: Money;
  status: RefundStatus;
  reason: string;
  providerRefundId: string | null;
  processedAtUtc: string | null;
}

export interface Payment {
  id: string;
  bookingId: string;
  amount: Money;
  status: PaymentStatus;
  providerCode: string;
  providerTransactionId: string | null;
  demoScenario: DemoPaymentScenario;
  failureReason: string | null;
  createdAtUtc: string;
  processedAtUtc: string | null;
  refunds: Refund[];
}

export interface BookingListItem {
  id: string;
  bookingReference: string;
  bookingType: BookingType;
  status: BookingStatus;
  totalAmount: Money;
  hotelName: string | null;
  roomTypeName: string | null;
  checkIn: string | null;
  checkOut: string | null;
  rooms: number | null;
  createdAtUtc: string;
  flightSummary?: FlightBookingListSummary | null;
}

export interface BookingDetails {
  id: string;
  bookingReference: string;
  bookingType: BookingType;
  status: BookingStatus;
  totalAmount: Money;
  contactEmail: string;
  contactPhone: string;
  specialRequests: string | null;
  createdAtUtc: string;
  confirmedAtUtc: string | null;
  cancelledAtUtc: string | null;
  cancellationReason: string | null;
  hotelDetail: HotelBookingSnapshot | null;
  guests: BookingGuest[];
  latestPayment: Payment | null;
  flightDetail?: FlightBookingSnapshot | null;
}

export interface CancelBookingResponse {
  bookingId: string;
  bookingReference: string;
  status: BookingStatus;
  refundedAmount: Money;
  providerRefundId: string | null;
  cancelledAtUtc: string;
}

export interface ProcessDemoPaymentPayload {
  bookingId: string;
  scenario: DemoPaymentScenario;
}

export function getBookingStatusLabel(status: BookingStatus): string {
  switch (status) {
    case BookingStatus.Pending:
      return "Pending payment";
    case BookingStatus.Confirmed:
      return "Confirmed";
    case BookingStatus.Cancelled:
      return "Cancelled";
    case BookingStatus.Failed:
      return "Failed";
    case BookingStatus.RefundPending:
      return "Refund pending";
    case BookingStatus.Refunded:
      return "Refunded";
    default:
      return "Unknown";
  }
}

export function getBookingStatusBadgeClass(status: BookingStatus): string {
  switch (status) {
    case BookingStatus.Confirmed:
      return "bg-[#0E7C7B]/12 text-[#0E7C7B]";
    case BookingStatus.Pending:
    case BookingStatus.RefundPending:
      return "bg-amber-100 text-amber-800";
    case BookingStatus.Refunded:
    case BookingStatus.Cancelled:
      return "bg-[#F7F8FA] text-[#526074] border border-[#E4E8EE]";
    case BookingStatus.Failed:
      return "bg-red-100 text-red-700";
    default:
      return "bg-[#F7F8FA] text-[#526074]";
  }
}

export function getPaymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case PaymentStatus.Pending:
      return "Pending";
    case PaymentStatus.Succeeded:
      return "Succeeded";
    case PaymentStatus.Failed:
      return "Failed";
    case PaymentStatus.Refunded:
      return "Refunded";
    default:
      return "Unknown";
  }
}
