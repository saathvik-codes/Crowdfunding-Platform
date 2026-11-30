"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, money } from "@/lib/api";
import { useAuth } from "@/lib/auth";

type Item = { href: string; label: string; roles?: string[]; badge?: number };
const NAV: { group: string; items: Item[] }[] = [
  { group: "Overview", items: [{ href: "/dashboard", label: "Dashboard" }, { href: "/notifications", label: "Notifications" }] },
  { group: "Back campaigns", items: [{ href: "/explore", label: "Explore" }, { href: "/saved", label: "Saved" }, { href: "/pledges", label: "My pledges", roles: ["investor", "entrepreneur"] }] },
  { group: "Your campaigns", items: [{ href: "/campaigns/new", label: "Start a campaign", roles: ["entrepreneur"] }, { href: "/analytics", label: "Analytics", roles: ["entrepreneur", "admin"] }] },
  { group: "Money", items: [{ href: "/wallet", label: "Wallet" }] },
  { group: "Platform", items: [{ href: "/admin", label: "Admin", roles: ["admin"] }] },
  { group: "Account", items: [{ href: "/settings", label: "Settings" }] },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout } = useAuth();
  const path = usePathname();
  const router = useRouter();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (loading) return;
    if (!user) { router.replace(`/login?next=${encodeURIComponent(path)}`); return; }
    if (!user.onboarded && user.role !== "admin") router.replace(`/onboarding?next=${encodeURIComponent(path)}`);
  }, [user, loading, path, router]);
  useEffect(() => {
    if (!user) return;
    api<{ notifications?: { is_read: number }[] }>("/dashboard/notifications").then((r) => setUnread((r.notifications || []).filter((n) => !n.is_read).length)).catch(() => setUnread(0));
  }, [user, path]);

  if (loading || !user) return <div className="mx-auto mt-24 size-8 animate-spin rounded-full border-2 border-line border-t-brand" role="status" aria-label="Loading" />;
  const groups = NAV.map((g) => ({ ...g, items: g.items.filter((i) => !i.roles || i.roles.includes(user.role)) })).filter((g) => g.items.length);
  const active = (h: string) => path === h || (h !== "/dashboard" && path.startsWith(h + "/"));
  const label = groups.flatMap((g) => g.items).find((i) => active(i.href))?.label || "";

  return (
    <div className="grid min-h-dvh md:grid-cols-[15.5rem_1fr]">
      <aside className="hidden border-r border-line bg-[#fbfaf6] md:block">
        <div className="sticky top-0 flex h-dvh flex-col gap-5 overflow-y-auto p-4">
          <Link href="/" className="flex items-center gap-2 px-2 pt-1 font-[family-name:var(--font-head)] text-lg font-bold text-brand-dark"><Image src="/icon-192.png" alt="" width={28} height={28} className="size-7 rounded-lg" />FundStarter</Link>
          <nav aria-label="App" className="grid gap-4">
            {groups.map((g) => (
              <div key={g.group}>
                <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted">{g.group}</p>
                {g.items.map((i) => (
                  <Link key={i.href} href={i.href} aria-current={active(i.href) ? "page" : undefined} className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium ${active(i.href) ? "bg-brand-soft text-brand-dark" : "text-[#4b5a52] hover:bg-[#efece4]"}`}>
                    {i.label}{i.href === "/notifications" && unread > 0 && <span className="rounded-full bg-accent px-1.5 text-xs font-bold text-white">{unread}</span>}
                  </Link>
                ))}
              </div>
            ))}
          </nav>
          <div className="mt-auto grid gap-2 border-t border-line pt-3">
            <div className="flex items-center gap-2 px-1"><span className="grid size-9 place-items-center rounded-full bg-brand text-sm font-bold text-white">{user.name.charAt(0).toUpperCase()}</span><div className="min-w-0"><b className="block truncate text-sm">{user.name}</b><span className="text-xs capitalize text-muted">{user.role}</span></div></div>
            <button className="btn btn-ghost" onClick={() => { logout(); router.push("/"); }}>Sign out</button>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-line bg-paper/95 px-4 sm:px-6">
          <div className="flex items-center gap-3"><Link href="/" className="md:hidden"><Image src="/icon-192.png" alt="FundStarter" width={28} height={28} className="size-7 rounded-lg" /></Link><b className="font-[family-name:var(--font-head)] text-lg">{label}</b></div>
          <div className="flex items-center gap-2">
            <Link href="/wallet" className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-semibold">{money(user.wallet_balance)}</Link>
            {user.role === "entrepreneur" && <Link href="/campaigns/new" className="btn btn-primary hidden sm:inline-flex">New campaign</Link>}
          </div>
        </header>
        <nav aria-label="App mobile" className="flex gap-1 overflow-x-auto border-b border-line px-3 py-2 md:hidden">
          {groups.flatMap((g) => g.items).map((i) => <Link key={i.href} href={i.href} className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium ${active(i.href) ? "bg-brand-soft text-brand-dark" : "text-[#4b5a52]"}`}>{i.label}</Link>)}
          <button className="whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium text-red-700" onClick={() => { logout(); router.push("/"); }}>Sign out</button>
        </nav>
        <div className="mx-auto w-full max-w-5xl px-4 pb-20 pt-6 sm:px-6">{children}</div>
      </div>
    </div>
  );
}
