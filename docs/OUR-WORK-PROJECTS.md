# Our Work — adding a project

Gallery URL: `/our-work/`  
Detail pages: `/our-work/{slug}/`

## Steps

1. **Create image folder**  
   `public/images/projects/{slug}/`  
   Use descriptive filenames (e.g. `eys-kitchen-island-after.jpg`). Prefer strong completed “after” photos for the lead image.

2. **Add approved images**  
   3–6 photos max for most projects. Include before/during only when they help the story. Do not upload privacy-risk photos (faces, house numbers, screens, documents).

3. **Add metadata**  
   Create `src/content/projects/{slug}.md` with frontmatter. Required fields:

   - `title`, `slug`, `category` (one of six — see below)
   - `summary`, `leadImage`, `leadAlt`
   - `images[]` with `src`, `alt`, `stage` (`before` | `during` | `after` | `detail` | `team`)
   - `publishable: true`, `privacyReviewed: true`, `published: true`

4. **Pick a category** (customer-facing filters)

   | Slug | Label |
   |---|---|
   | `tv-media-walls` | TV & Media Walls |
   | `kitchens-cabinetry` | Kitchens & Cabinetry |
   | `carpentry-built-ins` | Carpentry & Built-Ins |
   | `fixtures-installations` | Fixtures & Installations |
   | `repairs-improvements` | Repairs & Improvements |
   | `outdoor-projects` | Outdoor Projects |

5. **Write accurate alt text**  
   Describe what is visible. No keyword stuffing. Omit city unless the place is proven (`placeVerified: true`).

6. **Featured (optional)**  
   Set `featured: true` and `featuredRank` (1–8; eight fill the grid). Featured projects appear in the Featured Work section.

7. **Validate**  
   From `eys/`:

   ```bash
   npm run check
   npm run build
   ```

8. **Preview**

   ```bash
   npm run preview
   ```

   Open `/our-work/` and `/our-work/{slug}/`.

## Optional fields

- `tags[]` — internal (related projects, SEO context); not filter chips
- `city`, `neighborhood`, `locationUrl` — only when verified. A neighborhood's path
  (`/service-areas/katy/cinco-ranch-handyman/`) also puts the job on its city page
- `placeVerified` — true only when a job record, the photo's own location data or the
  customer proves the place; these jobs come first on city pages
- `reviewAuthor` — a name in `jobReviews` (`src/data/jobReviews.ts`) or `homeReviews` whose
  Google review is about this job; the quote shows on the project page. A service, city or
  neighborhood page shows one quote, from the first of its job cards that has one. Match a review to a job by the customer's own photos or the
  job record, copy the words exactly, and record the stars that customer gave
- `date`, `dateVerified` — true only when the month comes from the job record or from the
  camera record inside a photo of the finished work, never from the day a photo was posted
- `scope[]` — bullet list on detail page
- `serviceUrl` — e.g. `/services/custom-carpentry/`
- `beforeAfter` — labeled before/after pair. It also shows on a service page when
  `servicePairs` (`src/utils/projectMatch.ts`) names the job, so use two photos of the same spot. `frame: "portrait"`
  shows two upright photos whole instead of cutting them to 4:3
- `images[].frame: "portrait"` — the same, for one upright photo
- `seoTitle`, `metaDescription`

## Where the photos come from

- The July 2026 library and the WhatsApp folder outside git, and EYS's public Google profile
  (the "By owner" tab). Only photos EYS posted itself; never a customer's.
- Read the camera record before anything else (`DateTimeOriginal`): Google keeps it, and it
  is what matches a photo to a job record.
- Two photos of similar work are not a before and after until a fixed object matches: a
  window, a vent, an outlet. Two closets that looked like one pair were two sections.
- Cover a TV screen edge to edge if it shows a person or a broadcast, and look at the result
  enlarged. Crop out names, faces, address labels and medicine.

## Design notes

- Cards use 4:3 covers; full images show in the detail page / dialog.
- Empty categories are hidden from filters automatically.
- Progressive enhancement: cards link to static pages; JS opens a native `<dialog>` when available.

## Design deviations from the original gallery brief

Documented for maintainers:

1. Images live under `public/images/projects/` with string paths (site-wide pattern), not Astro `ImageMetadata` colocated assets.
2. Content files are flat `src/content/projects/*.md`, consistent with other collections.
3. Public URL is `/our-work/` (with redirects from `/gallery/` and `/projects/`).

## QA notes (initial ship)

- `npm run check` / `npm run build`: pass (gallery pages + 8 project detail routes).
- Progressive enhancement: index cards are `<a href="/our-work/{slug}/">`; JS opens native `<dialog>` for same-tab clicks.
- Empty categories are omitted from filter chips.
- Manual checks recommended after deploy: keyboard Esc/arrows in dialog, no-JS detail pages, `prefers-reduced-motion`, ~320px width, Safari `<dialog>`.
- Lighthouse: spot-check on preview when convenient; record scores here when available.
