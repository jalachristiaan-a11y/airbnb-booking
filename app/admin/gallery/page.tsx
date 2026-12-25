"use client";

import { useState } from "react";
import { ImagePlus, Images, Trash2 } from "lucide-react";
import { useAdminData } from "../AdminShell";

export default function GalleryPage() {
  const { content, setContent } = useAdminData();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const form = new FormData();
      form.set("picture", file);
      const response = await fetch("/api/admin/pictures", { method: "POST", body: form });
      const data = (await response.json()) as { error?: string; pictures?: string[] };
      if (!response.ok || !data.pictures) throw new Error(data.error ?? "Could not upload this picture.");
      setContent({ ...content, pictures: data.pictures });
      setNotice("Picture uploaded.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not upload this picture.");
    } finally {
      setBusy(false);
    }
  }

  async function removePicture(src: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/pictures", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ src }),
      });
      const data = (await response.json()) as { error?: string; pictures?: string[] };
      if (!response.ok || !data.pictures) throw new Error(data.error ?? "Could not delete this picture.");
      setContent({ ...content, pictures: data.pictures });
      setNotice("Picture deleted.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete this picture.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div><p className="text-sm text-stone-500">Reusable photo library. Assign a photo to a specific landing-page spot from Landing page.</p><h2 className="mt-1 text-xl font-semibold">{content.pictures.length} uploaded {content.pictures.length === 1 ? "photo" : "photos"}</h2></div>
        <label className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-blue-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-900 ${busy ? "pointer-events-none opacity-60" : ""}`}><ImagePlus className="size-4" aria-hidden="true" />{busy ? "Please wait..." : "Upload photo"}<input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(event) => { void upload(event.target.files?.[0]); event.currentTarget.value = ""; }} /></label>
      </section>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">{notice}</p>}

      {content.pictures.length ? (
        <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {content.pictures.map((src) => {
            const name = src.split("/").pop() ?? "Resort photo";
            return <article key={src} className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
              <img src={src} alt="Resort gallery" className="aspect-[4/3] w-full bg-stone-100 object-cover" />
              <div className="flex items-center justify-between gap-3 p-4"><p className="min-w-0 truncate text-sm font-medium text-stone-700">{name}</p><button disabled={busy} onClick={() => void removePicture(src)} aria-label={`Delete ${name}`} className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-50"><Trash2 className="size-4" aria-hidden="true" />Delete</button></div>
            </article>;
          })}
        </section>
      ) : (
        <section className="grid min-h-72 place-items-center rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center">
          <div><Images className="mx-auto size-10 text-blue-800" aria-hidden="true" /><h2 className="mt-4 text-lg font-semibold">Your gallery is ready</h2><p className="mt-1 text-sm text-stone-500">Upload JPG, PNG, or WebP photos up to 8 MB.</p></div>
        </section>
      )}
    </div>
  );
}
