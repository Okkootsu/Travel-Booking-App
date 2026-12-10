import { HotelSearchItem } from "@/features/hotels/types";
import Link from "next/link";

function formatAmenityLabel(code: string): string {
  return code
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

export default function HotelCard({
  hotel,
  searchQuery,
}: {
  hotel: HotelSearchItem;
  searchQuery?: string;
}) {
  const href = searchQuery
    ? `/hotels/${hotel.id}?${searchQuery}`
    : `/hotels/${hotel.id}`;

  return (
    <Link href={href} target="_blank" rel="noopener noreferrer">
      <div className="bg-white border shadow-lg border-slate-300 rounded-lg flex flex-col cursor-pointer hover:bg-slate-100 transition-transform">
        <div className="h-44 w-full bg-gray-200 rounded-t-lg relative overflow-hidden">
          {hotel.hasFreeCancellation && (
            <div className="absolute top-2 right-2 bg-red-600 rounded p-1 shadow-md flex items-center gap-1">
              <p className="text-xs font-semibold text-white">
                Free Cancellation
              </p>
            </div>
          )}
          {hotel.primaryImageUrl ? (
            <img
              src={hotel.primaryImageUrl}
              alt={hotel.name}
              className="h-full w-full object-cover rounded-t-lg"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-xs text-slate-500">
              No image available
            </div>
          )}
        </div>
        <div className="flex flex-col gap-4 px-3 py-2 h-full">
          <div>
            <h3 className="text-lg font-semibold text-black dark:text-white flex gap-2 items-center">
              {hotel.name}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {hotel.destinationName}, {hotel.country} • {"★".repeat(hotel.starRating)}
            </p>
          </div>
          <div className="flex gap-2 flex-wrap flex-1 items-center">
            {hotel.highlightAmenityCodes.map((amenity) => (
              <div
                key={amenity}
                className="rounded-full flex justify-center items-center bg-stone-800 text-white w-max px-2 py-1 text-xs font-medium h-max"
              >
                <p>{formatAmenityLabel(amenity)}</p>
              </div>
            ))}
          </div>
          <div className="mt-2 flex items-end justify-between">
            <div className="text-xs flex flex-col gap-1">
              <p className="font-semibold bg-blue-500 text-white rounded px-2 py-1 w-max">
                {hotel.averageRating.toFixed(1)}
              </p>
              <p>
                from <span className="font-semibold">{hotel.reviewCount}</span>{" "}
                reviews
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">
                {hotel.lowestNightlyPrice.amount} {hotel.lowestNightlyPrice.currency} / gece
              </p>
              <p className="text-md font-semibold text-black dark:text-white">
                Toplam: {hotel.lowestTotalPrice.amount} {hotel.lowestTotalPrice.currency}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
