import type { Metadata } from "next";
import { DM_Sans, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/features/auth/AuthContext";
import { PreferencesProvider } from "@/features/preferences/PreferencesContext";
import { ClientToaster } from "@/components/ClientToaster";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-dm-sans",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-jakarta",
});

export const metadata: Metadata = {
  title: "Voyago — Stays & Global Travel Booking",
  description:
    "Search, compare, and reserve curated stays worldwide with Voyago.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${plusJakartaSans.variable} h-full scroll-smooth`}
      suppressHydrationWarning
    >
      <body
        className="min-h-screen flex flex-col antialiased bg-white text-[#0F172A]"
        suppressHydrationWarning
      >
        <AuthProvider>
          <PreferencesProvider>
            <ClientToaster />
            {children}
          </PreferencesProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
