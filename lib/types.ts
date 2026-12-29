export type SiteContent = { price: string; description: string; pictures: string[] };

export const LANDING_IMAGE_SLOTS = [
  { key: "brand.logo", label: "Site logo", section: "Branding" },
  { key: "hero.background", label: "Hero background", section: "First impression" },
  { key: "about.photo", label: "About the resort", section: "About" },
  { key: "stay.family-bedroom", label: "Family bedroom", section: "Accommodations" },
  { key: "stay.kitchenette", label: "Kitchenette", section: "Accommodations" },
  { key: "stay.dining-area", label: "Dining area", section: "Accommodations" },
  { key: "rates.photo", label: "Rates photo", section: "Rates" },
  ...Array.from({ length: 9 }, (_, index) => ({
    key: `explore.destination.${index}` as const,
    label: `Tour slide ${index + 1}`,
    section: "Bohol destinations",
  })),
  ...Array.from({ length: 9 }, (_, index) => ({
    key: `gallery.${index}` as const,
    label: `Gallery photo ${index + 1}`,
    section: "Gallery",
  })),
] as const;

export type LandingImageKey = (typeof LANDING_IMAGE_SLOTS)[number]["key"];

export type LandingPageContent = {
  text: Record<string, string>;
  links: Record<string, string>;
  images: Partial<Record<LandingImageKey, string>>;
  imageAlts: Partial<Record<LandingImageKey, string>>;
};

export const EMPTY_LANDING_PAGE_CONTENT: LandingPageContent = {
  text: {},
  links: {},
  images: {},
  imageAlts: {},
};

export type LandingEditTarget =
  | { kind: "text"; key: string; label: string; value: string; href?: string }
  | { kind: "image"; key: LandingImageKey; label: string; value: string; alt: string };
