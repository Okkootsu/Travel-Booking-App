import HotelCard from "@/components/HotelCard";
import { SearchBar } from "@/components/SearchBar";
import { hotelsApi } from "@/features/hotels/api";
import HotelFilters from "@/features/hotels/components/HotelFilters";
import PaginationControls from "@/features/hotels/components/PaginationControls";
import {
  buildStayQueryString,
  parseHotelsSearchParams,
} from "@/features/hotels/search-params";
import { HotelSearchItem } from "@/features/hotels/types";
import { ApiError } from "@/lib/api-client";
import { PagedResult } from "@/types";
import { connection } from "next/server";
import { Suspense } from "react";

interface HotelsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function HotelsData({ searchParams }: HotelsPageProps) {
  await connection();
  const resolvedSearchParams = await searchParams;
  const filters = parseHotelsSearchParams(resolvedSearchParams);
  const stayQuery = buildStayQueryString(filters);

  let hotelsData: PagedResult<HotelSearchItem> | null = null;
  let errorMessage: string | null = null;

  try {
    hotelsData = await hotelsApi.searchHotels(filters);
  } catch (error) {
    if (error instanceof ApiError) {
      errorMessage = error.message;
    } else {
      errorMessage = "Oteller yüklenirken beklenmeyen bir hata oluştu.";
    }
    console.error("Error fetching hotels:", error);
  }

  return (
    <div className="flex-1 flex flex-col">
      <div className="max-w-[80%] mx-auto flex justify-center items-center">
        <SearchBar
          defaultCheckIn={filters.checkIn}
          defaultCheckOut={filters.checkOut}
        />
      </div>

      <div className="flex gap-8 py-8 px-36 relative">
        <Suspense fallback={<div>Loading filters...</div>}>
          <HotelFilters />
        </Suspense>

        <div className="flex-1 flex flex-col gap-4">
          {errorMessage ? (
            <div className="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {errorMessage}
            </div>
          ) : (
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {hotelsData && hotelsData.items.length > 0 ? (
                hotelsData.items.map((hotel) => (
                  <HotelCard key={hotel.id} hotel={hotel} searchQuery={stayQuery} />
                ))
              ) : (
                <p>No hotels found.</p>
              )}
            </div>
          )}

          {hotelsData && hotelsData.totalPages > 1 && (
            <Suspense fallback={<div>Loading pagination...</div>}>
              <PaginationControls
                page={hotelsData.page}
                totalPages={hotelsData.totalPages}
                hasPreviousPage={hotelsData.hasPreviousPage}
                hasNextPage={hotelsData.hasNextPage}
              />
            </Suspense>
          )}
        </div>
      </div>
    </div>
  );
}

export default async function Hotels({ searchParams }: HotelsPageProps) {
  return (
    <Suspense fallback={<div className="text-center">Loading hotels...</div>}>
      <HotelsData searchParams={searchParams} />
    </Suspense>
  );
}
