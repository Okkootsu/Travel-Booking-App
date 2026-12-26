import { HeroSearchTabs } from "@/components/HeroSearchTabs";
import { SearchBarSkeleton } from "@/components/Skeleton";
import { hotelsApi } from "@/features/hotels/api";
import { DestinationListItem } from "@/features/hotels/types";
import {
  LocalizedCity,
  LocalizedCountry,
  T,
} from "@/features/preferences/TranslatedText";
import { CalendarCheck2, MapPin, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

const HERO_IMAGE_URL =
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1800&q=80";

const FALLBACK_FEATURED_DESTINATIONS: Array<{
  name: string;
  country: string;
  slug: string;
  imageUrl: string | null;
}> = [
  {
    name: "Istanbul",
    country: "Turkey",
    slug: "istanbul",
    imageUrl:
      "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Rome",
    country: "Italy",
    slug: "rome",
    imageUrl:
      "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Paris",
    country: "France",
    slug: "paris",
    imageUrl:
      "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "London",
    country: "United Kingdom",
    slug: "london",
    imageUrl:
      "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Barcelona",
    country: "Spain",
    slug: "barcelona",
    imageUrl:
      "https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Dubai",
    country: "United Arab Emirates",
    slug: "dubai",
    imageUrl:
      "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Tokyo",
    country: "Japan",
    slug: "tokyo",
    imageUrl:
      "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "New York",
    country: "United States",
    slug: "new-york",
    imageUrl:
      "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=900&q=80",
  },
];

function FeaturedDestinationsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 8 }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-2xl border border-[#E4E8EE] bg-white"
        >
          <div className="aspect-[4/3] w-full animate-pulse bg-[#E4E8EE]" />
          <div className="space-y-2 p-4">
            <div className="h-4 w-28 animate-pulse rounded bg-[#E4E8EE]" />
            <div className="h-3 w-20 animate-pulse rounded bg-[#F1F5F9]" />
          </div>
        </div>
      ))}
    </div>
  );
}

async function FeaturedDestinationsGrid() {
  await connection();

  let destinations: Pick<
    DestinationListItem,
    "name" | "country" | "slug" | "imageUrl"
  >[] = [];
  let fetchFailed = false;

  try {
    destinations = await hotelsApi.getDestinations({
      featuredOnly: true,
      limit: 12,
    });
  } catch (error) {
    fetchFailed = true;
    console.error("Error fetching featured destinations:", error);
  }

  const items = fetchFailed ? FALLBACK_FEATURED_DESTINATIONS : destinations;

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#E4E8EE] bg-[#F7F8FA] px-6 py-10 text-center text-sm text-[#526074]">
        <T k="home.noFeaturedDestinations" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((destination) => (
        <Link
          key={destination.slug}
          href={`/hotels?destination=${destination.slug}`}
          className="group overflow-hidden rounded-2xl border border-[#E4E8EE] bg-white transition-colors hover:border-[#0B3B59]/40"
        >
          <div className="aspect-[4/3] w-full overflow-hidden bg-[#F7F8FA]">
            {destination.imageUrl ? (
              <img
                src={destination.imageUrl}
                alt={`${destination.name}, ${destination.country}`}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#0B3B59]/8 text-[#0B3B59]/60">
                <MapPin className="h-8 w-8" />
              </div>
            )}
          </div>
          <div className="p-4">
            <h3 className="font-display text-base font-bold text-[#0F172A]">
              <LocalizedCity name={destination.name} />
            </h3>
            <p className="text-xs text-[#526074]">
              <LocalizedCountry name={destination.country} />
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <div className="flex flex-col pb-16">
      <section className="relative z-20 flex min-h-[480px] items-center bg-[#0B3B59] py-16">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            style={{ backgroundImage: `url(${HERO_IMAGE_URL})` }}
            className="absolute inset-0 bg-cover bg-center opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0B3B59]/75 via-[#0B3B59]/60 to-[#0B3B59]/85" />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3 text-left">
            <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl">
              <T k="home.heroTitle" />
            </h1>
            <p className="text-base text-white/90 sm:text-lg">
              <T k="home.heroSubtitle" />
            </p>
          </div>

          <Suspense
            fallback={<SearchBarSkeleton className="w-full max-w-5xl" />}
          >
            <HeroSearchTabs />
          </Suspense>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 pt-14 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 pb-6">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
              <T k="home.featuredTitle" />
            </h2>
            <p className="mt-1 text-sm text-[#526074]">
              <T k="home.featuredSubtitle" />
            </p>
          </div>
          <Link
            href="/hotels"
            className="text-sm font-semibold text-[#0B3B59] hover:underline whitespace-nowrap"
          >
            <T k="home.browseAllStays" />
          </Link>
        </div>

        <Suspense fallback={<FeaturedDestinationsSkeleton />}>
          <FeaturedDestinationsGrid />
        </Suspense>
      </section>

      <section className="mx-auto mt-16 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 rounded-2xl border border-[#E4E8EE] bg-[#F7F8FA] p-6 sm:p-8 md:grid-cols-3">
          <div className="flex items-start gap-3.5">
            <div className="flex justify-center items-center h-full">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white border border-[#E4E8EE] text-[#0B3B59]">
                <Sparkles className="h-6 w-6" />
              </span>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                <T k="home.prop1Title" />
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#526074]">
                <T k="home.prop1Desc" />
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="flex justify-center items-center h-full">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white border border-[#E4E8EE] text-[#0B3B59]">
                <CalendarCheck2 className="h-6 w-6" />
              </span>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                <T k="home.prop2Title" />
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#526074]">
                <T k="home.prop2Desc" />
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="flex justify-center items-center h-full">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white border border-[#E4E8EE] text-[#0B3B59]">
                <ShieldCheck className="h-6 w-6" />
              </span>
            </div>
            <div>
              <h3 className="font-display text-sm font-bold text-[#0F172A]">
                <T k="home.prop3Title" />
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#526074]">
                <T k="home.prop3Desc" />
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
