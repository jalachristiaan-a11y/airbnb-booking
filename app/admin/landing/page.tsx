"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ImagePlus, Save, Trash2 } from "lucide-react";
import { LANDING_IMAGE_SLOTS, type LandingImageKey, type LandingImages } from "@/lib/types";
import { useAdminData } from "../AdminShell";

export default function LandingEditorPage() {
  const { content, setContent, landingImages, setLandingImages, refresh } = useAdminData();
  const [draft, setDraft] = useState<LandingImages>(landingImages);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => setDraft(landingImages), [landingImages]);

  async function upload(key: LandingImageKey, file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const form = new FormData();
      form.set("picture", file);
      const response = await fetch("/api/admin/pictures", { method: "POST", body: form });
      const data = (await response.json()) as { error?: string; picture?: string; pictures?: string[] };
      const picture = data.picture;
      if (!response.ok || typeof picture !== "string" || !data.pictures) throw new Error(data.error ?? "Could not upload this photo.");
      setContent({ ...content, pictures: data.pictures });
      setDraft((current) => ({ ...current, [key]: picture }));
      setNotice("Photo uploaded. Save changes to publish it in this spot.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not upload this photo.");
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "landingImages", images: draft }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not save landing page photos.");
      setLandingImages(draft);
      await refresh();
      setNotice("Landing page photos saved and published.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save landing page photos.");
    } finally {
      setBusy(false);
    }
  }

  const groups = Array.from(new Set(LANDING_IMAGE_SLOTS.map((slot) => slot.section)));

  return <div className="space-y-6">
    <section className="rounded-2xl bg-blue-950 p-6 text-white sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-amber-200">Edit the actual page</p>
      <h2 className="mt-2 text-2xl font-semibold">Landing page photos</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100/80">Choose the photo for each part of the visitor-facing page. Replace a photo, or clear the slot to hide it. Unassigned gallery uploads will not appear on the landing page.</p>
    </section>

    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">{notice}</p>}

    <form onSubmit={save} className="space-y-7">
      {groups.map((section) => <section key={section} className="space-y-4">
        <h3 className="text-lg font-semibold text-stone-800">{section}</h3>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {LANDING_IMAGE_SLOTS.filter((slot) => slot.section === section).map((slot) => {
            const current = draft[slot.key];
            const hasCurrentOption = current && !content.pictures.includes(current);
            return <article key={slot.key} className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
              <div className="aspect-[16/9] bg-stone-100">
                {current ? <img src={current} alt={`${slot.label} preview`} className="size-full object-cover" /> : <div className="grid size-full place-items-center text-sm text-stone-400">Photo hidden</div>}
              </div>
              <div className="space-y-3 p-4">
                <h4 className="font-semibold text-stone-800">{slot.label}</h4>
                <label className="block text-xs font-medium text-stone-600">Choose a gallery photo
                  <select value={current} onChange={(event) => setDraft((value) => ({ ...value, [slot.key]: event.target.value }))} className="mt-1.5 min-h-10 w-full rounded-lg border border-stone-300 bg-white px-2.5 text-sm text-stone-800">
                    <option value="">Hide this photo</option>
                    {hasCurrentOption && <option value={current}>Current photo</option>}
                    {content.pictures.map((src) => <option key={src} value={src}>{src.split("/").pop()}</option>)}
                  </select>
                </label>
                <div className="flex items-center justify-between gap-2">
                  <label className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 ${busy ? "pointer-events-none opacity-50" : ""}`}>
                    <ImagePlus className="size-4" />Upload replacement
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(event) => { void upload(slot.key, event.target.files?.[0]); event.currentTarget.value = ""; }} />
                  </label>
                  {current && <button type="button" onClick={() => setDraft((value) => ({ ...value, [slot.key]: "" }))} className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-medium text-red-700 hover:bg-red-50"><Trash2 className="size-4" />Clear</button>}
                </div>
              </div>
            </article>;
          })}
        </div>
      </section>)}
      <div className="sticky bottom-4 flex flex-col gap-3 rounded-xl border border-stone-200 bg-white/95 p-3 shadow-lg backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-stone-600">Changes appear on the landing page after saving.</p>
        <button disabled={busy} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-50"><Save className="size-4" />{busy ? "Please wait..." : "Save landing photos"}</button>
      </div>
    </form>
  </div>;
}
