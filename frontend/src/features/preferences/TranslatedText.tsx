"use client";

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
