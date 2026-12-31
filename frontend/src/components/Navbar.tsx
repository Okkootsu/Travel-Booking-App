"use client";

import { useAuth } from "@/features/auth/AuthContext";
import {
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
} from "@/features/preferences/currency";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { Building2, Globe, Heart, Plane, ShieldCheck, User as UserIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function Navbar() {
  const { user, isAuthenticated } = useAuth();
  const { locale, currency, setLocale, setCurrency, t } = usePreferences();
  const pathname = usePathname();

  const isStaysActive = pathname.startsWith("/hotels");
  const isFlightsActive = pathname.startsWith("/flights");
  const isTripsActive = pathname.startsWith("/dashboard");

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4E8EE] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-[#0B3B59] transition-opacity hover:opacity-90"
          >

            {/* Eski rengi = #09BCBF */}
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="28" viewBox="0 0 46 40" fill="none" id="Logo"> <g id="logomark"> <path fillRule="evenodd" clipRule="evenodd" d="M28.7783 0C30.2444 0.000148801 31.5988 0.769454 32.3262 2.01562L45.1709 24.0215C46.5414 26.3703 46.137 29.3272 44.1836 31.2402L36.4326 38.8281C35.6405 39.5674 34.6309 39.9998 33.543 40H12.4131C11.3332 39.9739 10.3035 39.5916 9.52346 38.8281L1.77248 31.2402C-0.141664 29.3658 -0.560192 26.327 0.785179 24.0215L13.6299 2.01562C14.3574 0.769444 15.7116 1.20118e-05 17.1778 0H28.7783ZM22.9776 3C19.4981 3.00008 16.3172 4.51853 13.9776 7.06641C13.1579 7.99551 12.4802 9.05204 11.9776 10.2031V22.9287C11.9776 26.2815 9.25904 28.9998 5.90627 29C5.04878 28.9999 4.21033 28.8163 3.44143 28.4746C3.5753 28.7061 3.74118 28.924 3.94045 29.1191L5.86037 30.998C5.87552 30.9982 5.89112 31 5.90627 31C10.3636 30.9998 13.9776 27.3861 13.9776 22.9287V8.58691C14.8354 7.50967 15.8482 6.57013 16.9776 5.82324V23.2725C16.9774 28.3506 13.7481 32.6695 9.23244 34.2998L10.794 35.8291C15.613 33.6987 18.9774 28.8803 18.9776 23.2725V4.75781C19.9283 4.36808 20.9339 4.10943 21.9776 4.00781V25.5127C21.9776 30.3409 19.3431 34.7059 15.2383 37H18.7041C20.607 35.3621 22.0789 33.2741 22.9776 30.9258C23.8763 33.2741 25.3481 35.3621 27.251 37H30.7168C26.6119 34.7059 23.9776 30.3409 23.9776 25.5127V4.00781C25.0212 4.10942 26.0268 4.36809 26.9776 4.75781V23.2725C26.9777 28.88 30.3416 33.6985 35.1602 35.8291L36.7217 34.3008C32.2064 32.6699 28.9777 28.3503 28.9776 23.2725V5.82324C30.1069 6.57013 31.1197 7.50967 31.9776 8.58691V22.9287C31.9776 27.3861 35.5915 30.9998 40.0489 31C40.064 31 40.0796 30.9981 40.0947 30.998L42.0156 29.1191C42.2147 28.9242 42.379 28.7058 42.5127 28.4746C41.7441 28.8161 40.9061 28.9999 40.0489 29C36.696 28.9998 33.9776 26.2816 33.9776 22.9287V10.2012C33.5377 9.19446 32.9629 8.26081 32.2774 7.4209C29.9449 4.66304 26.6111 3.00012 22.9776 3ZM6.97756 19.459V23.5859L5.45608 22.0645L4.41409 23.8506L5.5635 25C6.82343 26.2595 8.97744 25.3675 8.97756 23.5859V16.0332L6.97756 19.459ZM36.9776 23.5859C36.9777 25.3675 39.1317 26.2596 40.3916 25L41.541 23.8496L40.4981 22.0635L38.9776 23.5859V19.458L36.9776 16.0312V23.5859Z" fill="#0B3B59" /> </g> </svg>

            <span className="font-display text-xl font-bold tracking-tight">
              Voyago
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-1 text-sm font-medium">
            <Link
              href="/hotels"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${isStaysActive
                  ? "bg-[#F7F8FA] text-[#0B3B59] font-semibold"
                  : "text-[#526074] hover:bg-[#F7F8FA] hover:text-[#0F172A]"
                }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>{t("nav.stays")}</span>
            </Link>

            <Link
              href="/flights"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-colors ${isFlightsActive
                  ? "bg-[#F7F8FA] text-[#0B3B59] font-semibold"
                  : "text-[#526074] hover:bg-[#F7F8FA] hover:text-[#0F172A]"
                }`}
            >
              <Plane className="h-3.5 w-3.5" />
              <span>{t("nav.flights")}</span>
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <Link
            href="/hotels"
            className="sm:hidden rounded-lg px-2 py-1.5 text-sm font-medium text-[#526074] hover:text-[#0F172A]"
          >
            {t("nav.stays")}
          </Link>
          <Link
            href="/flights"
            className="sm:hidden rounded-lg px-2 py-1.5 text-sm font-medium text-[#526074] hover:text-[#0F172A]"
          >
            {t("nav.flights")}
          </Link>

          <div className="hidden md:flex items-center gap-1.5 rounded-lg border border-[#E4E8EE] bg-[#F7F8FA] px-2 py-1">
            <Globe className="h-3.5 w-3.5 text-[#526074]" />
            <div
              className="relative grid grid-cols-2 items-center text-[11px] font-semibold"
              role="group"
              aria-label={t("common.language")}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 rounded bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  locale === "tr" ? "translate-x-full" : "translate-x-0"
                }`}
              />
              <button
                type="button"
                onClick={() => setLocale("en")}
                aria-pressed={locale === "en"}
                className={`relative z-10 w-7 cursor-pointer rounded py-0.5 text-center transition-colors active:scale-95 ${
                  locale === "en"
                    ? "text-[#0B3B59]"
                    : "text-[#526074] hover:text-[#0F172A]"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLocale("tr")}
                aria-pressed={locale === "tr"}
                className={`relative z-10 w-7 cursor-pointer rounded py-0.5 text-center transition-colors active:scale-95 ${
                  locale === "tr"
                    ? "text-[#0B3B59]"
                    : "text-[#526074] hover:text-[#0F172A]"
                }`}
              >
                TR
              </button>
            </div>
            <span className="h-3.5 w-px bg-[#E4E8EE]" aria-hidden="true" />
            <select
              aria-label={t("common.currency")}
              value={currency}
              onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
              className="cursor-pointer bg-transparent text-[11px] font-semibold text-[#0F172A] focus:outline-none"
            >
              {SUPPORTED_CURRENCIES.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.code}
                </option>
              ))}
            </select>
          </div>

          {isAuthenticated && user ? (
            <div className="flex items-center gap-2">
              {user.role === "Admin" && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#0E7C7B]/30 bg-[#0E7C7B]/10 px-3 py-1.5 text-sm font-semibold text-[#0B3B59] transition-colors hover:bg-[#0E7C7B]/15"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0E7C7B]" />
                  <span>{t("nav.admin")}</span>
                </Link>
              )}
              <Link
                href="/dashboard?tab=wishlist"
                aria-label={t("nav.wishlist")}
                className="hidden sm:inline-flex items-center justify-center rounded-lg border border-[#E4E8EE] bg-white p-2 text-[#526074] transition-colors hover:bg-[#F7F8FA] hover:text-rose-500"
              >
                <Heart className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard"
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${isTripsActive
                    ? "bg-[#0B3B59] text-white"
                    : "border border-[#E4E8EE] bg-white text-[#0F172A] hover:bg-[#F7F8FA]"
                  }`}
              >
                {t("nav.myTrips")}
              </Link>
              <Link
                href="/dashboard?tab=profile"
                className="hidden lg:flex items-center gap-2 rounded-full border border-[#E4E8EE] bg-[#F7F8FA] px-3 py-1.5 text-xs font-medium text-[#526074] hover:text-[#0F172A]"
              >
                <UserIcon className="h-3.5 w-3.5 text-[#0B3B59]" />
                <span className="max-w-[160px] truncate">{user.email}</span>
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-[#0F172A] hover:bg-[#F7F8FA] transition-colors"
              >
                {t("nav.signIn")}
              </Link>
              <Link
                href="/register"
                className="rounded-lg bg-[#0B3B59] px-4 py-2 text-sm font-semibold text-white hover:bg-[#082D45] transition-colors"
              >
                {t("nav.createAccount")}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
