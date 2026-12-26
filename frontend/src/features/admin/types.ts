import {
  BookingStatus,
  BookingType,
  DemoPaymentScenario,
  PaymentStatus,
  Refund,
} from "@/features/bookings/types";
import { PropertyType } from "@/features/hotels/types";
import { AmenityCategory, AmenityScope, Money } from "@/types";

export enum HotelStatus {
  Draft = 1,
  Active = 2,
  Inactive = 3,
}

export enum ReviewStatus {
  Published = 1,
  Hidden = 2,
}

export enum AdminUserRole {
  User = 1,
  Admin = 2,
}

export interface AdminStatusCount {
  status: BookingStatus;
  count: number;
}

export interface AdminBookingListItem {
  id: string;
  bookingReference: string;
  bookingType: BookingType;
  status: BookingStatus;
  totalAmount: Money;
  customerEmail: string;
  customerName?: string | null;
  summaryTitle: string;
  subTitle?: string | null;
  startDateUtc?: string | null;
  createdAtUtc: string;
  latestPaymentStatus?: PaymentStatus | null;
}

export interface AdminPaymentListItem {
  id: string;
  bookingId: string;
  bookingReference: string;
  bookingType: BookingType;
  customerEmail: string;
  amount: Money;
  status: PaymentStatus;
  providerCode: string;
  providerTransactionId?: string | null;
  demoScenario: DemoPaymentScenario;
  failureReason?: string | null;
  processedAtUtc?: string | null;
  createdAtUtc: string;
  refunds: Refund[];
}

export interface AdminOverview {
  totalBookings: number;
  confirmedBookings: number;
  pendingBookings: number;
  cancelledOrRefundedBookings: number;
  hotelBookingsCount: number;
  flightBookingsCount: number;
  grossRevenueUsd: number;
  refundedTotalUsd: number;
  netRevenueUsd: number;
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  totalHotels: number;
  activeHotels: number;
  draftHotels: number;
  totalDestinations: number;
  totalAirlines: number;
  totalAirports: number;
  totalReviews: number;
  hiddenReviews: number;
  failedPaymentsCount: number;
  bookingsByStatus: AdminStatusCount[];
  recentBookings: AdminBookingListItem[];
  recentPayments: AdminPaymentListItem[];
}

export interface AdminUserListItem {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  phoneNumber?: string | null;
  role: AdminUserRole;
  isActive: boolean;
  preferredCurrency: string;
  bookingsCount: number;
  reviewsCount: number;
  createdAtUtc: string;
}

export interface AdminReviewListItem {
  id: string;
  hotelId: string;
  hotelName: string;
  hotelSlug: string;
  bookingId: string;
  bookingReference: string;
  userId: string;
  authorEmail: string;
  authorName?: string | null;
  rating: number;
  title: string;
  comment: string;
  status: ReviewStatus;
  moderationNote?: string | null;
  createdAtUtc: string;
  updatedAtUtc?: string | null;
}

export interface AdminHotelListItem {
  id: string;
  name: string;
  slug: string;
  destinationId: string;
  destinationName: string;
  country: string;
  propertyType: PropertyType;
  starRating: number;
  status: HotelStatus;
  roomTypesCount: number;
  activeRoomTypesCount: number;
  minNightlyPriceUsd?: number | null;
  averageRating: number;
  reviewCount: number;
  primaryImageUrl?: string | null;
  updatedAtUtc?: string | null;
}

export interface AdminRoomType {
  id: string;
  name: string;
  description: string;
  maxAdults: number;
  maxChildren: number;
  maxTotalGuests: number;
  sizeSqm?: number | null;
  bedConfiguration: string;
  baseNightlyPriceUsd: number;
  currency: string;
  totalRoomCount: number;
  isActive: boolean;
  amenityIds: string[];
}

export interface AdminHotelImage {
  id: string;
  roomTypeId?: string | null;
  url: string;
  altText: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface AdminHotelDetail {
  id: string;
  destinationId: string;
  destinationName: string;
  name: string;
  slug: string;
  description: string;
  propertyType: PropertyType;
  starRating: number;
  country: string;
  city: string;
  district?: string | null;
  street: string;
  postalCode?: string | null;
  latitude: number;
  longitude: number;
  checkInTime: string;
  checkOutTime: string;
  status: HotelStatus;
  averageRating: number;
  reviewCount: number;
  roomTypes: AdminRoomType[];
  images: AdminHotelImage[];
  amenityIds: string[];
}

export interface AdminAmenity {
  id: string;
  code: string;
  name: string;
  category: AmenityCategory;
  scope: AmenityScope;
  iconKey: string;
}

export interface AdminDestinationListItem {
  id: string;
  name: string;
  country: string;
  countryCode: string;
  slug: string;
  latitude: number;
  longitude: number;
  description?: string | null;
  imageUrl?: string | null;
  isFeatured: boolean;
  hotelsCount: number;
}

export interface AdminAirline {
  id: string;
  name: string;
  iataCode: string;
  icaoCode?: string | null;
  logoUrl?: string | null;
  isActive: boolean;
}

export interface AdminAirport {
  id: string;
  cityId: string;
  cityName: string;
  countryName: string;
  countryIsoCode: string;
  name: string;
  iataCode: string;
  icaoCode?: string | null;
  timeZoneId: string;
  latitude: number;
  longitude: number;
  isActive: boolean;
}

export interface AdminCityLookup {
  id: string;
  name: string;
  iataCode?: string | null;
  countryName: string;
  countryIsoCode: string;
}

export interface UpsertAdminHotelPayload {
  destinationId: string;
  name: string;
  slug: string;
  description: string;
  propertyType: PropertyType;
  starRating: number;
  country: string;
  city: string;
  district?: string | null;
  street: string;
  postalCode?: string | null;
  latitude: number;
  longitude: number;
  checkInTime: string;
  checkOutTime: string;
  amenityIds?: string[];
}

export interface UpsertAdminRoomTypePayload {
  name: string;
  description: string;
  maxAdults: number;
  maxChildren: number;
  maxTotalGuests: number;
  bedConfiguration: string;
  baseNightlyPriceUsd: number;
  totalRoomCount: number;
  sizeSqm?: number | null;
  amenityIds?: string[];
}

export interface AddAdminHotelImagePayload {
  url: string;
  altText: string;
  sortOrder: number;
  isPrimary: boolean;
  roomTypeId?: string | null;
}

export interface UpsertAdminDestinationPayload {
  name: string;
  country: string;
  countryCode: string;
  slug: string;
  latitude: number;
  longitude: number;
  description?: string | null;
  imageUrl?: string | null;
  isFeatured: boolean;
}

export interface UpsertAdminAirlinePayload {
  name: string;
  iataCode: string;
  icaoCode?: string | null;
  logoUrl?: string | null;
  isActive: boolean;
}

export interface UpsertAdminAirportPayload {
  cityId: string;
  name: string;
  iataCode: string;
  icaoCode?: string | null;
  timeZoneId: string;
  latitude: number;
  longitude: number;
  isActive: boolean;
}
