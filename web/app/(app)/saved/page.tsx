"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, type Campaign } from "@/lib/api";
import { CampaignCard, Empty, Notice } from "@/components/ui";

export default function Saved() {
  const [list, setList] = useState<Campaign[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    Promise.all([api<{ saved: number[] }>("/saved"), api<{ campaigns: Campaign[] }>("/campaigns", { auth: false })])
      .then(([s, all]) => setList(all.campaigns.filter((c) => s.saved.includes(c.id)))).catch((e) => setErr(e.message));
  }, []);
  const unsave = useCallback(async (id: number) => { await api(`/saved/${id}`, { method: "POST", body: {} }); setList((l) => (l || []).filter((c) => c.id !== id)); }, []);
  if (err) return <Notice kind="error">{err}</Notice>;
  if (!list) return <div className="card h-48 animate-pulse bg-[#efece4]" />;
  return (
    <div className="grid gap-5">
      <div><h1 className="text-2xl font-bold">Saved campaigns</h1><p className="text-muted">Campaigns you are keeping an eye on.</p></div>
      {list.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((c) => <CampaignCard key={c.id} c={c} saved onSave={unsave} />)}</div>
        : <Empty art="cf-empty-activity" title="Nothing saved yet" text="Press Save on any campaign and it will wait for you here." action={<Link href="/explore" className="btn btn-primary mt-2">Explore campaigns</Link>} />}
    </div>
  );
}
