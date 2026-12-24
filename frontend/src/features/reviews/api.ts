import { apiClient } from "@/lib/api-client";
import {
  CreateReviewPayload,
  HotelReviewsSummary,
  MyReview,
  UpdateReviewPayload,
} from "./types";

export const reviewsApi = {
  getHotelReviews: (
    hotelId: string,
    page = 1,
    pageSize = 6,
  ): Promise<HotelReviewsSummary> => {
    const query = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
    });
    return apiClient<HotelReviewsSummary>(
      `/reviews/hotel/${encodeURIComponent(hotelId)}?${query.toString()}`,
      { cache: "no-store" },
    );
  },

  getMine: (): Promise<MyReview[]> => {
    return apiClient<MyReview[]>("/reviews/my", { cache: "no-store" });
  },

  create: (payload: CreateReviewPayload): Promise<MyReview> => {
    return apiClient<MyReview>("/reviews", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update: (id: string, payload: UpdateReviewPayload): Promise<MyReview> => {
    return apiClient<MyReview>(`/reviews/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  remove: (id: string): Promise<void> => {
    return apiClient<void>(`/reviews/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};
