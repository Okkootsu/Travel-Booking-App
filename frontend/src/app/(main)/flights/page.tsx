import { FlightOfferCard } from "@/components/FlightOfferCard";
import { FlightSearchBar } from "@/components/FlightSearchBar";
import {
  FlightSearchBarSkeleton,
  FlightsPageSkeleton,
  HotelFiltersSkeleton,
} from "@/components/Skeleton";
import { flightsApi } from "@/features/flights/api";
import FlightFilters from "@/features/flights/components/FlightFilters";
import {
  getDefaultFlightDates,
  parseFlightsSearchParams,
} from "@/features/flights/search-params";
import {
  Airline,
  CabinClass,
  FlightLocationType,
  FlightOffer,
  TripType,
} from "@/features/flights/types";
import PaginationControls from "@/features/hotels/components/PaginationControls";
import { LocalizedCity, T } from "@/features/preferences/TranslatedText";
import { TranslationKey } from "@/features/preferences/translations";
import { ApiError } from "@/lib/api-client";

function getCabinKey(cabin: CabinClass): TranslationKey {
  switch (cabin) {
    case CabinClass.PremiumEconomy:
      return "flights.cabinPremium";
    case CabinClass.Business:
      return "flights.cabinBusiness";
    case CabinClass.First:
      return "flights.cabinFirst";
    default:
      return "flights.cabinEconomy";
  }
}
import { PagedResult } from "@/types";
import { Plane } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

interface FlightsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const POPULAR_ROUTES = [
  {
    origin: "IST",
    originLabel: "Istanbul",
    dest: "LON",
    destLabel: "London",
  },
  {
    origin: "PAR",
    originLabel: "Paris",
    dest: "NYC",
    destLabel: "New York",
  },
  {
    origin: "IST",
    originLabel: "Istanbul",
    dest: "DXB",
    destLabel: "Dubai",
  },
  {
    origin: "LON",
    originLabel: "London",
    dest: "TYO",
    destLabel: "Tokyo",
  },
];

async function FlightsData({ searchParams }: FlightsPageProps) {
  await connection();
  const resolved = await searchParams;
  const parsed = parseFlightsSearchParams(resolved);
  const defaults = getDefaultFlightDates();

  const hasRoute = Boolean(parsed.originCode && parsed.destinationCode);

  let airlines: Airline[] = [];
  let offersData: PagedResult<FlightOffer> | null = null;
  let errorMessage: string | null = null;

  const [airlinesResult, offersResult] = await Promise.allSettled([
    flightsApi.getAirlines(),
    hasRoute ? flightsApi.searchFlights(parsed) : Promise.resolve(null),
  ]);

  if (airlinesResult.status === "fulfilled") {
    airlines = airlinesResult.value;
  }

  if (offersResult.status === "fulfilled") {
    offersData = offersResult.value;
  } else {
    const err = offersResult.reason;
    errorMessage =
      err instanceof ApiError
        ? err.message
        : "Unable to load flight offers right now. Please try again.";
  }

  const totalTravelers = parsed.adults + parsed.children + parsed.infants;

  return (
    <div className="flex flex-1 flex-col pb-16">
      <div className="border-b border-[#E4E8EE] bg-[#F7F8FA] py-6">
        <div className="mx-auto flex max-w-7xl justify-center px-4 sm:px-6 lg:px-8">
          <Suspense fallback={<FlightSearchBarSkeleton />}>
            <FlightSearchBar
              defaultDepartureDate={parsed.departureDate}
              defaultReturnDate={parsed.returnDate ?? defaults.returnDate}
            />
          </Suspense>
        </div>
      </div>

      {!hasRoute ? (
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-12 sm:px-6 lg:px-8">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-bold text-[#0F172A]">
              <T k="flights.heroTitle" />
            </h1>
            <p className="text-sm text-[#526074]">
              <T k="flights.heroSubtitle" />
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {POPULAR_ROUTES.map((route) => {
              const href = `/flights?tripType=${TripType.RoundTrip}&originType=${FlightLocationType.City}&originCode=${route.origin}&destinationType=${FlightLocationType.City}&destinationCode=${route.dest}&departureDate=${defaults.departureDate}&returnDate=${defaults.returnDate}&adults=1&children=0&infants=0&cabinClass=${CabinClass.Economy}`;

              return (
                <Link
                  key={`${route.origin}-${route.dest}`}
                  href={href}
                  className="group flex flex-col gap-3 rounded-2xl border border-[#E4E8EE] bg-white p-5 transition-colors hover:border-[#0B3B59]/45"
                >
                  <div className="flex items-center justify-between text-[#0B3B59]">
                    <span className="font-display text-lg font-bold tabular-nums">
                      {route.origin}
                    </span>
                    <Plane className="h-4 w-4 text-[#0E7C7B] transition-transform group-hover:translate-x-0.5" />
                    <span className="font-display text-lg font-bold tabular-nums">
                      {route.dest}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#0F172A]">
                      <LocalizedCity name={route.originLabel} /> —{" "}
                      <LocalizedCity name={route.destLabel} />
                    </p>
                    <p className="text-xs text-[#526074] tabular-nums">
                      <T k="flights.roundTrip" /> • {defaults.departureDate}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
          <div className="w-full shrink-0 lg:w-72">
            <Suspense fallback={<HotelFiltersSkeleton />}>
              <FlightFilters airlines={airlines} />
            </Suspense>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h1 className="font-display text-xl font-bold text-[#0F172A]">
                  {parsed.originCode} — {parsed.destinationCode}
                </h1>
                <p className="text-xs text-[#526074] tabular-nums">
                  {offersData ? (
                    <T
                      k="flights.showingFares"
                      vars={{
                        shown: offersData.items.length,
                        total: offersData.totalCount,
                      }}
                    />
                  ) : (
                    <T k="nav.flights" />
                  )}
                  {" • "}
                  {parsed.tripType === TripType.RoundTrip
                    ? `${parsed.departureDate} — ${parsed.returnDate}`
                    : parsed.departureDate}
                  {" • "}
                  {totalTravelers}{" "}
                  <T
                    k={
                      totalTravelers === 1
                        ? "flights.travelerOne"
                        : "flights.travelerMany"
                    }
                  />
                  {" • "}
                  <T k={getCabinKey(parsed.cabinClass)} />
                </p>
              </div>
              <p className="text-[11px] font-medium text-[#526074]">
                <T k="flights.timesUtc" />
              </p>
            </div>

            {errorMessage ? (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
                {errorMessage}
              </div>
            ) : offersData && offersData.items.length > 0 ? (
              <div className="flex flex-col gap-4">
                {offersData.items.map((offer) => (
                  <FlightOfferCard
                    key={offer.offerId}
                    offer={offer}
                    criteria={parsed}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#E4E8EE] bg-[#F7F8FA] p-10 text-center">
                <p className="font-display text-base font-bold text-[#0F172A]">
                  <T k="flights.noResultsTitle" />
                </p>
                <p className="mt-1 text-sm text-[#526074]">
                  <T k="flights.noResultsHint" />
                </p>
                <Link
                  href={`/flights?tripType=${parsed.tripType}&originType=${parsed.originType}&originCode=${parsed.originCode}&destinationType=${parsed.destinationType}&destinationCode=${parsed.destinationCode}&departureDate=${parsed.departureDate}${parsed.returnDate ? `&returnDate=${parsed.returnDate}` : ""}&adults=${parsed.adults}&children=${parsed.children}&infants=${parsed.infants}&cabinClass=${parsed.cabinClass}`}
                  className="mt-4 inline-flex rounded-xl bg-[#0B3B59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#082D45]"
                >
                  <T k="flights.clearFilters" />
                </Link>
              </div>
            )}

            {offersData && offersData.totalPages > 1 && (
              <Suspense fallback={<div className="h-10" />}>
                <PaginationControls
                  page={offersData.page}
                  totalPages={offersData.totalPages}
                  hasPreviousPage={offersData.hasPreviousPage}
                  hasNextPage={offersData.hasNextPage}
                />
              </Suspense>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default async function FlightsPage({ searchParams }: FlightsPageProps) {
  return (
    <Suspense fallback={<FlightsPageSkeleton />}>
      <FlightsData searchParams={searchParams} />
    </Suspense>
  );
}
