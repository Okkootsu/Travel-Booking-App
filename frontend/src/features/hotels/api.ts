import { PagedResult } from "@/types";
import { apiClient } from "@/lib/api-client";
import {
  GetRoomOffersParams,
  HotelDetails,
  HotelSearchItem,
  RoomOffer,
  SearchHotelsParams,
} from "./types";

export const hotelsApi = {
  searchHotels: (params: SearchHotelsParams): Promise<PagedResult<HotelSearchItem>> => {
    const query = new URLSearchParams();

    if (params.destination) query.append("destination", params.destination);
    query.append("checkIn", params.checkIn);
    query.append("checkOut", params.checkOut);
    if (params.adults != null) query.append("adults", params.adults.toString());
    if (params.children != null) query.append("children", params.children.toString());
    if (params.rooms != null) query.append("rooms", params.rooms.toString());
    if (params.minPrice != null) query.append("minPrice", params.minPrice.toString());
    if (params.maxPrice != null) query.append("maxPrice", params.maxPrice.toString());

    params.starRatings?.forEach((rating) => {
      query.append("starRatings", rating.toString());
    });

    params.propertyTypes?.forEach((type) => {
      query.append("propertyTypes", type.toString());
    });

    params.amenityCodes?.forEach((code) => {
      query.append("amenityCodes", code);
    });

    if (params.freeCancellationOnly) {
      query.append("freeCancellationOnly", "true");
    }

    if (params.sortBy != null) {
      query.append("sortBy", params.sortBy.toString());
    }

    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 12;

    query.append("page", page.toString());
    query.append("pageSize", pageSize.toString());

    return apiClient<PagedResult<HotelSearchItem>>(
      `/hotels/search?${query.toString()}`,
      { cache: "no-store" },
    );
  },

  getByIdOrSlug: (idOrSlug: string): Promise<HotelDetails> => {
    return apiClient<HotelDetails>(`/hotels/${encodeURIComponent(idOrSlug)}`, {
      cache: "no-store",
    });
  },

  getRoomOffers: (hotelId: string, params: GetRoomOffersParams): Promise<RoomOffer[]> => {
    const query = new URLSearchParams();
    query.append("checkIn", params.checkIn);
    query.append("checkOut", params.checkOut);
    if (params.adults != null) query.append("adults", params.adults.toString());
    if (params.children != null) query.append("children", params.children.toString());
    if (params.rooms != null) query.append("rooms", params.rooms.toString());

    return apiClient<RoomOffer[]>(
      `/hotels/${encodeURIComponent(hotelId)}/room-offers?${query.toString()}`,
      { cache: "no-store" },
    );
  },
};
