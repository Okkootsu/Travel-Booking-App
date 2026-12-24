import { apiClient } from "@/lib/api-client";
import {
  AddWishlistItemPayload,
  ChangePasswordPayload,
  SavedPassenger,
  SavedPassengerPayload,
  UpdateProfilePayload,
  UserProfile,
  WishlistItem,
  WishlistItemType,
} from "./types";

export const usersApi = {
  getProfile: (): Promise<UserProfile> => {
    return apiClient<UserProfile>("/users/me", { cache: "no-store" });
  },

  updateProfile: (payload: UpdateProfilePayload): Promise<UserProfile> => {
    return apiClient<UserProfile>("/users/me", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },

  changePassword: (payload: ChangePasswordPayload): Promise<void> => {
    return apiClient<void>("/users/me/password", {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
};

export const savedPassengersApi = {
  getMine: (): Promise<SavedPassenger[]> => {
    return apiClient<SavedPassenger[]>("/saved-passengers", {
      cache: "no-store",
    });
  },

  create: (payload: SavedPassengerPayload): Promise<SavedPassenger> => {
    return apiClient<SavedPassenger>("/saved-passengers", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update: (
    id: string,
    payload: SavedPassengerPayload,
  ): Promise<SavedPassenger> => {
    return apiClient<SavedPassenger>(
      `/saved-passengers/${encodeURIComponent(id)}`,
      {
        method: "PUT",
        body: JSON.stringify(payload),
      },
    );
  },

  remove: (id: string): Promise<void> => {
    return apiClient<void>(`/saved-passengers/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },
};

export const wishlistApi = {
  getMine: (itemType?: WishlistItemType | null): Promise<WishlistItem[]> => {
    const query = itemType != null ? `?itemType=${itemType}` : "";
    return apiClient<WishlistItem[]>(`/wishlist${query}`, {
      cache: "no-store",
    });
  },

  add: (payload: AddWishlistItemPayload): Promise<WishlistItem> => {
    return apiClient<WishlistItem>("/wishlist", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  remove: (id: string): Promise<void> => {
    return apiClient<void>(`/wishlist/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  },

  removeByTarget: (
    itemType: WishlistItemType,
    targetId: string,
  ): Promise<void> => {
    const query = new URLSearchParams({
      itemType: String(itemType),
      targetId,
    });
    return apiClient<void>(`/wishlist/target?${query.toString()}`, {
      method: "DELETE",
    });
  },
};
