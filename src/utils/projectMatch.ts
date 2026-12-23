/**
 * Pure selectors that pick which real projects to show on a service or city
 * page. No `astro:content` import, so this runs under plain node (and tests).
 */

export type MatchableProject = {
  data: {
    slug: string;
    serviceUrl?: string;
    locationUrl?: string;
    placeVerified?: boolean;
    tags: string[];
  };
};

/**
 * Jobs that lead a service page, closest match first. Without this the order is
 * featured, then alphabetical, which put media walls first on the carpentry
 * page and five chandeliers on the electrical page.
 */
export const serviceProjectLeads: Record<string, string[]> = {
  // Ordinary rooms and one TV before the two-story builds.
  'tv-mounting': ['slat-tv-wall-floating-shelf', 'black-acoustic-slat-tv-wall', 'framed-tv-black-slats-console'],
  painting: ['gray-door-added-molding', 'geometric-accent-wall-stairs', 'limewash-fireplace-wall-mantel-tv'],
  'closet-shelving-organization': ['white-closet-double-rods', 'understair-curved-shelving'],
  'drywall-repair': ['wall-niches-closed-fireplace', 'new-wall-with-door', 'new-walls-beside-kitchen'],
  'door-repair-installation': ['new-wall-with-door', 'gray-door-added-molding'],
  'wallpaper-accent-wall-installation': [
    'floral-wallpaper-long-wall',
    'bedroom-wallpaper-accent-wall',
    'geometric-accent-wall-stairs',
  ],
  'custom-carpentry': [
    'library-ladder-bookcase',
    'navy-office-builtins',
    'boutique-display-shelving',
    'curved-stair-paneling',
    'window-seat-built-in-hutch',
    'marble-wood-slat-feature-wall',
    'bedroom-picture-frame-wainscoting',
  ],
  // This page is for standard heights, so the one single-story job leads.
  'curtain-installation': [
    'teal-curtains-dining-chandelier',
    'gray-curtains-crystal-chandelier-great-room',
    'bowed-window-curtain-panels',
  ],
  'electrical-services': ['kitchen-island-pendant-lights', 'black-orb-chandelier', 'linear-glass-chandelier'],
  'general-handyman-services': ['garage-overhead-storage', 'kitchen-island-pendant-lights'],
};

/**
 * The job whose before-and-after (or during-and-after) photos a service page
 * shows. Named by hand: both photos must be of that service's own work. Taking
 * the first job that had a pair put wall framing on the flooring page.
 */
export const servicePairs: Record<string, string> = {
  'drywall-repair': 'garage-drywall-and-paint',
  'closet-shelving-organization': 'walk-in-closet-drawer-island',
  'custom-carpentry': 'library-ladder-bookcase',
  'door-repair-installation': 'navy-office-builtins',
  'tv-mounting': 'tv-niche-wall-linear-fireplace',
};

/** Project tags that count as work for a service, beyond the project's own `serviceUrl`. */
export const serviceProjectTags: Record<string, string[]> = {
  'tv-mounting': ['tv-mounting', 'media-wall'],
  'door-repair-installation': ['door-repair'],
  'tile-installation': ['tile', 'backsplash'],
  'picture-hanging-floating-shelves': ['floating-shelves'],
  'closet-shelving-organization': ['custom-storage', 'shelving'],
  'cabinet-installation': ['cabinet-repair', 'kitchen-island'],
  painting: ['room-painting', 'accent-wall'],
  'drywall-repair': ['drywall'],
  'general-handyman-services': ['everyday-job'],
  'flooring-and-decor': ['picture-frame-molding', 'baseboards'],
  'furniture-assembly': ['furniture-assembly'],
  'limewash-walls': ['limewash'],
  'wallpaper-accent-wall-installation': ['wallpaper', 'accent-wall'],
};

/**
 * The page's named leads come first, then projects whose `serviceUrl` is the
 * page, then projects with a mapped tag. Among tag matches the page's first-listed tag leads (the list
 * order in `serviceProjectTags` is closest match first); input order breaks ties.
 */
export function matchProjectsForService<T extends MatchableProject>(
  serviceSlug: string,
  projects: readonly T[],
  limit = 3,
): T[] {
  const url = `/services/${serviceSlug}/`;
  const tags = serviceProjectTags[serviceSlug] ?? [];
  const leads = (serviceProjectLeads[serviceSlug] ?? [])
    .map((slug) => projects.find((p) => p.data.slug === slug))
    .filter((p): p is T => p !== undefined);
  const tagRank = (p: T): number => {
    const ranks = p.data.tags.map((t) => tags.indexOf(t)).filter((i) => i >= 0);
    return ranks.length > 0 ? Math.min(...ranks) : -1;
  };
  const byUrl = projects.filter((p) => p.data.serviceUrl === url);
  const byTag = projects
    .filter((p) => p.data.serviceUrl !== url && tagRank(p) >= 0)
    .map((p, index) => ({ p, index, rank: tagRank(p) }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map((x) => x.p);
  return [...new Set([...leads, ...byUrl, ...byTag])].slice(0, limit);
}

/**
 * Jobs in this area. A city page (`/service-areas/katy/`) also shows the jobs in
 * its neighborhoods (`/service-areas/katy/cinco-ranch-handyman/`). Jobs whose
 * place is proven come first.
 */
export function matchProjectsForArea<T extends MatchableProject>(
  areaPath: string,
  projects: readonly T[],
  limit = 3,
): T[] {
  const here = projects.filter((p) => p.data.locationUrl?.startsWith(areaPath));
  return [
    ...here.filter((p) => p.data.placeVerified),
    ...here.filter((p) => !p.data.placeVerified),
  ].slice(0, limit);
}
