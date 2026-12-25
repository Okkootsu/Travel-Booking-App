"use client";

import { usersApi } from "@/features/account/api";
import { useAuth } from "@/features/auth/AuthContext";
import { Money } from "@/types";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  SupportedCurrency,
  SupportedLocale,
  convertMoney,
  formatConvertedMoney,
  isSupportedCurrency,
  isSupportedLocale,
} from "./currency";
import { TranslationKey, translate } from "./translations";

export const LOCALE_STORAGE_KEY = "voyago_locale";
export const CURRENCY_STORAGE_KEY = "voyago_currency";
const PREFS_EVENT = "voyago-prefs-change";

function setCookie(name: string, value: string, days = 365) {
  if (typeof document === "undefined") return;
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; expires=${expires}; SameSite=Lax`;
}

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const cookies = document.cookie.split("; ");
  for (const cookie of cookies) {
    const eq = cookie.indexOf("=");
    if (eq === -1) continue;
    if (cookie.slice(0, eq) === name) {
      return decodeURIComponent(cookie.slice(eq + 1));
    }
  }
  return null;
}

function subscribePrefs(callback: () => void) {
  window.addEventListener(PREFS_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(PREFS_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function readStoredLocale(): SupportedLocale {
  if (typeof window === "undefined") return "en";
  const raw = localStorage.getItem(LOCALE_STORAGE_KEY) || getCookie(LOCALE_STORAGE_KEY);
  return isSupportedLocale(raw) ? raw : "en";
}

function readStoredCurrency(): SupportedCurrency {
  if (typeof window === "undefined") return "USD";
  const raw = localStorage.getItem(CURRENCY_STORAGE_KEY) || getCookie(CURRENCY_STORAGE_KEY);
  return isSupportedCurrency(raw) ? (raw.toUpperCase() as SupportedCurrency) : "USD";
}

export function getClientLocale(): SupportedLocale {
  return readStoredLocale();
}

interface PreferencesContextValue {
  locale: SupportedLocale;
  currency: SupportedCurrency;
  setLocale: (next: SupportedLocale) => void;
  setCurrency: (next: SupportedCurrency) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  formatPrice: (money: Money) => string;
  convertPrice: (money: Money) => Money;
}

const PreferencesContext = createContext<PreferencesContextValue | undefined>(
  undefined,
);

export function PreferencesProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isAuthenticated } = useAuth();

  const locale = useSyncExternalStore(
    subscribePrefs,
    readStoredLocale,
    () => "en" as SupportedLocale,
  );

  const currency = useSyncExternalStore(
    subscribePrefs,
    readStoredCurrency,
    () => "USD" as SupportedCurrency,
  );

  const setLocale = useCallback((next: SupportedLocale) => {
    if (typeof window === "undefined") return;
    localStorage.setItem(LOCALE_STORAGE_KEY, next);
    setCookie(LOCALE_STORAGE_KEY, next);
    document.documentElement.lang = next;
    window.dispatchEvent(new Event(PREFS_EVENT));
  }, []);

  const setCurrency = useCallback((next: SupportedCurrency) => {
    if (typeof window === "undefined") return;
    localStorage.setItem(CURRENCY_STORAGE_KEY, next);
    setCookie(CURRENCY_STORAGE_KEY, next);
    window.dispatchEvent(new Event(PREFS_EVENT));
  }, []);

  // Keep <html lang> aligned with selected locale
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  // Sync preferredCurrency from authenticated user profile once on sign-in
  // only if user has not explicitly picked a currency in this browser yet
  useEffect(() => {
    if (!isAuthenticated || !user) return;
    const hasExplicitCurrency =
      typeof window !== "undefined" &&
      Boolean(
        localStorage.getItem(CURRENCY_STORAGE_KEY) ||
          getCookie(CURRENCY_STORAGE_KEY),
      );
    if (hasExplicitCurrency) return;

    let cancelled = false;
    usersApi
      .getProfile()
      .then((profile) => {
        if (cancelled) return;
        if (isSupportedCurrency(profile.preferredCurrency)) {
          setCurrency(profile.preferredCurrency.toUpperCase() as SupportedCurrency);
        }
      })
      .catch(() => {
        // Silent fallback to USD
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user, setCurrency]);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) =>
      translate(locale, key, vars),
    [locale],
  );

  const formatPrice = useCallback(
    (money: Money) => formatConvertedMoney(money, currency, locale),
    [currency, locale],
  );

  const convertPrice = useCallback(
    (money: Money) => convertMoney(money, currency),
    [currency],
  );

  const value = useMemo(
    () => ({
      locale,
      currency,
      setLocale,
      setCurrency,
      t,
      formatPrice,
      convertPrice,
    }),
    [locale, currency, setLocale, setCurrency, t, formatPrice, convertPrice],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

const emptySubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

const serverTranslate = (
  key: TranslationKey,
  vars?: Record<string, string | number>,
) => translate("en", key, vars);

const serverFormatPrice = (money: Money) =>
  formatConvertedMoney(money, "USD", "en");

const serverConvertPrice = (money: Money) => convertMoney(money, "USD");

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("usePreferences must be used within PreferencesProvider");
  }

  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    getClientHydrated,
    getServerHydrated,
  );

  return useMemo(() => {
    if (isHydrated) return ctx;
    return {
      locale: "en" as SupportedLocale,
      currency: "USD" as SupportedCurrency,
      setLocale: ctx.setLocale,
      setCurrency: ctx.setCurrency,
      t: serverTranslate,
      formatPrice: serverFormatPrice,
      convertPrice: serverConvertPrice,
    };
  }, [isHydrated, ctx]);
}
