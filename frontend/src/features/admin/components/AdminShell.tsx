"use client";

import { useAuth } from "@/features/auth/AuthContext";
import {
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
} from "@/features/preferences/currency";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { TranslationKey } from "@/features/preferences/translations";
import {
  ArrowLeft,
  Building2,
  CalendarRange,
  CreditCard,
  Globe,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Plane,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface NavItem {
  href: string;
  labelKey: TranslationKey;
  Icon: typeof LayoutDashboard;
  exact?: boolean;
}

const OPS_NAV: NavItem[] = [
  { href: "/admin", labelKey: "admin.navOverview", Icon: LayoutDashboard, exact: true },
  { href: "/admin/bookings", labelKey: "admin.navBookings", Icon: CalendarRange },
  { href: "/admin/payments", labelKey: "admin.navPayments", Icon: CreditCard },
  { href: "/admin/reviews", labelKey: "admin.navReviews", Icon: MessageSquare },
  { href: "/admin/users", labelKey: "admin.navUsers", Icon: Users },
];

const CATALOG_NAV: NavItem[] = [
  { href: "/admin/hotels", labelKey: "admin.navHotels", Icon: Building2 },
  { href: "/admin/destinations", labelKey: "admin.navDestinations", Icon: MapPin },
  { href: "/admin/flights", labelKey: "admin.navFlights", Icon: Plane },
];

function VoyagoMark() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="21" viewBox="0 0 46 40" fill="none" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M28.7783 0C30.2444 0.000148801 31.5988 0.769454 32.3262 2.01562L45.1709 24.0215C46.5414 26.3703 46.137 29.3272 44.1836 31.2402L36.4326 38.8281C35.6405 39.5674 34.6309 39.9998 33.543 40H12.4131C11.3332 39.9739 10.3035 39.5916 9.52346 38.8281L1.77248 31.2402C-0.141664 29.3658 -0.560192 26.327 0.785179 24.0215L13.6299 2.01562C14.3574 0.769444 15.7116 1.20118e-05 17.1778 0H28.7783ZM22.9776 3C19.4981 3.00008 16.3172 4.51853 13.9776 7.06641C13.1579 7.99551 12.4802 9.05204 11.9776 10.2031V22.9287C11.9776 26.2815 9.25904 28.9998 5.90627 29C5.04878 28.9999 4.21033 28.8163 3.44143 28.4746C3.5753 28.7061 3.74118 28.924 3.94045 29.1191L5.86037 30.998C5.87552 30.9982 5.89112 31 5.90627 31C10.3636 30.9998 13.9776 27.3861 13.9776 22.9287V8.58691C14.8354 7.50967 15.8482 6.57013 16.9776 5.82324V23.2725C16.9774 28.3506 13.7481 32.6695 9.23244 34.2998L10.794 35.8291C15.613 33.6987 18.9774 28.8803 18.9776 23.2725V4.75781C19.9283 4.36808 20.9339 4.10943 21.9776 4.00781V25.5127C21.9776 30.3409 19.3431 34.7059 15.2383 37H18.7041C20.607 35.3621 22.0789 33.2741 22.9776 30.9258C23.8763 33.2741 25.3481 35.3621 27.251 37H30.7168C26.6119 34.7059 23.9776 30.3409 23.9776 25.5127V4.00781C25.0212 4.10942 26.0268 4.36809 26.9776 4.75781V23.2725C26.9777 28.88 30.3416 33.6985 35.1602 35.8291L36.7217 34.3008C32.2064 32.6699 28.9777 28.3503 28.9776 23.2725V5.82324C30.1069 6.57013 31.1197 7.50967 31.9776 8.58691V22.9287C31.9776 27.3861 35.5915 30.9998 40.0489 31C40.064 31 40.0796 30.9981 40.0947 30.998L42.0156 29.1191C42.2147 28.9242 42.379 28.7058 42.5127 28.4746C41.7441 28.8161 40.9061 28.9999 40.0489 29C36.696 28.9998 33.9776 26.2816 33.9776 22.9287V10.2012C33.5377 9.19446 32.9629 8.26081 32.2774 7.4209C29.9449 4.66304 26.6111 3.00012 22.9776 3ZM6.97756 19.459V23.5859L5.45608 22.0645L4.41409 23.8506L5.5635 25C6.82343 26.2595 8.97744 25.3675 8.97756 23.5859V16.0332L6.97756 19.459ZM36.9776 23.5859C36.9777 25.3675 39.1317 26.2596 40.3916 25L41.541 23.8496L40.4981 22.0635L38.9776 23.5859V19.458L36.9776 16.0312V23.5859Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const { locale, currency, setLocale, setCurrency, t } = usePreferences();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileMenuRendered, setMobileMenuRendered] = useState(false);
  const [mobileMenuClosing, setMobileMenuClosing] = useState(false);
  const [prevMobileOpen, setPrevMobileOpen] = useState(false);

  if (mobileMenuOpen !== prevMobileOpen) {
    setPrevMobileOpen(mobileMenuOpen);
    if (mobileMenuOpen) {
      setMobileMenuRendered(true);
      setMobileMenuClosing(false);
    } else if (mobileMenuRendered) {
      setMobileMenuClosing(true);
    }
  }

  useEffect(() => {
    if (!mobileMenuClosing) return;
    const timer = window.setTimeout(() => {
      setMobileMenuRendered(false);
      setMobileMenuClosing(false);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [mobileMenuClosing]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const target = pathname && pathname.startsWith("/admin") ? pathname : "/admin";
      router.replace(`/login?redirect=${encodeURIComponent(target)}`);
    }
  }, [isLoading, isAuthenticated, pathname, router]);

  if (!isLoading && (!isAuthenticated || !user)) {
    return (
      <div className="flex min-h-screen bg-[#F4F6F9]">
        <div className="hidden w-60 shrink-0 bg-[#0B3B59] lg:block" />
        <div className="flex-1 p-8">
          <div className="h-8 w-56 animate-pulse rounded-lg bg-[#E2E8F0]" />
          <div className="mt-6 h-32 w-full animate-pulse rounded-lg border border-[#E2E8F0] bg-white" />
        </div>
      </div>
    );
  }

  if (!isLoading && user && user.role !== "Admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F6F9] px-4">
        <div className="max-w-md rounded-xl border border-[#E2E8F0] bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-red-50 text-red-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-xl font-bold text-[#0F172A]">
            {t("admin.accessDeniedTitle")}
          </h1>
          <p className="mt-2 text-sm text-[#526074]">
            {t("admin.accessDeniedDesc")}
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex items-center rounded-lg bg-[#0B3B59] px-4 py-2 text-sm font-semibold text-white hover:bg-[#082D45]"
          >
            {t("admin.goToTrips")}
          </Link>
        </div>
      </div>
    );
  }

  const isNavActive = (item: NavItem) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  const handleLogout = () => {
    logout();
    router.push("/");
    router.refresh();
  };

  const renderNavSection = (title: string, items: NavItem[]) => (
    <div className="space-y-1">
      <p className="px-3 pb-1 text-xs font-medium text-white/55">{title}</p>
      {items.map((item) => {
        const active = isNavActive(item);
        const Icon = item.Icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileMenuOpen(false)}
            className={`relative flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              active
                ? "bg-white/12 text-white"
                : "text-white/75 hover:bg-white/8 hover:text-white"
            }`}
          >
            {active && (
              <span
                className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-[#0E7C7B]"
                aria-hidden="true"
              />
            )}
            <Icon className="h-4 w-4 shrink-0 opacity-90" />
            <span>{t(item.labelKey)}</span>
          </Link>
        );
      })}
    </div>
  );

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0B3B59] text-white">
      <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
        <Link href="/admin" className="flex items-center gap-2.5 text-white">
          <VoyagoMark />
          <div className="leading-tight">
            <span className="font-display text-base font-bold tracking-tight">Voyago</span>
            <span className="ml-1.5 text-xs font-medium text-[#5CD3D1]">
              {t("admin.brandSubtitle")}
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-md p-1 text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label={t("admin.close")}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {renderNavSection(t("admin.groupOps"), OPS_NAV)}
        {renderNavSection(t("admin.groupCatalog"), CATALOG_NAV)}
      </nav>

      <div className="border-t border-white/10 p-3 space-y-1">
        {isLoading ? (
          <div className="mx-3 my-2 h-3.5 w-36 animate-pulse rounded bg-white/15" />
        ) : (
          <div className="px-3 py-2 text-xs text-white/65 truncate">{user?.email}</div>
        )}
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-white/80 hover:bg-white/8 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t("admin.backToSite")}</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm font-medium text-white/80 hover:bg-white/8 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          <span>{t("dash.signOut")}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F6F9] text-[#0F172A]">
      {/* Desktop rail */}
      <aside className="hidden w-60 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over rail */}
      {mobileMenuRendered && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className={`fixed inset-0 bg-[#0F172A]/40 ${
              mobileMenuClosing ? "voyago-backdrop-out" : "voyago-backdrop-in"
            }`}
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside
            className={`relative z-10 w-64 max-w-[85vw] ${
              mobileMenuClosing ? "voyago-drawer-out-left" : "voyago-drawer-in-left"
            }`}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E2E8F0] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md border border-[#E2E8F0] p-1.5 text-[#526074] hover:bg-[#F4F6F9] lg:hidden"
              aria-label="Menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="hidden text-xs font-medium text-[#526074] sm:inline">
              Voyago · {t("admin.brandSubtitle")}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F4F6F9] px-2 py-1">
              <Globe className="h-3.5 w-3.5 text-[#526074]" />
              <div className="flex items-center text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setLocale("en")}
                  className={`cursor-pointer rounded px-1.5 py-0.5 ${
                    locale === "en" ? "bg-white text-[#0B3B59]" : "text-[#526074]"
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLocale("tr")}
                  className={`cursor-pointer rounded px-1.5 py-0.5 ${
                    locale === "tr" ? "bg-white text-[#0B3B59]" : "text-[#526074]"
                  }`}
                >
                  TR
                </button>
              </div>
              <span className="h-3.5 w-px bg-[#E2E8F0]" aria-hidden="true" />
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
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
