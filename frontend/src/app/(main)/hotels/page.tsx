import HotelCard from "@/components/HotelCard";
import { SearchBar } from "@/components/SearchBar";
import {
  HotelFiltersSkeleton,
  HotelsPageSkeleton,
} from "@/components/Skeleton";
import { hotelsApi } from "@/features/hotels/api";
import HotelFilters from "@/features/hotels/components/HotelFilters";
import PaginationControls from "@/features/hotels/components/PaginationControls";
import {
  buildStayQueryString,
  parseHotelsSearchParams,
} from "@/features/hotels/search-params";
import { HotelSearchItem } from "@/features/hotels/types";
import { LocalizedStaysIn, T } from "@/features/preferences/TranslatedText";
import { ApiError } from "@/lib/api-client";
import { PagedResult } from "@/types";
import Link from "next/link";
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
      errorMessage = "Unable to load stays right now. Please try again.";
    }
    console.error("Error fetching hotels:", error);
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="border-b border-[#E4E8EE] bg-[#F7F8FA] py-6">
        <div className="mx-auto flex max-w-7xl justify-center px-4 sm:px-6 lg:px-8">
          <SearchBar
            defaultCheckIn={filters.checkIn}
            defaultCheckOut={filters.checkOut}
          />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
        <div className="w-full shrink-0 lg:w-72">
          <Suspense fallback={<HotelFiltersSkeleton />}>
            <HotelFilters />
          </Suspense>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="font-display text-xl font-bold text-[#0F172A]">
                {filters.destination ? (
                  <LocalizedStaysIn destination={filters.destination} />
                ) : (
                  <T k="hotels.availableStays" />
                )}
              </h1>
              <p className="text-xs text-[#526074] tabular-nums">
                {hotelsData ? (
                  <>
                    <T
                      k="hotels.showingCount"
                      vars={{
                        shown: hotelsData.items.length,
                        total: hotelsData.totalCount,
                      }}
                    />
                    {` • ${filters.checkIn} — ${filters.checkOut}`}
                  </>
                ) : (
                  `${filters.checkIn} — ${filters.checkOut}`
                )}
              </p>
            </div>
          </div>

          {errorMessage ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              {errorMessage}
            </div>
          ) : hotelsData && hotelsData.items.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {hotelsData.items.map((hotel) => (
                <HotelCard
                  key={hotel.id}
                  hotel={hotel}
                  searchQuery={stayQuery}
                  selectedAmenityCodes={filters.amenityCodes ?? []}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#E4E8EE] bg-[#F7F8FA] p-10 text-center">
              <p className="font-display text-base font-bold text-[#0F172A]">
                <T k="hotels.noResultsTitle" />
              </p>
              <p className="mt-1 text-sm text-[#526074]">
                <T k="hotels.noResultsHint" />
              </p>
              <Link
                href="/hotels"
                className="mt-4 inline-flex rounded-xl bg-[#0B3B59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#082D45]"
              >
                <T k="hotels.resetSearchFilters" />
              </Link>
            </div>
          )}

          {hotelsData && hotelsData.totalPages > 1 && (
            <Suspense fallback={<div className="h-10" />}>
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
    <Suspense fallback={<HotelsPageSkeleton />}>
      <HotelsData searchParams={searchParams} />
    </Suspense>
  );
}
