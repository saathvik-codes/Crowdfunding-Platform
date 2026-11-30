import { Suspense } from "react";
import Header from "@/components/Header";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={null}><Header /></Suspense>
      <main className="mx-auto w-full max-w-6xl px-4 pb-20 pt-6 sm:px-6"><Suspense fallback={<div className="card h-64 animate-pulse bg-[#efece4]" />}>{children}</Suspense></main>
    </>
  );
}
