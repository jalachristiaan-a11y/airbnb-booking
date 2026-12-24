"use client";

import { useEffect, useRef, useState } from "react";
import { installExternalLinkConfirmation } from "./external-links";

function networkDelay() {
  const connection = (navigator as Navigator & { connection?: { effectiveType?: string; saveData?: boolean } }).connection;
  if (connection?.saveData) return 850;
  return ({ "slow-2g": 1050, "2g": 800, "3g": 450, "4g": 160 } as Record<string, number>)[connection?.effectiveType ?? ""] ?? 120;
}
function ToursSkeleton() {
  return <div className="public-skeleton" role="status" aria-label="Loading tours page"><div className="skeleton-nav"><div className="skeleton-circle"/><div className="skeleton-bar" style={{width:190}}/><div style={{flex:1}}/><div className="skeleton-bar" style={{width:90}}/></div><div className="skeleton-block" style={{maxWidth:1500,minHeight:270,margin:"0 auto 38px"}}/><div className="skeleton-cards">{[1,2,3].map(n=><div key={n}><div className="skeleton-block"/><div className="skeleton-bar" style={{width:"75%"}}/><div className="skeleton-bar" style={{width:"90%"}}/></div>)}</div><span className="sr-only">Loading tour information…</span></div>;
}

export default function ToursExperience({ markup }: { markup: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let active = true;
    const minDelay = networkDelay();
    element.innerHTML = markup;
    const removeExternalConfirmation = installExternalLinkConfirmation(element);
    const toggle = element.querySelector<HTMLButtonElement>(".menu-toggle");
    const links = element.querySelector<HTMLElement>(".links");
    const year = element.querySelector<HTMLElement>("#year");
    const onToggle = () => {
      if (!toggle || !links) return;
      const open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    };
    const close = () => { links?.classList.remove("open"); toggle?.setAttribute("aria-expanded", "false"); };
    toggle?.addEventListener("click", onToggle);
    links?.querySelectorAll("a").forEach((link) => link.addEventListener("click", close));
    const dropdown = element.querySelector<HTMLElement>(".nav-dropdown");
    const dropdownTrigger = dropdown?.querySelector<HTMLButtonElement>(".nav-dropdown-trigger");
    const onDropdownToggle = () => {
      const open = dropdown?.classList.toggle("is-open") ?? false;
      dropdownTrigger?.setAttribute("aria-expanded", String(open));
    };
    const onOutsideClick = (event: MouseEvent) => {
      if (dropdown && !dropdown.contains(event.target as Node)) { dropdown.classList.remove("is-open"); dropdownTrigger?.setAttribute("aria-expanded", "false"); }
    };
    dropdownTrigger?.addEventListener("click", onDropdownToggle);
    document.addEventListener("click", onOutsideClick);
    if (year) year.textContent = String(new Date().getFullYear());

    const sections = Array.from(element.querySelectorAll<HTMLElement>("[data-tour-section]"));
    const filterButtons = Array.from(element.querySelectorAll<HTMLButtonElement>("[data-tour-filter]"));
    const filterShell = element.querySelector<HTMLElement>(".tour-filter-shell");
    const validFilters = new Set(["all", "destinations", "optional"]);
    const readFilterFromHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      return validFilters.has(hash) ? hash : "all";
    };
    const setTourFilter = (value: string, shouldScroll = false) => {
      const safeValue = validFilters.has(value) ? value : "all";
      sections.forEach((section) => {
        section.hidden = safeValue !== "all" && section.dataset.tourSection !== safeValue;
      });
      filterButtons.forEach((button) => {
        const selected = button.dataset.tourFilter === safeValue;
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      if (shouldScroll) {
        const target = safeValue === "all"
          ? filterShell
          : element.querySelector<HTMLElement>(safeValue === "optional" ? "#optional" : "#destinations");
        target?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    const updateFilterAndHash = (value: string, shouldScroll = true) => {
      const safeValue = validFilters.has(value) ? value : "all";
      const nextHash = safeValue === "all" ? "#all" : `#${safeValue}`;
      if (window.location.hash !== nextHash) window.history.pushState({}, "", nextHash);
      setTourFilter(safeValue, shouldScroll);
    };
    const onFilter = (event: Event) => {
      const value = (event.currentTarget as HTMLButtonElement).dataset.tourFilter || "all";
      updateFilterAndHash(value);
    };
    filterButtons.forEach((button) => button.addEventListener("click", onFilter));

    // The Tours dropdown is the single navigation control for both the home page
    // and this page. On this page, its links filter the content without replacing
    // the shared header or navigating to a different layout.
    const tourNavLinks = Array.from(element.querySelectorAll<HTMLAnchorElement>("[data-tour-nav]"));
    const onTourNav = (event: Event) => {
      const link = event.currentTarget as HTMLAnchorElement;
      const value = link.dataset.tourNav || "all";
      if (!validFilters.has(value)) return;
      event.preventDefault();
      updateFilterAndHash(value);
      dropdown?.classList.remove("is-open");
      dropdownTrigger?.setAttribute("aria-expanded", "false");
      close();
    };
    tourNavLinks.forEach((link) => link.addEventListener("click", onTourNav));
    const onHashChange = () => setTourFilter(readFilterFromHash(), true);
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("popstate", onHashChange);

    const initialFilter = readFilterFromHash();
    setTourFilter(initialFilter);
    if (window.location.hash) {
      window.setTimeout(() => {
        const target = initialFilter === "all" ? filterShell : element.querySelector<HTMLElement>(initialFilter === "optional" ? "#optional" : "#destinations");
        target?.scrollIntoView({ block: "start" });
      }, 80);
    }

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const revealTargets = element.querySelectorAll<HTMLElement>(".section-head, .card, .optional, .notice, .inquiry, .stats");
    revealTargets.forEach((node) => node.classList.add("reveal"));
    const revealObserver = !reduceMotion && "IntersectionObserver" in window
      ? new IntersectionObserver((entries) => entries.forEach((entry) => entry.target.classList.toggle("is-visible", entry.isIntersecting)), { threshold: 0.12, rootMargin: "0px 0px -35px 0px" })
      : null;
    if (revealObserver) revealTargets.forEach((node) => revealObserver.observe(node));
    else revealTargets.forEach((node) => node.classList.add("is-visible"));
    const timer = window.setTimeout(() => { if (active) setLoading(false); }, minDelay);
    return () => {
      active = false; window.clearTimeout(timer); revealObserver?.disconnect();
      filterButtons.forEach((button) => button.removeEventListener("click", onFilter));
      tourNavLinks.forEach((link) => link.removeEventListener("click", onTourNav));
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("popstate", onHashChange);
      toggle?.removeEventListener("click", onToggle);
      links?.querySelectorAll("a").forEach((link) => link.removeEventListener("click", close));
      dropdownTrigger?.removeEventListener("click", onDropdownToggle);
      document.removeEventListener("click", onOutsideClick);
      removeExternalConfirmation();
    };
  }, [markup]);
  return <>{loading && <ToursSkeleton />}<div ref={root} style={{ visibility: loading ? "hidden" : "visible" }} /></>;
}
