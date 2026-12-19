export interface SocialLink {
  label: string;
  href: string;
}

export interface PosterItem {
  id: string;
  title: string;
  year: string;
  src: string;
  alt: string;
  row: "start" | "center" | "end";
  grouped?: boolean;
}

export interface FrameItem {
  id: string;
  title: string;
  videoFile: string;
  posterSrc: string;
  darkBg?: boolean;
  brand:
    | { type: "logo"; src: string; alt: string; variant: "tipu" | "gen7"; width: number; height: number }
    | { type: "text"; lines: [string, string] };
}

export interface SnippetItem {
  id: string;
  title: string;
  videoFile: string;
  posterSrc: string;
}

export const SITE_CONFIG = {
  title: "HK — Creative Filmmaker, Graphic Designer & Content Creator",
  description:
    "HK transforms ideas into meaningful visual experiences through design, motion, and storytelling.",
  contactEmail: "hello@example.com",
  heroTagline: "Creating beyond what meets the eye",
  statement:
    "I transform ideas into meaningful visual experiences through design, motion, and storytelling — creating work that communicates with purpose and connects with people.",
  contactQuote: '"Not Everything I Create Goes Into a Portfolio."',
} as const;

export const HERO_ROLES = [
  "Creative Filmmaker",
  "Graphic Designer",
  "Content Creator",
] as const;

/** HK's channels. Share-tracking parameters are left off the links. */
export const SOCIAL_LINKS = {
  instagram: { label: "Instagram", href: "https://www.instagram.com/mad_on_youtube" },
  linkedin: { label: "Linkedin", href: "https://www.linkedin.com/in/harikaransankaravel/" },
  youtube: { label: "YouTube", href: "https://www.youtube.com/@madonyoutube" },
} as const satisfies Record<string, SocialLink>;

export const HERO_SOCIALS: SocialLink[] = [
  SOCIAL_LINKS.instagram,
  SOCIAL_LINKS.youtube,
  SOCIAL_LINKS.linkedin,
];

export const CONTACT_SOCIALS: SocialLink[] = [SOCIAL_LINKS.instagram, SOCIAL_LINKS.linkedin];

export interface ServiceSatellite {
  /** Yellow tag on the floating card. */
  label: string;
  src: string;
  alt: string;
  /** Frame aspect ratio (width / height). */
  ratio: number;
  /** Logos sit inside the frame instead of filling it. */
  fit?: "cover" | "contain";
}

export interface ServiceItem {
  id: string;
  title: string;
  /** Short name used in the tab bar. */
  tab: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  /** Four pieces of HK's own work floating around the card, one per capability. */
  satellites: [ServiceSatellite, ServiceSatellite, ServiceSatellite, ServiceSatellite];
  /** Stock photo credit (Unsplash License — attribution optional, kept for reference). */
  credit?: { name: string; url: string };
}

const IMG = "/assets/images";
const VID = "/assets/video-posters";

export const SERVICES: ServiceItem[] = [
  {
    id: "ads",
    title: "Creative Design for Ads",
    tab: "Ad Design",
    description:
      "Scroll-stopping ad creatives built around one clear idea — designed to sell the product and look good doing it.",
    imageSrc: "/assets/images/services/ads-design-desk.webp",
    imageAlt: "Colour swatches, pens and sketches on a designer’s desk",
    satellites: [
      { label: "Social Ads", src: `${IMG}/poster-cosmic.webp`, alt: "Cosmic social ad", ratio: 0.8 },
      { label: "Print", src: `${IMG}/poster-pearls-academy.webp`, alt: "Pearls Academy print poster", ratio: 0.8 },
      { label: "Key Visuals", src: `${IMG}/poster-hk-freelance-1.webp`, alt: "ADNOC Oasis campaign key visual", ratio: 0.8 },
      { label: "Product Posters", src: `${IMG}/poster-suzhi.webp`, alt: "Suzhi product poster", ratio: 0.8 },
    ],
    credit: { name: "Andy Brown", url: "https://unsplash.com/photos/8dgFq8Vbelo" },
  },
  {
    id: "video",
    title: "Video Production & Editing",
    tab: "Video",
    description:
      "From planning the shoot to the final cut — pacing, colour and sound shaped so every second earns its place.",
    imageSrc: "/assets/images/services/video-production.webp",
    imageAlt: "Cinema camera rig on a film set",
    satellites: [
      { label: "Shoot", src: `${VID}/wobble-final.webp`, alt: "Still from the Wobble film", ratio: 0.75 },
      { label: "Edit", src: `${VID}/tommy-taylor-re-edit.webp`, alt: "Still from the Tommy Taylor re-edit", ratio: 4 / 3 },
      { label: "Colour & Sound", src: `${VID}/tectra-x-onam.webp`, alt: "Still from Tectra x Onam", ratio: 0.75 },
      { label: "Ad Films", src: `${VID}/snap-contact.webp`, alt: "Still from the Snap Contact ad", ratio: 0.75 },
    ],
    credit: { name: "Cemrecan Yurtman", url: "https://unsplash.com/photos/DBP9Lj_CBFM" },
  },
  {
    id: "script",
    title: "Script & Ad Film Writing",
    tab: "Scripts",
    description:
      "Stories written for the screen — ad films and reels with a hook in the first second and a reason to stay till the end.",
    imageSrc: "/assets/images/services/script-clapperboard.webp",
    imageAlt: "Close-up of a film clapperboard",
    satellites: [
      { label: "Concepts", src: `${IMG}/poster-gen7.webp`, alt: "GEN7 campaign concept", ratio: 0.8 },
      { label: "Scripts", src: `${VID}/snap-contact.webp`, alt: "Still from the Snap Contact reel", ratio: 0.75 },
      { label: "Storyboards", src: `${VID}/tipu-sultan-grid-trend.webp`, alt: "Grid layout from the Tipu Sultan reel", ratio: 4 / 3 },
      { label: "Hooks", src: `${VID}/launch-promo-vertical.webp`, alt: "Opening title of a launch promo", ratio: 0.75 },
    ],
    credit: { name: "Amjith S", url: "https://unsplash.com/photos/xZv946pldqc" },
  },
  {
    id: "motion",
    title: "Motion Graphics",
    tab: "Motion",
    description:
      "Type, logos and ideas brought to life with motion that feels intentional, rhythmic and on-brand.",
    imageSrc: "/assets/images/services/motion-graphics.webp",
    imageAlt: "Iridescent 3D render of glass blocks",
    satellites: [
      { label: "Kinetic Type", src: `${VID}/gen7-launch-promo.webp`, alt: "Kinetic type frame from the GEN7 launch promo", ratio: 0.75 },
      { label: "Logo Animation", src: `${IMG}/logo-gen7.webp`, alt: "GEN7 logo", ratio: 1, fit: "contain" },
      { label: "Explainers", src: `${VID}/tectra-ad-reel.webp`, alt: "Animated frame from the Tectra ad reel", ratio: 0.75 },
      { label: "Motion Ads", src: `${VID}/tectra-x-onam.webp`, alt: "Frame from Tectra x Onam", ratio: 0.75 },
    ],
    credit: { name: "and machines", url: "https://unsplash.com/photos/2yClsTFXIcE" },
  },
  {
    id: "brand",
    title: "Brand Identity",
    tab: "Branding",
    description:
      "Identities with a point of view — logos, colour and type that stay recognisable across every touchpoint.",
    imageSrc: "/assets/images/services/brand-identity.webp",
    imageAlt: "Stationery flat lay with a gold pen",
    satellites: [
      { label: "Logo", src: `${IMG}/logo-tipu.webp`, alt: "Tipu Sultan logo", ratio: 1, fit: "contain" },
      { label: "Visual System", src: `${IMG}/poster-gen7.webp`, alt: "GEN7 brand poster", ratio: 0.8 },
      { label: "Guidelines", src: `${IMG}/poster-adnoc-oasis.webp`, alt: "ADNOC Oasis logo lockup", ratio: 1, fit: "contain" },
      { label: "Brand Campaigns", src: `${IMG}/poster-hk-freelance-1.webp`, alt: "ADNOC Oasis campaign poster", ratio: 0.8 },
    ],
    credit: { name: "Volodymyr Hryshchenko", url: "https://unsplash.com/photos/U00ZXRlR3YE" },
  },
  {
    id: "content",
    title: "Content Creation",
    tab: "Content",
    description:
      "Consistent, native content for Instagram and YouTube — made for the feed, built to grow an audience.",
    imageSrc: "/assets/images/services/content-creation.webp",
    imageAlt: "Smartphone on a tripod recording a creator",
    satellites: [
      { label: "Reels", src: `${VID}/snap-contact.webp`, alt: "Snap Contact reel", ratio: 0.75 },
      { label: "Shorts", src: `${VID}/launch-promo-vertical.webp`, alt: "Vertical launch promo", ratio: 0.75 },
      { label: "Carousels", src: `${IMG}/poster-cosmic.webp`, alt: "Cosmic carousel post", ratio: 0.8 },
      { label: "Creator Content", src: `${VID}/wobble-final.webp`, alt: "Wobble street film", ratio: 0.75 },
    ],
    credit: { name: "Detail .co", url: "https://unsplash.com/photos/RtHTiKnZ_tk" },
  },
];

export const POSTERS: PosterItem[] = [
  {
    id: "adnoc-oasis",
    title: "ADNOC OASIS",
    year: "2026",
    src: "/assets/images/poster-hk-freelance-1.webp",
    alt: "ADNOC Oasis poster — iced coffee campaign",
    row: "start",
  },
  {
    id: "suzhi",
    title: "SUZHI",
    year: "2026",
    src: "/assets/images/poster-suzhi.webp",
    alt: "Suzhi poster",
    row: "end",
    grouped: true,
  },
  {
    id: "pearls-academy",
    title: "PEARLS ACADEMY",
    year: "2026",
    src: "/assets/images/poster-pearls-academy.webp",
    alt: "Pearls Academy poster",
    row: "center",
    grouped: true,
  },
  {
    id: "gen7",
    title: "GEN7",
    year: "2026",
    src: "/assets/images/poster-gen7.webp",
    alt: "GEN7 poster",
    row: "start",
    grouped: true,
  },
  {
    id: "cosmic",
    title: "COSMIC",
    year: "2026",
    src: "/assets/images/poster-cosmic.webp",
    alt: "Cosmic poster",
    row: "end",
  },
];

export const FRAMES_IN_MOTION: FrameItem[] = [
  {
    id: "gen7-launch",
    title: "GEN7",
    videoFile: "gen7-launch-promo.mp4",
    posterSrc: "/assets/video-posters/gen7-launch-promo.webp",
    darkBg: true,
    brand: {
      type: "logo",
      src: "/assets/images/logo-gen7.webp",
      alt: "GEN7 logo",
      variant: "gen7",
      width: 126,
      height: 158,
    },
  },
  {
    id: "tipu-sultan",
    title: "Tipu Sultan",
    videoFile: "tipu-sultan-grid-trend.mp4",
    posterSrc: "/assets/video-posters/tipu-sultan-grid-trend.webp",
    brand: {
      type: "logo",
      src: "/assets/images/logo-tipu.webp",
      alt: "Tipu Sultan logo",
      variant: "tipu",
      width: 135,
      height: 101,
    },
  },
  {
    id: "tommy-taylor",
    title: "Tommy Taylor",
    videoFile: "tommy-taylor-re-edit.mp4",
    posterSrc: "/assets/video-posters/tommy-taylor-re-edit.webp",
    darkBg: true,
    brand: {
      type: "text",
      lines: ["TOMMY", "TAYLOR"],
    },
  },
];

export const VISUAL_SNIPPETS: SnippetItem[] = [
  {
    id: "snap-contact",
    title: "Snap Contact",
    videoFile: "snap-contact.mp4",
    posterSrc: "/assets/video-posters/snap-contact.webp",
  },
  {
    id: "launch-promo-vertical",
    title: "Launch Promo Vertical",
    videoFile: "launch-promo-vertical.mp4",
    posterSrc: "/assets/video-posters/launch-promo-vertical.webp",
  },
  {
    id: "tectra-x-onam",
    title: "Tectra x Onam",
    videoFile: "tectra-x-onam.mp4",
    posterSrc: "/assets/video-posters/tectra-x-onam.webp",
  },
  {
    id: "wobble-final",
    title: "Wobble Final",
    videoFile: "wobble-final.mp4",
    posterSrc: "/assets/video-posters/wobble-final.webp",
  },
  {
    id: "tectra-ad-reel",
    title: "Tectra Ad Reel",
    videoFile: "tectra-ad-reel.mp4",
    posterSrc: "/assets/video-posters/tectra-ad-reel.webp",
  },
];

export const INITIAL_SNIPPET_INDEX = 2; // Tectra x Onam starts in the center slot

export const CONTACT_REEL = {
  title: "MOY Intro Reel",
  videoFile: "moy-intro.mp4",
  posterSrc: "/assets/video-posters/moy-intro.webp",
} as const;
