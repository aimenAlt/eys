import { localityShort } from './business';
import { hoursSentence } from './hours';
import { categoryHeroImages } from './images';
import type { FaqItem } from './schema';

export type ServiceCategoryItem = {
  title: string;
  description: string;
  /** Links to /services/{slug}/ when the service page is published */
  serviceSlug?: string;
};

export type ServiceCategory = {
  slug: string;
  title: string;
  summary: string;
  heroImage: string;
  heroImageAlt: string;
  seoTitle: string;
  metaDescription: string;
  ctaLabel: string;
  items: ServiceCategoryItem[];
  /** Long-form guide under the services grid (HTML, rendered in a prose block). */
  body?: string;
  /** Rendered as an accordion and emitted as FAQPage schema. */
  faqs?: FaqItem[];
};

export const serviceCategories: ServiceCategory[] = [
  {
    slug: 'repairs-and-maintenance',
    title: 'Repairs & Maintenance',
    summary:
      'Reliable repairs for the everyday problems that keep your home from feeling finished, safe, and fully functional.',
    heroImage: categoryHeroImages['repairs-and-maintenance'] ?? '/images/categories/repairs-installs.jpg',
    heroImageAlt:
      'Finished living room with custom drapes and chandelier after handyman installation work',
    seoTitle: `Repairs & Maintenance | ${localityShort('&')} | Elevate Your Space`,
    metaDescription:
      `General handyman repairs, drywall repair, interior painting, fixture installation, and after-hours urgent repairs in ${localityShort('and')}.`,
    ctaLabel: 'View Repair Services',
    items: [
      {
        title: 'Handyman To-Do List Visit',
        description:
          'Reserve a professional handyman to work through multiple small repairs, installations, and maintenance tasks in one convenient visit.',
        serviceSlug: 'handyman-to-do-list',
      },
      {
        title: 'General Handyman Repairs',
        description:
          'Everyday home fixes for damaged trim, loose hardware, doors, fixtures, and small issues that keep your home from feeling finished.',
        serviceSlug: 'general-handyman-services',
      },
      {
        title: 'Drywall Repair',
        description:
          'Repairs holes, cracks, dents, water damage, and texture issues for a smooth, clean wall finish.',
        serviceSlug: 'drywall-repair',
      },
      {
        title: 'Interior Painting',
        description:
          'Professional painting and touch-ups for walls, trim, doors, and small interior areas that need a refreshed look.',
        serviceSlug: 'painting',
      },
      {
        title: 'Fixture & Fan Installation',
        description:
          'Ceiling-fan and light-fixture installation on confirmed existing boxes, with referral when regulated electrical work is required.',
        serviceSlug: 'electrical-services',
      },
      {
        title: 'After-Hours & Urgent Repairs',
        description:
          `Open ${hoursSentence()}, with same-night dispatch for urgent repairs at a late-hours rate.`,
        serviceSlug: 'after-hours-repairs',
      },
    ],
    body: `
<h2>What repairs and maintenance covers</h2>
<p>This category is for the things in a house that wear out, break or never quite worked: holes and cracks in drywall, scuffed or tired paint, doors that stick or will not latch, loose hardware, damaged trim, caulk that has pulled away, and fixtures that need replacing. Most of it comes from two kinds of homeowners: people in established neighborhoods, where wear builds up over the years, and people getting a house ready to list, with a punch list from their agent or inspector.</p>
<h2>Which service page fits your job</h2>
<ul>
<li><a href="/services/handyman-to-do-list/">Handyman To-Do List Visit</a>: a reserved block of time for several small repairs, worked through in your priority order.</li>
<li><a href="/services/general-handyman-services/">General handyman repairs</a>: a punch list of mixed items, such as damaged trim, loose hardware, doors and fixtures, when you want each item scoped and priced.</li>
<li><a href="/services/drywall-repair/">Drywall repair</a>: holes, nail pops, settling cracks and water-stained ceilings, patched, textured and blended with the wall around them.</li>
<li><a href="/services/painting/">Interior painting</a>: accent walls, touch-ups and painting of walls, trim and doors, with floors and furniture protected.</li>
<li><a href="/services/electrical-services/">Fixture and fan installation</a>: ceiling fans and light fixtures on confirmed existing boxes. Licensed electricians perform the electrical work, and we scope and manage the job.</li>
<li><a href="/services/after-hours-repairs/">After-hours and urgent repairs</a>: doors, locks, water damage and failed lighting outside regular hours, at a late-hours rate.</li>
</ul>
<h2>Book a visit or ask for an estimate</h2>
<p>Book a To-Do List Visit when the list is all small, defined repairs and you are happy for us to work through it in order for the time you reserve. The time reserves labor; it does not promise every item gets finished, so put the most important repairs at the top. Ask for an itemized estimate when one repair is large, such as a ceiling patch after a leak or a room to repaint, when you want a price for each item, or when the cause of the problem is not clear yet. Repairs that need diagnosis take longer than quick swaps, which is why a photo of each item helps us size the job before the visit. Current visit pricing is on the <a href="/pricing/">pricing page</a>.</p>
<h2>What sits outside this category</h2>
<p>Some problems are beyond a repair visit: extensive water damage, a problem whose cause is hidden inside a wall, structural repairs, major plumbing and gas lines. New circuits and panel work are performed by licensed electricians; see <a href="/services/electrical-services/">electrical services</a> for how we coordinate it. Active plumbing emergencies need a licensed plumber. When an item turns out bigger than it looked, we stop and tell you before going further, and you choose whether to go ahead, leave it for a separate estimate or skip it.</p>
`,
    faqs: [
      {
        question: 'Should I book a To-Do List Visit or ask for a quote for my repairs?',
        answer:
          'Book a To-Do List Visit when every item is small and defined, such as patching a few holes, adjusting a door and replacing loose hardware, and you are happy for us to work in your priority order for the time you reserve. Ask for a quote when one repair is large, when you want a fixed price per item, or when you are not sure what is causing the problem.',
      },
      {
        question: 'Will a drywall patch show after it is painted?',
        answer:
          'It should not. A patch is filled, textured, sanded and primed so it blends with the wall, and texture matching is part of the repair. The estimate also says whether the surrounding paint can be matched or the wall needs a full coat. Send a close photo of the damage and a wider one of the wall so we can see the texture and the paint around it.',
      },
      {
        question: 'Can you work through repairs before a home goes on the market?',
        answer:
          'Yes. Pre-sale lists are a regular request in established neighborhoods: touch-up patches, sticking doors, loose hardware, caulk and a fixture that does not match. Send the list your agent or inspector gave you, with photos and the date showings start, so we can tell you what fits one visit and what to do first.',
      },
    ],
  },
  {
    slug: 'installation-and-assembly',
    title: 'Installation & Assembly',
    summary:
      'Precise installation work for doors, fixtures, furniture, cabinetry, and the details that make a home more usable.',
    heroImage: categoryHeroImages['installation-and-assembly'] ?? '/images/categories/repairs-installs.jpg',
    heroImageAlt:
      'Living room drapes and chandelier installation completed by Elevate Your Space Handyman',
    seoTitle: `Installation & Assembly | ${localityShort('&')} | EYS`,
    metaDescription:
      `Door installation, furniture assembly, TV mounting, ceiling fans, curtains, and cabinet installation in ${localityShort('and')}.`,
    ctaLabel: 'View Installation Services',
    items: [
      {
        title: 'Door Installation',
        description:
          'Accurate installation of interior and exterior doors, including alignment, hardware, fitment, and secure closing.',
        serviceSlug: 'door-repair-installation',
      },
      {
        title: 'Furniture Assembly',
        description:
          'Careful assembly of furniture, shelving, desks, beds, cabinets, and other store-bought pieces.',
        serviceSlug: 'furniture-assembly',
      },
      {
        title: 'TV Mounting',
        description:
          'Clean TV mounting, cable management, and careful wall placement for a polished living-room setup.',
        serviceSlug: 'tv-mounting',
      },
      {
        title: 'Cabinet Installation',
        description:
          'Installation of cabinets, vanities, shelving, and built-ins with precise fit, level placement, and durable finishing.',
        serviceSlug: 'cabinet-installation',
      },
      {
        title: 'Ceiling Fan Installation',
        description:
          'Safe installation of ceiling fans on pre-wired boxes, patios, and bedrooms with balance checks and clean finishing.',
        serviceSlug: 'ceiling-fan-installation',
      },
      {
        title: 'Curtain & Drapery Installation',
        description:
          'Precise curtain rod, drapery hardware, and window treatment mounting with level placement and secure anchoring.',
        serviceSlug: 'curtain-installation',
      },
      {
        title: 'Picture Hanging & Floating Shelves',
        description:
          'Level, securely anchored picture, mirror, and floating shelf installation for a single room or a full gallery wall.',
        serviceSlug: 'picture-hanging-floating-shelves',
      },
    ],
    body: `
<h2>What installation and assembly covers</h2>
<p>This category is for anything that arrives in a box or has to go on a wall, a ceiling or a door frame: doors and door hardware, furniture and shelving, TVs, cabinets and vanities, ceiling fans, curtain hardware, pictures, mirrors and floating shelves. Most requests come from two kinds of homes. New builds need the additions the builder did not include, often the whole list at once after closing. Established homes need old pieces swapped for new ones. The work is the same either way: measure, anchor into solid backing, set it level, and clean up before we leave.</p>
<h2>Which service page fits your job</h2>
<ul>
<li><a href="/services/door-repair-installation/">Door installation</a>: a new interior or exterior door, a pre-hung door swap, or a door that sticks, drags or will not latch.</li>
<li><a href="/services/furniture-assembly/">Furniture assembly</a>: beds, desks, bedroom sets, patio sets and flat-pack furniture, with wall anchoring for tall units when needed.</li>
<li><a href="/services/tv-mounting/">TV mounting</a>: a TV in a living room, bedroom, media room or home office, or over a fireplace, with the cable plan settled before the mount goes up.</li>
<li><a href="/services/cabinet-installation/">Cabinet installation</a>: store-bought cabinets, vanities, shelving and built-ins set level and secured.</li>
<li><a href="/services/ceiling-fan-installation/">Ceiling fan installation</a>: a fan replacement, a builder pre-wire, a high or sloped ceiling, or a covered patio. Licensed electricians perform the electrical work, and we scope and manage the job.</li>
<li><a href="/services/curtain-installation/">Curtain and drapery installation</a>: rods and drapery hardware measured, anchored and aligned across the windows in a room.</li>
<li><a href="/services/picture-hanging-floating-shelves/">Picture hanging and floating shelves</a>: pictures, mirrors and floating shelves, from a single piece to a full gallery wall.</li>
</ul>
<h2>Book a visit or ask for an estimate</h2>
<p>If the job is a handful of small, defined items, such as two pictures, a curtain rod, a mirror and a flat-pack desk, a <a href="/services/handyman-to-do-list/">Handyman To-Do List Visit</a> reserves a block of time and we work through the list in your priority order. Ask for an itemized estimate when one item is large, such as a full set of cabinets or a new exterior door, when you want a fixed price for each item, or when you are not sure what an item involves. Either way, send the product links and a photo of where each piece will go. Current visit pricing is on the <a href="/pricing/">pricing page</a>.</p>
<h2>What sits outside this category</h2>
<p>Installing a fixture is different from running power or water to it. New circuits, panel work and new in-wall wiring are performed by licensed electricians; see <a href="/services/electrical-services/">electrical services</a> for how we coordinate it. Gas lines, major plumbing, structural changes and work that needs a permit are outside handyman scope, and we say so at the estimate. A full entertainment wall with niches or built-ins is a <a href="/services/media-walls/">media wall</a> project, and shelving built in place belongs with <a href="/services/custom-carpentry/">custom carpentry</a>.</p>
`,
    faqs: [
      {
        question: 'What should I have ready before an installation visit?',
        answer:
          'Anything you are supplying, such as the TV mount, curtain rods, shelves or the furniture itself, should be in the house before the visit. Send the product link and a photo of the wall or the box with your request, so we can confirm the hardware and the visit length. Time spent getting missing parts can reduce the labor time left for the rest of your list.',
      },
      {
        question: 'Do you install ceiling fans and light fixtures?',
        answer:
          'Yes, as the company you call. We scope the job, quote it and manage the schedule, and licensed electricians perform the electrical work, so you get one estimate and one point of contact. Fan replacements, builder pre-wires, high and sloped ceilings and covered patios are all covered on our ceiling fan installation page.',
      },
      {
        question: 'Can you do several installs in one visit?',
        answer:
          'Yes. A move-in list of a TV mount, curtains, shelves and a few pieces of furniture is a common Handyman To-Do List Visit. List the items in priority order with photos and product links, and we work through them in that order, so the bed is built before the curtains go up in the same room. A large item, such as a full set of cabinets, is better sent for its own itemized estimate.',
      },
    ],
  },
  {
    slug: 'remodeling-and-upgrades',
    title: 'Home Upgrades & Custom Projects',
    summary:
      'Finish carpentry, room upgrades, and custom home-improvement projects that elevate comfort, function, and appearance.',
    heroImage: categoryHeroImages['remodeling-and-upgrades'] ?? '/images/categories/remodeling.jpg',
    heroImageAlt:
      'Blue kitchen island and window-seat cabinetry remodel with open living space beyond',
    seoTitle: `Home Upgrades & Custom Projects | ${localityShort('&')} | EYS`,
    metaDescription:
      `Bathroom and kitchen upgrades, tile, whole-project remodeling, custom and outdoor carpentry, and wallpaper installation in ${localityShort('and')}.`,
    ctaLabel: 'View Upgrade Services',
    items: [
      {
        title: 'Bathroom Upgrades',
        description:
          'Vanity installs, fixture swaps, hardware updates, and finish improvements with clear scope limits.',
        serviceSlug: 'bathroom-remodeling',
      },
      {
        title: 'Grab Bar Installation',
        description:
          'Stud-anchored grab bars for showers, tubs, and toilets in finishes that blend with your bathroom, not a hospital look.',
        serviceSlug: 'grab-bar-installation',
      },
      {
        title: 'Kitchen Upgrades',
        description:
          'Cabinet hardware, finish carpentry, fixture coordination, and punch-list improvements within handyman scope.',
        serviceSlug: 'kitchen-remodeling',
      },
      {
        title: 'Interior Finish Work & Décor',
        description:
          'Trim, transitions, accent walls, décor mounting, and clearly scoped interior finish work.',
        serviceSlug: 'flooring-and-decor',
      },
      {
        title: 'Custom Carpentry',
        description:
          'Custom woodwork, accent walls, shelving, built-ins, trim upgrades, and detail work that gives the home character.',
        serviceSlug: 'custom-carpentry',
      },
      {
        title: 'Outdoor Carpentry',
        description:
          'Fence and gate repair, deck repair, pergolas, patio covers, and privacy screens — we fix sections instead of selling you a tear-out.',
        serviceSlug: 'outdoor-carpentry',
      },
      {
        title: 'Media Walls',
        description:
          'Custom entertainment walls — built-in niches, fireplace media walls, wood-slat features, and finished TV centers.',
        serviceSlug: 'media-walls',
      },
      {
        title: 'Closet Shelving & Home Organization',
        description:
          'Wire and wood closet shelving, reach-in system upgrades, and pantry or mudroom organization built to fit the space.',
        serviceSlug: 'closet-shelving-organization',
      },
      {
        title: 'Wallpaper & Accent Wall Installation',
        description:
          'Traditional, peel-and-stick, and grasscloth wallpaper installed with Gulf Coast humidity-aware wall prep.',
        serviceSlug: 'wallpaper-accent-wall-installation',
      },
      {
        title: 'Limewash Walls',
        description:
          'Soft, breathable, mineral-based limewash finish for accent walls, feature walls, and full rooms.',
        serviceSlug: 'limewash-walls',
      },
      {
        title: 'Babyproofing & Child Safety',
        description:
          'Furniture and TV anti-tip anchoring, cabinet locks, and gate installation — securely mounted safety upgrades, not adhesive shortcuts.',
        serviceSlug: 'babyproofing-child-safety',
      },
      {
        title: 'Garage Storage Solutions',
        description:
          'Overhead racks and wall-mounted shelving that get bikes, seasonal decor, and gear off the garage floor.',
        serviceSlug: 'garage-storage-solutions',
      },
      {
        title: 'Tile Installation',
        description:
          'Backsplashes, shower and tub surrounds, floor tile, accent walls, and grout and caulk renewal.',
        serviceSlug: 'tile-installation',
      },
      {
        title: 'Whole-Project Remodeling',
        description:
          'Multi-trade projects run start to finish — in-house carpentry, coordinated drywall, and licensed electricians, with one point of contact.',
        serviceSlug: 'whole-project-remodeling',
      },
    ],
    body: `
<h2>What home upgrades and custom projects cover</h2>
<p>This category is for work that changes how a room looks or works rather than fixing something broken: custom and outdoor carpentry, wall finishes such as wallpaper and limewash, tile, storage and organization, safety upgrades, and finish work in kitchens and bathrooms within handyman scope.</p>
<h2>Which service page fits your job</h2>
<p><strong>Carpentry.</strong> <a href="/services/custom-carpentry/">Custom carpentry</a> covers built-ins, floating shelves, wall paneling, trim and site-built woodwork, including single-room jobs. <a href="/services/outdoor-carpentry/">Outdoor carpentry</a> is for fence and gate repair, deck boards and railings, pergolas, patio covers and privacy screens, repairing sections rather than tearing them out. A finished entertainment wall with niches or a wood-slat feature is a <a href="/services/media-walls/">media wall</a>.</p>
<p><strong>Walls and floors.</strong> <a href="/services/wallpaper-accent-wall-installation/">Wallpaper and accent walls</a> covers traditional, peel-and-stick and grasscloth paper, with wall prep suited to Gulf Coast humidity. <a href="/services/limewash-walls/">Limewash</a> is a matte, mineral-based finish for an accent wall or a full room. <a href="/services/tile-installation/">Tile installation</a> covers backsplashes, shower and tub surrounds, floor tile, accent walls, and grout and caulk renewal. <a href="/services/flooring-and-decor/">Flooring and interior finish work</a> covers vinyl plank and laminate floors, baseboard and crown, transitions, accent walls and décor mounting.</p>
<p><strong>Storage and safety.</strong> <a href="/services/closet-shelving-organization/">Closet shelving and organization</a> covers wire and wood systems for closets, pantries and mudrooms. <a href="/services/garage-storage-solutions/">Garage storage</a> means overhead racks and wall shelving. <a href="/services/babyproofing-child-safety/">Babyproofing</a> anchors furniture and TVs against tipping and installs locks and gates. <a href="/services/grab-bar-installation/">Grab bars</a> are anchored into studs at showers, tubs and toilets.</p>
<p><strong>Kitchens and bathrooms.</strong> The <a href="/services/bathroom-remodeling/">bathroom upgrades</a> and <a href="/services/kitchen-remodeling/">kitchen upgrades</a> pages describe the finish work we do in those rooms within handyman scope, such as vanity installs, fixture swaps, cabinet hardware and trim. <a href="/services/whole-project-remodeling/">Whole-project remodeling</a> explains how projects that cross several trades are run.</p>
<h2>Book a visit or ask for an estimate</h2>
<p>A few small items from this category, such as a floating shelf, new cabinet hardware or a mirror, can go on a <a href="/services/handyman-to-do-list/">Handyman To-Do List Visit</a> with the rest of your list. Most projects here need a free itemized estimate instead, because the price scales with the size of the wall, the length of the trim, the area of tile or the number of shelves. Projects that need material planning or more than one visit are scheduled from that estimate. The <a href="/pricing/">pricing page</a> compares the two options.</p>
<h2>What sits outside this category</h2>
<p>Handyman scope stops at regulated trade work. Plumbing rough-in, waterproofing, gas, structural changes and major electrical changes need appropriately qualified professionals, and licensed electricians perform the electrical work on our jobs. Flooring work is mostly vinyl plank and laminate, and a floor with a moisture problem under it needs the source fixed first. When something sits outside our scope, we say so at the estimate rather than on the day.</p>
`,
    faqs: [
      {
        question: 'What should I send for a carpentry, tile or wall project?',
        answer:
          'Photos of the space taken straight on and from further back, plus the measurement the price depends on: the width and height of the wall, the length of the trim, the area of tile or the number of shelves. Add inspiration images or product links, and say whether you want paint-grade or stain-grade wood if you know. The closer the numbers, the closer the estimate.',
      },
      {
        question: 'Can you repair part of a fence or deck instead of replacing it?',
        answer:
          'Usually, yes. Outdoor carpentry is built around repairing what can be saved: a dragging gate, rotted fence posts, soft deck boards or a damaged railing section. Send photos of the damaged area and a wider shot of the fence or deck, and the estimate will say whether a repair will hold or a section needs replacing.',
      },
      {
        question: 'Can a small upgrade go on a To-Do List Visit?',
        answer:
          'Yes, when it is small and defined: a floating shelf, new cabinet hardware or a mirror can sit on the same list as your repairs. Larger projects such as a built-in, a tiled backsplash or a wallpapered wall get their own itemized estimate, because their price depends on the size of the space and the materials chosen.',
      },
    ],
  },
];

export const allServiceSlugs = [
  'handyman-to-do-list',
  'tv-mounting',
  'ceiling-fan-installation',
  'curtain-installation',
  'general-handyman-services',
  'furniture-assembly',
  'drywall-repair',
  'painting',
  'door-repair-installation',
  'electrical-services',
  'cabinet-installation',
  'bathroom-remodeling',
  'grab-bar-installation',
  'kitchen-remodeling',
  'flooring-and-decor',
  'custom-carpentry',
  'outdoor-carpentry',
  'media-walls',
  'closet-shelving-organization',
  'wallpaper-accent-wall-installation',
  'limewash-walls',
  'picture-hanging-floating-shelves',
  'babyproofing-child-safety',
  'garage-storage-solutions',
  'tile-installation',
  'whole-project-remodeling',
  'after-hours-repairs',
] as const;

export function getServiceCategory(slug: string): ServiceCategory | undefined {
  return serviceCategories.find((c) => c.slug === slug);
}

export function getCategoryForServiceSlug(serviceSlug: string): ServiceCategory | undefined {
  return serviceCategories.find((category) =>
    category.items.some((item) => item.serviceSlug === serviceSlug),
  );
}
