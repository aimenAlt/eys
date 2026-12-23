import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  matchProjectsForArea,
  matchProjectsForService,
  servicePairs,
  serviceProjectLeads,
  serviceProjectTags,
} from './projectMatch.ts';

type P = {
  data: { slug: string; serviceUrl?: string; locationUrl?: string; placeVerified?: boolean; tags: string[] };
};

function p(slug: string, tags: string[] = [], serviceUrl?: string, locationUrl?: string): P {
  return { data: { slug, tags, serviceUrl, locationUrl } };
}

const slugs = (list: P[]) => list.map((x) => x.data.slug);

// The tag map is exact.
assert.deepEqual(serviceProjectTags['tv-mounting'], ['tv-mounting', 'media-wall']);
assert.deepEqual(serviceProjectTags['painting'], ['room-painting', 'accent-wall']);

// serviceUrl matches rank before tag matches, input order kept inside each group.
{
  const input = [
    p('tag-first', ['tile']),
    p('url-a', [], '/services/tile-installation/'),
    p('other', ['unrelated'], '/services/painting/'),
    p('url-b', [], '/services/tile-installation/'),
    p('tag-second', ['backsplash']),
  ];
  assert.deepEqual(slugs(matchProjectsForService('tile-installation', input, 10)), [
    'url-a',
    'url-b',
    'tag-first',
    'tag-second',
  ]);
}

// Among tag matches, the page's first-listed tag leads: a TV-mounting job
// comes before a media wall on the TV mounting page, whatever the input order.
{
  const input = [p('media-wall-job', ['media-wall']), p('tv-job', ['tv-mounting'])];
  assert.deepEqual(slugs(matchProjectsForService('tv-mounting', input)), [
    'tv-job',
    'media-wall-job',
  ]);
}

// A project matching both by serviceUrl and by tag appears once.
{
  const input = [p('both', ['tile'], '/services/tile-installation/'), p('tag', ['tile'])];
  assert.deepEqual(slugs(matchProjectsForService('tile-installation', input)), ['both', 'tag']);
}

// The limit is respected (default 3).
{
  const input = [
    p('a', ['tile']),
    p('b', ['tile']),
    p('c', ['tile']),
    p('d', ['tile']),
    p('e', [], '/services/tile-installation/'),
  ];
  assert.equal(matchProjectsForService('tile-installation', input).length, 3);
  assert.deepEqual(slugs(matchProjectsForService('tile-installation', input, 2)), ['e', 'a']);
}

// An unmapped service with no serviceUrl match returns [].
{
  const input = [p('a', ['tile']), p('b', [], '/services/painting/')];
  assert.deepEqual(matchProjectsForService('not-a-service', input), []);
}

// An unmapped service still matches by serviceUrl.
{
  const input = [p('a', ['tile']), p('b', [], '/services/custom-carpentry/')];
  assert.deepEqual(slugs(matchProjectsForService('custom-carpentry', input)), ['b']);
}

// A city page shows its own jobs and the jobs in its neighborhoods; a
// neighborhood page shows only its own. Order kept, limit respected.
{
  const input = [
    p('k1', [], undefined, '/service-areas/katy/'),
    p('w1', [], undefined, '/service-areas/west-houston/'),
    p('none'),
    p('k2', [], undefined, '/service-areas/katy/'),
    p('in-katy', [], undefined, '/service-areas/katy/tamarron-handyman/'),
    p('k3', [], undefined, '/service-areas/katy/'),
  ];
  assert.deepEqual(slugs(matchProjectsForArea('/service-areas/katy/', input, 9)), ['k1', 'k2', 'in-katy', 'k3']);
  assert.deepEqual(slugs(matchProjectsForArea('/service-areas/katy/', input)), ['k1', 'k2', 'in-katy']);
  assert.deepEqual(slugs(matchProjectsForArea('/service-areas/katy/', input, 1)), ['k1']);
  assert.deepEqual(slugs(matchProjectsForArea('/service-areas/katy/tamarron-handyman/', input)), ['in-katy']);
  assert.deepEqual(matchProjectsForArea('/service-areas/richmond/', input), []);
}

// A job whose place is proven comes before one whose place nobody has confirmed.
{
  const proven = p('proven', [], undefined, '/service-areas/katy/');
  proven.data.placeVerified = true;
  const input = [p('unproven', [], undefined, '/service-areas/katy/'), proven];
  assert.deepEqual(slugs(matchProjectsForArea('/service-areas/katy/', input)), ['proven', 'unproven']);
}

// The jobs named for a page lead it, in the order named, and only if they are live.
{
  const input = [
    p('chandelier', [], '/services/electrical-services/'),
    p('kitchen-island-pendant-lights', [], '/services/electrical-services/'),
  ];
  assert.deepEqual(slugs(matchProjectsForService('electrical-services', input)), [
    'kitchen-island-pendant-lights',
    'chandelier',
  ]);
  assert.deepEqual(slugs(matchProjectsForService('electrical-services', input.slice(0, 1))), ['chandelier']);
}

// Every job named above, and every tag, exists on a live project page.
{
  const dir = join(import.meta.dirname, '..', 'content', 'projects');
  const live = readdirSync(dir)
    .map((name) => readFileSync(join(dir, name), 'utf8'))
    .filter((text) => ['published', 'publishable', 'privacyReviewed'].every((key) => text.includes(`\n${key}: true\n`)));
  const liveSlugs = live.map((text) => text.match(/^slug: "(.*)"$/m)?.[1]);
  for (const [service, leads] of Object.entries(serviceProjectLeads)) {
    for (const slug of leads) assert.ok(liveSlugs.includes(slug), `${service} leads with "${slug}", which is not a live project`);
  }
  // A page's photo pair is a live job that has one, and that is about that page's own work.
  const jobs = live.map((text) => ({
    data: {
      slug: text.match(/^slug: "(.*)"$/m)?.[1] ?? '',
      serviceUrl: text.match(/^serviceUrl: "(.*)"$/m)?.[1],
      tags: [...text.matchAll(/^  - "([a-z0-9-]+)"$/gm)].map((m) => m[1]),
    },
  }));
  for (const [service, slug] of Object.entries(servicePairs)) {
    const text = live[liveSlugs.indexOf(slug)];
    assert.ok(text?.includes('\nbeforeAfter:\n'), `${service}: ${slug} has no before-and-after pair`);
    assert.ok(slugs(matchProjectsForService(service, jobs, jobs.length)).includes(slug), `${service} does not list ${slug}`);
  }
  for (const [service, tags] of Object.entries(serviceProjectTags)) {
    for (const tag of tags) {
      assert.ok(live.some((text) => text.includes(`  - "${tag}"\n`)), `${service}: no live project has the tag "${tag}"`);
    }
  }
  // A town on a page needs a record. These three were live before that rule and wait for the owner's answer.
  const waiting = new Set([
    'marble-wood-slat-feature-wall',
    'sage-kitchen-remodel',
    'vaulted-crystal-chandelier',
  ]);
  for (const [i, text] of live.entries()) {
    if (!/^(?:city|neighborhood|locationUrl): /m.test(text)) continue;
    const slug = liveSlugs[i] ?? '';
    assert.ok(/^placeVerified: true$/m.test(text) || waiting.has(slug), `${slug} names a town, but placeVerified is not true`);
    // and the page it points at exists. A proven town we have no page for (Spring, Hockley) points nowhere.
    if (!/^locationUrl: /m.test(text)) {
      assert.ok(/^city: /m.test(text) && !waiting.has(slug), `${slug}: a town without a page must be proven`);
      continue;
    }
    const [, city, area] = text.match(/^locationUrl: "\/service-areas\/([a-z-]+)\/(?:([a-z-]+)\/)?"$/m) ?? [];
    const pages = join(dir, '..', area ? 'communities' : 'service-areas');
    assert.ok(
      city && readdirSync(pages).some((name) => readFileSync(join(pages, name), 'utf8').includes(`slug: "${area ?? city}"`)),
      `${slug}: no page for ${area ?? city}`,
    );
  }
  // Pages that showed no finished job at all before December 22, 2026.
  for (const service of ['drywall-repair', 'general-handyman-services', 'flooring-and-decor']) {
    const found = live.some(
      (text) =>
        text.includes(`serviceUrl: "/services/${service}/"`) ||
        (serviceProjectTags[service] ?? []).some((tag) => text.includes(`  - "${tag}"\n`)),
    );
    assert.ok(found, `${service} has no finished job to show`);
  }
}

console.log('projectMatch.test.ts: all assertions passed');
