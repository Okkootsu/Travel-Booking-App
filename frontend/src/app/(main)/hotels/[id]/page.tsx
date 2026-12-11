import SimpleMap from "@/components/SimpleMap";
import { hotelsApi } from "@/features/hotels/api";
import RoomOffersSection from "@/features/hotels/components/RoomOffersSection";
import {
  getDefaultDateRange,
  parseRoomOffersSearchParams,
} from "@/features/hotels/search-params";
import { HotelDetails, RoomOffer } from "@/features/hotels/types";
import { ApiError } from "@/lib/api-client";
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
        : "Otel bilgileri yüklenirken bir hata oluştu.";
  }

  if (!hotel) {
    return (
      <div className="max-w-4xl mx-auto p-8">
        <div className="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {detailError ?? "Otel bilgilerine ulaşılamadı."}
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
        : "Oda teklifleri yüklenirken bir hata oluştu.";
  }

  const primaryImage =
    hotel.images.find((img) => img.isPrimary) ?? hotel.images[0] ?? null;
  const galleryImages = hotel.images.filter(
    (img) => img.id !== primaryImage?.id,
  );
  const fullAddress = [hotel.district, hotel.street, hotel.postalCode]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="max-w-7xl mx-auto flex flex-col lg:flex-row justify-center gap-6 px-4 py-8">
      <div className="flex-1 flex flex-col gap-6">
        <div>
          <h1 className="font-bold text-2xl">
            {hotel.name} •{" "}
            <span className="text-yellow-400">
              {"★".repeat(hotel.starRating)}
            </span>
          </h1>
          <h2 className="font-medium text-lg text-slate-600">
            {hotel.country}, {hotel.city}
          </h2>
          {fullAddress && (
            <h3 className="text-sm text-slate-500">{fullAddress}</h3>
          )}
          <p className="text-xs text-slate-500 mt-1">
            Check-in: {hotel.checkInTime} • Check-out: {hotel.checkOutTime}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          {primaryImage ? (
            <img
              src={primaryImage.url}
              alt={primaryImage.altText || hotel.name}
              className="w-full max-h-[420px] object-cover rounded-lg"
            />
          ) : (
            <div className="w-full h-64 rounded-lg bg-slate-200 flex items-center justify-center text-sm text-slate-500">
              No image available
            </div>
          )}

          {galleryImages.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {galleryImages.slice(0, 6).map((image) => (
                <img
                  key={image.id}
                  src={image.url}
                  alt={image.altText || hotel.name}
                  className="h-24 w-full object-cover rounded"
                />
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="font-bold text-lg">Description</h2>
          <p className="text-slate-700">{hotel.description}</p>
        </div>

        <div>
          <h2 className="font-bold text-lg mb-2">Amenities</h2>
          <div className="flex-wrap flex gap-2">
            {hotel.amenities.length > 0 ? (
              hotel.amenities.map((amenity) => (
                <div
                  className="bg-black text-white rounded-full w-max px-3 py-1 text-sm"
                  key={amenity.id}
                >
                  {amenity.name}
                </div>
              ))
            ) : (
              <div>No amenities available</div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <h2 className="font-bold text-lg">Available Offers</h2>
          <RoomOffersSection
            roomTypes={hotel.roomTypes}
            offers={offers}
            offerError={offerError}
            initialParams={offerParams}
            todayUtc={todayUtc}
          />
        </div>

        <div>
          <h2 className="font-bold text-lg">
            User Reviews ({hotel.reviewCount}) • {hotel.averageRating.toFixed(1)}
          </h2>
          {/* Mock Reviews */}
        </div>
      </div>

      <div className="w-full lg:w-96 shrink-0">
        <SimpleMap lat={hotel.latitude} lng={hotel.longitude} />
      </div>
    </div>
  );
}

export default function HotelDetailPage({
  params,
  searchParams,
}: HotelDetailPageProps) {
  return (
    <Suspense
      fallback={<div className="p-8 text-center">Loading hotel details...</div>}
    >
      <HotelDetailContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}