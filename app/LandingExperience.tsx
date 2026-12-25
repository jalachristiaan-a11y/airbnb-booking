"use client";

import { useEffect, useRef, useState } from "react";
import type { LandingImages, SiteContent, SitePost, SiteSettings } from "@/lib/types";
import { installExternalLinkConfirmation } from "./external-links";

type PublicSiteContent = SiteContent & {
  landingImages?: LandingImages;
  posts?: SitePost[];
  settings?: SiteSettings;
};

function renderPosts(root: HTMLElement, posts: SitePost[]) {
  const navLink = root.querySelector<HTMLAnchorElement>('.links a[href="#posts"]');
  if (navLink) navLink.style.display = posts.length ? "" : "none";
  if (!posts.length) return;

  const section = document.createElement("section");
  section.className = "section white";
  section.id = "posts";
  const wrap = document.createElement("div");
  wrap.className = "wrap";
  const heading = document.createElement("div");
  heading.className = "section-head center";
  const kicker = document.createElement("p");
  kicker.className = "kicker";
  kicker.textContent = "From the resort";
  const title = document.createElement("h2");
  title.textContent = "News & updates";
  heading.append(kicker, title);
  const cards = document.createElement("div");
  cards.className = "cards";

  posts.forEach((post) => {
    const card = document.createElement("article");
    card.className = "card is-visible";
    if (post.image) {
      const image = document.createElement("img");
      image.src = post.image;
      image.alt = "";
      image.loading = "lazy";
      card.append(image);
    }
    const body = document.createElement("div");
    body.className = "card-body";
    const postTitle = document.createElement("h3");
    postTitle.textContent = post.title;
    body.append(postTitle);
    if (post.excerpt) {
      const excerpt = document.createElement("p");
      excerpt.textContent = post.excerpt;
      body.append(excerpt);
    }
    if (post.body) {
      const details = document.createElement("p");
      details.textContent = post.body;
      body.append(details);
    }
    const date = document.createElement("p");
    date.className = "meta";
    date.textContent = new Date(post.updatedAt).toLocaleDateString();
    body.append(date);
    card.append(body);
    cards.append(card);
  });
  wrap.append(heading, cards);
  section.append(wrap);
  const contact = root.querySelector("#contact");
  if (contact?.parentElement) contact.parentElement.insertBefore(section, contact);
}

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
      .then((response) => response.ok ? response.json() as Promise<PublicSiteContent> : null)
      .then((content) => {
        if (!active || !content) return;
        if (typeof content.price === "string") {
          const price = element.querySelector<HTMLElement>("[data-admin-price]");
          if (price) price.textContent = content.price;
        }
        if (typeof content.description === "string") {
          const description = element.querySelector<HTMLElement>("[data-admin-description]");
          if (description) description.textContent = content.description;
        }
        const landingImages = content.landingImages;
        if (landingImages) {
          element.querySelector<HTMLElement>("[data-site-image='hero']")?.style.setProperty(
            "--hero-image",
            landingImages.hero ? `url("${landingImages.hero.replace(/"/g, "%22")}")` : "none",
          );
          element.querySelectorAll<HTMLImageElement>("img[data-site-image]").forEach((image) => {
            const key = image.dataset.siteImage as keyof LandingImages | undefined;
            if (!key || !Object.prototype.hasOwnProperty.call(landingImages, key)) return;
            const source = landingImages[key];
            image.hidden = !source;
            if (source) image.src = source;
          });
        }
        const settings = content.settings;
        if (settings) element.querySelectorAll<HTMLAnchorElement>("[data-site-setting]").forEach((link) => {
          const setting = link.dataset.siteSetting;
          if (setting === "messenger") link.href = settings.messengerUrl;
          if (setting === "facebook") link.href = settings.facebookUrl;
        });
        renderPosts(element, content.posts ?? []);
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
