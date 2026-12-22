"use client";

import { createContext, useCallback, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, CircleUserRound, Images, LayoutDashboard, LoaderCircle, LogOut, Mail, Palmtree } from "lucide-react";
import type { Inquiry, SiteContent } from "@/lib/admin";

type AdminData = {
  content: SiteContent;
  setContent: (content: SiteContent) => void;
  inquiries: Inquiry[];
  setInquiries: (inquiries: Inquiry[]) => void;
  refresh: () => Promise<void>;
};

const AdminDataContext = createContext<AdminData | null>(null);

export function useAdminData() {
  const data = useContext(AdminDataContext);
  if (!data) throw new Error("Admin data is only available inside the admin layout.");
  return data;
}

const navigation = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/gallery", label: "Gallery", icon: Images },
  { href: "/admin/inquiries", label: "Inquiries", icon: Mail },
];

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [password, setPassword] = useState("");
  const [content, setContent] = useState<SiteContent>({ price: "", description: "", pictures: [] });
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loggedIn, setLoggedIn] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    const response = await fetch("/api/admin", { cache: "no-store" });
    if (response.status === 401) {
      setLoggedIn(false);
      return;
    }
    if (!response.ok) throw new Error("Could not load the dashboard. Please try again.");
    const data = (await response.json()) as { content: SiteContent; inquiries: Inquiry[] };
    setContent(data.content);
    setInquiries(data.inquiries);
    setLoggedIn(true);
  }, []);

  useEffect(() => {
    let active = true;
    void refresh()
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load the dashboard.");
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [refresh]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not log in.");
      setPassword("");
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not log in.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setError("");
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      if (!response.ok) throw new Error("Could not log out. Please try again.");
      setLoggedIn(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not log out.");
    }
  }

  if (checking) {
    return <main className="grid min-h-screen place-items-center bg-stone-50 text-emerald-950"><LoaderCircle className="size-8 animate-spin" aria-label="Loading dashboard" /></main>;
  }

  if (!loggedIn) {
    return (
      <main className="grid min-h-screen place-items-center bg-stone-50 px-4 py-10 text-stone-900">
        <div className="w-full max-w-md">
          <div className="mb-7 text-center">
            <Palmtree className="mx-auto size-10 text-amber-700" aria-hidden="true" />
            <p className="mt-3 text-xs font-bold uppercase tracking-[.2em] text-emerald-800">Bohol Royal Palm</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Owner portal</h1>
            <p className="mt-2 text-sm text-stone-500">Sign in to manage your resort website.</p>
          </div>
          {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <form onSubmit={handleLogin} className="rounded-2xl border border-stone-200 bg-white p-7 shadow-sm">
            <label className="block text-sm font-medium text-stone-700" htmlFor="admin-password">Admin password</label>
            <input id="admin-password" className="mt-2 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
            <button disabled={busy} className="mt-5 w-full rounded-lg bg-emerald-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-900 disabled:cursor-wait disabled:opacity-60">
              {busy ? "Signing in..." : "Sign in"}
            </button>
          </form>
          <Link href="/" className="mx-auto mt-5 inline-flex items-center gap-2 text-sm font-medium text-emerald-900 transition hover:text-emerald-700">
            <ArrowLeft className="size-4" aria-hidden="true" />Back to landing page
          </Link>
        </div>
      </main>
    );
  }

  const title = pathname === "/admin/gallery" ? "Gallery" : pathname === "/admin/inquiries" ? "Inquiries" : "Dashboard";
  const data: AdminData = { content, setContent, inquiries, setInquiries, refresh };

  return (
    <AdminDataContext.Provider value={data}>
      <div className="min-h-screen bg-stone-50 text-stone-900">
        <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col bg-emerald-950 text-white lg:flex">
          <div className="flex h-28 items-center gap-3 border-b border-white/10 px-6">
            <Palmtree className="size-9 shrink-0 text-amber-300" aria-hidden="true" />
            <div><p className="font-serif text-sm font-semibold tracking-wide">BOHOL ROYAL PALM</p><p className="mt-1 text-[9px] uppercase tracking-[.22em] text-amber-200">Airbnb &amp; Tours</p></div>
          </div>
          <p className="px-6 pb-3 pt-7 text-[10px] font-semibold uppercase tracking-[.2em] text-emerald-300">Owner portal</p>
          <nav className="space-y-1 px-3" aria-label="Owner portal">
            {navigation.map((item) => {
              const active = item.href === "/admin" ? pathname === item.href : pathname.startsWith(item.href);
              const Icon = item.icon;
              return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${active ? "bg-white/10 font-semibold text-white" : "text-emerald-100/80 hover:bg-white/5 hover:text-white"}`}><Icon className="size-5" aria-hidden="true" />{item.label}</Link>;
            })}
          </nav>
          <div className="mt-auto border-t border-white/10 p-4">
            <div className="flex items-center gap-3 px-2 py-3"><CircleUserRound className="size-9 shrink-0 text-emerald-200" aria-hidden="true" /><div><p className="text-sm font-medium">Resort Owner</p><p className="text-xs text-emerald-200/75">Owner account</p></div></div>
            <button onClick={() => void handleLogout()} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-emerald-100/80 transition hover:bg-white/5 hover:text-white"><LogOut className="size-5" aria-hidden="true" />Log out</button>
          </div>
        </aside>

        <div className="min-h-screen lg:pl-64">
          <header className="flex min-h-24 items-center justify-between border-b border-stone-200 bg-white px-5 py-5 sm:px-8">
            <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-emerald-800 lg:hidden">Bohol Royal Palm</p><h1 className="text-2xl font-semibold tracking-tight">{title}</h1><p className="mt-1 text-sm text-stone-500">Welcome back, Resort Owner!</p></div>
            <button onClick={() => void handleLogout()} className="inline-flex items-center gap-2 rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50 lg:hidden"><LogOut className="size-4" aria-hidden="true" />Log out</button>
          </header>
          <nav className="flex gap-2 overflow-x-auto border-b border-stone-200 bg-white px-4 py-2 lg:hidden" aria-label="Owner portal">
            {navigation.map((item) => {
              const active = item.href === "/admin" ? pathname === item.href : pathname.startsWith(item.href);
              const Icon = item.icon;
              return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm ${active ? "bg-emerald-50 font-semibold text-emerald-900" : "text-stone-600 hover:bg-stone-50"}`}><Icon className="size-4" aria-hidden="true" />{item.label}</Link>;
            })}
          </nav>
          {error && <p role="alert" className="mx-5 mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 sm:mx-8">{error}</p>}
          <main className="mx-auto max-w-[1440px] px-5 py-7 sm:px-8">{children}</main>
          <footer className="border-t border-stone-200 px-5 py-5 text-xs text-stone-500 sm:px-8">© 2026 Bohol Royal Palm Airbnb and Tours</footer>
        </div>
      </div>
    </AdminDataContext.Provider>
  );
}
