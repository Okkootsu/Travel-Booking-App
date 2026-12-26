"use client";

import { adminApi } from "@/features/admin/api";
import { AdminHotelManageDrawer } from "@/features/admin/components/AdminHotelManageDrawer";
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
  hotelStatusKey,
  hotelStatusTone,
  slugifyInput,
} from "@/features/admin/labels";
import {
  AdminAmenity,
  AdminDestinationListItem,
  AdminHotelListItem,
  HotelStatus,
  UpsertAdminHotelPayload,
} from "@/features/admin/types";
import { PropertyType } from "@/features/hotels/types";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ApiError } from "@/lib/api-client";
import { Loader2, Plus, Star } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";

const EMPTY_CREATE: UpsertAdminHotelPayload = {
  destinationId: "",
  name: "",
  slug: "",
  description: "",
  propertyType: PropertyType.Hotel,
  starRating: 4,
  country: "",
  city: "",
  district: "",
  street: "",
  postalCode: "",
  latitude: 0,
  longitude: 0,
  checkInTime: "14:00",
  checkOutTime: "12:00",
  amenityIds: [],
};

function HotelsContent() {
  const searchParams = useSearchParams();
  const { t, formatPrice } = usePreferences();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(searchParams.get("status") ?? "");
  const [destinationId, setDestinationId] = useState("");
  const [propertyType, setPropertyType] = useState("");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [items, setItems] = useState<AdminHotelListItem[]>([]);
  const [destinations, setDestinations] = useState<AdminDestinationListItem[]>([]);
  const [amenities, setAmenities] = useState<AdminAmenity[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<UpsertAdminHotelPayload>(EMPTY_CREATE);
  const [isCreating, setIsCreating] = useState(false);
  const [managingHotelId, setManagingHotelId] = useState<string | null>(null);

  useEffect(() => {
    adminApi
      .getDestinations({ page: 1, pageSize: 100 })
      .then((res) => setDestinations(res.items))
      .catch(() => {});
    adminApi
      .getAmenities()
      .then(setAmenities)
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await adminApi.getHotels({
          search: search.trim() || undefined,
          status: status ? (Number(status) as HotelStatus) : null,
          destinationId: destinationId || null,
          propertyType: propertyType ? (Number(propertyType) as PropertyType) : null,
          page,
          pageSize: 15,
        });
        if (!cancelled) {
          setItems(res.items);
          setTotalCount(res.totalCount);
          setTotalPages(res.totalPages);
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
  }, [search, status, destinationId, propertyType, page, reloadTick, t]);

  const openCreate = () => {
    const firstDest = destinations[0];
    setCreateForm({
      ...EMPTY_CREATE,
      destinationId: firstDest?.id ?? "",
      country: firstDest?.country ?? "",
      city: firstDest?.name ?? "",
      latitude: firstDest?.latitude ?? 0,
      longitude: firstDest?.longitude ?? 0,
    });
    setCreateOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      const created = await adminApi.createHotel({
        ...createForm,
        slug: createForm.slug.trim().toLowerCase(),
        district: createForm.district?.trim() || null,
        postalCode: createForm.postalCode?.trim() || null,
      });
      toast.success(t("admin.hotelCreatedToast"));
      setCreateOpen(false);
      setReloadTick((x) => x + 1);
      setManagingHotelId(created.id);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    } finally {
      setIsCreating(false);
    }
  };

  const handleCloseManage = useCallback(() => setManagingHotelId(null), []);
  const handleChanged = useCallback(() => setReloadTick((x) => x + 1), []);

  return (
    <div>
      <AdminPageHeader
        title={t("admin.hotelsTitle")}
        subtitle={t("admin.hotelsSubtitle")}
        action={
          <button type="button" onClick={openCreate} className={adminPrimaryBtnClass}>
            <Plus className="h-4 w-4" />
            <span>{t("admin.addHotel")}</span>
          </button>
        }
      />

      <AdminFilterBar
        search={search}
        onSearchChange={(v) => {
          setPage(1);
          setSearch(v);
        }}
        searchPlaceholder={t("admin.hotelsSearchPlaceholder")}
      >
        <AdminSelect
          ariaLabel={t("admin.allStatuses")}
          value={status}
          onChange={(v) => {
            setPage(1);
            setStatus(v);
          }}
        >
          <option value="">{t("admin.allStatuses")}</option>
          <option value={String(HotelStatus.Active)}>{t("admin.active")}</option>
          <option value={String(HotelStatus.Draft)}>{t("admin.draft")}</option>
          <option value={String(HotelStatus.Inactive)}>{t("admin.inactive")}</option>
        </AdminSelect>
        <AdminSelect
          ariaLabel={t("admin.allDestinations")}
          value={destinationId}
          onChange={(v) => {
            setPage(1);
            setDestinationId(v);
          }}
        >
          <option value="">{t("admin.allDestinations")}</option>
          {destinations.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </AdminSelect>
        <AdminSelect
          ariaLabel={t("admin.allPropertyTypes")}
          value={propertyType}
          onChange={(v) => {
            setPage(1);
            setPropertyType(v);
          }}
        >
          <option value="">{t("admin.allPropertyTypes")}</option>
          <option value={String(PropertyType.Hotel)}>{t("hotels.typeHotel")}</option>
          <option value={String(PropertyType.Resort)}>{t("hotels.typeResort")}</option>
          <option value={String(PropertyType.Apartment)}>{t("hotels.typeApartment")}</option>
          <option value={String(PropertyType.Villa)}>{t("hotels.typeVilla")}</option>
          <option value={String(PropertyType.BoutiqueHotel)}>{t("hotels.typeBoutiqueHotel")}</option>
          <option value={String(PropertyType.Hostel)}>{t("hotels.typeHostel")}</option>
        </AdminSelect>
      </AdminFilterBar>

      <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
        {isLoading ? (
          <AdminTableSkeleton />
        ) : items.length === 0 ? (
          <AdminEmptyState />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#526074]">
                <tr>
                  <th className="px-4 py-2.5">{t("admin.fieldName")}</th>
                  <th className="px-4 py-2.5">{t("admin.fieldDestination")}</th>
                  <th className="px-4 py-2.5">{t("admin.tabRooms")}</th>
                  <th className="px-4 py-2.5">{t("admin.colAmount")}</th>
                  <th className="px-4 py-2.5">{t("admin.status")}</th>
                  <th className="px-4 py-2.5 text-right">{t("admin.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {items.map((h) => (
                  <tr key={h.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 text-xs">
                      <div className="flex items-center gap-3">
                        {h.primaryImageUrl ? (
                          <img
                            src={h.primaryImageUrl}
                            alt={h.name}
                            className="h-10 w-14 shrink-0 rounded object-cover bg-[#F1F5F9]"
                          />
                        ) : (
                          <div className="h-10 w-14 shrink-0 rounded bg-[#E2E8F0]" />
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-[#0F172A]">{h.name}</p>
                          <p className="inline-flex items-center gap-1 text-[#64748B] tabular-nums">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            <span>{h.starRating}</span>
                            {h.reviewCount > 0 && (
                              <span>· {h.averageRating.toFixed(1)} ({h.reviewCount})</span>
                            )}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#334155]">
                      {h.destinationName}, {h.country}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-[#334155] tabular-nums">
                      {t("admin.roomsCount", {
                        active: h.activeRoomTypesCount,
                        total: h.roomTypesCount,
                      })}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-[#0F172A] tabular-nums">
                      {h.minNightlyPriceUsd !== null && h.minNightlyPriceUsd !== undefined
                        ? formatPrice({ amount: h.minNightlyPriceUsd, currency: "USD" })
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <AdminStatusBadge
                        label={t(hotelStatusKey(h.status))}
                        tone={hotelStatusTone(h.status)}
                      />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setManagingHotelId(h.id)}
                        className={adminSecondaryBtnClass + " !py-1 !px-2.5 !text-xs"}
                      >
                        {t("admin.manage")}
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

      {/* Create Hotel Drawer */}
      <AdminDrawer
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        width="lg"
        title={t("admin.createHotel")}
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={adminLabelClass}>{t("admin.fieldName")}</label>
              <input
                required
                className={adminInputClass}
                value={createForm.name}
                onChange={(e) => {
                  const next = e.target.value;
                  setCreateForm((f) => ({
                    ...f,
                    name: next,
                    slug: slugifyInput(next),
                  }));
                }}
              />
            </div>
            <div>
              <label className={adminLabelClass}>{t("admin.fieldSlug")}</label>
              <input
                required
                className={adminInputClass}
                value={createForm.slug}
                onChange={(e) => setCreateForm((f) => ({ ...f, slug: e.target.value }))}
              />
            </div>
            <div>
              <label className={adminLabelClass}>{t("admin.fieldDestination")}</label>
              <select
                required
                className={adminInputClass}
                value={createForm.destinationId}
                onChange={(e) => {
                  const dest = destinations.find((d) => d.id === e.target.value);
                  setCreateForm((f) => ({
                    ...f,
                    destinationId: e.target.value,
                    country: dest?.country ?? f.country,
                    city: dest?.name ?? f.city,
                    latitude: dest?.latitude ?? f.latitude,
                    longitude: dest?.longitude ?? f.longitude,
                  }));
                }}
              >
                <option value="">—</option>
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.country})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={adminLabelClass}>{t("admin.fieldPropertyType")}</label>
                <select
                  className={adminInputClass}
                  value={createForm.propertyType}
                  onChange={(e) =>
                    setCreateForm((f) => ({
                      ...f,
                      propertyType: Number(e.target.value) as PropertyType,
                    }))
                  }
                >
                  <option value={PropertyType.Hotel}>{t("hotels.typeHotel")}</option>
                  <option value={PropertyType.Resort}>{t("hotels.typeResort")}</option>
                  <option value={PropertyType.Apartment}>{t("hotels.typeApartment")}</option>
                  <option value={PropertyType.Villa}>{t("hotels.typeVilla")}</option>
                  <option value={PropertyType.BoutiqueHotel}>{t("hotels.typeBoutiqueHotel")}</option>
                  <option value={PropertyType.Hostel}>{t("hotels.typeHostel")}</option>
                </select>
              </div>
              <div>
                <label className={adminLabelClass}>{t("admin.fieldStarRating")}</label>
                <select
                  className={adminInputClass}
                  value={createForm.starRating}
                  onChange={(e) =>
                    setCreateForm((f) => ({ ...f, starRating: Number(e.target.value) }))
                  }
                >
                  {[1, 2, 3, 4, 5].map((s) => (
                    <option key={s} value={s}>
                      {s} ★
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div>
            <label className={adminLabelClass}>{t("admin.fieldDescription")}</label>
            <textarea
              required
              rows={3}
              className={adminInputClass}
              value={createForm.description}
              onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label className={adminLabelClass}>{t("admin.fieldCountry")}</label>
              <input
                required
                className={adminInputClass}
                value={createForm.country}
                onChange={(e) => setCreateForm((f) => ({ ...f, country: e.target.value }))}
              />
            </div>
            <div>
              <label className={adminLabelClass}>{t("admin.fieldCity")}</label>
              <input
                required
                className={adminInputClass}
                value={createForm.city}
                onChange={(e) => setCreateForm((f) => ({ ...f, city: e.target.value }))}
              />
            </div>
            <div>
              <label className={adminLabelClass}>{t("admin.fieldDistrict")}</label>
              <input
                className={adminInputClass}
                value={createForm.district ?? ""}
                onChange={(e) => setCreateForm((f) => ({ ...f, district: e.target.value }))}
              />
            </div>
          </div>

          <div>
            <label className={adminLabelClass}>{t("admin.fieldStreet")}</label>
            <input
              required
              className={adminInputClass}
              value={createForm.street}
              onChange={(e) => setCreateForm((f) => ({ ...f, street: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className={adminLabelClass}>{t("admin.fieldLat")}</label>
              <input
                required
                type="number"
                step="any"
                className={adminInputClass}
                value={createForm.latitude}
                onChange={(e) =>
                  setCreateForm((f) => ({ ...f, latitude: Number(e.target.value) }))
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
                value={createForm.longitude}
                onChange={(e) =>
                  setCreateForm((f) => ({ ...f, longitude: Number(e.target.value) }))
                }
              />
            </div>
            <div>
              <label className={adminLabelClass}>{t("admin.fieldCheckIn")}</label>
              <input
                required
                className={adminInputClass}
                value={createForm.checkInTime}
                onChange={(e) => setCreateForm((f) => ({ ...f, checkInTime: e.target.value }))}
              />
            </div>
            <div>
              <label className={adminLabelClass}>{t("admin.fieldCheckOut")}</label>
              <input
                required
                className={adminInputClass}
                value={createForm.checkOutTime}
                onChange={(e) => setCreateForm((f) => ({ ...f, checkOutTime: e.target.value }))}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className={adminSecondaryBtnClass}
            >
              {t("common.cancel")}
            </button>
            <button type="submit" disabled={isCreating} className={adminPrimaryBtnClass}>
              {isCreating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{t("admin.createHotel")}</span>
            </button>
          </div>
        </form>
      </AdminDrawer>

      <AdminHotelManageDrawer
        key={managingHotelId ?? "closed"}
        hotelId={managingHotelId}
        destinations={destinations}
        amenities={amenities}
        onClose={handleCloseManage}
        onChanged={handleChanged}
      />
    </div>
  );
}

export default function AdminHotelsPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton />}>
      <HotelsContent />
    </Suspense>
  );
}
