"use client";

import { PasswordInput } from "@/components/PasswordInput";
import { AuthFormSkeleton } from "@/components/Skeleton";
import { useAuth } from "@/features/auth/AuthContext";
import { usePreferences } from "@/features/preferences/PreferencesContext";
import { ApiError } from "@/lib/api-client";
import { Compass, Loader2, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import toast from "react-hot-toast";

function getSafeRedirect(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/dashboard";
  }
  return raw;
}

function LoginForm() {
  const searchParams = useSearchParams();
  const redirect = getSafeRedirect(searchParams.get("redirect"));

  const { login } = useAuth();
  const { t } = usePreferences();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);

    try {
      await login({ email, password });

      toast.success(t("auth.signedInToast"));
      window.location.assign(redirect);
    } catch (err) {
      let msg = t("auth.signInFailed");

      if (err instanceof ApiError) {
        if (err.errors) {
          const firstKey = Object.keys(err.errors)[0];
          msg = err.errors[firstKey][0];
        } else {
          msg = err.message;
        }
      }

      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Link
        href="/"
        title={t("common.backHome")}
        aria-label={t("common.backHome")}
        className="absolute right-4 top-4 rounded-full p-2 text-[#526074] transition-colors hover:bg-[#F7F8FA] hover:text-[#0F172A]"
      >
        <X className="h-4 w-4" />
      </Link>

      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        <div className="flex justify-center items-center h-full">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0B3B59] text-white">
            <Compass className="h-6 w-6" />
          </span>
        </div>

        <h1 className="font-display text-2xl font-bold text-[#0F172A]">
          {t("auth.loginTitle")}
        </h1>
        <p className="text-sm text-[#526074]">
          {t("auth.loginSubtitle")}
        </p>
      </div>

      {errorMessage && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            className="text-xs font-semibold text-[#0F172A]"
            htmlFor="email"
          >
            {t("auth.email")}
          </label>
          <input
            className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:bg-white focus:outline-none"
            type="email"
            id="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("auth.emailPlaceholder")}
            required
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            className="text-xs font-semibold text-[#0F172A]"
            htmlFor="password"
          >
            {t("auth.password")}
          </label>
          <PasswordInput
            className="rounded-xl border border-[#E4E8EE] bg-[#F7F8FA] px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0B3B59] focus:bg-white focus:outline-none"
            id="password"
            name="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("auth.passwordPlaceholder")}
            required
          />
        </div>

        <button
          disabled={isLoading}
          type="submit"
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B3B59] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#082D45] disabled:opacity-60 cursor-pointer"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{t("auth.signingIn")}</span>
            </>
          ) : (
            <span>{t("nav.signIn")}</span>
          )}
        </button>
      </form>

      <div className="mt-5 text-center text-xs text-[#526074]">
        {t("auth.newToVoyago")}{" "}
        <Link
          href={`/register${redirect !== "/dashboard" ? `?redirect=${encodeURIComponent(redirect)}` : ""}`}
          className="font-semibold text-[#0B3B59] hover:underline"
        >
          {t("nav.createAccount")}
        </Link>
      </div>
    </>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] px-4 py-12">
      <div className="relative w-full max-w-md rounded-2xl border border-[#E4E8EE] bg-white p-7 shadow-sm">
        <Suspense fallback={<AuthFormSkeleton fields={2} />}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
