import { PassengerType } from "@/features/flights/types";

export enum WishlistItemType {
  Hotel = 1,
  Destination = 2,
}

export interface UserProfile {
  id: string;
  email: string;
  role: string;
  firstName: string | null;
  lastName: string | null;
  phoneNumber: string | null;
  dateOfBirth: string | null;
  preferredCurrency: string;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export interface UpdateProfilePayload {
  firstName: string | null;
  lastName: string | null;
  phoneNumber: string | null;
  dateOfBirth: string | null;
  preferredCurrency: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface SavedPassenger {
  id: string;
  passengerType: PassengerType;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  email: string | null;
  isDefault: boolean;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export interface SavedPassengerPayload {
  passengerType: PassengerType;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  email: string | null;
  isDefault: boolean;
}

export interface WishlistItem {
  id: string;
  itemType: WishlistItemType;
  targetId: string;
  title: string;
  subtitle: string | null;
  slug: string | null;
  imageUrl: string | null;
  averageRating: number | null;
  starRating: number | null;
  note: string | null;
  createdAtUtc: string;
}

export interface AddWishlistItemPayload {
  itemType: WishlistItemType;
  targetId: string;
  note?: string | null;
}
