import { apiClient } from "@/lib/api-client";
import {
  BookingDetails,
  BookingListItem,
  BookingStatus,
  CancelBookingResponse,
  CreateFlightBookingPayload,
  CreateHotelBookingPayload,
  Payment,
  ProcessDemoPaymentPayload,
} from "./types";

export const bookingsApi = {
  createHotelBooking: (
    payload: CreateHotelBookingPayload,
  ): Promise<BookingDetails> => {
    return apiClient<BookingDetails>("/bookings/hotel", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  createFlightBooking: (
    payload: CreateFlightBookingPayload,
  ): Promise<BookingDetails> => {
    return apiClient<BookingDetails>("/bookings/flight", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getMyBookings: (status?: BookingStatus | null): Promise<BookingListItem[]> => {
    const query = status != null ? `?status=${status}` : "";
    return apiClient<BookingListItem[]>(`/bookings${query}`, {
      cache: "no-store",
    });
  },

  getById: (id: string): Promise<BookingDetails> => {
    return apiClient<BookingDetails>(`/bookings/${encodeURIComponent(id)}`, {
      cache: "no-store",
    });
  },

  cancel: (id: string, reason?: string): Promise<CancelBookingResponse> => {
    return apiClient<CancelBookingResponse>(
      `/bookings/${encodeURIComponent(id)}/cancel`,
      {
        method: "POST",
        body: JSON.stringify({ reason: reason?.trim() || null }),
      },
    );
  },
};

export const paymentsApi = {
  checkout: (payload: ProcessDemoPaymentPayload): Promise<Payment> => {
    return apiClient<Payment>("/payments/checkout", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getById: (id: string): Promise<Payment> => {
    return apiClient<Payment>(`/payments/${encodeURIComponent(id)}`, {
      cache: "no-store",
    });
  },
};
