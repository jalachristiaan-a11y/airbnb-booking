"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { EMPTY_LANDING_PAGE_CONTENT, LANDING_IMAGE_SLOTS, type LandingEditTarget, type LandingImageKey, type LandingPageContent, type SiteContent } from "@/lib/types";
import { installExternalLinkConfirmation } from "./external-links";

type PublicContent = SiteContent & { landingPageContent?: LandingPageContent };
type EditorResponse = { content: SiteContent; landingPageContent: LandingPageContent };

function annotateTextNodes(root: HTMLElement) {
  const labelCounts = new Map<string, number>();

  function annotate(container: Node, scope: string, boundary?: Element) {
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      const parent = node.parentElement;
      if (
        !parent || !node.data.trim() ||
        parent.closest("style,script,svg,noscript,button[data-carousel-prev],button[data-carousel-next],button[data-carousel-pause],button[data-carousel-to],.menu-toggle")
      ) continue;
      nodes.push(node);
    }

    nodes.forEach((node) => {
      const parent = node.parentElement!;
      const packageKey = parent.matches("[data-admin-price]")
        ? "package.price"
        : parent.matches("[data-admin-description]")
          ? "package.description"
          : null;
      const section = parent.closest<HTMLElement>("section[id]");
      const localBoundary = boundary ?? section ?? root;
      const path: string[] = [];
      let current: Element | null = parent;
      while (current && current !== localBoundary && current.parentElement) {
        path.unshift(`${current.tagName.toLowerCase()}-${Array.from(current.parentElement.children).indexOf(current)}`);
        current = current.parentElement;
      }
      const textIndex = Array.from(parent.childNodes).filter((child) => child.nodeType === Node.TEXT_NODE).indexOf(node);
      const key = packageKey ?? `copy.${scope}.${path.join(".")}.${textIndex}`;
      const sectionName = (section?.id ?? (scope === "site" ? "Site" : scope)).replace(/[-_]/g, " ");
      const tagName = parent.tagName.toLowerCase();
      const labelKey = `${sectionName}.${tagName}`;
      const number = (labelCounts.get(labelKey) ?? 0) + 1;
      labelCounts.set(labelKey, number);
      const wrapper = document.createElement("span");
      wrapper.dataset.editorText = key;
      wrapper.dataset.editorLabel = `${sectionName} · ${tagName} ${number}`;
      wrapper.dataset.editorDefaultText = node.data;
      const link = parent.closest<HTMLAnchorElement>("a");
      if (link) wrapper.dataset.editorLink = key;
      node.replaceWith(wrapper);
      wrapper.append(node);
    });
  }

  annotate(root, "site");
  root.querySelectorAll<HTMLTemplateElement>("template[data-carousel-detail]").forEach((template, index) => {
    annotate(template.content, `explore.destination.${index}.details`);
  });
}

function bindLandingImages(root: HTMLElement) {
  const bind = (element: HTMLElement | null, key: LandingImageKey) => {
    if (!element) return;
    element.dataset.editorImage = key;
    if (element instanceof HTMLImageElement) {
      element.dataset.editorDefaultSrc = element.src;
      element.dataset.editorDefaultAlt = element.alt;
    }
  };
  bind(root.querySelector<HTMLElement>(".brand-logo"), "brand.logo");
  bind(root.querySelector<HTMLElement>(".hero"), "hero.background");
  bind(root.querySelector<HTMLElement>(".about-photo:not(.tour-carousel) img"), "about.photo");
  root.querySelectorAll<HTMLElement>("#stay .card img").forEach((image, index) => {
    const keys: LandingImageKey[] = ["stay.family-bedroom", "stay.kitchenette", "stay.dining-area"];
    if (keys[index]) bind(image, keys[index]);
  });
  bind(root.querySelector<HTMLElement>(".rate-photo img"), "rates.photo");
  root.querySelectorAll<HTMLElement>("[data-carousel-slide] > img").forEach((image, index) => {
    bind(image, `explore.destination.${index}`);
  });
  root.querySelectorAll<HTMLButtonElement>("[data-carousel-to]").forEach((button) => {
    const index = Number(button.dataset.carouselTo);
    const image = button.querySelector<HTMLElement>("img");
    if (Number.isInteger(index) && index >= 0 && index < 9) bind(image, `explore.destination.${index}`);
  });
  root.querySelectorAll<HTMLElement>(".gallery img").forEach((image, index) => {
    if (index < 9) bind(image, `gallery.${index}`);
  });
}

function allEditorTextTargets(root: HTMLElement) {
  const targets = Array.from(root.querySelectorAll<HTMLElement>("[data-editor-text]"));
  root.querySelectorAll<HTMLTemplateElement>("template[data-carousel-detail]").forEach((template) => {
    targets.push(...Array.from(template.content.querySelectorAll<HTMLElement>("[data-editor-text]")));
  });
  return targets;
}

function applyLandingPageContent(root: HTMLElement, content: LandingPageContent) {
  allEditorTextTargets(root).forEach((target) => {
    const key = target.dataset.editorText;
    if (key !== undefined && Object.prototype.hasOwnProperty.call(content.text, key)) {
      target.textContent = content.text[key];
    }
    const linkKey = target.dataset.editorLink;
    const href = linkKey ? content.links[linkKey] : undefined;
    const link = target.closest<HTMLAnchorElement>("a");
    if (link && href !== undefined) link.href = href;
  });

  root.querySelectorAll<HTMLElement>("[data-editor-image]").forEach((target) => {
    const key = target.dataset.editorImage as LandingImageKey | undefined;
    if (!key) return;
    const source = content.images[key];
    if (target instanceof HTMLImageElement) {
      target.src = source || target.dataset.editorDefaultSrc || target.src;
      target.alt = content.imageAlts[key] ?? target.dataset.editorDefaultAlt ?? target.alt;
    } else if (key === "hero.background") {
      const safeSource = source ? new URL(source, window.location.origin).href : "/images/resort/house-exterior.jpg";
      target.style.setProperty("--hero-background-image", `url("${safeSource.replace(/["\\]/g, "")}")`);
    }
  });
}

function labelForImage(key: LandingImageKey) {
  return LANDING_IMAGE_SLOTS.find((slot) => slot.key === key)?.label ?? "Landing page image";
}

function getLandingContainer(host: HTMLDivElement | null) {
  if (!host) return null;
  return host.shadowRoot?.querySelector<HTMLElement>(".landing-content") ?? host;
}

function isolateLandingMarkup(markup: string) {
  return markup.replace(/<style>([\s\S]*?)<\/style>/, (_match, css: string) => {
    const scopedCss = css
      .replace(/:root(?=\s*\{)/g, ":host")
      .replace(/\bhtml(?=\s*\{)/g, ".landing-content")
      .replace(/\bbody(?=\s*\{)/g, ".landing-content");
    return `<style>${scopedCss}</style>`;
  });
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

export default function LandingExperience({ markup, editorMode = false }: { markup: string; editorMode?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const editorPreviewRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [landingDraft, setLandingDraft] = useState<LandingPageContent>({ ...EMPTY_LANDING_PAGE_CONTENT });
  const [selectedTarget, setSelectedTarget] = useState<LandingEditTarget | null>(null);
  const [galleryPictures, setGalleryPictures] = useState<string[]>([]);
  const [editorReady, setEditorReady] = useState(false);
  const [editorPreview, setEditorPreview] = useState(false);
  const [editorBusy, setEditorBusy] = useState(false);
  const [editorDirty, setEditorDirty] = useState(false);
  const [editorError, setEditorError] = useState("");
  const [editorNotice, setEditorNotice] = useState("");
  editorPreviewRef.current = editorPreview;

  useEffect(() => {
    const host = root.current;
    if (!host) return;
    let active = true;
    const minDelay = connectionSkeletonDelay();
    const start = performance.now();
    let element: HTMLElement;
    if (editorMode) {
      const shadow = host.shadowRoot ?? host.attachShadow({ mode: "open" });
      shadow.innerHTML = `<div class="landing-content">${isolateLandingMarkup(markup)}</div>`;
      const landingContent = shadow.querySelector<HTMLElement>(".landing-content");
      if (!landingContent) throw new Error("Could not initialize the landing-page preview.");
      element = landingContent;
    } else {
      host.innerHTML = markup;
      element = host;
    }
    annotateTextNodes(element);
    bindLandingImages(element);
    element.classList.toggle("visual-editor-mode", editorMode && !editorPreview);
    const editorStyle = document.createElement("style");
    editorStyle.textContent = `
      .visual-editor-mode [data-editor-text] { cursor: pointer; border-radius: 3px; outline: 1px dashed #f0ad4e; outline-offset: 2px; }
      .visual-editor-mode [data-editor-image] { cursor: pointer; outline: 2px dashed #f0ad4e; outline-offset: -3px; }
      .visual-editor-mode [data-editor-text]:hover,.visual-editor-mode [data-editor-image]:hover { outline-color: #fff; outline-width: 3px; }
    `;
    element.prepend(editorStyle);
    const removeExternalConfirmation = installExternalLinkConfirmation(element);

    const onEditorClick = (event: MouseEvent) => {
      if (!editorMode || editorPreviewRef.current) return;
      const eventTarget = event.target;
      if (!(eventTarget instanceof Element)) return;
      if (eventTarget.closest("button[data-carousel-prev],button[data-carousel-next],button[data-carousel-pause],button[data-carousel-to],.menu-toggle")) return;
      const textTarget = eventTarget.closest<HTMLElement>("[data-editor-text]");
      const imageTarget = eventTarget.closest<HTMLElement>("[data-editor-image]");
      if (!textTarget && !imageTarget) return;
      event.preventDefault();
      event.stopPropagation();
      const dialog = eventTarget.closest("dialog");
      if (dialog instanceof HTMLDialogElement && dialog.open) dialog.close();
      if (textTarget) {
        const key = textTarget.dataset.editorText;
        if (!key) return;
        const link = textTarget.closest<HTMLAnchorElement>("a");
        setSelectedTarget({
          kind: "text",
          key,
          label: textTarget.dataset.editorLabel ?? "Website text",
          value: textTarget.textContent ?? "",
          ...(link ? { href: link.getAttribute("href") ?? "" } : {}),
        });
        setEditorNotice("");
        return;
      }
      const key = imageTarget?.dataset.editorImage as LandingImageKey | undefined;
      if (!key || !imageTarget) return;
      const image = imageTarget instanceof HTMLImageElement ? imageTarget : null;
      setSelectedTarget({
        kind: "image",
        key,
        label: labelForImage(key),
        value: image?.currentSrc || image?.src || "",
        alt: image?.alt ?? "",
      });
      setEditorNotice("");
    };
    if (editorMode) element.addEventListener("click", onEditorClick, true);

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
      if (dropdown && !event.composedPath().includes(dropdown)) {
        dropdown.classList.remove("is-open");
        dropdownTrigger?.setAttribute("aria-expanded", "false");
      }
    };
    dropdownTrigger?.addEventListener("click", onDropdownToggle);
    document.addEventListener("click", onOutsideClick);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const onLandingNavigation = (event: MouseEvent) => {
      if (
        !editorMode || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        !(event.target instanceof Element)
      ) return;
      const anchor = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
      const hash = anchor?.getAttribute("href");
      if (!hash) return;
      const id = hash.slice(1);
      const destination = Array.from(element.querySelectorAll<HTMLElement>("[id]")).find((node) => node.id === id);
      if (!destination) return;
      event.preventDefault();
      window.history.pushState(null, "", hash);
      window.scrollTo({
        top: destination.getBoundingClientRect().top + window.scrollY - 88,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    };
    if (editorMode) element.addEventListener("click", onLandingNavigation, true);
    const carousel = element.querySelector<HTMLElement>("[data-tour-carousel]");
    const carouselSlides = Array.from(carousel?.querySelectorAll<HTMLElement>("[data-carousel-slide]") ?? []);
    const previewTrack = carousel?.querySelector<HTMLElement>("[data-carousel-previews]");
    const carouselPreviews = Array.from(previewTrack?.querySelectorAll<HTMLButtonElement>("[data-carousel-to]") ?? []);
    const previewByIndex = new Map<number, HTMLButtonElement>();
    carouselPreviews.forEach((button) => {
      const index = Number(button.dataset.carouselTo);
      if (Number.isInteger(index) && index >= 0 && index < carouselSlides.length) previewByIndex.set(index, button);
    });
    const carouselPrevious = carousel?.querySelector<HTMLButtonElement>("[data-carousel-prev]");
    const carouselNext = carousel?.querySelector<HTMLButtonElement>("[data-carousel-next]");
    const carouselPause = carousel?.querySelector<HTMLButtonElement>("[data-carousel-pause]");
    const carouselPauseIcon = carouselPause?.querySelector<HTMLElement>("span");
    const carouselDetailsButtons = Array.from(carousel?.querySelectorAll<HTMLButtonElement>("[data-carousel-details]") ?? []);
    const carouselDialog = carousel?.querySelector<HTMLDialogElement>("[data-carousel-dialog]");
    const carouselDialogImage = carouselDialog?.querySelector<HTMLImageElement>("[data-carousel-dialog-image]");
    const carouselDialogTitle = carouselDialog?.querySelector<HTMLElement>("[data-carousel-dialog-title]");
    const carouselDialogContent = carouselDialog?.querySelector<HTMLElement>("[data-carousel-dialog-content]");
    const carouselDialogClose = carouselDialog?.querySelector<HTMLButtonElement>("[data-carousel-dialog-close]");
    const carouselConnection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    let carouselIndex = Math.max(0, carouselSlides.findIndex((slide) => slide.classList.contains("is-active")));
    let carouselTimer: number | undefined;
    let carouselVisible = false;
    let carouselHovered = false;
    let carouselFocused = false;
    let carouselPaused = editorMode || reduceMotion || carouselConnection?.saveData === true;
    let carouselDetailsReturnFocus: HTMLButtonElement | null = null;
    let swipeStart: { x: number; y: number } | null = null;

    function syncCarouselPreviews(animate: boolean) {
      if (!previewTrack || previewByIndex.size !== carouselSlides.length || carouselSlides.length < 2) return;
      const positions = new Map(carouselPreviews.map((button) => [
        button,
        { left: button.getBoundingClientRect().left, inTrack: button.parentElement === previewTrack },
      ]));
      const ordered = Array.from({ length: Math.min(3, carouselSlides.length - 1) }, (_, offset) =>
        previewByIndex.get((carouselIndex + offset + 1) % carouselSlides.length),
      ).filter((button): button is HTMLButtonElement => button !== undefined);
      const orderedSet = new Set(ordered);
      carouselPreviews.forEach((button) => {
        if (!orderedSet.has(button) && button.parentElement === previewTrack) button.remove();
      });
      ordered.forEach((button) => previewTrack.append(button));
      ordered.forEach((button, index) => {
        button.classList.toggle("is-next", index === 0);
        const previous = positions.get(button);
        button.style.transition = "none";
        const offset = previous?.inTrack
          ? previous.left - button.getBoundingClientRect().left
          : 24;
        const shouldAnimate = animate && !reduceMotion;
        button.style.transform = shouldAnimate && Math.abs(offset) > 1 ? `translateX(${offset}px)` : "";
        button.style.opacity = shouldAnimate && !previous?.inTrack ? "0" : "";
      });
      if (animate && !reduceMotion) {
        void previewTrack.offsetWidth;
        window.requestAnimationFrame(() => ordered.forEach((button) => {
          button.style.transition = "";
          button.style.transform = "";
          button.style.opacity = "";
        }));
      } else {
        ordered.forEach((button) => {
          button.style.transition = "";
          button.style.transform = "";
          button.style.opacity = "";
        });
      }
    }

    function setCarouselSlide(index: number, animate = true) {
      if (!carouselSlides.length) return;
      carouselIndex = (index + carouselSlides.length) % carouselSlides.length;
      carouselSlides.forEach((slide, slideIndex) => {
        const isActive = slideIndex === carouselIndex;
        slide.classList.toggle("is-active", isActive);
        slide.setAttribute("aria-hidden", String(!isActive));
        slide.inert = !isActive;
      });
      syncCarouselPreviews(animate);
    }

    function stopCarouselAutoplay() {
      if (carouselTimer !== undefined) {
        window.clearInterval(carouselTimer);
        carouselTimer = undefined;
      }
    }

    function startCarouselAutoplay(force = false) {
      if (
        carouselTimer !== undefined || carouselPaused || !carouselVisible ||
        document.hidden || carouselSlides.length < 2 ||
        carouselDialog?.open ||
        (!force && (carouselHovered || carouselFocused))
      ) return;
      carouselTimer = window.setInterval(() => setCarouselSlide(carouselIndex + 1), 6500);
    }

    function restartCarouselAutoplay() {
      stopCarouselAutoplay();
      startCarouselAutoplay();
    }

    function updateCarouselPauseButton() {
      if (!carouselPause) return;
      carouselPause.setAttribute("aria-label", carouselPaused ? "Play slideshow" : "Pause slideshow");
      carouselPause.setAttribute("aria-pressed", String(carouselPaused));
      if (carouselPauseIcon) carouselPauseIcon.textContent = carouselPaused ? "▶" : "Ⅱ";
    }

    function selectCarouselSlide(index: number) {
      setCarouselSlide(index);
      restartCarouselAutoplay();
    }

    const onCarouselPrevious = () => selectCarouselSlide(carouselIndex - 1);
    const onCarouselNext = () => selectCarouselSlide(carouselIndex + 1);
    const onCarouselPreview = (event: Event) => {
      const button = event.currentTarget as HTMLButtonElement;
      const index = Number(button.dataset.carouselTo);
      if (Number.isInteger(index) && index >= 0 && index < carouselSlides.length) selectCarouselSlide(index);
    };
    const onCarouselDetails = (event: Event) => {
      const trigger = event.currentTarget;
      if (!(trigger instanceof HTMLButtonElement) || !carouselDialog || carouselDialog.open) return;
      const slide = trigger.closest<HTMLElement>("[data-carousel-slide]");
      const template = slide?.querySelector<HTMLTemplateElement>("[data-carousel-detail]");
      const title = slide?.querySelector<HTMLElement>(".tour-carousel__title")?.textContent?.trim();
      const image = slide?.querySelector<HTMLImageElement>("img");
      if (
        !slide || carouselSlides.indexOf(slide) !== carouselIndex || !template ||
        !title || !image || !carouselDialogImage || !carouselDialogTitle || !carouselDialogContent ||
        !carouselDialogClose
      ) {
        console.error("Could not open destination details because required carousel content is missing.");
        return;
      }
      carouselDetailsReturnFocus = trigger;
      carouselDialogImage.src = image.currentSrc || image.src;
      carouselDialogImage.alt = title;
      carouselDialogTitle.textContent = title;
      carouselDialogContent.replaceChildren(template.content.cloneNode(true));
      stopCarouselAutoplay();
      carouselDialog.showModal();
      carouselDialogClose.focus();
    };
    const onCarouselDialogCloseButton = () => carouselDialog?.close();
    const onCarouselDialogCancel = (event: Event) => {
      event.preventDefault();
      carouselDialog?.close();
    };
    const onCarouselDialogKeydown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && carouselDialog?.open) {
        event.preventDefault();
        carouselDialog.close();
      }
    };
    const onCarouselDialogClick = (event: MouseEvent) => {
      if (event.target === carouselDialog) carouselDialog?.close();
    };
    const onCarouselDialogClosed = () => {
      if (carouselDetailsReturnFocus?.isConnected) carouselDetailsReturnFocus.focus();
      carouselDetailsReturnFocus = null;
      startCarouselAutoplay();
    };
    const onCarouselPause = () => {
      carouselPaused = !carouselPaused;
      updateCarouselPauseButton();
      if (carouselPaused) stopCarouselAutoplay();
      else startCarouselAutoplay(true);
    };
    const onCarouselEnter = () => {
      carouselHovered = true;
      stopCarouselAutoplay();
    };
    const onCarouselLeave = () => {
      carouselHovered = false;
      startCarouselAutoplay();
    };
    const onCarouselFocusIn = () => {
      carouselFocused = true;
      stopCarouselAutoplay();
    };
    const onCarouselFocusOut = (event: FocusEvent) => {
      if (event.relatedTarget instanceof Node && carousel?.contains(event.relatedTarget)) return;
      carouselFocused = false;
      startCarouselAutoplay();
    };
    const onCarouselPointerDown = (event: PointerEvent) => {
      if (
        event.pointerType !== "touch" ||
        (event.target instanceof Element && event.target.closest("button, a, dialog"))
      ) return;
      swipeStart = { x: event.clientX, y: event.clientY };
    };
    const onCarouselPointerUp = (event: PointerEvent) => {
      if (!swipeStart) return;
      const deltaX = event.clientX - swipeStart.x;
      const deltaY = event.clientY - swipeStart.y;
      swipeStart = null;
      if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY)) {
        selectCarouselSlide(carouselIndex + (deltaX < 0 ? 1 : -1));
      }
    };
    const onCarouselPointerCancel = () => { swipeStart = null; };
    const onCarouselVisibilityChange = () => {
      if (document.hidden) stopCarouselAutoplay();
      else startCarouselAutoplay();
    };

    if (carouselSlides.length) {
      setCarouselSlide(carouselIndex, false);
      updateCarouselPauseButton();
      carouselPrevious?.addEventListener("click", onCarouselPrevious);
      carouselNext?.addEventListener("click", onCarouselNext);
      carouselPause?.addEventListener("click", onCarouselPause);
      carouselPreviews.forEach((button) => button.addEventListener("click", onCarouselPreview));
      carouselDetailsButtons.forEach((button) => button.addEventListener("click", onCarouselDetails));
      carouselDialogClose?.addEventListener("click", onCarouselDialogCloseButton);
      carouselDialog?.addEventListener("cancel", onCarouselDialogCancel);
      carouselDialog?.addEventListener("keydown", onCarouselDialogKeydown);
      carouselDialog?.addEventListener("click", onCarouselDialogClick);
      carouselDialog?.addEventListener("close", onCarouselDialogClosed);
      carousel?.addEventListener("mouseenter", onCarouselEnter);
      carousel?.addEventListener("mouseleave", onCarouselLeave);
      carousel?.addEventListener("focusin", onCarouselFocusIn);
      carousel?.addEventListener("focusout", onCarouselFocusOut);
      carousel?.addEventListener("pointerdown", onCarouselPointerDown);
      carousel?.addEventListener("pointerup", onCarouselPointerUp);
      carousel?.addEventListener("pointercancel", onCarouselPointerCancel);
      document.addEventListener("visibilitychange", onCarouselVisibilityChange);
    }
    const carouselVisibilityObserver = carousel && "IntersectionObserver" in window
      ? new IntersectionObserver((entries) => {
        carouselVisible = entries.some((entry) => entry.isIntersecting);
        if (carouselVisible) startCarouselAutoplay();
        else stopCarouselAutoplay();
      }, { threshold: 0.25 })
      : null;
    if (carouselVisibilityObserver && carousel) carouselVisibilityObserver.observe(carousel);
    else carouselVisible = true;

    const revealTargets = element.querySelectorAll<HTMLElement>(".section-head, .card, .amenity, .contact-item, .contact-panel, .rate-panel, .gallery img");
    revealTargets.forEach((node) => node.classList.add("reveal"));
    const revealObserver = !reduceMotion && "IntersectionObserver" in window
      ? new IntersectionObserver((entries) => entries.forEach((entry) => entry.target.classList.toggle("is-visible", entry.isIntersecting)), { threshold: 0.12, rootMargin: "0px 0px -35px 0px" })
      : null;
    if (revealObserver) revealTargets.forEach((node) => revealObserver.observe(node));
    else revealTargets.forEach((node) => node.classList.add("is-visible"));

    const loadContent = fetch(editorMode ? "/api/admin" : "/api/content", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(editorMode ? "Could not load website editor content." : "Could not load saved landing-page content.");
        return await response.json() as EditorResponse | PublicContent;
      })
      .then((responseData) => {
        if (!active) return;
        const content = "content" in responseData ? responseData.content : responseData;
        const landingPageContent = responseData.landingPageContent ?? EMPTY_LANDING_PAGE_CONTENT;
        if (content.price) {
          const price = element.querySelector<HTMLElement>("[data-admin-price] [data-editor-text]");
          if (price) price.textContent = content.price;
        }
        if (content.description) {
          const description = element.querySelector<HTMLElement>("[data-admin-description] [data-editor-text]");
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
        bindLandingImages(element);
        applyLandingPageContent(element, landingPageContent);
        if (editorMode) {
          setLandingDraft(landingPageContent);
          setGalleryPictures(content.pictures);
          setEditorReady(true);
          setEditorError("");
        }
      })
      .catch((cause: unknown) => {
        if (!active) return;
        console.error("Could not load saved landing-page content.", cause);
        if (editorMode) setEditorError(cause instanceof Error ? cause.message : "Could not load website editor content.");
      });

    void Promise.all([loadContent, new Promise((resolve) => window.setTimeout(resolve, minDelay))]).then(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      revealObserver?.disconnect();
      carouselVisibilityObserver?.disconnect();
      stopCarouselAutoplay();
      toggle?.removeEventListener("click", onToggle);
      nav?.querySelectorAll("a").forEach((link) => link.removeEventListener("click", closeNav));
      dropdownTrigger?.removeEventListener("click", onDropdownToggle);
      document.removeEventListener("click", onOutsideClick);
      carouselPrevious?.removeEventListener("click", onCarouselPrevious);
      carouselNext?.removeEventListener("click", onCarouselNext);
      carouselPause?.removeEventListener("click", onCarouselPause);
      carouselPreviews.forEach((button) => button.removeEventListener("click", onCarouselPreview));
      carouselDetailsButtons.forEach((button) => button.removeEventListener("click", onCarouselDetails));
      carouselDialogClose?.removeEventListener("click", onCarouselDialogCloseButton);
      carouselDialog?.removeEventListener("cancel", onCarouselDialogCancel);
      carouselDialog?.removeEventListener("keydown", onCarouselDialogKeydown);
      carouselDialog?.removeEventListener("click", onCarouselDialogClick);
      carouselDialog?.removeEventListener("close", onCarouselDialogClosed);
      carousel?.removeEventListener("mouseenter", onCarouselEnter);
      carousel?.removeEventListener("mouseleave", onCarouselLeave);
      carousel?.removeEventListener("focusin", onCarouselFocusIn);
      carousel?.removeEventListener("focusout", onCarouselFocusOut);
      carousel?.removeEventListener("pointerdown", onCarouselPointerDown);
      carousel?.removeEventListener("pointerup", onCarouselPointerUp);
      carousel?.removeEventListener("pointercancel", onCarouselPointerCancel);
      document.removeEventListener("visibilitychange", onCarouselVisibilityChange);
      element.removeEventListener("click", onLandingNavigation, true);
      removeExternalConfirmation();
      element.removeEventListener("click", onEditorClick, true);
    };
  }, [markup, editorMode]);

  useEffect(() => {
    const element = getLandingContainer(root.current);
    if (!element) return;
    element.classList.toggle("visual-editor-mode", editorMode && !editorPreview);
    applyLandingPageContent(element, landingDraft);
  }, [landingDraft, editorMode, editorPreview]);

  function updateText(key: string, value: string) {
    setLandingDraft((current) => ({ ...current, text: { ...current.text, [key]: value } }));
    setEditorDirty(true);
  }

  function updateLink(key: string, value: string) {
    setLandingDraft((current) => ({ ...current, links: { ...current.links, [key]: value } }));
    setEditorDirty(true);
  }

  function updateImage(key: LandingImageKey, value: string) {
    setLandingDraft((current) => ({ ...current, images: { ...current.images, [key]: value } }));
    setSelectedTarget((current) => current?.kind === "image" && current.key === key ? { ...current, value } : current);
    setEditorDirty(true);
  }

  function updateImageAlt(key: LandingImageKey, value: string) {
    setLandingDraft((current) => ({ ...current, imageAlts: { ...current.imageAlts, [key]: value } }));
    setSelectedTarget((current) => current?.kind === "image" && current.key === key ? { ...current, alt: value } : current);
    setEditorDirty(true);
  }

  async function publishChanges() {
    setEditorBusy(true);
    setEditorError("");
    setEditorNotice("");
    try {
      const response = await fetch("/api/admin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "landingPageContent", landingPageContent: landingDraft }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not publish landing-page changes.");
      setEditorDirty(false);
      setEditorNotice("Your website changes are published.");
    } catch (cause) {
      setEditorError(cause instanceof Error ? cause.message : "Could not publish landing-page changes.");
    } finally {
      setEditorBusy(false);
    }
  }

  async function uploadEditorImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || selectedTarget?.kind !== "image") return;
    setEditorBusy(true);
    setEditorError("");
    setEditorNotice("");
    try {
      const form = new FormData();
      form.set("picture", file);
      const response = await fetch("/api/admin/pictures", { method: "POST", body: form });
      const data = await response.json() as { error?: string; picture?: string; pictures?: string[] };
      if (!response.ok || !data.picture || !data.pictures) throw new Error(data.error ?? "Could not upload this image.");
      setGalleryPictures(data.pictures);
      updateImage(selectedTarget.key, data.picture);
      setEditorNotice("Image uploaded. Publish to make it live on the website.");
    } catch (cause) {
      setEditorError(cause instanceof Error ? cause.message : "Could not upload this image.");
    } finally {
      setEditorBusy(false);
    }
  }

  return <>
    {loading && <PublicSkeleton />}
    <div ref={root} style={{ visibility: loading ? "hidden" : "visible" }} />
    {editorMode && editorReady && <>
      <div className="fixed bottom-0 left-0 right-0 z-[10000] p-3 lg:left-64">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-blue-950/95 px-4 py-3 text-white shadow-2xl backdrop-blur">
          <div className="flex min-w-0 items-center gap-3">
            <a href="/admin" className="shrink-0 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/20">Owner dashboard</a>
            <div className="min-w-0">
              <p className="text-sm font-semibold">{editorPreview ? "Previewing unpublished changes" : "Click any outlined text or photo to edit"}</p>
              <p className="text-xs text-blue-100/75">{editorDirty ? "You have unpublished edits." : editorNotice || "Your public website design stays unchanged."}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {editorDirty && <button type="button" onClick={() => window.location.reload()} className="rounded-lg border border-white/30 px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/10">Discard</button>}
            <button type="button" onClick={() => { setSelectedTarget(null); setEditorPreview((current) => !current); }} className="rounded-lg border border-white/30 px-3 py-2 text-sm font-semibold text-white transition hover:bg-white/10">
              {editorPreview ? "Back to editing" : "Preview"}
            </button>
            <button type="button" disabled={editorBusy || !editorDirty} onClick={() => void publishChanges()} className="rounded-lg bg-amber-300 px-4 py-2 text-sm font-bold text-blue-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-50">
              {editorBusy ? "Saving..." : "Publish"}
            </button>
          </div>
        </div>
        {editorError && <p role="alert" className="mx-auto mt-2 max-w-5xl rounded-lg bg-red-50 px-4 py-2 text-sm text-red-800 shadow">{editorError}</p>}
      </div>
      {selectedTarget && !editorPreview && <aside className="fixed bottom-24 right-3 z-[10001] max-h-[min(70vh,680px)] w-[min(390px,calc(100vw-24px))] overflow-y-auto rounded-2xl border border-stone-200 bg-white p-5 text-stone-900 shadow-2xl sm:right-6">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-blue-800">Editing landing page</p><h2 className="mt-1 text-lg font-semibold">{selectedTarget.label}</h2></div>
          <button type="button" onClick={() => setSelectedTarget(null)} aria-label="Close editor panel" className="grid size-8 shrink-0 place-items-center rounded-full bg-stone-100 text-lg text-stone-600 hover:bg-stone-200">×</button>
        </div>
        {selectedTarget.kind === "text" ? <>
          <label className="block text-sm font-medium text-stone-700">Text
            <textarea maxLength={4000} value={landingDraft.text[selectedTarget.key] ?? selectedTarget.value} onChange={(event) => updateText(selectedTarget.key, event.target.value)} className="mt-2 min-h-28 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm leading-6 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15" />
          </label>
          {selectedTarget.href !== undefined && <label className="mt-4 block text-sm font-medium text-stone-700">Link address
            <input maxLength={2048} value={landingDraft.links[selectedTarget.key] ?? selectedTarget.href} onChange={(event) => updateLink(selectedTarget.key, event.target.value)} className="mt-2 min-h-10 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15" placeholder="#section or https://..." />
          </label>}
        </> : <>
          {selectedTarget.value && <img src={selectedTarget.value} alt={landingDraft.imageAlts[selectedTarget.key] ?? selectedTarget.alt} className="mb-3 max-h-44 w-full rounded-lg bg-stone-100 object-contain" />}
          <label className="mb-3 block text-sm font-medium text-stone-700">Image description (alt text)
            <input maxLength={500} value={landingDraft.imageAlts[selectedTarget.key] ?? selectedTarget.alt} onChange={(event) => updateImageAlt(selectedTarget.key, event.target.value)} className="mt-2 min-h-10 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15" />
          </label>
          <label className={`mb-3 inline-flex min-h-10 cursor-pointer items-center justify-center rounded-lg bg-blue-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-900 ${editorBusy ? "pointer-events-none opacity-50" : ""}`}>
            Upload and use photo
            <input className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" disabled={editorBusy} onChange={(event) => void uploadEditorImage(event)} />
          </label>
          <button type="button" onClick={() => {
            const imageElement = Array.from(getLandingContainer(root.current)?.querySelectorAll<HTMLElement>("[data-editor-image]") ?? [])
              .find((element) => element.dataset.editorImage === selectedTarget.key);
            const originalSrc = imageElement instanceof HTMLImageElement
              ? imageElement.dataset.editorDefaultSrc ?? ""
              : selectedTarget.key === "hero.background" ? "/images/resort/house-exterior.jpg" : "";
            const originalAlt = imageElement instanceof HTMLImageElement
              ? imageElement.dataset.editorDefaultAlt ?? ""
              : "";
            setLandingDraft((current) => {
              const images = { ...current.images };
              const imageAlts = { ...current.imageAlts };
              delete images[selectedTarget.key];
              delete imageAlts[selectedTarget.key];
              return { ...current, images, imageAlts };
            });
            setSelectedTarget((current) => current?.kind === "image" ? { ...current, value: originalSrc, alt: originalAlt } : current);
            setEditorDirty(true);
          }} className="ml-2 min-h-10 rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50">Use original</button>
          {galleryPictures.length > 0 && <div className="mt-4"><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Choose an uploaded photo</p><div className="grid grid-cols-3 gap-2">{galleryPictures.map((src) => <button key={src} type="button" onClick={() => updateImage(selectedTarget.key, src)} className="overflow-hidden rounded-lg border border-stone-200 focus:outline-none focus:ring-2 focus:ring-blue-700"><img src={src} alt="Uploaded photo" className="aspect-square w-full object-cover" /></button>)}</div></div>}
        </>}
        {editorNotice && <p role="status" className="mt-4 text-xs text-blue-800">{editorNotice}</p>}
      </aside>}
    </>}
    {editorMode && !editorReady && !loading && editorError && <div role="alert" className="fixed inset-x-4 bottom-4 z-[10000] mx-auto max-w-xl rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-800 shadow-2xl">{editorError} <a href="/admin" className="ml-2 font-semibold underline">Return to owner portal</a></div>}
  </>;
}
