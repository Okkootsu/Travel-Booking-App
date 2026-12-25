import { PagedResult } from "@/types";

export enum ReviewStatus {
  Published = 1,
  Hidden = 2,
}

export interface HotelReview {
  id: string;
  hotelId: string;
  bookingId: string;
  rating: number;
  title: string;
  comment: string;
  authorDisplayName: string;
  isOwnReview: boolean;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export interface RatingDistributionItem {
  rating: number;
  count: number;
}

export interface HotelReviewsSummary {
  hotelId: string;
  averageRating: number;
  totalCount: number;
  distribution: RatingDistributionItem[];
  reviews: PagedResult<HotelReview>;
}

export interface MyReview {
  id: string;
  hotelId: string;
  hotelName: string;
  hotelSlug: string;
  hotelImageUrl: string | null;
  bookingId: string;
  bookingReference: string;
  rating: number;
  title: string;
  comment: string;
  status: ReviewStatus;
  moderationNote: string | null;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export interface CreateReviewPayload {
  bookingId: string;
  rating: number;
  title: string;
  comment: string;
}

export interface UpdateReviewPayload {
  rating: number;
  title: string;
  comment: string;
}
