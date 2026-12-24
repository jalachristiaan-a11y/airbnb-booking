export type SiteContent = { price: string; description: string; pictures: string[] };

export type LandingImageKey =
  | "logo"
  | "hero"
  | "about"
  | "family-bedroom"
  | "kitchenette"
  | "dining-area"
  | "tours-preview"
  | "rates"
  | "gallery-1"
  | "gallery-2"
  | "gallery-3"
  | "gallery-4"
  | "gallery-5"
  | "gallery-6"
  | "gallery-7"
  | "gallery-8"
  | "gallery-9";

export type LandingImageSlot = { key: LandingImageKey; label: string; section: string };

export const LANDING_IMAGE_SLOTS: LandingImageSlot[] = [
  { key: "logo", label: "Site logo", section: "Branding" },
  { key: "hero", label: "Hero background", section: "First impression" },
  { key: "about", label: "About the resort", section: "About" },
  { key: "family-bedroom", label: "Family bedroom", section: "Accommodations" },
  { key: "kitchenette", label: "Kitchenette", section: "Accommodations" },
  { key: "dining-area", label: "Dining area", section: "Accommodations" },
  { key: "tours-preview", label: "Bohol tours preview", section: "Explore Bohol" },
  { key: "rates", label: "Rates feature", section: "Rates" },
  { key: "gallery-1", label: "Gallery photo 1", section: "Gallery" },
  { key: "gallery-2", label: "Gallery photo 2", section: "Gallery" },
  { key: "gallery-3", label: "Gallery photo 3", section: "Gallery" },
  { key: "gallery-4", label: "Gallery photo 4", section: "Gallery" },
  { key: "gallery-5", label: "Gallery photo 5", section: "Gallery" },
  { key: "gallery-6", label: "Gallery photo 6", section: "Gallery" },
  { key: "gallery-7", label: "Gallery photo 7", section: "Gallery" },
  { key: "gallery-8", label: "Gallery photo 8", section: "Gallery" },
  { key: "gallery-9", label: "Gallery photo 9", section: "Gallery" },
];

export type LandingImages = Record<LandingImageKey, string>;

export const DEFAULT_LANDING_IMAGES: LandingImages = {
  logo: "/images/royal-palms-inn-logo.jpg",
  hero: "/images/resort/house-exterior.jpg",
  about: "/images/resort/house-entry.jpg",
  "family-bedroom": "/images/resort/bunk-bedroom.jpg",
  kitchenette: "/images/resort/kitchenette.jpg",
  "dining-area": "/images/resort/dining-room.jpg",
  "tours-preview": "https://upload.wikimedia.org/wikipedia/commons/f/f6/Chocolate_Hills_of_Bohol.jpg",
  rates: "/images/resort/bunk-bedroom.jpg",
  "gallery-1": "/images/resort/house-exterior.jpg",
  "gallery-2": "/images/resort/poolside-pavilion.png",
  "gallery-3": "/images/resort/house-entry.jpg",
  "gallery-4": "/images/resort/poolside-garden.png",
  "gallery-5": "/images/resort/kitchenette.jpg",
  "gallery-6": "/images/resort/bunk-bedroom.jpg",
  "gallery-7": "/images/resort/dining-area.jpg",
  "gallery-8": "/images/resort/poolside-pool.png",
  "gallery-9": "/images/resort/dining-room.jpg",
};

export type SitePost = {
  id: string;
  title: string;
  excerpt: string;
  body: string;
  image: string;
  published: boolean;
  updatedAt: string;
};

export type SiteSettings = {
  messengerUrl: string;
  facebookUrl: string;
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  messengerUrl: "https://m.me/cskilen1998",
  facebookUrl: "https://www.facebook.com/cskilen1998",
};
