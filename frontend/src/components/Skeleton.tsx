interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = "" }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-[#E4E8EE]/75 ${className}`}
    />
  );
}

export function SearchBarSkeleton({ className = "" }: SkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Loading search bar"
      className={`w-full rounded-2xl border border-[#E4E8EE] bg-white p-2 shadow-sm ${className}`}
    >
      <span className="sr-only">Loading search bar...</span>
      <div className="grid grid-cols-1 items-center gap-2 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr_auto] lg:gap-0 lg:divide-x lg:divide-[#E4E8EE]">
        {[0, 1, 2, 3].map((slot) => (
          <div key={slot} className="flex items-center gap-3 px-3.5 py-2.5">
            <Skeleton className="h-4 w-4 shrink-0 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-2.5 w-16" />
              <Skeleton className="h-4 w-28" />
            </div>
          </div>
        ))}
        <div className="pt-2 lg:pl-2 lg:pt-0">
          <Skeleton className="h-11 w-full rounded-xl lg:w-28" />
        </div>
      </div>
    </div>
  );
}

export function HotelFiltersSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading filters"
      className="space-y-5 rounded-2xl border border-[#E4E8EE] bg-white p-5"
    >
      <span className="sr-only">Loading filters...</span>
      <div className="flex items-center justify-between border-b border-[#E4E8EE] pb-3">
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-3.5 w-12" />
      </div>

      <div className="space-y-2.5">
        <Skeleton className="h-3.5 w-28" />
        <div className="grid grid-cols-2 gap-2">
          <Skeleton className="h-9 w-full rounded-xl" />
          <Skeleton className="h-9 w-full rounded-xl" />
        </div>
      </div>

      <div className="space-y-2.5">
        <Skeleton className="h-3.5 w-24" />
        <div className="flex flex-wrap gap-2">
          {[0, 1, 2, 3, 4].map((chip) => (
            <Skeleton key={chip} className="h-8 w-12 rounded-xl" />
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        <Skeleton className="h-3.5 w-20" />
        <div className="flex flex-wrap gap-2">
          {[0, 1, 2, 3, 4, 5].map((pill) => (
            <Skeleton key={pill} className="h-7 w-20 rounded-full" />
          ))}
        </div>
      </div>

      <Skeleton className="h-10 w-full rounded-xl" />
    </div>
  );
}

export function HotelsPageSkeleton() {
  return (
    <div role="status" aria-label="Loading stays" className="flex flex-col pb-16">
      <span className="sr-only">Loading stays...</span>
      <div className="border-b border-[#E4E8EE] bg-[#F7F8FA] py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SearchBarSkeleton />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
        <div className="w-full shrink-0 lg:w-72">
          <HotelFiltersSkeleton />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <div className="space-y-1.5">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-3.5 w-64" />
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((card) => (
              <div
                key={card}
                className="overflow-hidden rounded-2xl border border-[#E4E8EE] bg-white"
              >
                <Skeleton className="h-48 w-full rounded-none" />
                <div className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 space-y-1.5">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                    <Skeleton className="h-7 w-10 rounded-lg" />
                  </div>
                  <div className="flex gap-1.5">
                    <Skeleton className="h-5 w-16 rounded-full" />
                    <Skeleton className="h-5 w-14 rounded-full" />
                  </div>
                  <div className="flex items-center justify-between border-t border-[#E4E8EE] pt-3">
                    <div className="space-y-1">
                      <Skeleton className="h-3 w-16" />
                      <Skeleton className="h-5 w-24" />
                    </div>
                    <Skeleton className="h-8 w-24 rounded-xl" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function HotelDetailSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading property details"
      className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8"
    >
      <span className="sr-only">Loading property details...</span>
      <div className="space-y-3">
        <Skeleton className="h-4 w-28" />
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <Skeleton className="h-8 w-72 sm:w-96" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-11 w-36 rounded-xl" />
        </div>
      </div>

      <div className="grid h-[320px] grid-cols-1 gap-2 overflow-hidden rounded-2xl sm:grid-cols-4 sm:grid-rows-2">
        <Skeleton className="h-full w-full rounded-none sm:col-span-2 sm:row-span-2" />
        <Skeleton className="hidden h-full w-full rounded-none sm:block" />
        <Skeleton className="hidden h-full w-full rounded-none sm:block" />
        <Skeleton className="hidden h-full w-full rounded-none sm:block" />
        <Skeleton className="hidden h-full w-full rounded-none sm:block" />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="space-y-3 rounded-2xl border border-[#E4E8EE] bg-white p-6">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-3/4" />
          </div>

          <div className="space-y-4 rounded-2xl border border-[#E4E8EE] bg-white p-6">
            <Skeleton className="h-5 w-44" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
              {[0, 1, 2, 3, 4, 5].map((cell) => (
                <Skeleton key={cell} className="h-12 w-full rounded-xl" />
              ))}
            </div>
            {[0, 1].map((room) => (
              <div
                key={room}
                className="space-y-3 rounded-2xl border border-[#E4E8EE] p-4"
              >
                <div className="flex justify-between gap-4">
                  <div className="space-y-1.5">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-3.5 w-36" />
                  </div>
                  <Skeleton className="h-9 w-28 rounded-xl" />
                </div>
                <Skeleton className="h-14 w-full rounded-xl" />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-[#E4E8EE] bg-white p-5">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      </div>
    </div>
  );
}

export function DashboardTripsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading your trips"
      className="flex flex-col gap-3"
    >
      <span className="sr-only">Loading your trips...</span>
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E4E8EE] bg-white p-5 sm:flex-row sm:items-center"
        >
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <Skeleton className="h-5 w-64" />
            <Skeleton className="h-3.5 w-48" />
          </div>

          <div className="flex items-center gap-3">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-9 w-28 rounded-xl" />
            <Skeleton className="h-9 w-28 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CheckoutHotelSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading reservation form"
      className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <span className="sr-only">Loading reservation form...</span>
      <div className="flex items-center gap-3">
        <Skeleton className="h-7 w-28 rounded-full" />
        <span className="h-px w-6 bg-[#E4E8EE]" />
        <Skeleton className="h-7 w-28 rounded-full" />
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="flex flex-col gap-6 rounded-2xl border border-[#E4E8EE] bg-white p-6 lg:col-span-2">
          <div className="space-y-2">
            <Skeleton className="h-7 w-52" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[0, 1].map((field) => (
              <div key={field} className="space-y-1.5">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
            ))}
          </div>

          <div className="space-y-3 border-t border-[#E4E8EE] pt-5">
            <Skeleton className="h-5 w-24" />
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] p-4 sm:grid-cols-2">
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-10 w-full rounded-xl sm:col-span-2" />
            </div>
          </div>

          <Skeleton className="h-11 w-full rounded-xl sm:w-52" />
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border border-[#E4E8EE] bg-white p-6">
          <Skeleton className="h-5 w-40" />
          <div className="space-y-2 border-b border-[#E4E8EE] pb-4">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-3.5 w-32" />
          </div>
          <div className="space-y-2.5">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
          </div>
          <Skeleton className="h-12 w-full rounded-xl" />
          <div className="space-y-2 border-t border-[#E4E8EE] pt-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="mt-2 h-6 w-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function CheckoutPaymentSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading payment page"
      className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-6"
    >
      <span className="sr-only">Loading payment page...</span>
      <div className="flex items-center gap-3">
        <Skeleton className="h-7 w-28 rounded-full" />
        <span className="h-px w-6 bg-[#E4E8EE]" />
        <Skeleton className="h-7 w-48 rounded-full" />
      </div>

      <div className="flex flex-col gap-5 rounded-2xl border border-[#E4E8EE] bg-white p-6">
        <div className="flex items-center justify-between border-b border-[#E4E8EE] pb-4">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-7 w-44" />
          </div>
          <Skeleton className="h-7 w-28 rounded-full" />
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="space-y-2">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-3.5 w-56" />
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-3.5 w-36" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3.5 w-52" />
            <Skeleton className="h-3.5 w-48" />
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-5 w-32" />
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-[#E4E8EE] bg-white p-6">
        <Skeleton className="h-5 w-44" />
        <Skeleton className="h-11 w-full rounded-xl" />
        <Skeleton className="h-11 w-full rounded-xl sm:w-48" />
      </div>
    </div>
  );
}

export function AuthFormSkeleton({ fields = 2 }: { fields?: number }) {
  return (
    <div role="status" aria-label="Loading form" className="space-y-5">
      <span className="sr-only">Loading form...</span>
      <div className="space-y-2">
        <Skeleton className="h-7 w-36" />
        <Skeleton className="h-4 w-56" />
      </div>

      <div className="space-y-4">
        {Array.from({ length: fields }).map((_, index) => (
          <div key={index} className="space-y-1.5">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
        ))}
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>

      <Skeleton className="mx-auto h-4 w-44" />
    </div>
  );
}

export function FlightSearchBarSkeleton({ className = "" }: SkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Loading flight search"
      className={`w-full max-w-5xl rounded-2xl border border-[#E4E8EE] bg-white p-3 shadow-sm ${className}`}
    >
      <span className="sr-only">Loading flight search...</span>
      <div className="mb-2.5 flex items-center justify-between border-b border-[#E4E8EE] pb-2.5">
        <Skeleton className="h-7 w-40 rounded-xl" />
        <Skeleton className="h-7 w-28 rounded-lg" />
      </div>
      <div className="grid grid-cols-1 gap-2 lg:grid-cols-[1.2fr_1.2fr_1fr_1fr_1.2fr_auto]">
        {[0, 1, 2, 3, 4].map((slot) => (
          <div key={slot} className="space-y-1.5 px-3 py-2">
            <Skeleton className="h-2.5 w-14" />
            <Skeleton className="h-4 w-28" />
          </div>
        ))}
        <Skeleton className="h-11 w-full rounded-xl lg:w-28" />
      </div>
    </div>
  );
}

export function FlightsPageSkeleton() {
  return (
    <div role="status" aria-label="Loading flights" className="flex flex-col pb-16">
      <span className="sr-only">Loading flights...</span>
      <div className="border-b border-[#E4E8EE] bg-[#F7F8FA] py-6">
        <div className="mx-auto flex max-w-7xl justify-center px-4 sm:px-6 lg:px-8">
          <FlightSearchBarSkeleton />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
        <div className="w-full shrink-0 lg:w-72">
          <HotelFiltersSkeleton />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <Skeleton className="h-6 w-56" />
          {[0, 1, 2, 3].map((card) => (
            <div
              key={card}
              className="flex flex-col gap-4 rounded-2xl border border-[#E4E8EE] bg-white p-5 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="flex-1 space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-4 w-64" />
              </div>
              <div className="flex items-center gap-4 lg:w-48 lg:flex-col lg:items-end">
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-9 w-28 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CheckoutFlightSkeleton() {
  return <CheckoutHotelSkeleton />;
}
