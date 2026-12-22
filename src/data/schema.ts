import { absoluteUrl, areaServedDisplay, business, site } from './business';
import { additionalTimeLabel, formatUsd, smallRepairPricing } from './pricing/todoList';
import { openingHoursSpecification } from './hours';

export type BreadcrumbItem = {
  name: string;
  url: string;
};

export type FaqItem = {
  question: string;
  answer: string;
};

const BUSINESS_ID = `${site.url}/#business`;

export function canonicalBusinessNode() {
  const node: Record<string, unknown> = {
    '@type': 'HomeAndConstructionBusiness',
    '@id': BUSINESS_ID,
    name: site.name,
    image: absoluteUrl(site.defaultOgImage),
    url: site.url,
    telephone: site.phone,
    email: site.email,
    priceRange: '$$',
    // Must match the Google Business Profile hours exactly: one source, `./hours`.
    openingHoursSpecification: openingHoursSpecification(),
    areaServed: business.areaServed.map((city) => ({
      '@type': 'City',
      name: city,
    })),
    ...(business.sameAs.length > 0 ? { sameAs: business.sameAs } : {}),
  };

  // Service-area business: omit street address + geo unless explicitly published.
  if (business.publishAddress) {
    node.address = {
      '@type': 'PostalAddress',
      streetAddress: business.address.street,
      addressLocality: business.address.city,
      addressRegion: business.address.state,
      postalCode: business.address.zip,
      addressCountry: business.address.country,
    };
    node.geo = {
      '@type': 'GeoCoordinates',
      latitude: business.geo.latitude,
      longitude: business.geo.longitude,
    };
  } else {
    node.address = {
      '@type': 'PostalAddress',
      addressLocality: business.address.city,
      addressRegion: business.address.state,
      addressCountry: business.address.country,
    };
  }

  return node;
}

export function breadcrumbList(items: BreadcrumbItem[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function webPage(
  name: string,
  url: string,
  description?: string,
  image?: string,
) {
  const imageUrl = image
    ? image.startsWith('http')
      ? image
      : absoluteUrl(image)
    : undefined;
  return {
    '@type': 'WebPage',
    name,
    url,
    ...(description ? { description } : {}),
    ...(imageUrl ? { primaryImageOfPage: { '@type': 'ImageObject', url: imageUrl } } : {}),
    isPartOf: { '@id': BUSINESS_ID },
  };
}

export function faqPage(faqs: FaqItem[]) {
  if (!faqs.length) return null;
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

/**
 * The business on a city or community page. Same `@id`, so the same `url`: this
 * is one business that serves an area, not a branch with its own address.
 */
export function localBusinessForArea(cityName: string) {
  return {
    ...canonicalBusinessNode(),
    areaServed: {
      '@type': 'City',
      name: cityName,
    },
  };
}

export function serviceSchema(
  name: string,
  description: string,
  url: string,
  image?: string,
) {
  const imageUrl = image
    ? image.startsWith('http')
      ? image
      : absoluteUrl(image)
    : undefined;
  return {
    '@type': 'Service',
    name,
    description,
    url,
    ...(imageUrl ? { image: imageUrl } : {}),
    provider: {
      '@id': BUSINESS_ID,
    },
    areaServed: business.areaServed.map((city) => ({
      '@type': 'City',
      name: city,
    })),
  };
}

export type OfferCatalogItem = {
  name: string;
  price: number;
  priceCurrency?: string;
  description?: string;
};

/** OfferCatalog for productized service durations (prices must match visible UI). */
export function offerCatalog(name: string, items: OfferCatalogItem[]) {
  return {
    '@type': 'OfferCatalog',
    name,
    itemListElement: items.map((item) => ({
      '@type': 'Offer',
      name: item.name,
      price: item.price,
      priceCurrency: item.priceCurrency ?? 'USD',
      ...(item.description ? { description: item.description } : {}),
    })),
  };
}

/**
 * A time-bounded promotional Offer node.
 *
 * JSON-LD is the MOST exposed surface a claim has — a rich result can surface
 * detached from every disclaimer on the page — so this node carries only
 * figures derived in `src/data/offers.ts` and always states validFrom /
 * validThrough. `url` should be the anchored offer section, which is also the
 * Google Business Profile "Link to redeem offer" target.
 */
export function promotionOffer(opts: {
  name: string;
  description: string;
  url: string;
  price: number;
  validFrom: string;
  validThrough: string;
  priceCurrency?: string;
}) {
  return {
    '@type': 'Offer',
    name: opts.name,
    description: opts.description,
    url: opts.url,
    price: opts.price,
    priceCurrency: opts.priceCurrency ?? 'USD',
    availability: 'https://schema.org/InStock',
    validFrom: opts.validFrom,
    validThrough: opts.validThrough,
    priceValidUntil: opts.validThrough,
    seller: { '@id': BUSINESS_ID },
  };
}

export const homeFaqs: FaqItem[] = [
  {
    question: 'What areas do you serve?',
    answer:
      `We serve ${areaServedDisplay()}. Send your address for confirmation before scheduling — coverage depends on location and project scope.`,
  },
  {
    question: 'Do you offer free estimates?',
    answer:
      'Yes. Contact us with your project details and photos for a clear, itemized free estimate before work begins.',
  },
  {
    question: 'What types of materials do you use?',
    answer:
      'We use materials appropriate to the project, budget, and desired finish. During consultation, we can discuss available options and recommendations.',
  },
  {
    question: 'How long does a typical project take?',
    answer:
      'Project timelines vary depending on scope. Small repairs may be completed in one visit; larger punch lists are scheduled accordingly.',
  },
  {
    question: 'Who founded Elevate Your Space Handyman?',
    answer:
      'EYS was founded by Eyad Essa (many neighbors know him as Essa), a veteran whose construction experience began during U.S. military service. The company is built on preparation, accountability, and finishing the job correctly.',
  },
  {
    question: 'What can a handyman take on, and when do I need a contractor or a licensed trade?',
    answer:
      'A handyman covers the repairs and installs that keep a house working: mounting, assembly, doors, trim, drywall patches, painting, carpentry and small fixture swaps. Some work is beyond a handyman visit: gas lines, major plumbing, structural repairs, work that needs a permit, and extensive water damage. New circuits and panel work are performed by licensed electricians, which we coordinate as part of the job. We say so at the estimate rather than on the day. Large renovations and multi-day projects go to a custom estimate instead of a short visit.',
  },
  {
    question: 'How does your pricing work?',
    answer:
      `Smaller jobs can be booked as a Handyman To-Do List Visit, which reserves a handyman for a block of time: one hour ${formatUsd(smallRepairPricing.oneHour)}, two hours ${formatUsd(smallRepairPricing.twoHours)}, three hours ${formatUsd(smallRepairPricing.threeHours)}. Extra time is billed at ${additionalTimeLabel}, and only with your approval. Materials are additional. Larger or mixed work gets a free, itemized estimate, with each item on its own line so you can say yes to some and leave others.`,
  },
  {
    question: 'What should I send you to get an accurate estimate?',
    answer:
      'For each item, say what it is and where it is in the house, and send a clear photo taken close enough to see the problem and far enough back to see where it is. Add counts and sizes: how many pictures or doors, the size of the TV, the width and height of the wall. If you already bought the fixture, shelf or hardware, include the product link. Your address lets us confirm the home is in our service area.',
  },
  {
    question: 'Can I book several small jobs in one visit?',
    answer:
      'Yes. That is what the Handyman To-Do List Visit is for. List the items in priority order with photos, choose the time block that fits, and we work through them in that order. The time reserves labor; it does not promise every item gets finished, so put what matters most at the top. Anything you are supplying should be in the house before the visit. A longer list, or one with a big item on it, is better sent for an itemized estimate.',
  },
  {
    question: 'Do you do electrical and plumbing work?',
    answer:
      'For electrical work, yes, as the company you call: fixtures and fans, outlets and switches, new circuits and panel work. Licensed electricians perform the electrical work; we scope it, quote it, and manage the schedule, so it stays one job with one point of contact. We are not a plumbing company: a faucet or fixture swap can be part of a larger upgrade, with licensed trade partners brought in where the job requires it. Gas lines and major plumbing are outside our scope.',
  },
  {
    question: 'We just moved into a new build. Can you handle the move-in list?',
    answer:
      'Yes. In new communities such as Sunterra, Elyson and Tamarron in Katy, Jordan Ranch and Cross Creek Ranch in Fulshear, and Bridgeland in Cypress, the list is mostly additions: TV mounts on fresh drywall, curtains, shelves, furniture assembly, cabinet hardware and garage storage. A Handyman To-Do List Visit reserves a block of time and works through that list in your priority order; if the list is longer than the block, we tell you before going over. Defects the builder covers should go to the builder first, since they are responsible for fixing their own work.',
  },
  {
    question: 'What happens if a job turns out bigger than it looked?',
    answer:
      'We stop and tell you before going further. Opening a wall or pulling a fixture sometimes shows a problem nobody could see in a photo. You then choose: approve the extra work, leave that item for a separate estimate, or skip it. On a To-Do List Visit, extra time beyond what you booked happens only with your approval, so the total does not grow without your say.',
  },
];

export function aggregateRatingFromReviews(
  reviews: { rating: number }[],
): { '@type': 'AggregateRating'; ratingValue: string; reviewCount: string } | null {
  if (reviews.length === 0) return null;
  const total = reviews.reduce((sum, r) => sum + r.rating, 0);
  const avg = (total / reviews.length).toFixed(1);
  return {
    '@type': 'AggregateRating',
    ratingValue: avg,
    reviewCount: String(reviews.length),
  };
}

export function itemListSchema(
  name: string,
  items: { name: string; url: string }[],
) {
  return {
    '@type': 'ItemList',
    name,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      url: item.url,
    })),
  };
}

export function blogPostingSchema(
  title: string,
  url: string,
  description: string,
  publishedAt: Date,
  image?: string,
) {
  return {
    '@type': 'BlogPosting',
    headline: title,
    description,
    url,
    datePublished: publishedAt.toISOString(),
    author: {
      '@type': 'Organization',
      name: site.name,
    },
    publisher: {
      '@type': 'Organization',
      name: site.name,
      logo: {
        '@type': 'ImageObject',
        url: absoluteUrl('/logos/logo-lockup.webp'),
      },
    },
    ...(image ? { image } : {}),
    isPartOf: { '@id': BUSINESS_ID },
  };
}

export function reviewSchema(review: {
  author: string;
  rating: number;
  text: string;
  date: Date;
}) {
  return {
    '@type': 'Review',
    author: { '@type': 'Person', name: review.author },
    reviewRating: {
      '@type': 'Rating',
      ratingValue: String(review.rating),
      bestRating: '5',
    },
    reviewBody: review.text,
    datePublished: review.date.toISOString(),
  };
}

export function homePageSchema(faqs: FaqItem[] = homeFaqs) {
  return [canonicalBusinessNode(), faqPage(faqs)].filter(Boolean);
}

export function reviewsPageSchema(pageUrl: string, description: string) {
  return [
    webPage('Customer Reviews', pageUrl, description),
    breadcrumbList([
      { name: 'Home', url: absoluteUrl('/') },
      { name: 'Reviews', url: pageUrl },
    ]),
  ];
}

export function wrapSchemaGraph(graph: unknown[]) {
  return {
    '@context': 'https://schema.org',
    '@graph': graph.filter(Boolean),
  };
}
