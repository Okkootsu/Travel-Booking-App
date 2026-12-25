import { WishlistButton } from "@/components/WishlistButton";
import { WishlistItemType } from "@/features/account/types";
import { HotelSearchItem, PropertyType } from "@/features/hotels/types";
import { Price, T } from "@/features/preferences/TranslatedText";
import { TranslationKey } from "@/features/preferences/translations";
import { MapPin, Star } from "lucide-react";
import Link from "next/link";

function formatAmenityLabel(code: string): string {
  return code
    .split("-")
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
    .join(" ");
}

function getPropertyTypeKey(type: PropertyType): TranslationKey {
  switch (type) {
    case PropertyType.Resort:
      return "hotels.typeResort";
    case PropertyType.Apartment:
      return "hotels.typeApartment";
    case PropertyType.Villa:
      return "hotels.typeVilla";
    case PropertyType.BoutiqueHotel:
      return "hotels.typeBoutiqueHotel";
    case PropertyType.Hostel:
      return "hotels.typeHostel";
    default:
      return "hotels.typeHotel";
  }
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
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#E4E8EE] bg-white transition-colors hover:border-[#0B3B59]/45">
      <div className="absolute left-3 top-3 z-20">
        <WishlistButton itemType={WishlistItemType.Hotel} targetId={hotel.id} />
      </div>
      <Link
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="flex flex-1 flex-col"
      >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F7F8FA]">
        {hotel.hasFreeCancellation && (
          <span className="absolute right-3 top-3 z-10 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#0E7C7B] shadow-sm">
            <T k="hotels.freeCancellation" />
          </span>
        )}
        {hotel.primaryImageUrl ? (
          <img
            src={hotel.primaryImageUrl}
            alt={hotel.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-[#526074]">
            <T k="hotels.noImage" />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs text-[#526074]">
            <span className="font-medium">
              <T k={getPropertyTypeKey(hotel.propertyType)} />
            </span>
            <span className="inline-flex items-center gap-0.5 text-amber-400">
              {Array.from({ length: hotel.starRating }, (_, i) => (
                <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
              ))}
            </span>
          </div>

          <h3 className="font-display text-base font-bold leading-snug text-[#0F172A] group-hover:text-[#0B3B59] transition-colors">
            {hotel.name}
          </h3>

          <p className="flex items-center gap-1 text-xs text-[#526074]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#526074]" />
            <span className="truncate">
              {hotel.destinationName}, {hotel.country}
              {hotel.distanceToCenterKm > 0 ? (
                <>
                  {" ("}
                  <T
                    k="hotels.fromCenter"
                    vars={{ km: hotel.distanceToCenterKm.toFixed(1) }}
                  />
                  {")"}
                </>
              ) : (
                ""
              )}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {hotel.highlightAmenityCodes.slice(0, 3).map((amenity) => (
            <span
              key={amenity}
              className="rounded-md border border-[#E4E8EE] bg-[#F7F8FA] px-2 py-0.5 text-[11px] font-medium text-[#526074]"
            >
              {formatAmenityLabel(amenity)}
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-end justify-between border-t border-[#E4E8EE] pt-3">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-[#0B3B59] px-2 py-1 text-xs font-bold text-white tabular-nums">
              {hotel.averageRating.toFixed(1)}
            </span>
            <span className="text-xs text-[#526074] tabular-nums">
              <T k="hotels.reviewsCount" vars={{ count: hotel.reviewCount }} />
            </span>
          </div>

          <div className="text-right tabular-nums">
            <p className="text-base font-bold text-[#0F172A]">
              <Price money={hotel.lowestNightlyPrice} />
              <span className="text-xs font-normal text-[#526074]">
                {" "}
                <T k="hotels.perNight" />
              </span>
            </p>
            <p className="text-[11px] text-[#526074]">
              <Price money={hotel.lowestTotalPrice} /> <T k="hotels.total" />
            </p>
          </div>
        </div>
      </div>
      </Link>
    </div>
  );
}
