"use client";

import { savedPassengersApi } from "@/features/account/api";
import {
  SavedPassenger,
  SavedPassengerPayload,
} from "@/features/account/types";
import { PassengerType } from "@/features/flights/types";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ApiError } from "@/lib/api-client";
import { Loader2, Pencil, Plus, Trash2, Users } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

const EMPTY_FORM: SavedPassengerPayload = {
  passengerType: PassengerType.Adult,
  firstName: "",
  lastName: "",
  dateOfBirth: "",
  email: "",
  isDefault: false,
};

function getAgeValidationError(
  passengerType: PassengerType,
  dateOfBirth: string,
  t: (k: "pax.ageErrInvalid" | "pax.ageErrFuture" | "pax.ageErrAdult" | "pax.ageErrChild" | "pax.ageErrInfant", vars?: Record<string, string | number>) => string,
): string | null {
  if (!dateOfBirth) return null;

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOfBirth);
  if (!match) return t("pax.ageErrInvalid");

  const dobYear = Number(match[1]);
  const dobMonth = Number(match[2]);
  const dobDay = Number(match[3]);

  const now = new Date();
  const todayYear = now.getUTCFullYear();
  const todayMonth = now.getUTCMonth() + 1;
  const todayDay = now.getUTCDate();

  if (
    dobYear < 1900 ||
    dobYear > todayYear ||
    (dobYear === todayYear &&
      (dobMonth > todayMonth || (dobMonth === todayMonth && dobDay > todayDay)))
  ) {
    return t("pax.ageErrFuture");
  }

  let age = todayYear - dobYear;
  if (todayMonth < dobMonth || (todayMonth === dobMonth && todayDay < dobDay)) {
    age--;
  }

  if (passengerType === PassengerType.Adult && age < 12) {
    return t("pax.ageErrAdult", { age });
  }
  if (passengerType === PassengerType.Child && (age < 2 || age > 11)) {
    return t("pax.ageErrChild", { age });
  }
  if (passengerType === PassengerType.Infant && age >= 2) {
    return t("pax.ageErrInfant", { age });
  }

  return null;
}

export default function SavedPassengersTab() {
  const { t } = usePreferences();
  const [passengers, setPassengers] = useState<SavedPassenger[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<SavedPassengerPayload>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const ageError = getAgeValidationError(form.passengerType, form.dateOfBirth, t);

  const paxTypeLabel = (type: PassengerType) => {
    switch (type) {
      case PassengerType.Child:
        return t("flights.paxChild");
      case PassengerType.Infant:
        return t("flights.paxInfant");
      default:
        return t("flights.paxAdult");
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await savedPassengersApi.getMine();
        if (!cancelled) setPassengers(data);
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError
              ? err.message
              : t("common.somethingWentWrong"),
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [reloadTick, t]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const openEdit = (p: SavedPassenger) => {
    setEditingId(p.id);
    setForm({
      passengerType: p.passengerType,
      firstName: p.firstName,
      lastName: p.lastName,
      dateOfBirth: p.dateOfBirth,
      email: p.email ?? "",
      isDefault: p.isDefault,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ageError) {
      toast.error(ageError);
      return;
    }
    setSaving(true);
    try {
      const payload: SavedPassengerPayload = {
        passengerType: form.passengerType,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        dateOfBirth: form.dateOfBirth,
        email: form.email?.trim() || null,
        isDefault: form.isDefault,
      };
      if (editingId) {
        await savedPassengersApi.update(editingId, payload);
        toast.success(t("pax.updatedToast"));
      } else {
        await savedPassengersApi.create(payload);
        toast.success(t("pax.savedToast"));
      }
      setShowForm(false);
      setEditingId(null);
      setReloadTick((tick) => tick + 1);
    } catch (err) {
      let message = t("common.somethingWentWrong");
      if (err instanceof ApiError) {
        if (err.errors) {
          const firstKey = Object.keys(err.errors)[0];
          message = err.errors[firstKey]?.[0] ?? err.message;
        } else {
          message = err.message;
        }
      }
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await savedPassengersApi.remove(id);
      setPassengers((prev) => prev.filter((p) => p.id !== id));
      toast.success(t("pax.removedToast"));
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : t("common.somethingWentWrong"),
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#526074]">
          {t("pax.intro")}
        </p>
        {!showForm && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B3B59] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#082D45] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t("pax.addTraveler")}</span>
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-[#E4E8EE] bg-white p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#0F172A]">
              {editingId ? t("pax.editTraveler") : t("pax.addSavedTraveler")}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-medium text-[#526074] hover:text-[#0F172A] cursor-pointer"
            >
              {t("common.cancel")}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder={t("checkout.firstName")}
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
              className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2 text-sm focus:border-[#0B3B59] focus:bg-white focus:outline-none"
            />
            <input
              type="text"
              required
              placeholder={t("checkout.lastName")}
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
              className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2 text-sm focus:border-[#0B3B59] focus:bg-white focus:outline-none"
            />
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-[#526074]">
                {t("pax.travelerType")}
              </label>
              <select
                value={form.passengerType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    passengerType: Number(e.target.value) as PassengerType,
                  })
                }
                className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3 py-2 text-sm focus:border-[#0B3B59] focus:bg-white focus:outline-none"
              >
                <option value={PassengerType.Adult}>{t("flights.paxAdult")} (12+)</option>
                <option value={PassengerType.Child}>{t("flights.paxChild")} (2–11)</option>
                <option value={PassengerType.Infant}>{t("flights.paxInfant")} (&lt;2)</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-semibold text-[#526074]">
                {t("checkout.dateOfBirth")}
              </label>
              <input
                type="date"
                required
                value={form.dateOfBirth}
                max={new Date().toISOString().split("T")[0]}
                onChange={(e) =>
                  setForm({ ...form, dateOfBirth: e.target.value })
                }
                className={`rounded-xl border bg-[#F7F8FA] px-3 py-2 text-sm tabular-nums focus:bg-white focus:outline-none ${
                  ageError
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#E4E8EE] focus:border-[#0B3B59]"
                }`}
              />
              {ageError && (
                <p className="text-xs font-medium text-red-600">{ageError}</p>
              )}
            </div>
            <input
              type="email"
              placeholder={t("checkout.emailOptional")}
              value={form.email ?? ""}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2 text-sm sm:col-span-2 focus:border-[#0B3B59] focus:bg-white focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-[#0F172A] cursor-pointer">
            <input
              type="checkbox"
              checked={form.isDefault}
              onChange={(e) =>
                setForm({ ...form, isDefault: e.target.checked })
              }
              className="h-4 w-4 rounded accent-[#0B3B59]"
            />
            <span>{t("pax.setDefault")}</span>
          </label>

          <button
            type="submit"
            disabled={saving || Boolean(ageError)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B3B59] px-4 py-2 text-xs font-semibold text-white hover:bg-[#082D45] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{editingId ? t("common.saveChanges") : t("pax.saveTraveler")}</span>
          </button>
        </form>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-20 animate-pulse rounded-2xl bg-[#E4E8EE]/60"
            />
          ))}
        </div>
      ) : passengers.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-[#E4E8EE] bg-[#F7F8FA] p-10 text-center text-sm text-[#526074]">
          <Users className="h-6 w-6 text-[#0B3B59]/60" />
          <p>{t("pax.empty")}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {passengers.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E4E8EE] bg-white p-4"
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-sm font-bold text-[#0F172A]">
                    {p.firstName} {p.lastName}
                  </p>
                  <span className="rounded-full bg-[#F7F8FA] border border-[#E4E8EE] px-2 py-0.5 text-[11px] font-medium text-[#526074]">
                    {paxTypeLabel(p.passengerType)}
                  </span>
                  {p.isDefault && (
                    <span className="rounded-full bg-[#0E7C7B]/12 px-2 py-0.5 text-[11px] font-semibold text-[#0E7C7B]">
                      {t("common.default")}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#526074] tabular-nums">
                  {p.dateOfBirth}
                  {p.email ? ` • ${p.email}` : ""}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B3B59] hover:underline cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>{t("common.edit")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t("common.remove")}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
