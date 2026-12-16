import { AmenityCategory, AmenityScope, Money } from "@/types";

export enum PropertyType {
  Hotel = 1,
  Resort = 2,
  Apartment = 3,
  Villa = 4,
  BoutiqueHotel = 5,
  Hostel = 6,
}

export enum MealPlan {
  RoomOnly = 1,
  BreakfastIncluded = 2,
  HalfBoard = 3,
  FullBoard = 4,
  AllInclusive = 5,
}

export enum CancellationType {
  FreeCancellation = 1,
  PartialRefund = 2,
  NonRefundable = 3,
}

export enum HotelSortBy {
  Recommended = 0,
  PriceAsc = 1,
  PriceDesc = 2,
  RatingDesc = 3,
  ReviewsDesc = 4,
  DistanceAsc = 5,
}

export interface SearchHotelsParams {
  destination?: string | null;
  checkIn: string;
  checkOut: string;
  adults?: number;
  children?: number;
  rooms?: number;
  minPrice?: number | null;
  maxPrice?: number | null;
  starRatings?: number[] | null;
  propertyTypes?: PropertyType[] | null;
  amenityCodes?: string[] | null;
  freeCancellationOnly?: boolean;
  sortBy?: HotelSortBy;
  page?: number;
  pageSize?: number;
}

export interface GetRoomOffersParams {
  checkIn: string;
  checkOut: string;
  adults?: number;
  children?: number;
  rooms?: number;
}

export interface DestinationListItem {
  id: string;
  name: string;
  country: string;
  countryCode: string;
  slug: string;
  imageUrl: string | null;
  isFeatured: boolean;
  activeHotelCount: number;
}

export interface GetDestinationsParams {
  search?: string;
  featuredOnly?: boolean;
  limit?: number;
}

export interface GetHotelDetailsParams {
  idOrSlug: string;
}

export interface HotelSearchItem {
  id: string;
  name: string;
  slug: string;
  destinationName: string;
  country: string;
  propertyType: PropertyType;
  starRating: number;
  city: string;
  district: string | null;
  distanceToCenterKm: number;
  averageRating: number;
  reviewCount: number;
  primaryImageUrl: string | null;
  lowestNightlyPrice: Money;
  lowestTotalPrice: Money;
  hasFreeCancellation: boolean;
  highlightAmenityCodes: string[];
}

export interface CancellationPolicy {
  type: CancellationType;
  freeCancellationDaysBeforeCheckIn: number | null;
  penaltyPercentage: number | null;
}

export interface RoomOffer {
  offerId: string;
  hotelId: string;
  roomTypeId: string;
  roomTypeName: string;
  ratePlanCode: string;
  ratePlanName: string;
  mealPlan: MealPlan;
  cancellationPolicy: CancellationPolicy;
  nightlyPrice: Money;
  baseSubtotal: Money;
  taxesAndFees: Money;
  totalPrice: Money;
  availableRoomCount: number;
  expiresAtUtc: string;
}

export interface HotelImage {
  id: string;
  roomTypeId: string | null;
  url: string;
  altText: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface Amenity {
  id: string;
  code: string;
  name: string;
  category: AmenityCategory;
  scope: AmenityScope;
  iconKey: string;
}

export interface RoomTypeDetails {
  id: string;
  name: string;
  description: string;
  maxAdults: number;
  maxChildren: number;
  maxTotalGuests: number;
  sizeSqm: number | null;
  bedConfiguration: string;
  baseNightlyPrice: Money;
  totalRoomCount: number;
  amenities: Amenity[];
}

export interface HotelDetails {
  id: string;
  destinationId: string;
  destinationName: string;
  destinationSlug: string;
  name: string;
  slug: string;
  description: string;
  propertyType: PropertyType;
  starRating: number;
  country: string;
  city: string;
  district: string | null;
  street: string;
  postalCode: string | null;
  latitude: number;
  longitude: number;
  checkInTime: string;
  checkOutTime: string;
  averageRating: number;
  reviewCount: number;
  images: HotelImage[];
  amenities: Amenity[];
  roomTypes: RoomTypeDetails[];
}
