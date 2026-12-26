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
  AdminSelect,
  AdminStatusBadge,
  AdminTableSkeleton,
} from "@/features/admin/components/AdminPrimitives";
import { formatAdminDate } from "@/features/admin/labels";
import { AdminUserListItem, AdminUserRole } from "@/features/admin/types";
import { useAuth } from "@/features/auth/AuthContext";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ApiError } from "@/lib/api-client";
import { Loader2 } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import toast from "react-hot-toast";

function UsersContent() {
  const searchParams = useSearchParams();
  const { user: currentUser } = useAuth();
  const { locale, t } = usePreferences();

  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [isActive, setIsActive] = useState(searchParams.get("isActive") ?? "");
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);

  const [items, setItems] = useState<AdminUserListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const [selected, setSelected] = useState<AdminUserListItem | null>(null);
  const [editRole, setEditRole] = useState<AdminUserRole>(AdminUserRole.User);
  const [editActive, setEditActive] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await adminApi.getUsers({
          search: search.trim() || undefined,
          role: role ? (Number(role) as AdminUserRole) : null,
          isActive: isActive === "" ? null : isActive === "true",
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
  }, [search, role, isActive, page, reloadTick, t]);

  const openUser = (u: AdminUserListItem) => {
    setSelected(u);
    setEditRole(u.role);
    setEditActive(u.isActive);
  };

  const isSelf = selected?.id === currentUser?.id;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setIsSaving(true);
    try {
      await adminApi.updateUser(selected.id, {
        role: editRole,
        isActive: editActive,
      });
      toast.success(t("admin.userUpdatedToast"));
      setSelected(null);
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
        title={t("admin.usersTitle")}
        subtitle={t("admin.usersSubtitle")}
      />

      <AdminFilterBar
        search={search}
        onSearchChange={(v) => {
          setPage(1);
          setSearch(v);
        }}
        searchPlaceholder={t("admin.usersSearchPlaceholder")}
      >
        <AdminSelect
          ariaLabel={t("admin.allRoles")}
          value={role}
          onChange={(v) => {
            setPage(1);
            setRole(v);
          }}
        >
          <option value="">{t("admin.allRoles")}</option>
          <option value={String(AdminUserRole.User)}>{t("admin.roleUser")}</option>
          <option value={String(AdminUserRole.Admin)}>{t("admin.roleAdmin")}</option>
        </AdminSelect>
        <AdminSelect
          ariaLabel={t("admin.allStatuses")}
          value={isActive}
          onChange={(v) => {
            setPage(1);
            setIsActive(v);
          }}
        >
          <option value="">{t("admin.allStatuses")}</option>
          <option value="true">{t("admin.active")}</option>
          <option value="false">{t("admin.suspended")}</option>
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
                  <th className="px-4 py-2.5">{t("admin.colCustomer")}</th>
                  <th className="px-4 py-2.5">{t("admin.role")}</th>
                  <th className="px-4 py-2.5">{t("admin.status")}</th>
                  <th className="px-4 py-2.5">{t("admin.colBookingsReviews")}</th>
                  <th className="px-4 py-2.5">{t("admin.colDate")}</th>
                  <th className="px-4 py-2.5 text-right">{t("admin.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {items.map((u) => {
                  const name = [u.firstName, u.lastName].filter(Boolean).join(" ");
                  return (
                    <tr key={u.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 text-xs">
                        <p className="font-semibold text-[#0F172A]">
                          {name || u.email}
                        </p>
                        {name && <p className="text-[#64748B]">{u.email}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <AdminStatusBadge
                          label={
                            u.role === AdminUserRole.Admin
                              ? t("admin.roleAdmin")
                              : t("admin.roleUser")
                          }
                          tone={u.role === AdminUserRole.Admin ? "navy" : "slate"}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <AdminStatusBadge
                          label={u.isActive ? t("admin.active") : t("admin.suspended")}
                          tone={u.isActive ? "teal" : "red"}
                        />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-[#334155] tabular-nums">
                        {u.bookingsCount} / {u.reviewsCount}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-[#64748B] tabular-nums">
                        {formatAdminDate(u.createdAtUtc, locale)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => openUser(u)}
                          className="cursor-pointer rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-semibold text-[#0B3B59] hover:bg-[#F4F6F9]"
                        >
                          {t("admin.manage")}
                        </button>
                      </td>
                    </tr>
                  );
                })}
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
        open={selected !== null}
        onClose={() => setSelected(null)}
        width="md"
        title={t("admin.manageUser")}
        subtitle={selected?.email}
      >
        {selected && (
          <form onSubmit={handleSave} className="space-y-5 text-sm">
            <dl className="divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-xs">
              <div className="flex justify-between px-4 py-2.5">
                <dt className="text-[#64748B]">{t("admin.fieldName")}</dt>
                <dd className="font-medium text-[#0F172A]">
                  {[selected.firstName, selected.lastName].filter(Boolean).join(" ") || "—"}
                </dd>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <dt className="text-[#64748B]">{t("common.currency")}</dt>
                <dd className="font-medium text-[#0F172A]">{selected.preferredCurrency}</dd>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <dt className="text-[#64748B]">{t("admin.colBookingsReviews")}</dt>
                <dd className="font-medium text-[#0F172A] tabular-nums">
                  {selected.bookingsCount} / {selected.reviewsCount}
                </dd>
              </div>
            </dl>

            <div>
              <label className={adminLabelClass} htmlFor="user-role">
                {t("admin.role")}
              </label>
              <select
                id="user-role"
                disabled={isSelf}
                value={editRole}
                onChange={(e) => setEditRole(Number(e.target.value) as AdminUserRole)}
                className={adminInputClass}
              >
                <option value={AdminUserRole.User}>{t("admin.roleUser")}</option>
                <option value={AdminUserRole.Admin}>{t("admin.roleAdmin")}</option>
              </select>
            </div>

            <div>
              <label className={adminLabelClass} htmlFor="user-status">
                {t("admin.accountStatus")}
              </label>
              <select
                id="user-status"
                disabled={isSelf}
                value={editActive ? "true" : "false"}
                onChange={(e) => setEditActive(e.target.value === "true")}
                className={adminInputClass}
              >
                <option value="true">{t("admin.active")}</option>
                <option value="false">{t("admin.suspended")}</option>
              </select>
            </div>

            {isSelf && (
              <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {t("admin.selfLockoutNote")}
              </p>
            )}

            <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-4">
              <button
                type="submit"
                disabled={isSaving || isSelf}
                className={adminPrimaryBtnClass}
              >
                {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{t("common.saveChanges")}</span>
              </button>
            </div>
          </form>
        )}
      </AdminDrawer>
    </div>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<AdminTableSkeleton />}>
      <UsersContent />
    </Suspense>
  );
}
