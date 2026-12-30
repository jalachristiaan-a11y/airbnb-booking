"use client";

import { createContext, useCallback, useContext, useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, CircleUserRound, Images, LayoutDashboard, LogOut, Mail, Menu, PanelsTopLeft, X } from "lucide-react";
import type { Inquiry } from "@/lib/admin";
import type { SiteContent } from "@/lib/types";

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
  if (!data) throw new Error("Admin data is only available inside the owner portal.");
  return data;
}
const navigation = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/editor", label: "Website editor", icon: PanelsTopLeft },
  { href: "/admin/gallery", label: "Gallery", icon: Images },
  { href: "/admin/inquiries", label: "Inquiries", icon: Mail },
];

function isNavigationActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === href || pathname === "/owner-portal" : pathname.startsWith(href);
}

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [content, setContent] = useState<SiteContent>({ price: "", description: "", pictures: [] });
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loggedIn, setLoggedIn] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [setupMissing, setSetupMissing] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const refresh = useCallback(async () => {
    const status = await fetch("/api/admin/status", { cache: "no-store" });
    const statusData = (await status.json()) as { configured?: boolean };
    setSetupMissing(!statusData.configured);
    const response = await fetch("/api/admin", { cache: "no-store" });
    if (response.status === 401) { setLoggedIn(false); return; }
    if (!response.ok) throw new Error("Could not load the owner portal. Please try again.");
    const data = (await response.json()) as { content: SiteContent; inquiries: Inquiry[] };
    setContent(data.content);
    setInquiries(data.inquiries);
    setLoggedIn(true);
  }, []);

  useEffect(() => {
    let active = true;
    void refresh().catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : "Could not load the owner portal.");
    }).finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [refresh]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const response = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not log in.");
      setPassword(""); await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not log in."); }
    finally { setBusy(false); }
  }

  async function handleSetup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    if (password !== confirmPassword) { setError("Your passwords do not match."); setBusy(false); return; }
    try {
      const response = await fetch("/api/admin/setup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, email, password }) });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not create the owner account.");
      setConfirmPassword(""); await refresh();
      const loginResponse = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
      if (!loginResponse.ok) throw new Error("Account created. Please sign in using your new credentials.");
      setPassword(""); await refresh();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not create the owner account."); }
    finally { setBusy(false); }
  }

  async function handleLogout() {
    setError("");
    try {
      const response = await fetch("/api/admin/logout", { method: "POST" });
      if (!response.ok) throw new Error("Could not log out. Please try again.");
      setLoggedIn(false);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not log out."); }
  }

  if (checking) return (
    <main aria-busy="true" aria-label="Loading owner portal" className="min-h-screen bg-stone-50 text-stone-900">
      <span className="sr-only" role="status">Loading owner portal…</span>
      <div className="flex min-h-screen animate-pulse">
        <aside className="hidden w-64 shrink-0 border-r border-stone-200 bg-white p-6 md:block">
          <div className="mb-10 h-8 w-36 rounded-lg bg-stone-200" />
          <div className="space-y-3">
            {[0, 1, 2, 3].map((item) => <div key={item} className="h-11 rounded-lg bg-stone-100" />)}
          </div>
        </aside>
        <section className="mx-auto w-full max-w-7xl p-5 sm:p-8 lg:p-10">
          <div className="mb-8 flex items-center justify-between border-b border-stone-200 pb-5">
            <div className="h-7 w-40 rounded bg-stone-200" />
            <div className="h-9 w-24 rounded-lg bg-stone-200" />
          </div>
          <div className="mb-8 h-48 rounded-2xl bg-blue-950/10 sm:h-56" />
          <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((item) => <div key={item} className="h-32 rounded-2xl border border-stone-200 bg-white" />)}
          </div>
          <div className="h-64 rounded-2xl border border-stone-200 bg-white" />
        </section>
      </div>
    </main>
  );
  if (!loggedIn) return (
    <main className="grid min-h-screen place-items-center bg-stone-50 px-4 py-10 text-stone-900">
      <div className="w-full max-w-md">
        <div className="mb-7 text-center"><img src="/images/royal-palms-inn-logo.jpg" alt="Royal Palms Inn Travel & Tours" className="mx-auto size-16 rounded-full object-contain" /><p className="mt-3 text-xs font-bold uppercase tracking-[.2em] text-blue-800">Bohol Royal Palm</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">{setupMissing ? "Owner account not configured" : "Owner portal"}</h1><p className="mt-2 text-sm text-stone-500">{setupMissing ? "The site administrator must provision the owner account before sign-in is available." : "Sign in to manage your resort website and gallery."}</p></div>
        {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {setupMissing ? <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm leading-6 text-amber-950">Owner account has not been provisioned yet. The site administrator must create it using the secure server-side setup command. Public registration is disabled.</div> : <form onSubmit={handleLogin} className="space-y-4 rounded-2xl border border-stone-200 bg-white p-7 shadow-sm"><label className="block text-sm font-medium text-stone-700" htmlFor="admin-username">Username<input id="admin-username" className="mt-2 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15" value={username} onChange={event => setUsername(event.target.value)} autoComplete="username" required /></label><label className="block text-sm font-medium text-stone-700" htmlFor="admin-password">Owner password<input id="admin-password" className="mt-2 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label><button disabled={busy} className="w-full rounded-lg bg-blue-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-900 disabled:cursor-wait disabled:opacity-60">{busy ? "Signing in..." : "Sign in"}</button></form>}
        <Link href="/" className="mx-auto mt-5 inline-flex items-center gap-2 text-sm font-medium text-blue-900 transition hover:text-blue-700"><ArrowLeft className="size-4" aria-hidden="true" />Back to landing page</Link>
      </div>
    </main>
  );

  const title = pathname === "/admin/gallery" ? "Gallery management" : pathname === "/admin/editor" ? "Website editor" : pathname === "/admin/inquiries" ? "Inquiries" : "Owner dashboard";
  const data: AdminData = { content, setContent, inquiries, setInquiries, refresh };
  const isEditor = pathname === "/admin/editor";
  return <AdminDataContext.Provider value={data}>
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col bg-blue-950 text-white lg:flex"><div className="flex h-28 items-center gap-3 border-b border-white/10 px-6"><img src="/images/royal-palms-inn-logo.jpg" alt="Royal Palms Inn logo" className="size-12 shrink-0 rounded-full object-contain" /><div><p className="font-serif text-sm font-semibold tracking-wide">BOHOL ROYAL PALM</p><p className="mt-1 text-[9px] uppercase tracking-[.22em] text-amber-200">Airbnb &amp; Tours</p></div></div><p className="px-6 pb-3 pt-7 text-[10px] font-semibold uppercase tracking-[.2em] text-cyan-300">Private owner portal</p><nav className="space-y-1 px-3" aria-label="Owner portal">{navigation.map((item) => { const active = isNavigationActive(pathname, item.href); const Icon = item.icon; return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${active ? "bg-white/10 font-semibold text-white" : "text-cyan-100/80 hover:bg-white/5 hover:text-white"}`}><Icon className="size-5" aria-hidden="true" />{item.label}</Link>; })}</nav><div className="mt-auto border-t border-white/10 p-4"><div className="flex items-center gap-3 px-2 py-3"><CircleUserRound className="size-9 shrink-0 text-cyan-200" aria-hidden="true" /><div><p className="text-sm font-medium">Resort Owner</p><p className="text-xs text-cyan-200/75">Owner account</p></div></div><button onClick={() => void handleLogout()} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-cyan-100/80 transition hover:bg-white/5 hover:text-white"><LogOut className="size-5" aria-hidden="true" />Log out</button></div></aside>
      {isEditor && mobileMenuOpen && <><button type="button" aria-label="Close owner navigation" onClick={() => setMobileMenuOpen(false)} className="fixed inset-0 z-[11000] bg-blue-950/50 lg:hidden" /><aside id="editor-mobile-navigation" className="fixed inset-y-0 left-0 z-[11010] flex w-72 max-w-[85vw] flex-col bg-blue-950 text-white shadow-2xl lg:hidden"><div className="flex h-24 items-center justify-between gap-3 border-b border-white/10 px-5"><div className="flex items-center gap-3"><img src="/images/royal-palms-inn-logo.jpg" alt="Royal Palms Inn logo" className="size-11 rounded-full object-contain" /><div><p className="font-serif text-sm font-semibold">BOHOL ROYAL PALM</p><p className="mt-1 text-[9px] uppercase tracking-[.2em] text-amber-200">Airbnb &amp; Tours</p></div></div><button type="button" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu" className="grid size-9 place-items-center rounded-lg text-cyan-100 hover:bg-white/10"><X className="size-5" /></button></div><p className="px-5 pb-3 pt-7 text-[10px] font-semibold uppercase tracking-[.2em] text-cyan-300">Private owner portal</p><nav className="space-y-1 px-3" aria-label="Owner portal">{navigation.map((item) => { const active = isNavigationActive(pathname, item.href); const Icon = item.icon; return <Link key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${active ? "bg-white/10 font-semibold text-white" : "text-cyan-100/80 hover:bg-white/5 hover:text-white"}`}><Icon className="size-5" aria-hidden="true" />{item.label}</Link>; })}</nav><div className="mt-auto border-t border-white/10 p-4"><div className="flex items-center gap-3 px-2 py-3"><CircleUserRound className="size-9 shrink-0 text-cyan-200" aria-hidden="true" /><div><p className="text-sm font-medium">Resort Owner</p><p className="text-xs text-cyan-200/75">Owner account</p></div></div><button onClick={() => void handleLogout()} className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-cyan-100/80 transition hover:bg-white/5 hover:text-white"><LogOut className="size-5" aria-hidden="true" />Log out</button></div></aside></>}
      <div className="min-h-screen lg:pl-64"><header className="flex min-h-20 items-center justify-between gap-3 border-b border-stone-200 bg-white px-4 py-4 sm:px-6 xl:px-10"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-blue-800 lg:hidden">Bohol Royal Palm</p><h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1><p className="mt-1 text-sm text-stone-500">Welcome back, Resort Owner!</p></div><div className="flex items-center gap-2">{isEditor && <button type="button" onClick={() => setMobileMenuOpen(true)} aria-expanded={mobileMenuOpen} aria-controls="editor-mobile-navigation" className="inline-flex items-center gap-2 rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50 lg:hidden"><Menu className="size-4" aria-hidden="true" />Menu</button>}<button onClick={() => void handleLogout()} className="inline-flex items-center gap-2 rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50 lg:hidden"><LogOut className="size-4" aria-hidden="true" />Log out</button></div></header>
        {!isEditor && <nav className="flex gap-2 overflow-x-auto border-b border-stone-200 bg-white px-4 py-2 lg:hidden" aria-label="Owner portal">{navigation.map((item) => { const active = isNavigationActive(pathname, item.href); const Icon = item.icon; return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm ${active ? "bg-blue-50 font-semibold text-blue-900" : "text-stone-600 hover:bg-stone-50"}`}><Icon className="size-4" aria-hidden="true" />{item.label}</Link>; })}</nav>}
        {error && <p role="alert" className="mx-5 mt-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 sm:mx-8">{error}</p>}<main className={isEditor ? "w-full" : "mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 sm:py-7 xl:px-10"}>{children}</main>{!isEditor && <footer className="border-t border-stone-200 px-4 py-5 text-xs text-stone-500 sm:px-6 xl:px-10">© 2026 Bohol Royal Palm Airbnb and Tours · Private owner area</footer>}
      </div>
    </div>
  </AdminDataContext.Provider>;
}
