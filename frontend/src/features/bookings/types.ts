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
      return "Ödeme Bekliyor";
    case BookingStatus.Confirmed:
      return "Onaylandı";
    case BookingStatus.Cancelled:
      return "İptal Edildi";
    case BookingStatus.Failed:
      return "Başarısız";
    case BookingStatus.RefundPending:
      return "İade Bekliyor";
    case BookingStatus.Refunded:
      return "İade Edildi";
    default:
      return "Bilinmiyor";
  }
}

export function getBookingStatusBadgeClass(status: BookingStatus): string {
  switch (status) {
    case BookingStatus.Confirmed:
      return "bg-emerald-100 text-emerald-800";
    case BookingStatus.Pending:
    case BookingStatus.RefundPending:
      return "bg-amber-100 text-amber-800";
    case BookingStatus.Refunded:
    case BookingStatus.Cancelled:
      return "bg-slate-200 text-slate-700";
    case BookingStatus.Failed:
      return "bg-red-100 text-red-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

export function getPaymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case PaymentStatus.Pending:
      return "Beklemede";
    case PaymentStatus.Succeeded:
      return "Başarılı";
    case PaymentStatus.Failed:
      return "Başarısız";
    case PaymentStatus.Refunded:
      return "İade Edildi";
    default:
      return "Bilinmiyor";
  }
}
