import SimpleMap from "@/components/SimpleMap";
import { HotelDetailSkeleton } from "@/components/Skeleton";
import { WishlistButton } from "@/components/WishlistButton";
import { WishlistItemType } from "@/features/account/types";
import { hotelsApi } from "@/features/hotels/api";
import HotelReviewsSection from "@/features/hotels/components/HotelReviewsSection";
import RoomOffersSection from "@/features/hotels/components/RoomOffersSection";
import {
  getDefaultDateRange,
  parseRoomOffersSearchParams,
} from "@/features/hotels/search-params";
import { HotelDetails, RoomOffer } from "@/features/hotels/types";
import {
  LocalizedAmenity,
  LocalizedCity,
  LocalizedCountry,
  T,
} from "@/features/preferences/TranslatedText";
import { ApiError } from "@/lib/api-client";
import { Check, ChevronRight, Clock, MapPin, Star } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

interface HotelDetailPageProps {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

async function HotelDetailContent({
  params,
  searchParams,
}: HotelDetailPageProps) {
  await connection();
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const offerParams = parseRoomOffersSearchParams(resolvedSearchParams);
  const todayUtc = getDefaultDateRange().checkIn;

  let hotel: HotelDetails | null = null;
  let detailError: string | null = null;

  try {
    hotel = await hotelsApi.getByIdOrSlug(id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound();
    }

    detailError =
      error instanceof ApiError
        ? error.message
        : "Unable to load property details right now.";
  }

  if (!hotel) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {detailError ?? "Property details are unavailable."}
        </div>
      </div>
    );
  }

  let offers: RoomOffer[] = [];
  let offerError: string | null = null;

  try {
    offers = await hotelsApi.getRoomOffers(hotel.id, offerParams);
  } catch (error) {
    offerError =
      error instanceof ApiError
        ? error.message
        : "Unable to load room offers right now.";
  }

  const primaryImage =
    hotel.images.find((img) => img.isPrimary) ?? hotel.images[0] ?? null;
  const galleryImages = hotel.images.filter(
    (img) => img.id !== primaryImage?.id,
  );
  const localAddressPrefix = [hotel.street, hotel.district]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
      <nav className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#526074]">
        <Link href="/hotels" className="hover:text-[#0B3B59]">
          <T k="nav.stays" />
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link
          href={`/hotels?destination=${hotel.destinationSlug}`}
          className="hover:text-[#0B3B59]"
        >
          <LocalizedCity name={hotel.destinationName} />
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-[#0F172A]">{hotel.name}</span>
      </nav>

      <header className="flex flex-col justify-between gap-4 border-b border-[#E4E8EE] pb-6 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-0.5 text-amber-400">
              {Array.from({ length: hotel.starRating }, (_, i) => (
                <Star key={i} className="h-4 w-4 fill-amber-400" />
              ))}
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            {hotel.name}
          </h1>
          <p className="flex items-center gap-1.5 text-sm text-[#526074]">
            <MapPin className="h-4 w-4 shrink-0 text-[#0B3B59]" />
            <span>
              {localAddressPrefix ? `${localAddressPrefix}, ` : ""}
              <LocalizedCity name={hotel.city} />
              {hotel.postalCode ? `, ${hotel.postalCode}` : ""},{" "}
              <LocalizedCountry name={hotel.country} />
            </span>
          </p>
          <p className="flex items-center gap-1.5 text-xs text-[#526074] tabular-nums">
            <Clock className="h-3.5 w-3.5" />
            <span>
              <T k="hotels.checkInTime" vars={{ time: hotel.checkInTime }} />
              {" • "}
              <T k="hotels.checkOutTime" vars={{ time: hotel.checkOutTime }} />
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
          <WishlistButton
            itemType={WishlistItemType.Hotel}
            targetId={hotel.id}
            variant="pill"
          />
          <div className="flex items-center gap-3 rounded-2xl border border-[#E4E8EE] bg-[#F7F8FA] px-4 py-2.5">
            <div className="text-right">
              <p className="text-xs font-semibold text-[#0F172A]">
                <T k="hotels.guestScore" />
              </p>
              <p className="text-xs text-[#526074] tabular-nums">
                <T k="hotels.reviewsCount" vars={{ count: hotel.reviewCount }} />
              </p>
            </div>
            <span className="rounded-xl bg-[#0B3B59] px-3 py-1.5 font-display text-base font-bold text-white tabular-nums">
              {hotel.averageRating.toFixed(1)}
            </span>
          </div>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div
          className={`overflow-hidden rounded-2xl border border-[#E4E8EE] bg-[#F7F8FA] ${
            galleryImages.length > 0 ? "md:col-span-2" : "md:col-span-3"
          }`}
        >
          {primaryImage ? (
            <img
              src={primaryImage.url}
              alt={primaryImage.altText || hotel.name}
              className="h-[320px] w-full object-cover sm:h-[420px]"
            />
          ) : (
            <div className="flex h-[320px] w-full items-center justify-center text-sm text-[#526074]">
              <T k="hotels.noImage" />
            </div>
          )}
        </div>

        {galleryImages.length > 0 && (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-1">
            {galleryImages.slice(0, 2).map((image) => (
              <div
                key={image.id}
                className="overflow-hidden rounded-2xl border border-[#E4E8EE] bg-[#F7F8FA]"
              >
                <img
                  src={image.url}
                  alt={image.altText || hotel.name}
                  className="h-[154px] w-full object-cover sm:h-[204px]"
                />
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="flex flex-col gap-8 lg:col-span-2">
          <section className="space-y-2.5">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              <T k="hotels.aboutProperty" />
            </h2>
            <p className="max-w-prose text-sm leading-relaxed text-[#526074]">
              {hotel.description}
            </p>
          </section>

          <section className="space-y-3 border-t border-[#E4E8EE] pt-6">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              <T k="hotels.propertyAmenities" />
            </h2>
            {hotel.amenities.length > 0 ? (
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {hotel.amenities.map((amenity) => (
                  <div
                    key={amenity.id}
                    className="flex items-center gap-2 rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3 py-2 text-xs font-medium text-[#0F172A]"
                  >
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#0E7C7B]" />
                    <span>
                      <LocalizedAmenity
                        code={amenity.code}
                        fallback={amenity.name}
                      />
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#526074]">
                <T k="hotels.noAmenities" />
              </p>
            )}
          </section>

          <section className="space-y-3 border-t border-[#E4E8EE] pt-6">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              <T k="hotels.availableRooms" />
            </h2>
            <RoomOffersSection
              roomTypes={hotel.roomTypes}
              offers={offers}
              offerError={offerError}
              initialParams={offerParams}
              todayUtc={todayUtc}
            />
          </section>

          <section className="space-y-4 border-t border-[#E4E8EE] pt-6">
            <h2 className="font-display text-xl font-bold text-[#0F172A]">
              <T k="hotels.guestReviews" />
            </h2>
            <HotelReviewsSection
              hotelId={hotel.id}
              hotelName={hotel.name}
              initialAverageRating={hotel.averageRating}
              initialReviewCount={hotel.reviewCount}
            />
          </section>
        </div>

        <aside className="lg:col-span-1">
          <div className="sticky top-24 space-y-3 rounded-2xl border border-[#E4E8EE] bg-white p-4">
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              <T k="hotels.location" />
            </h3>
            <SimpleMap lat={hotel.latitude} lng={hotel.longitude} />
            <p className="text-xs leading-relaxed text-[#526074]">
              {localAddressPrefix ? `${localAddressPrefix}, ` : ""}
              <LocalizedCity name={hotel.city} />
              {hotel.postalCode ? `, ${hotel.postalCode}` : ""},{" "}
              <LocalizedCountry name={hotel.country} />
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function HotelDetailPage({
  params,
  searchParams,
}: HotelDetailPageProps) {
  return (
    <Suspense fallback={<HotelDetailSkeleton />}>
      <HotelDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
