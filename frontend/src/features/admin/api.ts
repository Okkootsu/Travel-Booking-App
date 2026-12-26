import {
  BookingDetails,
  BookingStatus,
  BookingType,
  CancelBookingResponse,
  PaymentStatus,
} from "@/features/bookings/types";
import { PropertyType } from "@/features/hotels/types";
import { apiClient } from "@/lib/api-client";
import { PagedResult } from "@/types";
import {
  AddAdminHotelImagePayload,
  AdminAirline,
  AdminAirport,
  AdminAmenity,
  AdminBookingListItem,
  AdminCityLookup,
  AdminDestinationListItem,
  AdminHotelDetail,
  AdminHotelListItem,
  AdminOverview,
  AdminPaymentListItem,
  AdminReviewListItem,
  AdminUserListItem,
  AdminUserRole,
  HotelStatus,
  ReviewStatus,
  UpsertAdminAirlinePayload,
  UpsertAdminAirportPayload,
  UpsertAdminDestinationPayload,
  UpsertAdminHotelPayload,
  UpsertAdminRoomTypePayload,
} from "./types";

function buildQuery(params: Record<string, string | number | boolean | null | undefined>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== null && v !== undefined && v !== "") {
      sp.set(k, String(v));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

export const adminApi = {
  getOverview: () => apiClient<AdminOverview>("/admin/overview"),

  // Users
  getUsers: (params: {
    search?: string;
    role?: AdminUserRole | null;
    isActive?: boolean | null;
    page?: number;
    pageSize?: number;
  }) =>
    apiClient<PagedResult<AdminUserListItem>>(
      `/admin/users${buildQuery(params)}`,
    ),

  updateUser: (id: string, payload: { role: AdminUserRole; isActive: boolean }) =>
    apiClient<AdminUserListItem>(`/admin/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  // Bookings
  getBookings: (params: {
    search?: string;
    bookingType?: BookingType | null;
    status?: BookingStatus | null;
    page?: number;
    pageSize?: number;
  }) =>
    apiClient<PagedResult<AdminBookingListItem>>(
      `/admin/bookings${buildQuery(params)}`,
    ),

  getBookingById: (id: string) =>
    apiClient<BookingDetails>(`/admin/bookings/${id}`),

  cancelBooking: (id: string, reason?: string) =>
    apiClient<CancelBookingResponse>(`/admin/bookings/${id}/cancel`, {
      method: "POST",
      body: JSON.stringify({ reason: reason?.trim() || null }),
    }),

  // Payments
  getPayments: (params: {
    search?: string;
    status?: PaymentStatus | null;
    page?: number;
    pageSize?: number;
  }) =>
    apiClient<PagedResult<AdminPaymentListItem>>(
      `/admin/payments${buildQuery(params)}`,
    ),

  // Reviews
  getReviews: (params: {
    search?: string;
    status?: ReviewStatus | null;
    rating?: number | null;
    hotelId?: string | null;
    page?: number;
    pageSize?: number;
  }) =>
    apiClient<PagedResult<AdminReviewListItem>>(
      `/admin/reviews${buildQuery(params)}`,
    ),

  moderateReview: (
    id: string,
    payload: { status: ReviewStatus; moderationNote?: string | null },
  ) =>
    apiClient<void>(`/admin/reviews/${id}/moderate`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteReview: (id: string) =>
    apiClient<void>(`/admin/reviews/${id}`, {
      method: "DELETE",
    }),

  // Hotels
  getHotels: (params: {
    search?: string;
    status?: HotelStatus | null;
    destinationId?: string | null;
    propertyType?: PropertyType | null;
    page?: number;
    pageSize?: number;
  }) =>
    apiClient<PagedResult<AdminHotelListItem>>(
      `/admin/hotels${buildQuery(params)}`,
    ),

  getAmenities: () => apiClient<AdminAmenity[]>("/admin/hotels/amenities"),

  getHotelDetail: (id: string) =>
    apiClient<AdminHotelDetail>(`/admin/hotels/${id}`),

  createHotel: (payload: UpsertAdminHotelPayload) =>
    apiClient<AdminHotelDetail>("/admin/hotels", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateHotel: (id: string, payload: UpsertAdminHotelPayload) =>
    apiClient<AdminHotelDetail>(`/admin/hotels/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  changeHotelStatus: (id: string, status: HotelStatus) =>
    apiClient<AdminHotelDetail>(`/admin/hotels/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  addRoomType: (hotelId: string, payload: UpsertAdminRoomTypePayload) =>
    apiClient<AdminHotelDetail>(`/admin/hotels/${hotelId}/rooms`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateRoomType: (
    hotelId: string,
    roomTypeId: string,
    payload: UpsertAdminRoomTypePayload,
  ) =>
    apiClient<AdminHotelDetail>(
      `/admin/hotels/${hotelId}/rooms/${roomTypeId}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      },
    ),

  setRoomTypeActive: (hotelId: string, roomTypeId: string, isActive: boolean) =>
    apiClient<AdminHotelDetail>(
      `/admin/hotels/${hotelId}/rooms/${roomTypeId}/active`,
      {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
      },
    ),

  deleteRoomType: (hotelId: string, roomTypeId: string) =>
    apiClient<AdminHotelDetail>(
      `/admin/hotels/${hotelId}/rooms/${roomTypeId}`,
      {
        method: "DELETE",
      },
    ),

  addHotelImage: (hotelId: string, payload: AddAdminHotelImagePayload) =>
    apiClient<AdminHotelDetail>(`/admin/hotels/${hotelId}/images`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  setHotelPrimaryImage: (hotelId: string, imageId: string) =>
    apiClient<AdminHotelDetail>(
      `/admin/hotels/${hotelId}/images/${imageId}/primary`,
      {
        method: "PATCH",
      },
    ),

  deleteHotelImage: (hotelId: string, imageId: string) =>
    apiClient<AdminHotelDetail>(`/admin/hotels/${hotelId}/images/${imageId}`, {
      method: "DELETE",
    }),

  // Destinations
  getDestinations: (params: {
    search?: string;
    isFeatured?: boolean | null;
    page?: number;
    pageSize?: number;
  }) =>
    apiClient<PagedResult<AdminDestinationListItem>>(
      `/admin/destinations${buildQuery(params)}`,
    ),

  createDestination: (payload: UpsertAdminDestinationPayload) =>
    apiClient<AdminDestinationListItem>("/admin/destinations", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateDestination: (id: string, payload: UpsertAdminDestinationPayload) =>
    apiClient<AdminDestinationListItem>(`/admin/destinations/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  setDestinationFeatured: (id: string, isFeatured: boolean) =>
    apiClient<AdminDestinationListItem>(`/admin/destinations/${id}/featured`, {
      method: "PATCH",
      body: JSON.stringify({ isFeatured }),
    }),

  // Flight Catalog
  getCities: () => apiClient<AdminCityLookup[]>("/admin/flights/cities"),

  getAirlines: (params: {
    search?: string;
    isActive?: boolean | null;
    page?: number;
    pageSize?: number;
  }) =>
    apiClient<PagedResult<AdminAirline>>(
      `/admin/flights/airlines${buildQuery(params)}`,
    ),

  createAirline: (payload: UpsertAdminAirlinePayload) =>
    apiClient<AdminAirline>("/admin/flights/airlines", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateAirline: (id: string, payload: UpsertAdminAirlinePayload) =>
    apiClient<AdminAirline>(`/admin/flights/airlines/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  setAirlineActive: (id: string, isActive: boolean) =>
    apiClient<AdminAirline>(`/admin/flights/airlines/${id}/active`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    }),

  getAirports: (params: {
    search?: string;
    isActive?: boolean | null;
    cityId?: string | null;
    page?: number;
    pageSize?: number;
  }) =>
    apiClient<PagedResult<AdminAirport>>(
      `/admin/flights/airports${buildQuery(params)}`,
    ),

  createAirport: (payload: UpsertAdminAirportPayload) =>
    apiClient<AdminAirport>("/admin/flights/airports", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateAirport: (id: string, payload: UpsertAdminAirportPayload) =>
    apiClient<AdminAirport>(`/admin/flights/airports/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  setAirportActive: (id: string, isActive: boolean) =>
    apiClient<AdminAirport>(`/admin/flights/airports/${id}/active`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    }),
};
