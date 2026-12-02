import assert from 'node:assert/strict';
import {
  matchProjectsForArea,
  matchProjectsForService,
  serviceProjectTags,
} from './projectMatch.ts';

type P = {
  data: { slug: string; serviceUrl?: string; locationUrl?: string; tags: string[] };
};

function p(slug: string, tags: string[] = [], serviceUrl?: string, locationUrl?: string): P {
  return { data: { slug, tags, serviceUrl, locationUrl } };
}

const slugs = (list: P[]) => list.map((x) => x.data.slug);

// The tag map is exact.
assert.deepEqual(serviceProjectTags['tv-mounting'], ['tv-mounting', 'media-wall']);
assert.deepEqual(serviceProjectTags['painting'], ['accent-wall', 'cabinet-painting']);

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

// Area matching is by exact path, order kept, limit respected.
{
  const input = [
    p('k1', [], undefined, '/service-areas/katy/'),
    p('w1', [], undefined, '/service-areas/west-houston/'),
    p('none'),
    p('k2', [], undefined, '/service-areas/katy/'),
    p('k3', [], undefined, '/service-areas/katy/'),
    p('k4', [], undefined, '/service-areas/katy/'),
    p('prefix', [], undefined, '/service-areas/katy/tamarron/'),
  ];
  assert.deepEqual(slugs(matchProjectsForArea('/service-areas/katy/', input)), ['k1', 'k2', 'k3']);
  assert.deepEqual(slugs(matchProjectsForArea('/service-areas/katy/', input, 1)), ['k1']);
  assert.deepEqual(matchProjectsForArea('/service-areas/richmond/', input), []);
}

console.log('projectMatch.test.ts: all assertions passed');
