"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api, CATEGORIES, safeNext, type User } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Notice, useGuard } from "@/components/ui";

export default function Onboarding() {
  const { ready, user } = useGuard({ needOnboarding: false });
  const { refresh, logout } = useAuth();
  const router = useRouter();
  const next = useSearchParams().get("next");
  const [role, setRole] = useState<string>("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!ready || !user) return null;
  const current = role || user.role;

  async function finish(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await api<{ user: User }>("/onboarding", { body: { role: current, bio, location, interests } });
      await refresh();
      router.replace(safeNext(next, user?.role === "admin" ? "/admin" : "/dashboard"));
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save your profile"); }
    finally { setBusy(false); }
  }

  return (
    <div className="mx-auto grid max-w-5xl overflow-hidden rounded-2xl border border-line bg-white md:grid-cols-[minmax(0,22rem)_1fr]">
    <aside className="hidden content-between gap-6 bg-brand-soft p-8 md:grid">
      <Link href="/" className="flex items-center gap-2 font-[family-name:var(--font-head)] text-xl font-bold text-brand-dark"><Image src="/icon-192.png" alt="" width={28} height={28} className="size-7 rounded-lg" />FundStarter</Link>
      <Image src="/art/cf-carousel-create.webp" alt="" width={600} height={420} className="h-auto w-full" />
      <div className="grid gap-3 text-sm">
        <b className="font-[family-name:var(--font-head)] text-xl">Set up once, then get going</b>
        <p>Back campaigns or launch your own.</p><p>Pledges stay in escrow until the deadline.</p><p>You can change all of this later in Settings.</p>
        <button type="button" className="mt-2 w-fit text-sm font-semibold text-brand-dark underline" onClick={() => { logout(); router.replace("/login"); }}>&larr; Back to sign in</button>
      </div>
    </aside>
    <form onSubmit={finish} className="grid content-start gap-5 p-6 sm:p-8">
      <div className="flex items-center justify-between md:hidden"><Link href="/" className="text-sm font-semibold text-brand-dark">&larr; Home</Link><button type="button" className="text-sm font-semibold text-muted" onClick={() => { logout(); router.replace("/login"); }}>Sign out</button></div>
      <div>
        <h1 className="text-3xl font-bold">Welcome, {user.name.split(" ")[0]}</h1>
        <p className="mt-1 text-muted">Three quick things so the platform fits you. You can change them later in settings.</p>
      </div>
      {user.role !== "admin" && (
        <fieldset className="grid gap-2 sm:grid-cols-2">
          <legend className="label">How will you use FundStarter?</legend>
          {[["investor", "Back campaigns", "Browse, pledge and follow the ones you believe in."], ["entrepreneur", "Launch campaigns", "Raise money for your idea and post updates."]].map(([v, t, d]) => (
            <label key={v} className={`cursor-pointer rounded-xl border p-4 ${current === v ? "border-brand bg-brand-soft" : "border-line bg-white"}`}>
              <input type="radio" name="role" className="sr-only" checked={current === v} onChange={() => setRole(v)} />
              <span className="block font-bold">{t}</span><span className="text-sm text-muted">{d}</span>
            </label>
          ))}
        </fieldset>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="loc">City or country</label><input id="loc" className="input" value={location} onChange={(e) => setLocation(e.target.value)} /></div>
        <div className="sm:col-span-2"><label className="label" htmlFor="bio">A line about you</label><textarea id="bio" className="input" rows={3} maxLength={300} value={bio} onChange={(e) => setBio(e.target.value)} /></div>
      </div>
      <fieldset>
        <legend className="label">Causes you care about</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => {
            const on = interests.includes(c);
            return <button type="button" key={c} aria-pressed={on} onClick={() => setInterests((s) => (on ? s.filter((x) => x !== c) : [...s, c].slice(0, 8)))} className={`rounded-lg border px-3 py-1.5 text-sm font-semibold capitalize ${on ? "border-brand bg-brand text-white" : "border-line bg-white"}`}>{c}</button>;
          })}
        </div>
      </fieldset>
      {error && <Notice kind="error">{error}</Notice>}
      <button className="btn btn-primary justify-self-start" disabled={busy}>{busy ? "Saving…" : "Finish setup"}</button>
    </form>
    </div>
  );
}
