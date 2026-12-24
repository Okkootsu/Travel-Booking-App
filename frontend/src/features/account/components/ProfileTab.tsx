"use client";

import { usersApi } from "@/features/account/api";
import { UserProfile } from "@/features/account/types";
import { ApiError } from "@/lib/api-client";
import { KeyRound, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

export default function ProfileTab() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [preferredCurrency, setPreferredCurrency] = useState("USD");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await usersApi.getProfile();
        if (cancelled) return;
        setProfile(data);
        setFirstName(data.firstName ?? "");
        setLastName(data.lastName ?? "");
        setPhoneNumber(data.phoneNumber ?? "");
        setDateOfBirth(data.dateOfBirth ?? "");
        setPreferredCurrency(data.preferredCurrency || "USD");
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : "Unable to load profile.",
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await usersApi.updateProfile({
        firstName: firstName.trim() || null,
        lastName: lastName.trim() || null,
        phoneNumber: phoneNumber.trim() || null,
        dateOfBirth: dateOfBirth || null,
        preferredCurrency,
      });
      setProfile(updated);
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not update profile.",
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await usersApi.changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password updated.");
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not update password.",
      );
    } finally {
      setSavingPassword(false);
    }
  };

  if (isLoading) {
    return (
      <div className="h-64 animate-pulse rounded-2xl bg-[#E4E8EE]/60" />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <form
        onSubmit={handleSaveProfile}
        className="space-y-4 rounded-2xl border border-[#E4E8EE] bg-white p-6 lg:col-span-2"
      >
        <div>
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            Personal details
          </h2>
          <p className="text-xs text-[#526074]">
            Account email:{" "}
            <span className="font-medium text-[#0F172A]">{profile?.email}</span>
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-[#0F172A]">
              First name
            </label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="First name"
              className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2.5 text-sm focus:border-[#0B3B59] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-[#0F172A]">
              Last name
            </label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Last name"
              className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2.5 text-sm focus:border-[#0B3B59] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-[#0F172A]">
              Phone number
            </label>
            <input
              type="tel"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="+1 555 010 2030"
              className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2.5 text-sm focus:border-[#0B3B59] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-[#0F172A]">
              Date of birth
            </label>
            <input
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2.5 text-sm tabular-nums focus:border-[#0B3B59] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-[#0F172A]">
              Preferred currency
            </label>
            <select
              value={preferredCurrency}
              onChange={(e) => setPreferredCurrency(e.target.value)}
              className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2.5 text-sm focus:border-[#0B3B59] focus:bg-white focus:outline-none"
            >
              <option value="USD">USD — US Dollar</option>
              <option value="EUR">EUR — Euro</option>
              <option value="GBP">GBP — British Pound</option>
              <option value="TRY">TRY — Turkish Lira</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={savingProfile}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0B3B59] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#082D45] disabled:opacity-60 cursor-pointer"
        >
          {savingProfile && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>Save profile</span>
        </button>
      </form>

      <form
        onSubmit={handleChangePassword}
        className="h-fit space-y-4 rounded-2xl border border-[#E4E8EE] bg-white p-6"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[#0B3B59]" />
          <h2 className="font-display text-base font-bold text-[#0F172A]">
            Change password
          </h2>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-[#0F172A]">
            Current password
          </label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2 text-sm focus:border-[#0B3B59] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-semibold text-[#0F172A]">
            New password
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2 text-sm focus:border-[#0B3B59] focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={savingPassword}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B3B59] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#082D45] disabled:opacity-60 cursor-pointer"
        >
          {savingPassword && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>Update password</span>
        </button>
      </form>
    </div>
  );
}
