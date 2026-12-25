"use client";

import { FlightSearchBar } from "@/components/FlightSearchBar";
import { SearchBar } from "@/components/SearchBar";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { Building2, Plane } from "lucide-react";
import { useState } from "react";

export function HeroSearchTabs() {
  const [activeTab, setActiveTab] = useState<"stays" | "flights">("stays");
  const { t } = usePreferences();

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="inline-flex w-fit rounded-xl bg-white/15 p-1 backdrop-blur-sm border border-white/20">
        <button
          type="button"
          onClick={() => setActiveTab("stays")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === "stays"
              ? "bg-white text-[#0B3B59] shadow-sm"
              : "text-white/90 hover:text-white"
          }`}
        >
          <Building2 className="h-4 w-4" />
          <span>{t("nav.stays")}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("flights")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${
            activeTab === "flights"
              ? "bg-white text-[#0B3B59] shadow-sm"
              : "text-white/90 hover:text-white"
          }`}
        >
          <Plane className="h-4 w-4" />
          <span>{t("nav.flights")}</span>
        </button>
      </div>

      {activeTab === "stays" ? <SearchBar /> : <FlightSearchBar />}
    </div>
  );
}
