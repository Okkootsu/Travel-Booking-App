import { HeroSearchTabs } from "@/components/HeroSearchTabs";
import { SearchBarSkeleton } from "@/components/Skeleton";
import { CalendarCheck2, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

const HERO_IMAGE_URL =
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1800&q=80";

const FEATURED_DESTINATIONS = [
  {
    name: "Istanbul",
    country: "Turkey",
    slug: "istanbul",
    image:
      "https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Rome",
    country: "Italy",
    slug: "rome",
    image:
      "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Paris",
    country: "France",
    slug: "paris",
    image:
      "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "London",
    country: "United Kingdom",
    slug: "london",
    image:
      "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Barcelona",
    country: "Spain",
    slug: "barcelona",
    image:
      "https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Dubai",
    country: "United Arab Emirates",
    slug: "dubai",
    image:
      "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Tokyo",
    country: "Japan",
    slug: "tokyo",
    image:
      "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "New York",
    country: "United States",
    slug: "new-york",
    image:
      "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=900&q=80",
  },
];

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
              Stays and flights worth booking
            </h1>
            <p className="text-base text-white/90 sm:text-lg">
              Compare curated hotels, global flight routes, transparent totals,
              and flexible cancellation rules in one place.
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
              Featured destinations
            </h2>
            <p className="mt-1 text-sm text-[#526074]">
              Explore hand-picked neighborhoods and city-center properties.
            </p>
          </div>
          <Link
            href="/hotels"
            className="text-sm font-semibold text-[#0B3B59] hover:underline whitespace-nowrap"
          >
            Browse all stays
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURED_DESTINATIONS.map((destination) => (
            <Link
              key={destination.slug}
              href={`/hotels?destination=${destination.slug}`}
              className="group overflow-hidden rounded-2xl border border-[#E4E8EE] bg-white transition-colors hover:border-[#0B3B59]/40"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#F7F8FA]">
                <img
                  src={destination.image}
                  alt={`${destination.name}, ${destination.country}`}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-4">
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  {destination.name}
                </h3>
                <p className="text-xs text-[#526074]">{destination.country}</p>
              </div>
            </Link>
          ))}
        </div>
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
                Transparent total pricing
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#526074]">
                Every offer breaks down nightly rates, taxes, and fees before you reserve.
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
                Flexible rate plans
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#526074]">
                Filter directly for free cancellation and compare room-only or breakfast rates.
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
                Instant simulated checkout
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#526074]">
                Test confirmed, pending, failed, and refund flows safely in demo mode.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
