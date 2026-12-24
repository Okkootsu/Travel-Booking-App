import { apiClient } from "@/lib/api-client";
import { PagedResult } from "@/types";
import {
  Airline,
  FlightLocationOption,
  FlightOffer,
  SearchFlightsParams,
  VerifyFlightOfferPayload,
} from "./types";

export const flightsApi = {
  searchLocations: (
    search?: string,
    limit = 12,
    options?: { signal?: AbortSignal },
  ): Promise<FlightLocationOption[]> => {
    const query = new URLSearchParams();
    if (search?.trim()) query.append("search", search.trim());
    query.append("limit", String(limit));

    return apiClient<FlightLocationOption[]>(
      `/flights/locations?${query.toString()}`,
      { cache: "no-store", signal: options?.signal },
    );
  },

  getAirlines: (options?: { signal?: AbortSignal }): Promise<Airline[]> => {
    return apiClient<Airline[]>("/flights/airlines", {
      cache: "no-store",
      signal: options?.signal,
    });
  },

  searchFlights: (
    params: SearchFlightsParams,
    options?: { signal?: AbortSignal },
  ): Promise<PagedResult<FlightOffer>> => {
    const query = new URLSearchParams();
    query.append("tripType", String(params.tripType));
    query.append("originType", String(params.originType));
    query.append("originCode", params.originCode.trim().toUpperCase());
    query.append("destinationType", String(params.destinationType));
    query.append("destinationCode", params.destinationCode.trim().toUpperCase());
    query.append("departureDate", params.departureDate);
    if (params.returnDate) {
      query.append("returnDate", params.returnDate);
    }
    query.append("adults", String(params.adults));
    query.append("children", String(params.children));
    query.append("infants", String(params.infants));
    query.append("cabinClass", String(params.cabinClass));

    params.airlineCodes?.forEach((code) => {
      query.append("airlineCodes", code.toUpperCase());
    });

    if (params.minPrice != null) query.append("minPrice", String(params.minPrice));
    if (params.maxPrice != null) query.append("maxPrice", String(params.maxPrice));
    if (params.maxStops != null) query.append("maxStops", String(params.maxStops));
    if (params.departureHourFrom != null) {
      query.append("departureHourFrom", String(params.departureHourFrom));
    }
    if (params.departureHourTo != null) {
      query.append("departureHourTo", String(params.departureHourTo));
    }
    if (params.arrivalHourFrom != null) {
      query.append("arrivalHourFrom", String(params.arrivalHourFrom));
    }
    if (params.arrivalHourTo != null) {
      query.append("arrivalHourTo", String(params.arrivalHourTo));
    }
    if (params.maxDurationMinutes != null) {
      query.append("maxDurationMinutes", String(params.maxDurationMinutes));
    }
    if (params.checkedBaggageOnly) {
      query.append("checkedBaggageOnly", "true");
    }
    if (params.sortBy != null) {
      query.append("sortBy", String(params.sortBy));
    }

    query.append("page", String(params.page ?? 1));
    query.append("pageSize", String(params.pageSize ?? 15));

    return apiClient<PagedResult<FlightOffer>>(
      `/flights/search?${query.toString()}`,
      { cache: "no-store", signal: options?.signal },
    );
  },

  verifyOffer: (payload: VerifyFlightOfferPayload): Promise<FlightOffer> => {
    return apiClient<FlightOffer>("/flights/offers/verify", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
