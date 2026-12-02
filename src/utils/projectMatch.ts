/**
 * Pure selectors that pick which real projects to show on a service or city
 * page. No `astro:content` import, so this runs under plain node (and tests).
 */

export type MatchableProject = {
  data: {
    slug: string;
    serviceUrl?: string;
    locationUrl?: string;
    tags: string[];
  };
};

/** Project tags that count as work for a service, beyond the project's own `serviceUrl`. */
export const serviceProjectTags: Record<string, string[]> = {
  'tv-mounting': ['tv-mounting', 'media-wall'],
  'door-repair-installation': ['door-repair'],
  'tile-installation': ['tile', 'backsplash'],
  'picture-hanging-floating-shelves': ['floating-shelves'],
  'closet-shelving-organization': ['custom-storage', 'shelving'],
  'cabinet-installation': ['cabinet-repair', 'cabinet-painting', 'kitchen-island'],
  painting: ['accent-wall', 'cabinet-painting'],
};

/** Projects whose `serviceUrl` is the page come first, then projects with a mapped tag. */
export function matchProjectsForService<T extends MatchableProject>(
  serviceSlug: string,
  projects: readonly T[],
  limit = 3,
): T[] {
  const url = `/services/${serviceSlug}/`;
  const tags = serviceProjectTags[serviceSlug] ?? [];
  const byUrl = projects.filter((p) => p.data.serviceUrl === url);
  const byTag = projects.filter(
    (p) => p.data.serviceUrl !== url && p.data.tags.some((t) => tags.includes(t)),
  );
  return [...byUrl, ...byTag].slice(0, limit);
}

/** Projects whose verified `locationUrl` is exactly the area page path. */
export function matchProjectsForArea<T extends MatchableProject>(
  areaPath: string,
  projects: readonly T[],
  limit = 3,
): T[] {
  return projects.filter((p) => p.data.locationUrl === areaPath).slice(0, limit);
}
