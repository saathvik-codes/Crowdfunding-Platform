"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api, money, pct, type Campaign } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { CampaignCard, Empty, Progress } from "@/components/ui";

export default function Home() {
  const { user } = useAuth();
  const [all, setAll] = useState<Campaign[] | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<number[]>([]);

  useEffect(() => {
    api<{ campaigns: Campaign[] }>("/campaigns", { auth: false }).then((r) => setAll(r.campaigns)).catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    if (!user) { setSaved([]); return; }
    api<{ saved: number[] }>("/saved").then((r) => setSaved(r.saved)).catch(() => setSaved([]));
  }, [user]);

  const toggleSave = useCallback(async (id: number) => {
    if (!user) { window.location.href = "/login?next=/explore"; return; }
    const r = await api<{ saved: boolean }>(`/saved/${id}`, { method: "POST", body: {} });
    setSaved((s) => (r.saved ? [...s, id] : s.filter((x) => x !== id)));
  }, [user]);

  const live = useMemo(() => (all || []).filter((c) => c.status === "active" && !c.is_expired), [all]);
  const featured = useMemo(() => [...live].sort((a, b) => pct(b) - pct(a) || b.backers_count - a.backers_count)[0], [live]);
  const trending = useMemo(() => [...live].sort((a, b) => b.backers_count - a.backers_count || pct(b) - pct(a)).slice(0, 3), [live]);
  const endingSoon = useMemo(() => live.filter((c) => c.days_remaining <= 7 && c.id !== featured?.id).sort((a, b) => a.days_remaining - b.days_remaining).slice(0, 3), [live, featured]);

  const totals = useMemo(() => ({
    raised: (all || []).reduce((s, c) => s + Number(c.total_pledged || 0), 0),
    backers: (all || []).reduce((s, c) => s + c.backers_count, 0),
    live: (all || []).filter((c) => c.status === "active" && !c.is_expired).length,
  }), [all]);

  return (
    <div className="grid gap-8">
      <section className="grid items-center gap-6 py-4 md:grid-cols-[1.1fr_1fr]">
        <div className="grid gap-4">
          <h1 className="text-4xl font-bold leading-tight sm:text-5xl">Fund ideas that are worth growing.</h1>
          <p className="max-w-lg text-lg text-muted">Back a campaign in a few clicks, or launch your own. Pledges sit in escrow and are paid out only when a campaign reaches its goal.</p>
          <div className="flex flex-wrap gap-2">
            {user ? (
              <><Link href="/explore" className="btn btn-primary">Explore campaigns</Link><Link href="/dashboard" className="btn btn-ghost">Dashboard</Link></>
            ) : (
              <>
                <Link href="/register" className="btn btn-primary">Create an account</Link>
                <Link href="/explore" className="btn btn-ghost">Browse campaigns</Link>
              </>
            )}
          </div>
          {all && (
            <dl className="mt-2 grid max-w-md grid-cols-3 gap-4 border-t border-line pt-4 text-sm">
              <div><dt className="text-muted">Pledged</dt><dd className="text-xl font-bold">{money(totals.raised)}</dd></div>
              <div><dt className="text-muted">Backers</dt><dd className="text-xl font-bold">{totals.backers}</dd></div>
              <div><dt className="text-muted">Live now</dt><dd className="text-xl font-bold">{totals.live}</dd></div>
            </dl>
          )}
        </div>
        <Image src="/art/cf-hero-seedling.webp" alt="A seedling growing from a coin" width={900} height={600} priority className="h-auto w-full rounded-2xl border border-line bg-white" />
      </section>

      {featured && (
        <section aria-label="Featured campaign" className="card grid overflow-hidden md:grid-cols-[1.1fr_1fr]">
          <Link href={`/campaigns/${featured.id}`} className="block min-h-48 bg-brand-soft">
            {featured.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={featured.image_url} alt="" className="size-full object-cover" />
            ) : (
              <Image src="/art/cf-carousel-back.webp" alt="" width={900} height={500} className="size-full object-cover" />
            )}
          </Link>
          <div className="grid content-center gap-3 p-6">
            <span className="chip w-fit">Most funded right now</span>
            <Link href={`/campaigns/${featured.id}`} className="font-[family-name:var(--font-head)] text-2xl font-bold leading-snug hover:text-brand">{featured.title}</Link>
            <p className="line-clamp-3 text-muted">{featured.summary || featured.description}</p>
            <Progress value={pct(featured)} />
            <p className="text-sm"><b>{money(featured.total_pledged)}</b> <span className="text-muted">of {money(featured.goal_amount)} · {featured.backers_count} backers · {featured.days_remaining} days left</span></p>
            <Link href={`/campaigns/${featured.id}`} className="btn btn-primary w-fit">View campaign</Link>
          </div>
        </section>
      )}

      {endingSoon.length > 0 && (
        <section aria-label="Ending soon" className="grid gap-3">
          <h2 className="text-xl font-bold">Ending this week</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{endingSoon.map((c) => <CampaignCard key={c.id} c={c} saved={saved.includes(c.id)} onSave={toggleSave} />)}</div>
        </section>
      )}

      <section aria-label="Trending" className="grid gap-3">
        <div className="flex items-end justify-between"><h2 className="text-xl font-bold">Trending campaigns</h2><Link href="/explore" className="text-sm font-semibold text-brand-dark">Browse all &rarr;</Link></div>
        {all && trending.length > 0 ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{trending.map((c) => <CampaignCard key={c.id} c={c} saved={saved.includes(c.id)} onSave={toggleSave} />)}</div> : all ? <Empty art="cf-empty-projects" title="No live campaigns right now" text="Check back soon, or start one yourself." action={<Link href="/explore" className="btn btn-ghost mt-2">Browse everything</Link>} /> : <div className="card h-72 animate-pulse bg-[#efece4]" />}
      </section>

      <section aria-label="How it works" className="grid gap-4 sm:grid-cols-3">
        {[
          ["cf-how-create", "Create", "Describe the idea, set a goal and a deadline."],
          ["cf-how-fund", "Back", "Pledge from your wallet. It is held until the deadline."],
          ["cf-how-grow", "Grow", "Goal met: the creator is paid. Missed: every backer is refunded."],
        ].map(([art, t, d]) => (
          <div key={t} className="card grid gap-2 p-5">
            <Image src={`/art/${art}.webp`} alt="" width={160} height={120} className="h-20 w-auto" />
            <h3 className="font-bold">{t}</h3>
            <p className="text-sm text-muted">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
