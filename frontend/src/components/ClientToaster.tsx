"use client";

import { useSyncExternalStore } from "react";
import { Toaster } from "react-hot-toast";

const emptySubscribe = () => () => {};

export function ClientToaster() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  if (!mounted) {
    return null;
  }

  return (
    <Toaster
      position="top-center"
      toastOptions={{
        duration: 4000,
        className:
          "text-xs font-semibold rounded-2xl shadow-lg border border-slate-200/80 mt-16",
        style: {
          background: "#ffffff",
          color: "#0f172a",
          padding: "12px 16px",
        },
      }}
    />
  );
}
