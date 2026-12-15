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
        style: {
          background: "#ffffff",
          color: "#0f172a",
          border: "1px solid #e4e8ee",
          borderRadius: "14px",
          padding: "12px 16px",
          fontSize: "13px",
          fontWeight: 500,
          boxShadow: "0 10px 30px -10px rgba(15, 23, 42, 0.14)",
        },
      }}
    />
  );
}
