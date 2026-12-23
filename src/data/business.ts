import { defaultOgImage, hasImage, imagePlaceholder } from './images';
import { withJobberFormId } from '../utils/utm';

export const site = {
  name: 'Elevate Your Space Handyman',
  shortName: 'EYS',
  url: 'https://www.eyshandyman.com',
  phone: '(346) 820-1629',
  phoneTel: '3468201629',
  email: 'contact@eyshandyman.com',
  defaultOgImage,
};

/**
 * Google Business Profile aggregate stats — the SINGLE SOURCE for every review
 * claim on the site. Do not hardcode a count, a rating, or a "N+" string in any
 * other file: import `googleReviews` and call `googleReviewCountDisplay()` or
 * read `rating` instead. Three different figures (158, 160+, 150+) were live
 * simultaneously before this was consolidated.
 *
 * Paste your GBP URL into profileUrl (e.g. https://g.page/...) — sameAs syncs automatically.
 */
export const googleReviews = {
  // Read from the live Google profile on 2026-12-02: 4.9 from 174 reviews. The site shows what Google shows; update both when the profile changes.
  count: 174,
  rating: 4.9,
  profileUrl: 'https://maps.app.goo.gl/GizAsdkXmcphcMAj6' as string,
};

/**
 * Public review-count claim, rounded DOWN to the nearest ten so the displayed
 * figure is never higher than the verified count: 162 -> "160+", 171 -> "170+".
 * Derived on purpose — a hand-typed string went stale every time the count
 * crossed a ten.
 */
export function googleReviewCountDisplay(count: number = googleReviews.count): string {
  return `${Math.floor(count / 10) * 10}+`;
}

/**
 * Public profiles for entity SEO (JSON-LD sameAs) and footer links.
 * Keep NAP consistent with Google / Yelp listings.
 */
export const socialProfiles = {
  facebook: 'https://www.facebook.com/profile.php?id=61558074716141',
  // Instagram answers 200 for a handle that no longer exists, so a link checker
  // cannot catch a rename: open it. eys_handyman was dead when read 2026-12-22.
  instagram: 'https://www.instagram.com/eyshandyman/',
  yelp: 'https://www.yelp.com/biz/elevate-your-space-handyman-katy',
  // The Nextdoor page the business login manages: right phone, address hidden.
  // Two older duplicate pages exist (aimenAlt/eys#42); do not link to them.
  nextdoor: 'https://nextdoor.com/pages/elevate-your-space-handyman/',
  tiktok: 'https://www.tiktok.com/@eys.handyman',
} as const;

/**
 * Jobber hosted Client Hub links — paste from Jobber Client Hub when ready.
 *
 * All of these are HOSTED links, never embeds. Jobber does not honour a custom
 * confirmation page inside an embedded form, so an embedded submission never
 * reaches `/request-confirmed/...` and never fires a conversion event. Keep the
 * quote/estimate form as a hosted link (see JobberRequestCard.astro).
 *
 * onlineBookingUrl: hosted Client Hub link for TV mounting (use link not embed — card fields require hosted form)
 * handymanToDoListFormUrl: hosted Client Hub link for Handyman To-Do List Visit
 * projectEstimateFormUrl: hosted Client Hub link for Project Estimate Request
 * kitchenRemodelFormUrl: hosted Client Hub link for Kitchen Remodel Estimate Request
 * bathroomRemodelFormUrl: hosted Client Hub link for Bathroom Remodel Estimate Request
 * smallRepairVisitUrl: optional iframe/embed URL for Handyman To-Do List Visit page
 */
/**
 * Jobber Client Hub account id — the single hub every public request form on
 * this site lives under. Exposed so a form id can be turned into a hosted URL
 * without retyping the hub (see `jobberRequestFormUrl`).
 */
export const JOBBER_HUB_ID = 'd0bd2223-f10c-4cda-a73e-02a65e730a50';

/** Hosted Client Hub URL for a public request form id. Never stamped — callers add `withJobberFormId`. */
export function jobberRequestFormUrl(requestFormId: string): string {
  return `https://clienthub.getjobber.com/hubs/${JOBBER_HUB_ID}/public/requests/${requestFormId}/new`;
}

export const jobber = {
  handymanToDoListFormUrl:
    'https://clienthub.getjobber.com/hubs/d0bd2223-f10c-4cda-a73e-02a65e730a50/public/requests/4983259/new' as string,
  projectEstimateFormUrl:
    'https://clienthub.getjobber.com/hubs/d0bd2223-f10c-4cda-a73e-02a65e730a50/public/requests/4985623/new' as string,
  /**
   * Project-estimate form used ONLY by the `/start/` print-QR landing page, so
   * flyer and magazine-ad leads arrive on their own Jobber form and their own
   * confirmation page instead of being mixed in with sitewide estimate requests.
   * Every other page keeps `projectEstimateFormUrl` above.
   */
  startProjectEstimateFormUrl:
    'https://clienthub.getjobber.com/hubs/d0bd2223-f10c-4cda-a73e-02a65e730a50/public/requests/5201775/new' as string,
  kitchenRemodelFormUrl:
    'https://clienthub.getjobber.com/hubs/d0bd2223-f10c-4cda-a73e-02a65e730a50/public/requests/5130707/new' as string,
  bathroomRemodelFormUrl:
    'https://clienthub.getjobber.com/hubs/d0bd2223-f10c-4cda-a73e-02a65e730a50/public/requests/5130734/new' as string,
  onlineBookingUrl:
    'https://clienthub.getjobber.com/hubs/d0bd2223-f10c-4cda-a73e-02a65e730a50/public/requests/4977896/new' as string,
  smallRepairVisitUrl: '' as string,
};

function buildSameAs(): string[] {
  const links: string[] = [
    socialProfiles.facebook,
    socialProfiles.instagram,
    socialProfiles.yelp,
    socialProfiles.nextdoor,
    socialProfiles.tiktok,
  ];
  const gbp = googleReviews.profileUrl?.trim();
  if (gbp) links.unshift(gbp);
  return links;
}

/**
 * Service-area business: street address is NOT published on the website or in schema
 * (matches GBP service-area profile with hidden street address). Keep private fields
 * for internal ops only — never render when publishAddress is false.
 */
export const business = {
  ...site,
  /** When false, do not show street address, maps pin, or schema PostalAddress/geo. */
  publishAddress: false as boolean,
  address: {
    street: '1308 Ventura Crk Dr',
    city: 'Katy',
    state: 'TX',
    zip: '77493',
    country: 'US',
    formatted: '1308 Ventura Crk Dr, Katy, TX 77493, United States',
    /** Public-facing locality line (no street). Derived from `localityShort()`. */
    get publicLocality(): string {
      return `${localityShort('&')}, TX`;
    },
  },
  /**
   * Order matters: it drives JSON-LD `areaServed` and every "we serve" sentence.
   * Katy first (home base), Fulshear second (Katy's default partner in copy).
   */
  areaServed: ['Katy', 'Fulshear', 'Cypress', 'Richmond', 'West Houston', 'Brookshire'],
  geo: {
    latitude: 29.7858,
    longitude: -95.8245,
  },
  googleReviews,
  jobber,
  get sameAs() {
    return buildSameAs();
  },
};

export function absoluteUrl(path: string): string {
  const origin = String(import.meta.env.SITE || site.url).replace(/\/$/, '');
  const base = import.meta.env.BASE_URL || '/';
  const clean = path.replace(/^\//, '');
  return `${origin}${base}${clean}`;
}

/**
 * `areaServed` as prose, so copy interpolates the list instead of retyping it.
 * City tier only — communities inside a city (Cinco Ranch, Elyson, Sunterra)
 * live in the content collections, not here.
 */
export function areaServedDisplay(conjunction: 'and' | '&' = 'and'): string {
  const cities = business.areaServed;
  const last = cities[cities.length - 1];
  return `${cities.slice(0, -1).join(', ')}, ${conjunction} ${last}`;
}

/**
 * SHORT locality line — the two lead cities of `areaServed`: "Katy & Fulshear"
 * (or "Katy and Fulshear" in prose). Use this wherever copy names the home turf
 * in two places, instead of retyping the pair.
 */
export function localityShort(conjunction: 'and' | '&' = '&'): string {
  const [first, second] = business.areaServed;
  return `${first} ${conjunction} ${second}`;
}

/**
 * MID locality line — the SHORT pair plus Cinco Ranch: "Katy, Fulshear & Cinco
 * Ranch". Cinco Ranch is a community inside Katy (community tier), which is why
 * it is appended here and never added to `areaServed`.
 */
export function localityMid(conjunction: 'and' | '&' = '&'): string {
  const [first, second] = business.areaServed;
  return `${first}, ${second} ${conjunction} Cinco Ranch`;
}

export function googleReviewProfileUrl(): string | undefined {
  const url = business.googleReviews.profileUrl?.trim();
  return url || undefined;
}

export function jobberOnlineBookingUrl(): string | undefined {
  const url = business.jobber.onlineBookingUrl?.trim();
  return url ? withJobberFormId(url, 'tv-mounting-booking') : undefined;
}

export function jobberHandymanToDoListFormUrl(): string | undefined {
  const url = business.jobber.handymanToDoListFormUrl?.trim();
  return url ? withJobberFormId(url, 'todo-list') : undefined;
}

export function jobberProjectEstimateFormUrl(): string | undefined {
  const url = business.jobber.projectEstimateFormUrl?.trim();
  return url ? withJobberFormId(url, 'project-estimate') : undefined;
}

/** `/start/` only — see `jobber.startProjectEstimateFormUrl`. */
export function jobberStartProjectEstimateFormUrl(): string | undefined {
  const url = business.jobber.startProjectEstimateFormUrl?.trim();
  return url ? withJobberFormId(url, 'project-estimate-start') : undefined;
}

export function jobberKitchenRemodelFormUrl(): string | undefined {
  const url = business.jobber.kitchenRemodelFormUrl?.trim();
  return url ? withJobberFormId(url, 'kitchen-remodel') : undefined;
}

export function jobberBathroomRemodelFormUrl(): string | undefined {
  const url = business.jobber.bathroomRemodelFormUrl?.trim();
  return url ? withJobberFormId(url, 'bathroom-remodel') : undefined;
}

export function jobberSmallRepairVisitUrl(): string | undefined {
  const url = business.jobber.smallRepairVisitUrl?.trim();
  return url ? withJobberFormId(url, 'small-repair-visit') : undefined;
}

/**
 * Pick a shareable OG image. Only emit paths that exist (or remote URLs);
 * missing local heroes fall back to the site default so crawlers never get a 404.
 */
export function resolveOgImage(heroImage?: string): string {
  const raw = heroImage?.trim();
  if (!raw || raw === imagePlaceholder || raw.endsWith('/placeholder.svg')) {
    return site.defaultOgImage;
  }
  if (raw.startsWith('http')) return raw;
  if (!hasImage(raw)) return site.defaultOgImage;
  return absoluteUrl(raw);
}

export function resolveHeroImage(heroImage?: string): string {
  return resolveOgImage(heroImage);
}
