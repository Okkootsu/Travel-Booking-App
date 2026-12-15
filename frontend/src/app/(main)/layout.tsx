import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { Suspense } from "react";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Suspense
        fallback={<div className="h-16 border-b border-[#E4E8EE] bg-white" />}
      >
        <Navbar />
      </Suspense>
      <main className="flex-1 flex flex-col bg-white">{children}</main>
      <Footer />
    </>
  );
}
