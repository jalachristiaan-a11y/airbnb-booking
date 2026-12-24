"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, Save } from "lucide-react";
import { useAdminData } from "../AdminShell";

export default function SettingsPage() {
  const { settings, setSettings, refresh } = useAdminData();
  const [messengerUrl, setMessengerUrl] = useState(settings.messengerUrl);
  const [facebookUrl, setFacebookUrl] = useState(settings.facebookUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setMessengerUrl(settings.messengerUrl);
    setFacebookUrl(settings.facebookUrl);
  }, [settings]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "settings", messengerUrl, facebookUrl }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not save site settings.");
      const updated = { messengerUrl: messengerUrl.trim(), facebookUrl: facebookUrl.trim() };
      setSettings(updated);
      await refresh();
      setNotice("Contact settings saved and published.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save site settings.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="space-y-6">
    <section className="rounded-2xl bg-blue-950 p-6 text-white sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[.18em] text-amber-200">Site-wide links</p>
      <h2 className="mt-2 text-2xl font-semibold">Settings</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100/80">Update the resort’s Messenger and Facebook profile links. These links are used throughout the public landing page.</p>
    </section>

    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    <form onSubmit={save} className="max-w-3xl space-y-5 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
      <label className="block text-sm font-medium text-stone-700">Facebook Messenger link
        <input type="url" required value={messengerUrl} onChange={(event) => setMessengerUrl(event.target.value)} placeholder="https://m.me/your-page" className="mt-2 min-h-11 w-full rounded-lg border border-stone-300 px-3 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15" />
        <span className="mt-1 block text-xs font-normal text-stone-500">Use an https://m.me/ link.</span>
      </label>
      <label className="block text-sm font-medium text-stone-700">Facebook profile link
        <input type="url" required value={facebookUrl} onChange={(event) => setFacebookUrl(event.target.value)} placeholder="https://www.facebook.com/your-page" className="mt-2 min-h-11 w-full rounded-lg border border-stone-300 px-3 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15" />
        <span className="mt-1 block text-xs font-normal text-stone-500">Use a facebook.com profile or page URL.</span>
      </label>
      <div className="flex flex-col gap-3 border-t border-stone-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
        {notice ? <p role="status" className="inline-flex items-center gap-2 text-sm text-blue-800"><CheckCircle2 className="size-4" />{notice}</p> : <p className="text-xs text-stone-500">Saved links update the live website immediately.</p>}
        <button disabled={busy} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-900 disabled:opacity-50"><Save className="size-4" />{busy ? "Saving..." : "Save settings"}</button>
      </div>
    </form>
  </div>;
}
