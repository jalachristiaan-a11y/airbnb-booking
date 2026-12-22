"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Images, Mail, Save, Upload } from "lucide-react";
import { useAdminData } from "./AdminShell";

export default function AdminDashboardPage() {
  const { content, inquiries, refresh } = useAdminData();
  const [price, setPrice] = useState(content.price);
  const [description, setDescription] = useState(content.description);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const newInquiries = inquiries.filter((item) => item.status === "new").length;
  const recentInquiries = inquiries.slice(0, 4);

  async function saveDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "content", price, description }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not save resort details.");
      await refresh();
      setNotice("Resort details saved.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save resort details.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 md:grid-cols-2">
        <Link href="/admin/gallery" className="group flex items-center gap-5 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-5 transition hover:border-emerald-200 hover:bg-emerald-50 sm:p-6">
          <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-800"><Images className="size-7" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1"><span className="block text-3xl font-semibold tracking-tight">{content.pictures.length}</span><span className="mt-1 block text-sm font-medium">Photos in gallery</span><span className="mt-1 block text-xs text-stone-500">Manage your resort photos</span></span>
          <ArrowRight className="size-5 text-emerald-800 transition group-hover:translate-x-1" aria-hidden="true" />
        </Link>
        <Link href="/admin/inquiries" className="group flex items-center gap-5 rounded-2xl border border-sky-100 bg-sky-50/70 p-5 transition hover:border-sky-200 hover:bg-sky-50 sm:p-6">
          <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-sky-100 text-sky-700"><Mail className="size-7" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1"><span className="block text-3xl font-semibold tracking-tight">{newInquiries}</span><span className="mt-1 block text-sm font-medium">New inquiries</span><span className="mt-1 block text-xs text-stone-500">Unread messages from customers</span></span>
          <ArrowRight className="size-5 text-sky-700 transition group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      </section>

      <section className="grid items-start gap-5 xl:grid-cols-2">
        <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-5 sm:px-6">
            <div><h2 className="font-semibold">Gallery</h2><p className="mt-1 text-xs text-stone-500">Manage your resort photos</p></div>
            <Link href="/admin/gallery" className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-emerald-950 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-900"><Upload className="size-4" aria-hidden="true" />Manage photos</Link>
          </div>
          {content.pictures.length ? <div className="grid grid-cols-2 gap-3 p-5 sm:grid-cols-3 sm:p-6">
            {content.pictures.slice(0, 6).map((src) => <img key={src} src={src} alt="Resort gallery" className="aspect-[4/3] w-full rounded-lg bg-stone-100 object-cover" />)}
          </div> : <div className="px-6 py-10 text-center"><Images className="mx-auto size-8 text-emerald-800" aria-hidden="true" /><p className="mt-3 text-sm font-medium">No uploaded photos yet</p><p className="mt-1 text-xs text-stone-500">Upload photos to add them to your landing page gallery.</p><Link href="/admin/gallery" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-emerald-900 hover:underline">Upload your first photo <ArrowRight className="size-4" aria-hidden="true" /></Link></div>}
          <Link href="/admin/gallery" className="flex items-center gap-2 border-t border-stone-100 px-6 py-4 text-sm font-semibold text-emerald-900 hover:bg-stone-50">View all photos <ArrowRight className="size-4" aria-hidden="true" /></Link>
        </article>

        <article className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-5 sm:px-6">
            <div><h2 className="font-semibold">Recent inquiries</h2><p className="mt-1 text-xs text-stone-500">Latest messages from your website</p></div>
            <Link href="/admin/inquiries" className="shrink-0 rounded-lg border border-emerald-900 px-3 py-2 text-xs font-semibold text-emerald-950 transition hover:bg-emerald-50">View all</Link>
          </div>
          {recentInquiries.length ? <div className="divide-y divide-stone-100 px-5 sm:px-6">
            {recentInquiries.map((item) => <div key={item.id} className="flex items-start gap-3 py-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-50 text-sm font-semibold text-emerald-800">{item.name.trim().charAt(0).toUpperCase() || "G"}</span>
              <div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-3"><p className="truncate text-sm font-semibold">{item.name}</p><time dateTime={item.createdAt} className="shrink-0 text-[11px] text-stone-400">{item.createdAt.slice(0, 10)}</time></div><p className="mt-1 truncate text-xs text-stone-500">{item.email || item.phone || "No contact details provided"}</p><p className="mt-1 line-clamp-1 text-xs text-stone-600">{item.message}</p></div>
              {item.status === "new" && <span className="mt-2 size-2 shrink-0 rounded-full bg-emerald-600" aria-label="New inquiry" />}
            </div>)}
          </div> : <div className="px-6 py-10 text-center"><Mail className="mx-auto size-8 text-sky-700" aria-hidden="true" /><p className="mt-3 text-sm font-medium">No inquiries yet</p><p className="mt-1 text-xs text-stone-500">New website inquiries will appear here.</p></div>}
          <Link href="/admin/inquiries" className="flex items-center gap-2 border-t border-stone-100 px-6 py-4 text-sm font-semibold text-emerald-900 hover:bg-stone-50">View all inquiries <ArrowRight className="size-4" aria-hidden="true" /></Link>
        </article>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5"><h2 className="font-semibold">Resort details</h2><p className="mt-1 text-xs text-stone-500">Update the package information shown on your landing page.</p></div>
        {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {notice && <p role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
        <form onSubmit={saveDetails} className="grid gap-4 lg:grid-cols-[.65fr_1.35fr_auto] lg:items-end">
          <label className="block text-sm font-medium text-stone-700">Package price<input className="mt-2 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm font-normal outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="Contact us for current rates" /></label>
          <label className="block text-sm font-medium text-stone-700">Description<textarea className="mt-2 min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm font-normal outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15" value={description} onChange={(event) => setDescription(event.target.value)} /></label>
          <button disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-900 disabled:opacity-50"><Save className="size-4" aria-hidden="true" />{busy ? "Saving..." : "Save details"}</button>
        </form>
      </section>
    </div>
  );
}
