"use client";

import { adminApi } from "@/features/admin/api";
import {
  AdminDrawer,
  AdminEmptyState,
  AdminFilterBar,
  adminInputClass,
  adminLabelClass,
  AdminPageHeader,
  AdminPagination,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  AdminSelect,
  AdminStatusBadge,
  AdminTableSkeleton,
} from "@/features/admin/components/AdminPrimitives";
import {
  AdminAirline,
  AdminAirport,
  AdminCityLookup,
  UpsertAdminAirlinePayload,
  UpsertAdminAirportPayload,
} from "@/features/admin/types";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ApiError } from "@/lib/api-client";
import { Loader2, Plus } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import toast from "react-hot-toast";

type FlightTab = "airlines" | "airports";

const EMPTY_AIRLINE: UpsertAdminAirlinePayload = {
  name: "",
  iataCode: "",
  icaoCode: "",
  logoUrl: "",
  isActive: true,
};

const EMPTY_AIRPORT: UpsertAdminAirportPayload = {
  cityId: "",
  name: "",
  iataCode: "",
  icaoCode: "",
  timeZoneId: "UTC",
  latitude: 0,
  longitude: 0,
  isActive: true,
};

function FlightsCatalogContent() {
  const { t } = usePreferences();
  const [tab, setTab] = useState<FlightTab>("airlines");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [airlines, setAirlines] = useState<AdminAirline[]>([]);
  const [airports, setAirports] = useState<AdminAirport[]>([]);
  const [cities, setCities] = useState<AdminCityLookup[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const [airlineDrawerOpen, setAirlineDrawerOpen] = useState(false);
  const [editingAirlineId, setEditingAirlineId] = useState<string | null>(null);
  const [airlineForm, setAirlineForm] = useState<UpsertAdminAirlinePayload>(EMPTY_AIRLINE);

  const [airportDrawerOpen, setAirportDrawerOpen] = useState(false);
  const [editingAirportId, setEditingAirportId] = useState<string | null>(null);
  const [airportForm, setAirportForm] = useState<UpsertAdminAirportPayload>(EMPTY_AIRPORT);

  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    adminApi
      .getCities()
      .then(setCities)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const isActive = activeFilter === "" ? null : activeFilter === "true";
        if (tab === "airlines") {
          const res = await adminApi.getAirlines({
            search: search.trim() || undefined,
            isActive,
            page,
            pageSize: 20,
          });
          if (!cancelled) {
            setAirlines(res.items);
            setTotalCount(res.totalCount);
            setTotalPages(res.totalPages);
          }
        } else {
          const res = await adminApi.getAirports({
            search: search.trim() || undefined,
            isActive,
            page,
            pageSize: 20,
          });
          if (!cancelled) {
            setAirports(res.items);
            setTotalCount(res.totalCount);
            setTotalPages(res.totalPages);
          }
        }
      } catch (err) {
        if (!cancelled) {
          toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [tab, search, activeFilter, page, reloadTick, t]);

  const switchTab = (next: FlightTab) => {
    setTab(next);
    setSearch("");
    setActiveFilter("");
    setPage(1);
  };

  const openCreateAirline = () => {
    setEditingAirlineId(null);
    setAirlineForm(EMPTY_AIRLINE);
    setAirlineDrawerOpen(true);
  };

  const openEditAirline = (a: AdminAirline) => {
    setEditingAirlineId(a.id);
    setAirlineForm({
      name: a.name,
      iataCode: a.iataCode,
      icaoCode: a.icaoCode ?? "",
      logoUrl: a.logoUrl ?? "",
      isActive: a.isActive,
    });
    setAirlineDrawerOpen(true);
  };

  const openCreateAirport = () => {
    setEditingAirportId(null);
    setAirportForm({
      ...EMPTY_AIRPORT,
      cityId: cities[0]?.id ?? "",
    });
    setAirportDrawerOpen(true);
  };

  const openEditAirport = (a: AdminAirport) => {
    setEditingAirportId(a.id);
    setAirportForm({
      cityId: a.cityId,
      name: a.name,
      iataCode: a.iataCode,
      icaoCode: a.icaoCode ?? "",
      timeZoneId: a.timeZoneId,
      latitude: a.latitude,
      longitude: a.longitude,
      isActive: a.isActive,
    });
    setAirportDrawerOpen(true);
  };

  const saveAirline = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload: UpsertAdminAirlinePayload = {
        ...airlineForm,
        iataCode: airlineForm.iataCode.trim().toUpperCase(),
        icaoCode: airlineForm.icaoCode?.trim().toUpperCase() || null,
        logoUrl: airlineForm.logoUrl?.trim() || null,
      };
      if (editingAirlineId) {
        await adminApi.updateAirline(editingAirlineId, payload);
        toast.success(t("admin.airlineUpdatedToast"));
      } else {
        await adminApi.createAirline(payload);
        toast.success(t("admin.airlineCreatedToast"));
      }
      setAirlineDrawerOpen(false);
      setReloadTick((x) => x + 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    } finally {
      setIsSaving(false);
    }
  };

  const saveAirport = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload: UpsertAdminAirportPayload = {
        ...airportForm,
        iataCode: airportForm.iataCode.trim().toUpperCase(),
        icaoCode: airportForm.icaoCode?.trim().toUpperCase() || null,
      };
      if (editingAirportId) {
        await adminApi.updateAirport(editingAirportId, payload);
        toast.success(t("admin.airportUpdatedToast"));
      } else {
        await adminApi.createAirport(payload);
        toast.success(t("admin.airportCreatedToast"));
      }
      setAirportDrawerOpen(false);
      setReloadTick((x) => x + 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    } finally {
      setIsSaving(false);
    }
  };

  const toggleAirline = async (a: AdminAirline) => {
    try {
      await adminApi.setAirlineActive(a.id, !a.isActive);
      toast.success(t("admin.airlineStatusToast"));
      setReloadTick((x) => x + 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    }
  };

  const toggleAirport = async (a: AdminAirport) => {
    try {
      await adminApi.setAirportActive(a.id, !a.isActive);
      toast.success(t("admin.airportStatusToast"));
      setReloadTick((x) => x + 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    }
  };

  return (
    <div>
      <AdminPageHeader
        title={t("admin.flightsTitle")}
        subtitle={t("admin.flightsSubtitle")}
        action={
          tab === "airlines" ? (
            <button type="button" onClick={openCreateAirline} className={adminPrimaryBtnClass}>
              <Plus className="h-4 w-4" />
              <span>{t("admin.addAirline")}</span>
            </button>
          ) : (
            <button type="button" onClick={openCreateAirport} className={adminPrimaryBtnClass}>
              <Plus className="h-4 w-4" />
              <span>{t("admin.addAirport")}</span>
            </button>
          )
        }
      />

      <div className="mb-4 flex gap-2 border-b border-[#E2E8F0]">
        {(["airlines", "airports"] as const).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => switchTab(key)}
            className={`cursor-pointer border-b-2 px-4 py-2 text-sm font-semibold transition-colors ${
              tab === key
                ? "border-[#0E7C7B] text-[#0B3B59]"
                : "border-transparent text-[#526074] hover:text-[#0F172A]"
            }`}
          >
            {key === "airlines" ? t("admin.tabAirlines") : t("admin.tabAirports")}
          </button>
        ))}
      </div>

      <AdminFilterBar
        search={search}
        onSearchChange={(v) => {
          setPage(1);
          setSearch(v);
        }}
        searchPlaceholder={t("admin.search")}
      >
        <AdminSelect
          ariaLabel={t("admin.allStatuses")}
          value={activeFilter}
          onChange={(v) => {
            setPage(1);
            setActiveFilter(v);
          }}
        >
          <option value="">{t("admin.allStatuses")}</option>
          <option value="true">{t("admin.active")}</option>
          <option value="false">{t("admin.inactive")}</option>
        </AdminSelect>
      </AdminFilterBar>

      <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
        {isLoading ? (
          <AdminTableSkeleton />
        ) : tab === "airlines" ? (
          airlines.length === 0 ? (
            <AdminEmptyState />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#526074]">
                  <tr>
                    <th className="px-4 py-2.5">{t("admin.iataCode")}</th>
                    <th className="px-4 py-2.5">{t("admin.fieldName")}</th>
                    <th className="px-4 py-2.5">{t("admin.icaoCode")}</th>
                    <th className="px-4 py-2.5">{t("admin.status")}</th>
                    <th className="px-4 py-2.5 text-right">{t("admin.actions")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {airlines.map((a) => (
                    <tr key={a.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 text-xs font-bold text-[#0B3B59] tabular-nums">
                        {a.iataCode}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-[#0F172A]">
                        {a.name}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#64748B] tabular-nums">
                        {a.icaoCode ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleAirline(a)}
                          className="cursor-pointer"
                        >
                          <AdminStatusBadge
                            label={a.isActive ? t("admin.active") : t("admin.inactive")}
                            tone={a.isActive ? "teal" : "slate"}
                          />
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openEditAirline(a)}
                          className={adminSecondaryBtnClass + " !py-1 !px-2.5 !text-xs"}
                        >
                          {t("common.edit")}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : airports.length === 0 ? (
          <AdminEmptyState />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#526074]">
                <tr>
                  <th className="px-4 py-2.5">{t("admin.iataCode")}</th>
                  <th className="px-4 py-2.5">{t("admin.fieldName")}</th>
                  <th className="px-4 py-2.5">{t("admin.selectCity")}</th>
                  <th className="px-4 py-2.5">{t("admin.timeZoneId")}</th>
                  <th className="px-4 py-2.5">{t("admin.status")}</th>
                  <th className="px-4 py-2.5 text-right">{t("admin.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {airports.map((a) => (
                  <tr key={a.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 text-xs font-bold text-[#0B3B59] tabular-nums">
                      {a.iataCode}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p className="font-semibold text-[#0F172A]">{a.name}</p>
                      {a.icaoCode && (
                        <p className="text-[#64748B] tabular-nums">{a.icaoCode}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#334155]">
                      {a.cityName}, {a.countryName}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#64748B]">{a.timeZoneId}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleAirport(a)}
                        className="cursor-pointer"
                      >
                        <AdminStatusBadge
                          label={a.isActive ? t("admin.active") : t("admin.inactive")}
                          tone={a.isActive ? "teal" : "slate"}
                        />
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEditAirport(a)}
                        className={adminSecondaryBtnClass + " !py-1 !px-2.5 !text-xs"}
                      >
                        {t("common.edit")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <AdminPagination
          page={page}
          totalPages={totalPages}
          totalCount={totalCount}
          onPageChange={setPage}
        />
      </div>

      {/* Airline Drawer */}
      <AdminDrawer
        open={airlineDrawerOpen}
        onClose={() => setAirlineDrawerOpen(false)}
        width="md"
        title={editingAirlineId ? t("admin.editAirline") : t("admin.addAirline")}
      >
        <form onSubmit={saveAirline} className="space-y-4">
          <div>
            <label className={adminLabelClass}>{t("admin.fieldName")}</label>
            <input
              required
              className={adminInputClass}
              value={airlineForm.name}
              onChange={(e) => setAirlineForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={adminLabelClass}>{t("admin.iataCode")}</label>
              <input
                required
                maxLength={2}
                className={adminInputClass + " uppercase"}
                value={airlineForm.iataCode}
                onChange={(e) =>
                  setAirlineForm((f) => ({ ...f, iataCode: e.target.value.toUpperCase() }))
                }
              />
            </div>
            <div>
              <label className={adminLabelClass}>{t("admin.icaoCode")}</label>
              <input
                maxLength={3}
                className={adminInputClass + " uppercase"}
                value={airlineForm.icaoCode ?? ""}
                onChange={(e) =>
                  setAirlineForm((f) => ({ ...f, icaoCode: e.target.value.toUpperCase() }))
                }
              />
            </div>
          </div>
          <div>
            <label className={adminLabelClass}>{t("admin.logoUrl")}</label>
            <input
              type="url"
              className={adminInputClass}
              value={airlineForm.logoUrl ?? ""}
              onChange={(e) => setAirlineForm((f) => ({ ...f, logoUrl: e.target.value }))}
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-[#0F172A]">
            <input
              type="checkbox"
              checked={airlineForm.isActive}
              onChange={(e) =>
                setAirlineForm((f) => ({ ...f, isActive: e.target.checked }))
              }
              className="h-4 w-4 accent-[#0E7C7B]"
            />
            <span>{t("admin.active")}</span>
          </label>
          <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => setAirlineDrawerOpen(false)}
              className={adminSecondaryBtnClass}
            >
              {t("common.cancel")}
            </button>
            <button type="submit" disabled={isSaving} className={adminPrimaryBtnClass}>
              {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{editingAirlineId ? t("common.saveChanges") : t("admin.create")}</span>
            </button>
          </div>
        </form>
      </AdminDrawer>

      {/* Airport Drawer */}
      <AdminDrawer
        open={airportDrawerOpen}
        onClose={() => setAirportDrawerOpen(false)}
        width="md"
        title={editingAirportId ? t("admin.editAirport") : t("admin.addAirport")}
      >
        <form onSubmit={saveAirport} className="space-y-4">
          <div>
            <label className={adminLabelClass}>{t("admin.selectCity")}</label>
            <select
              required
              className={adminInputClass}
              value={airportForm.cityId}
              onChange={(e) => setAirportForm((f) => ({ ...f, cityId: e.target.value }))}
            >
              <option value="">—</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.countryName})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={adminLabelClass}>{t("admin.fieldName")}</label>
            <input
              required
              className={adminInputClass}
              value={airportForm.name}
              onChange={(e) => setAirportForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={adminLabelClass}>{t("admin.iataCode")}</label>
              <input
                required
                maxLength={3}
                className={adminInputClass + " uppercase"}
                value={airportForm.iataCode}
                onChange={(e) =>
                  setAirportForm((f) => ({ ...f, iataCode: e.target.value.toUpperCase() }))
                }
              />
            </div>
            <div>
              <label className={adminLabelClass}>{t("admin.icaoCode")}</label>
              <input
                maxLength={4}
                className={adminInputClass + " uppercase"}
                value={airportForm.icaoCode ?? ""}
                onChange={(e) =>
                  setAirportForm((f) => ({ ...f, icaoCode: e.target.value.toUpperCase() }))
                }
              />
            </div>
          </div>
          <div>
            <label className={adminLabelClass}>{t("admin.timeZoneId")}</label>
            <input
              required
              className={adminInputClass}
              value={airportForm.timeZoneId}
              onChange={(e) =>
                setAirportForm((f) => ({ ...f, timeZoneId: e.target.value }))
              }
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={adminLabelClass}>{t("admin.fieldLat")}</label>
              <input
                required
                type="number"
                step="any"
                className={adminInputClass}
                value={airportForm.latitude}
                onChange={(e) =>
                  setAirportForm((f) => ({ ...f, latitude: Number(e.target.value) }))
                }
              />
            </div>
            <div>
              <label className={adminLabelClass}>{t("admin.fieldLng")}</label>
              <input
                required
                type="number"
                step="any"
                className={adminInputClass}
                value={airportForm.longitude}
                onChange={(e) =>
                  setAirportForm((f) => ({ ...f, longitude: Number(e.target.value) }))
                }
              />
            </div>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-[#0F172A]">
            <input
              type="checkbox"
              checked={airportForm.isActive}
              onChange={(e) =>
                setAirportForm((f) => ({ ...f, isActive: e.target.checked }))
              }
              className="h-4 w-4 accent-[#0E7C7B]"
            />
            <span>{t("admin.active")}</span>
          </label>
          <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => setAirportDrawerOpen(false)}
              className={adminSecondaryBtnClass}
            >
              {t("common.cancel")}
            </button>
            <button type="submit" disabled={isSaving} className={adminPrimaryBtnClass}>
              {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{editingAirportId ? t("common.saveChanges") : t("admin.create")}</span>
            </button>
          </div>
        </form>
      </AdminDrawer>
    </div>
  );
}

export default function AdminFlightsCatalogPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton />}>
      <FlightsCatalogContent />
    </Suspense>
  );
}
