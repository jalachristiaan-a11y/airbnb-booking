import type { Metadata } from "next";
import type { ReactNode } from "react";
import AdminShell from "./AdminShell";
export const metadata: Metadata = { title: "Owner Portal | Bohol Royal Palm", robots: { index: false, follow: false, noarchive: true } };
export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
