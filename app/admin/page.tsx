"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Images, Save, UploadCloud, Eye, ExternalLink, PanelsTopLeft } from "lucide-react";
import { useAdminData } from "./AdminShell";

export default function AdminDashboardPage() {
  const { content, refresh } = useAdminData();
  const [price, setPrice] = useState(content.price);
  const [description, setDescription] = useState(content.description);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => { setPrice(content.price); setDescription(content.description); }, [content.price, content.description]);

  async function saveDetails(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/admin", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "content", price, description }) });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not save resort details.");
      await refresh(); setNotice("Your resort details have been saved and published.");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save resort details."); }
    finally { setBusy(false); }
  }

  return <div className="space-y-5 sm:space-y-7">
    <section className="rounded-2xl bg-blue-950 p-5 text-white sm:p-7 lg:p-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl"><p className="text-[11px] font-semibold uppercase tracking-[.2em] text-amber-200">Your resort at a glance</p><h2 className="mt-2 font-serif text-3xl leading-tight sm:text-4xl">Welcome to your owner space.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/80">Keep your resort information and photos fresh. Updates saved here are reflected on the public website.</p></div>
        <a href="/" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-blue-950 transition hover:bg-blue-50 sm:self-auto">View website <ExternalLink className="size-4" /></a>
      </div>
    </section>

    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Link href="/admin/editor" className="group rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md sm:p-6">
        <div className="flex items-start justify-between"><span className="grid size-11 place-items-center rounded-xl bg-sky-50 text-blue-900"><PanelsTopLeft className="size-5" /></span><ArrowUpRight className="size-5 text-stone-400 transition group-hover:text-blue-800" /></div>
        <p className="mt-5 text-sm font-semibold text-stone-800">Edit your website</p><p className="mt-1 text-xs leading-5 text-stone-500">Click text or photos on the live page to change what visitors see.</p>
      </Link>
      <Link href="/admin/gallery" className="group rounded-2xl border border-stone-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md sm:p-6">
        <div className="flex items-start justify-between"><span className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-900"><Images className="size-5" /></span><ArrowUpRight className="size-5 text-stone-400 transition group-hover:text-blue-800" /></div>
        <p className="mt-5 text-3xl font-semibold tracking-tight tabular-nums">{content.pictures.length}</p><p className="mt-1 text-sm font-semibold text-stone-800">Owner-uploaded photos</p><p className="mt-1 text-xs leading-5 text-stone-500">Manage the images visitors see on your website.</p>
      </Link>
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6"><span className="grid size-11 place-items-center rounded-xl bg-amber-50 text-amber-800"><UploadCloud className="size-5" /></span><p className="mt-5 text-sm font-semibold text-stone-800">Gallery management</p><p className="mt-1 text-xs leading-5 text-stone-500">Upload new JPG, PNG or WebP images, or remove outdated photos.</p><Link href="/admin/gallery" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-900">Open gallery <ArrowUpRight className="size-4" /></Link></div>
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:col-span-2 sm:p-6 xl:col-span-1"><span className="grid size-11 place-items-center rounded-xl bg-sky-50 text-sky-800"><Eye className="size-5" /></span><p className="mt-5 text-sm font-semibold text-stone-800">Public visitor experience</p><p className="mt-1 text-xs leading-5 text-stone-500">Visitors can browse without creating an account. Inquiries go directly to your Messenger.</p><a href="https://www.facebook.com/messages/e2ee/t/1536591868283299" target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-900">Open Messenger <ArrowUpRight className="size-4" /></a></div>
    </section>

    <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-stone-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6"><div><h2 className="text-base font-semibold">Resort details</h2><p className="mt-1 text-sm text-stone-500">Update the package information displayed on your landing page.</p></div><span className="inline-flex items-center gap-1.5 text-xs text-stone-500"><CheckCircle2 className="size-4 text-blue-700" /> Owner-only editing</span></div>
      <form onSubmit={saveDetails} className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[minmax(220px,.7fr)_minmax(0,1.3fr)]">
        <label className="block text-sm font-medium text-stone-700">Package price <span className="font-normal text-stone-400">(optional)</span><input className="mt-2 min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm font-normal outline-none transition placeholder:text-stone-400 focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="Contact us for current rates" /></label>
        <label className="block text-sm font-medium text-stone-700">Package description<textarea className="mt-2 min-h-28 w-full resize-y rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm font-normal leading-6 outline-none transition placeholder:text-stone-400 focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe the package inclusions and details..." /></label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:col-span-2">{error ? <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p> : notice ? <p role="status" className="inline-flex items-center gap-2 text-sm text-blue-800"><CheckCircle2 className="size-4" />{notice}</p> : <p className="text-xs leading-5 text-stone-500">Changes are published to the public website after saving.</p>}<button disabled={busy} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-950 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-900 disabled:cursor-wait disabled:opacity-50"><Save className="size-4" />{busy ? "Saving..." : "Save changes"}</button></div>
      </form>
    </section>

    {content.pictures.length > 0 && <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6"><div className="mb-4 flex items-center justify-between gap-3"><div><h2 className="font-semibold">Recently uploaded photos</h2><p className="mt-1 text-xs text-stone-500">A preview of your owner-managed gallery.</p></div><Link href="/admin/gallery" className="shrink-0 text-sm font-semibold text-blue-900">View all</Link></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{content.pictures.slice(0,4).map((src) => <img key={src} src={src} alt="Resort gallery preview" className="aspect-[4/3] w-full rounded-xl bg-stone-100 object-cover" />)}</div></section>}
  </div>;
}
