"use client";
import { useCallback, useEffect, useState } from "react";
import { api, when } from "@/lib/api";
import { Empty, Notice } from "@/components/ui";

type Note = { id: number; title: string; message: string; is_read: number; created_at: string };

export default function Notifications() {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => api<{ notifications?: Note[] }>("/dashboard/notifications").then((r) => setNotes(r.notifications || [])).catch((e) => setErr(e.message)), []);
  useEffect(() => { void load(); }, [load]);
  if (err) return <Notice kind="error">{err}</Notice>;
  if (!notes) return <div className="card h-48 animate-pulse bg-[#efece4]" />;
  const unread = notes.filter((n) => !n.is_read).length;
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-bold">Notifications</h1><p className="text-muted">{unread ? `${unread} unread` : "You are all caught up."}</p></div>
        {unread > 0 && <button className="btn btn-ghost" onClick={async () => { await api("/dashboard/notifications/read-all", { method: "PUT", body: {} }); void load(); }}>Mark all as read</button>}
      </div>
      {!notes.length ? <Empty art="cf-empty-activity" title="No notifications yet" text="Pledges, funding milestones and payouts will show up here." /> : (
        <ul className="card divide-y divide-line">
          {notes.map((n) => (
            <li key={n.id} className={`flex items-start justify-between gap-3 p-4 ${n.is_read ? "" : "bg-brand-soft/60"}`}>
              <div><b>{n.title}</b><p className="text-sm text-muted">{n.message}</p><p className="mt-1 text-xs text-muted">{when(n.created_at)}</p></div>
              {!n.is_read && <button className="text-sm font-semibold text-brand-dark" onClick={async () => { await api(`/dashboard/notifications/${n.id}/read`, { method: "PUT", body: {} }); void load(); }}>Mark read</button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
