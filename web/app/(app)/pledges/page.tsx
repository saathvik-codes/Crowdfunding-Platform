"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api, money, when } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Empty, Notice, Progress } from "@/components/ui";

type Pledge = { id: number; campaign_id: number; amount: number; pledge_status: string; pledge_date: string; campaign_title: string; campaign_status: string; goal_amount: number; total_pledged: number; deadline: string; funding_percentage: number };
const STATUS: Record<string, string> = { active: "Held until the deadline", successful: "Paid out to the creator", failed: "Refunded to your wallet", cancelled: "Refunded to your wallet" };

export default function Pledges() {
  const { user } = useAuth();
  const [rows, setRows] = useState<Pledge[] | null>(null);
  const [err, setErr] = useState("");
  const [filter, setFilter] = useState("all");
  useEffect(() => { if (user) api<{ pledges: Pledge[] }>(`/pledges/user/${user.id}`).then((r) => setRows(r.pledges)).catch((e) => setErr(e.message)); }, [user]);
  const shown = useMemo(() => (rows || []).filter((p) => filter === "all" || p.campaign_status === filter), [rows, filter]);
  const total = (rows || []).reduce((s, p) => s + Number(p.amount), 0);
  if (err) return <Notice kind="error">{err}</Notice>;
  if (!rows) return <div className="card h-48 animate-pulse bg-[#efece4]" />;
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-bold">My pledges</h1><p className="text-muted">{rows.length} pledges · {money(total)} backed in total</p></div>
        <select className="input w-auto" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by campaign status">
          <option value="all">All campaigns</option><option value="active">Still running</option><option value="successful">Funded</option><option value="failed">Not funded</option>
        </select>
      </div>
      {!shown.length ? <Empty art="cf-empty-pledges" title={rows.length ? "No pledges match this filter" : "You haven't backed anything yet"} text="Pledges are held safely until a campaign ends." action={<Link href="/explore" className="btn btn-primary mt-2">Explore campaigns</Link>} /> : (
        <div className="grid gap-3">
          {shown.map((p) => (
            <article key={p.id} className="card grid gap-3 p-4 sm:grid-cols-[1fr_auto] sm:items-center">
              <div className="grid gap-1.5">
                <Link href={`/campaigns/${p.campaign_id}`} className="font-[family-name:var(--font-head)] text-lg font-bold hover:text-brand">{p.campaign_title}</Link>
                <p className="text-sm text-muted">Pledged {when(p.pledge_date)} · {STATUS[p.campaign_status] || p.campaign_status}</p>
                <div className="max-w-md"><Progress value={Math.min(100, Math.round(Number(p.funding_percentage || 0)))} /></div>
                <p className="text-xs text-muted">{money(p.total_pledged)} of {money(p.goal_amount)} raised · ends {when(p.deadline)}</p>
              </div>
              <div className="text-right"><b className="text-xl">{money(p.amount)}</b><Link href={`/campaigns/${p.campaign_id}`} className="mt-2 block text-sm font-semibold text-brand-dark">View campaign &rarr;</Link></div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
