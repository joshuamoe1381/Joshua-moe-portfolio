/**
 * CENTRAL PROJECT DATA
 *
 * Add new work here. Cards on Home and /work are generated from this array.
 *
 * Media convention:
 *   /public/projects/<slug>/thumb.webp  <- thumbnail still (WebP, 1024 px wide)
 *   /public/projects/<slug>/logo.svg    <- WHITE client logo
 *   videoUrl                            <- hosted video link (opens in a new tab)
 *
 * Clicking a tile opens `videoUrl` in a new tab when present.
 * Missing thumbnails fall back to a dark placeholder; the white logo still overlays.
 */

export const projectCategories = [
  "Creative Direction",
  "Campaign",
  "Video",
  "Brand",
  "Digital",
  "Social",
  "Photography",
] as const;

export type ProjectCategory = (typeof projectCategories)[number];

export type Project = {
  slug: string;
  title: string;
  client: string;
  year: string;
  categories: ProjectCategory[];
  services: string[];
  description: string;
  overview: string;
  role: string;
  challenge: string;
  approach: string;
  result: string;
  thumbnail: string;
  logo: string;
  heroImage: string;
  heroVideo?: string;
  gallery: string[];
  videoUrl?: string;
  externalUrl?: string;
  featured: boolean;
};

const pendingCopy = "TODO: Replace with Joshua's actual project information.";

function entry({
  slug,
  client,
  title,
  categories = ["Video", "Creative Direction"],
  featured = true,
  videoUrl,
}: {
  slug: string;
  client: string;
  title?: string;
  categories?: ProjectCategory[];
  featured?: boolean;
  videoUrl?: string;
}): Project {
  const media = `/projects/${slug}`;
  return {
    slug,
    title: title ?? client,
    client,
    year: "",
    categories,
    services: ["Creative Direction", "Video"],
    description: pendingCopy,
    overview: pendingCopy,
    role: pendingCopy,
    challenge: pendingCopy,
    approach: pendingCopy,
    result: pendingCopy,
    thumbnail: `${media}/thumb.webp`,
    logo: `${media}/logo.svg`,
    heroImage: `${media}/thumb.webp`,
    gallery: [],
    videoUrl,
    featured,
  };
}

export const projects: Project[] = [
  entry({
    slug: "ab-dynamics-nissan",
    client: "AB Dynamics + Nissan",
  }),
  entry({
    slug: "toyota",
    client: "Toyota + Tripadvisor",
    title: "Toyota + Tripadvisor",
  }),
  entry({
    slug: "barstool",
    client: "Barstool",
    categories: ["Social", "Campaign", "Video"],
  }),
  entry({
    slug: "the-chainsmokers",
    client: "The Chainsmokers",
    categories: ["Video", "Campaign"],
  }),
  entry({
    slug: "loud-luxury",
    client: "Loud Luxury",
    categories: ["Video", "Campaign"],
  }),
  entry({
    slug: "fcfl",
    client: "Fan Controlled Football League",
    title: "FCFL",
    categories: ["Video", "Campaign", "Social"],
  }),
  entry({
    slug: "bob-menery",
    client: "Bob Menery",
    categories: ["Video", "Social"],
  }),
  entry({
    slug: "charlie-onnafriday",
    client: "Charlie ONNAFRIDAY",
    categories: ["Video", "Social"],
  }),
  entry({
    slug: "the-grass-league",
    client: "The Grass League",
    categories: ["Video", "Campaign"],
  }),
  entry({
    slug: "samsung",
    client: "Samsung",
  }),
  entry({
    slug: "twinsick",
    client: "Twinsick",
    categories: ["Video", "Campaign"],
  }),
  entry({
    slug: "discolines",
    client: "Discolines",
    categories: ["Video", "Campaign"],
  }),
  entry({
    slug: "saltmine-studios",
    client: "Saltmine Studios",
    categories: ["Video", "Brand"],
  }),
  entry({
    slug: "arizona-biltmore",
    client: "Arizona Biltmore",
    categories: ["Video", "Brand", "Photography"],
  }),
];

export function getFeaturedProjects(): Project[] {
  return projects.filter((project) => project.featured);
}

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}

export function getNextProject(slug: string): Project | undefined {
  const index = projects.findIndex((project) => project.slug === slug);
  if (index === -1) return undefined;
  return projects[(index + 1) % projects.length];
}

export function getProjectHref(project: Project): string | undefined {
  return project.videoUrl || project.externalUrl;
}
