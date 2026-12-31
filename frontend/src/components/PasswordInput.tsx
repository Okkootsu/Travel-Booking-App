"use client";

import { usePreferences } from "@/features/preferences/PreferencesContext";
import { Eye, EyeOff } from "lucide-react";
import { InputHTMLAttributes, useState } from "react";

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

export function PasswordInput({
  className = "",
  ...props
}: PasswordInputProps) {
  const { t } = usePreferences();
  const [visible, setVisible] = useState(false);

  const label = visible ? t("auth.hidePassword") : t("auth.showPassword");

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? "text" : "password"}
        className={`w-full pr-10 ${className}`}
      />
      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        aria-label={label}
        title={label}
        aria-pressed={visible}
        className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-[#526074] hover:bg-[#E4E8EE]/60 hover:text-[#0B3B59] active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0B3B59]"
      >
        <span className="relative h-4 w-4">
          <Eye
            aria-hidden="true"
            className={`absolute inset-0 h-4 w-4 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              visible
                ? "scale-75 -rotate-12 opacity-0"
                : "scale-100 rotate-0 opacity-100"
            }`}
          />
          <EyeOff
            aria-hidden="true"
            className={`absolute inset-0 h-4 w-4 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              visible
                ? "scale-100 rotate-0 opacity-100"
                : "scale-75 rotate-12 opacity-0"
            }`}
          />
        </span>
      </button>
    </div>
  );
}
