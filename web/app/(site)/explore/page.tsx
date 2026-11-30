"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api, CATEGORIES, type Campaign } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { CampaignCard, Empty } from "@/components/ui";

type Sort = "newest" | "ending" | "funded" | "popular";

export default function ExplorePage() {
  const { user } = useAuth();
  const [all, setAll] = useState<Campaign[] | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<number[]>([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [onlySaved, setOnlySaved] = useState(false);
  const [limit, setLimit] = useState(9);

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

  const shown = useMemo(() => {
    let list = (all || []).filter((c) => c.status === "active" || c.status === "successful");
    if (cat !== "all") list = list.filter((c) => (c.category || "other") === cat);
    if (onlySaved) list = list.filter((c) => saved.includes(c.id));
    const needle = q.trim().toLowerCase();
    if (needle) list = list.filter((c) => `${c.title} ${c.summary || ""} ${c.description} ${c.creator_name || ""}`.toLowerCase().includes(needle));
    const by: Record<Sort, (a: Campaign, b: Campaign) => number> = {
      newest: (a, b) => +new Date(b.created_at) - +new Date(a.created_at),
      ending: (a, b) => a.days_remaining - b.days_remaining,
      funded: (a, b) => Number(b.total_pledged) / Number(b.goal_amount) - Number(a.total_pledged) / Number(a.goal_amount),
      popular: (a, b) => b.backers_count - a.backers_count,
    };
    return [...list].sort(by[sort]);
  }, [all, q, cat, sort, onlySaved, saved]);

  return (
    <div className="grid gap-6">
      <div><h1 className="text-3xl font-bold">Explore campaigns</h1><p className="mt-1 text-muted">Search by name or creator, filter by category, and sort by what matters to you.</p></div>
      <section aria-label="Campaigns" className="grid gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <input className="input max-w-sm flex-1" type="search" placeholder="Search campaigns, creators…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search campaigns" />
          <select className="input w-auto" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort campaigns">
            <option value="newest">Newest</option><option value="ending">Ending soon</option><option value="funded">Most funded</option><option value="popular">Most backers</option>
          </select>
        </div>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Categories">
          {user && <button aria-pressed={onlySaved} onClick={() => setOnlySaved((v) => !v)} className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${onlySaved ? "border-accent bg-accent text-white" : "border-line bg-white text-[#4b5a52] hover:border-[#c9c4b8]"}`}>Saved</button>}
          {["all", ...CATEGORIES].map((c) => (
            <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)} className={`rounded-lg border px-3 py-1.5 text-sm font-semibold capitalize ${cat === c ? "border-brand bg-brand text-white" : "border-line bg-white text-[#4b5a52] hover:border-[#c9c4b8]"}`}>{c}</button>
          ))}
        </div>

        {error ? (
          <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">Could not load campaigns: {error}</p>
        ) : !all ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="card h-80 animate-pulse bg-[#efece4]" />)}</div>
        ) : shown.length === 0 ? (
          <Empty art="cf-empty-projects" title={all.length ? "Nothing matches your search" : "No campaigns yet"} text={all.length ? "Try a different category or clear the search." : "Be the first to launch one."} action={user?.role === "entrepreneur" ? <Link href="/campaigns/new" className="btn btn-primary mt-2">Start a campaign</Link> : undefined} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.slice(0, limit).map((c) => <CampaignCard key={c.id} c={c} saved={saved.includes(c.id)} onSave={toggleSave} />)}
          </div>
        )}
        {shown.length > limit && (
          <button className="btn btn-ghost justify-self-center" onClick={() => setLimit((n) => n + 9)}>Show more ({shown.length - limit} left)</button>
        )}
      </section>

    </div>
  );
}
