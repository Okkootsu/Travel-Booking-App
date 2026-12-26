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
import { slugifyInput } from "@/features/admin/labels";
import {
  AdminDestinationListItem,
  UpsertAdminDestinationPayload,
} from "@/features/admin/types";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ApiError } from "@/lib/api-client";
import { Loader2, Plus, Star } from "lucide-react";
import { Suspense, useEffect, useState } from "react";
import toast from "react-hot-toast";

const EMPTY_FORM: UpsertAdminDestinationPayload = {
  name: "",
  country: "",
  countryCode: "",
  slug: "",
  latitude: 0,
  longitude: 0,
  description: "",
  imageUrl: "",
  isFeatured: false,
};

function DestinationsContent() {
  const { t } = usePreferences();

  const [search, setSearch] = useState("");
  const [featured, setFeatured] = useState("");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [items, setItems] = useState<AdminDestinationListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<UpsertAdminDestinationPayload>(EMPTY_FORM);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await adminApi.getDestinations({
          search: search.trim() || undefined,
          isFeatured: featured === "" ? null : featured === "true",
          page,
          pageSize: 20,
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
  }, [search, featured, page, reloadTick, t]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setDrawerOpen(true);
  };

  const openEdit = (d: AdminDestinationListItem) => {
    setEditingId(d.id);
    setForm({
      name: d.name,
      country: d.country,
      countryCode: d.countryCode,
      slug: d.slug,
      latitude: d.latitude,
      longitude: d.longitude,
      description: d.description ?? "",
      imageUrl: d.imageUrl ?? "",
      isFeatured: d.isFeatured,
    });
    setDrawerOpen(true);
  };

  const handleToggleFeatured = async (d: AdminDestinationListItem) => {
    try {
      await adminApi.setDestinationFeatured(d.id, !d.isFeatured);
      toast.success(t("admin.destFeaturedToast"));
      setReloadTick((x) => x + 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const payload: UpsertAdminDestinationPayload = {
        ...form,
        countryCode: form.countryCode.trim().toUpperCase(),
        slug: form.slug.trim().toLowerCase(),
        description: form.description?.trim() || null,
        imageUrl: form.imageUrl?.trim() || null,
      };
      if (editingId) {
        await adminApi.updateDestination(editingId, payload);
        toast.success(t("admin.destUpdatedToast"));
      } else {
        await adminApi.createDestination(payload);
        toast.success(t("admin.destCreatedToast"));
      }
      setDrawerOpen(false);
      setReloadTick((x) => x + 1);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : t("common.somethingWentWrong"));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div>
      <AdminPageHeader
        title={t("admin.destinationsTitle")}
        subtitle={t("admin.destinationsSubtitle")}
        action={
          <button type="button" onClick={openCreate} className={adminPrimaryBtnClass}>
            <Plus className="h-4 w-4" />
            <span>{t("admin.addDestination")}</span>
          </button>
        }
      />

      <AdminFilterBar
        search={search}
        onSearchChange={(v) => {
          setPage(1);
          setSearch(v);
        }}
        searchPlaceholder={t("admin.destinationsSearchPlaceholder")}
      >
        <AdminSelect
          ariaLabel={t("admin.allStatuses")}
          value={featured}
          onChange={(v) => {
            setPage(1);
            setFeatured(v);
          }}
        >
          <option value="">{t("admin.allStatuses")}</option>
          <option value="true">{t("admin.featured")}</option>
          <option value="false">{t("admin.standard")}</option>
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
                  <th className="px-4 py-2.5">{t("admin.fieldDestination")}</th>
                  <th className="px-4 py-2.5">{t("admin.fieldCountry")}</th>
                  <th className="px-4 py-2.5">{t("admin.fieldSlug")}</th>
                  <th className="px-4 py-2.5">{t("admin.colHotels")}</th>
                  <th className="px-4 py-2.5">{t("admin.featured")}</th>
                  <th className="px-4 py-2.5 text-right">{t("admin.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {items.map((d) => (
                  <tr key={d.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-3 text-xs font-semibold text-[#0F172A]">
                      {d.name}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#334155]">
                      {d.country} ({d.countryCode})
                    </td>
                    <td className="px-4 py-3 text-xs text-[#64748B]">{d.slug}</td>
                    <td className="px-4 py-3 text-xs text-[#0F172A] tabular-nums">
                      {d.hotelsCount}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(d)}
                        className="cursor-pointer"
                        title={t("admin.featuredToggle")}
                      >
                        <AdminStatusBadge
                          label={d.isFeatured ? t("admin.featured") : t("admin.standard")}
                          tone={d.isFeatured ? "teal" : "slate"}
                        />
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(d)}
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

      <AdminDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width="md"
        title={editingId ? t("admin.editDestination") : t("admin.addDestination")}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={adminLabelClass}>{t("admin.fieldName")}</label>
              <input
                required
                className={adminInputClass}
                value={form.name}
                onChange={(e) => {
                  const next = e.target.value;
                  setForm((f) => ({
                    ...f,
                    name: next,
                    slug: editingId ? f.slug : slugifyInput(next),
                  }));
                }}
              />
            </div>
            <div>
              <label className={adminLabelClass}>{t("admin.fieldSlug")}</label>
              <input
                required
                className={adminInputClass}
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className={adminLabelClass}>{t("admin.fieldCountry")}</label>
              <input
                required
                className={adminInputClass}
                value={form.country}
                onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
              />
            </div>
            <div>
              <label className={adminLabelClass}>{t("admin.countryCode")}</label>
              <input
                required
                maxLength={2}
                className={adminInputClass + " uppercase"}
                value={form.countryCode}
                onChange={(e) =>
                  setForm((f) => ({ ...f, countryCode: e.target.value.toUpperCase() }))
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={adminLabelClass}>{t("admin.fieldLat")}</label>
              <input
                required
                type="number"
                step="any"
                className={adminInputClass}
                value={form.latitude}
                onChange={(e) =>
                  setForm((f) => ({ ...f, latitude: Number(e.target.value) }))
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
                value={form.longitude}
                onChange={(e) =>
                  setForm((f) => ({ ...f, longitude: Number(e.target.value) }))
                }
              />
            </div>
          </div>

          <div>
            <label className={adminLabelClass}>{t("admin.imageUrl")}</label>
            <input
              type="url"
              className={adminInputClass}
              value={form.imageUrl ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
            />
          </div>

          <div>
            <label className={adminLabelClass}>{t("admin.fieldDescription")}</label>
            <textarea
              rows={3}
              className={adminInputClass}
              value={form.description ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2.5 text-sm text-[#0F172A]">
            <input
              type="checkbox"
              checked={form.isFeatured}
              onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))}
              className="h-4 w-4 accent-[#0E7C7B]"
            />
            <Star className="h-4 w-4 text-[#0E7C7B]" />
            <span>{t("admin.featuredToggle")}</span>
          </label>

          <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className={adminSecondaryBtnClass}
            >
              {t("common.cancel")}
            </button>
            <button type="submit" disabled={isSaving} className={adminPrimaryBtnClass}>
              {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{editingId ? t("common.saveChanges") : t("admin.create")}</span>
            </button>
          </div>
        </form>
      </AdminDrawer>
    </div>
  );
}

export default function AdminDestinationsPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton />}>
      <DestinationsContent />
    </Suspense>
  );
}
