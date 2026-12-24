"use client";

import { useEffect, useRef, useState } from "react";
import type { SiteContent } from "@/lib/types";
import { installExternalLinkConfirmation } from "./external-links";

function connectionSkeletonDelay() {
  const connection = (navigator as Navigator & { connection?: { effectiveType?: string; saveData?: boolean } }).connection;
  if (connection?.saveData) return 900;
  switch (connection?.effectiveType) {
    case "slow-2g": return 1100;
    case "2g": return 850;
    case "3g": return 480;
    case "4g": return 180;
    default: return 120;
  }
}

function PublicSkeleton() {
  return <div className="public-skeleton" aria-label="Loading resort website" role="status">
    <div className="skeleton-nav"><div className="skeleton-circle"/><div className="skeleton-bar" style={{ width: 190 }}/><div style={{ flex: 1 }}/><div className="skeleton-bar" style={{ width: 80 }}/><div className="skeleton-bar" style={{ width: 80 }}/><div className="skeleton-bar" style={{ width: 100 }}/></div>
    <div className="skeleton-hero"><div><div className="skeleton-bar" style={{ width: 130 }}/><div className="skeleton-bar" style={{ width: "88%", height: 42 }}/><div className="skeleton-bar" style={{ width: "76%" }}/><div className="skeleton-bar" style={{ width: "62%" }}/><div className="skeleton-block" style={{ minHeight: 46, maxWidth: 180, marginTop: 24 }}/></div><div className="skeleton-block" style={{ minHeight: 330 }}/></div>
    <div className="skeleton-cards">{[1,2,3].map((n) => <div key={n}><div className="skeleton-block"/><div className="skeleton-bar" style={{ width: "72%" }}/><div className="skeleton-bar" style={{ width: "90%" }}/></div>)}</div>
    <span className="sr-only">Loading page content…</span>
  </div>;
}

export default function LandingExperience({ markup }: { markup: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let active = true;
    const minDelay = connectionSkeletonDelay();
    const start = performance.now();
    element.innerHTML = markup;
    const removeExternalConfirmation = installExternalLinkConfirmation(element);

    const toggle = element.querySelector<HTMLButtonElement>(".menu-toggle");
    const nav = element.querySelector<HTMLElement>(".links");
    const year = element.querySelector<HTMLElement>("#year");
    const onToggle = () => {
      if (!toggle || !nav) return;
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    };
    const closeNav = () => {
      nav?.classList.remove("open");
      toggle?.setAttribute("aria-expanded", "false");
    };
    toggle?.addEventListener("click", onToggle);
    nav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeNav));
    if (year) year.textContent = String(new Date().getFullYear());

    const dropdown = element.querySelector<HTMLElement>(".nav-dropdown");
    const dropdownTrigger = dropdown?.querySelector<HTMLButtonElement>(".nav-dropdown-trigger");
    const onDropdownToggle = () => {
      const open = dropdown?.classList.toggle("is-open") ?? false;
      dropdownTrigger?.setAttribute("aria-expanded", String(open));
    };
    const onOutsideClick = (event: MouseEvent) => {
      if (dropdown && !dropdown.contains(event.target as Node)) {
        dropdown.classList.remove("is-open");
        dropdownTrigger?.setAttribute("aria-expanded", "false");
      }
    };
    dropdownTrigger?.addEventListener("click", onDropdownToggle);
    document.addEventListener("click", onOutsideClick);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const revealTargets = element.querySelectorAll<HTMLElement>(".section-head, .card, .amenity, .contact-item, .contact-panel, .rate-panel, .gallery img");
    revealTargets.forEach((node) => node.classList.add("reveal"));
    const revealObserver = !reduceMotion && "IntersectionObserver" in window
      ? new IntersectionObserver((entries) => entries.forEach((entry) => entry.target.classList.toggle("is-visible", entry.isIntersecting)), { threshold: 0.12, rootMargin: "0px 0px -35px 0px" })
      : null;
    if (revealObserver) revealTargets.forEach((node) => revealObserver.observe(node));
    else revealTargets.forEach((node) => node.classList.add("is-visible"));

    const loadContent = fetch("/api/content", { cache: "no-store" })
      .then((response) => response.ok ? response.json() as Promise<SiteContent> : null)
      .then((content) => {
        if (!active || !content) return;
        if (content.price) {
          const price = element.querySelector<HTMLElement>("[data-admin-price]");
          if (price) price.textContent = content.price;
        }
        if (content.description) {
          const description = element.querySelector<HTMLElement>("[data-admin-description]");
          if (description) description.textContent = content.description;
        }
        if (Array.isArray(content.pictures) && content.pictures.length) {
          const gallery = element.querySelector<HTMLElement>(".gallery");
          if (gallery) gallery.replaceChildren(...content.pictures.map((src) => {
            const img = document.createElement("img");
            img.src = src; img.alt = "Bohol Royal Palm resort photo"; img.loading = "lazy";
            return img;
          }));
        }
      })
      .catch(() => {});

    void Promise.all([loadContent, new Promise((resolve) => window.setTimeout(resolve, minDelay))]).then(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      revealObserver?.disconnect();
      toggle?.removeEventListener("click", onToggle);
      nav?.querySelectorAll("a").forEach((link) => link.removeEventListener("click", closeNav));
      dropdownTrigger?.removeEventListener("click", onDropdownToggle);
      document.removeEventListener("click", onOutsideClick);
      removeExternalConfirmation();
    };
  }, [markup]);

  return <>{loading && <PublicSkeleton />}<div ref={root} style={{ visibility: loading ? "hidden" : "visible" }} /></>;
}
