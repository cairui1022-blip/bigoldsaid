import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Pool } from 'pg';
import { getLeaderBiography } from '../src/db/leaderBiographies.ts';
import { SEED_RAW_CONTENTS, SEED_VIEWPOINTS } from '../src/db/seedData.ts';
import { RECENT_QUARTER_2026_ITEMS, syncRecentQuarter2026 } from '../src/db/seedRecentQuarter2026.ts';
import { EXTENDED_RAW_CONTENTS, EXTENDED_SYNTHESIS_SEEDS, EXTENDED_VIEWPOINTS } from '../src/db/seedResearchAndHorizons.ts';

test('new databases do not seed the unsupported Ilya five-year prediction from the 2024 session', () => {
  assert.ok(!SEED_VIEWPOINTS.some(v => v.evidenceQuote.startsWith('Over the next 5 years, the winning labs')));
  assert.ok(!SEED_RAW_CONTENTS.some(source => source.sourceUrl.endsWith('v=1yvBqasHLZs') && source.publishedAt.startsWith('2026')));
});

test('new databases exclude the unsupported Blackwell delivery quote from viewpoints and source context', () => {
  const keynote = EXTENDED_RAW_CONTENTS.find(source => source.sourceUrl === 'https://www.youtube.com/watch?v=_waPvOwL9Z8');
  assert.ok(keynote);
  const quotes = EXTENDED_VIEWPOINTS.filter(viewpoint => viewpoint.rawKey === keynote.key).map(viewpoint => viewpoint.evidenceQuote);
  assert.doesNotMatch(quotes.join('\n'), /Blackwell Ultra rack deliveries/);
  assert.doesNotMatch(keynote.rawText, /Blackwell Ultra rack deliveries/);
  assert.equal(quotes.length, 2);
  for (const excerpt of ['Vera Rubin architecture silicon sampling', 'physical AI simulation will become standard']) {
    assert.ok(quotes.some(quote => quote.includes(excerpt)), excerpt);
    assert.ok(keynote.rawText.includes(excerpt), excerpt);
  }
});

test('the sample one-month synthesis does not repeat the removed Blackwell quote under a different citation', () => {
  const synthesis = EXTENDED_SYNTHESIS_SEEDS.find(seed => seed.timeHorizon === '1m' && seed.domainTag === 'all');
  assert.ok(synthesis);
  for (const point of synthesis.consensus) {
    assert.doesNotMatch(point.text, /液冷机柜加速交付/);
    assert.ok(!point.leaderNames.includes('Jensen Huang'));
  }
});

const legacy = RECENT_QUARTER_2026_ITEMS;
const people = [...new Set(legacy.map(item => item.leaderName))];
const sources = [...new Set(legacy.map(item => item.sourceUrl))];

// Use the real seeding logic/SQL generation without connecting to a live database.
test('fresh seeds use checked personal excerpts, not unsupported summaries or press-release narration', async t => {
  const inserted: unknown[] = [];
  t.mock.method(Pool.prototype, 'query', async ({ text }: { text: string }, params: unknown[] = []) => {
    if (/from "leaders"/i.test(text)) return { rows: people.map(name => [name, name, null,
      'Founder', 'Sample', '研究', 'S', 'slate', null, null, [], [], null, '2026-01-01T00:00:00Z']) };
    if (/insert into "raw_contents"/i.test(text)) return { rows: [] };
    if (/from "raw_contents"/i.test(text)) return { rows: sources.map((url, index) => [`source-${index}`, url]) };
    if (/from "atomic_viewpoints"/i.test(text)) return { rows: [] };
    if (/insert into "atomic_viewpoints"/i.test(text)) {
      inserted.push(...params);
      return { rows: [] };
    }
    assert.fail(`Unexpected seed query: ${text}`);
  });

  assert.equal(await syncRecentQuarter2026(), 5);
  for (const excerpt of ['A year later, I would only add', 'Given our ambition to outperform our core markets',
    'As with all koans', 'Shaheen will strengthen S-OIL’s international competitiveness',
    'Delivering the infrastructure that will power the next era of superintelligence']) {
    assert.ok(inserted.some(value => typeof value === 'string' && value.startsWith(excerpt)), excerpt);
  }
  assert.ok(!inserted.some(p => typeof p === 'string' && /生前最后|追赶并超越|Meta delivered \$64\.6|The World Labs team will continue/.test(p)));
});

test('the three previously missing biographies link to first-party material', () => {
  for (const [name, host] of [['Bernt Børnich', 'www.1x.tech'], ['Rodney Brooks', 'www.csail.mit.edu'],
    ['Charlie Munger', 'www.berkshirehathaway.com']]) {
    const bio = getLeaderBiography(name);
    assert.ok(bio, name);
    assert.ok(bio.career.length && bio.achievements.length, name);
    const sections = [...bio.career, ...bio.achievements];
    assert.ok(sections.length >= 2);
    assert.ok(sections.every(item => new URL(item.source.url).hostname === host), name);
  }
});
