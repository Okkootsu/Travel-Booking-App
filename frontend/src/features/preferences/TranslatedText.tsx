"use client";

import {
  localizeAmenity,
  localizeCity,
  localizeCountry,
} from "./catalog";
import { usePreferences } from "./PreferencesContext";
import { TranslationKey } from "./translations";
import { Money } from "@/types";

export function T({
  k,
  vars,
}: {
  k: TranslationKey;
  vars?: Record<string, string | number>;
}) {
  const { t } = usePreferences();
  return <>{t(k, vars)}</>;
}

export function Price({ money }: { money: Money }) {
  const { formatPrice } = usePreferences();
  return <>{formatPrice(money)}</>;
}

export function LocalizedCity({ name }: { name: string }) {
  const { locale } = usePreferences();
  return <>{localizeCity(name, locale)}</>;
}

export function LocalizedCountry({ name }: { name: string }) {
  const { locale } = usePreferences();
  return <>{localizeCountry(name, locale)}</>;
}

export function LocalizedAmenity({
  code,
  fallback,
}: {
  code: string;
  fallback?: string;
}) {
  const { locale } = usePreferences();
  return <>{localizeAmenity(code, locale, fallback)}</>;
}

export function LocalizedStaysIn({ destination }: { destination: string }) {
  const { locale, t } = usePreferences();
  return (
    <>
      {t("hotels.staysIn", {
        destination: localizeCity(destination, locale),
      })}
    </>
  );
}
