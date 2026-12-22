"use client";

import { useMemo, useState } from "react";
import { Mail, Phone, UserRound } from "lucide-react";
import type { Inquiry } from "@/lib/admin";
import { useAdminData } from "../AdminShell";

type Filter = "all" | Inquiry["status"];

const filters: { value: Filter; label: string }[] = [
  { value: "all", label: "All inquiries" },
  { value: "new", label: "New" },
  { value: "read", label: "Read" },
  { value: "contacted", label: "Contacted" },
];

export default function InquiriesPage() {
  const { inquiries, setInquiries } = useAdminData();
  const [filter, setFilter] = useState<Filter>("all");
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const filtered = useMemo(() => filter === "all" ? inquiries : inquiries.filter((item) => item.status === filter), [filter, inquiries]);

  async function setStatus(id: string, status: Inquiry["status"]) {
    setBusyId(id);
    setError("");
    try {
      const response = await fetch("/api/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "status", id, status }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not update this inquiry.");
      setInquiries(inquiries.map((item) => item.id === id ? { ...item, status } : item));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this inquiry.");
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div><p className="text-sm text-stone-500">Customer messages submitted through your website.</p><h2 className="mt-1 text-xl font-semibold">{inquiries.length} total inquiries</h2></div>
        <div className="flex flex-wrap gap-2" aria-label="Filter inquiries">
          {filters.map((item) => <button key={item.value} onClick={() => setFilter(item.value)} aria-pressed={filter === item.value} className={`rounded-full px-3.5 py-2 text-xs font-semibold transition ${filter === item.value ? "bg-emerald-950 text-white" : "border border-stone-300 bg-white text-stone-600 hover:bg-stone-50"}`}>{item.label}</button>)}
        </div>
      </section>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {filtered.length ? <section className="space-y-4">
        {filtered.map((item) => <article key={item.id} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-800"><UserRound className="size-5" aria-hidden="true" /></span><div className="min-w-0"><h3 className="font-semibold">{item.name}</h3><time dateTime={item.createdAt} className="mt-1 block text-xs text-stone-500">{item.createdAt.replace("T", " ").slice(0, 16)} UTC</time></div></div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${item.status === "new" ? "bg-emerald-100 text-emerald-900" : item.status === "contacted" ? "bg-blue-50 text-blue-800" : "bg-stone-100 text-stone-600"}`}>{item.status}</span>
          </div>
          <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-stone-700">{item.message}</p>
          {(item.email || item.phone) && <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-stone-100 pt-4 text-sm">
            {item.email && <a className="inline-flex items-center gap-2 text-emerald-900 underline-offset-2 hover:underline" href={`mailto:${item.email}`}><Mail className="size-4" aria-hidden="true" />{item.email}</a>}
            {item.phone && <a className="inline-flex items-center gap-2 text-emerald-900 underline-offset-2 hover:underline" href={`tel:${item.phone}`}><Phone className="size-4" aria-hidden="true" />{item.phone}</a>}
          </div>}
          <div className="mt-4 flex flex-wrap gap-2">
            {item.status === "new" && <button disabled={busyId === item.id} onClick={() => void setStatus(item.id, "read")} className="rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-50 disabled:opacity-50">Mark read</button>}
            {item.status !== "contacted" && <button disabled={busyId === item.id} onClick={() => void setStatus(item.id, "contacted")} className="rounded-lg bg-emerald-950 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-900 disabled:opacity-50">{busyId === item.id ? "Updating..." : "Mark contacted"}</button>}
          </div>
        </article>)}
      </section> : <section className="grid min-h-64 place-items-center rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center"><div><Mail className="mx-auto size-9 text-emerald-800" aria-hidden="true" /><h2 className="mt-4 font-semibold">{inquiries.length ? "No inquiries in this filter" : "No inquiries yet"}</h2><p className="mt-1 text-sm text-stone-500">New website inquiries will appear here.</p></div></section>}
    </div>
  );
}
