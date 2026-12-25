import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextTranscriptCheckAt, parsePublisherTranscript, readCoreXEmbed, runCoreVerificationTick, verifyCoreSourceCandidate } from '../src/lib/coreSourceVerification.ts';
import type { VerificationLease } from '../src/types/coreSourceSync.ts';

const now = new Date('2026-12-25T00:20:00Z');
const video = 'pub12345678';
const quote = 'We expect AI models to become significantly more useful at scientific reasoning next year.';
const x: VerificationLease = {
  id: 'candidate', runId: 'run', token: 'token', attempt: 1, transcriptChecks: 0, discoveredAt: now,
  source: { platform: 'x', platformId: '42', id: 'x-elon-musk', leaderId: 'leader-musk', name: 'Elon Musk', handle: '@elonmusk', state: 'enabled', verified: true },
  item: { platform: 'x', authorPlatformId: '42', contentId: '500', sourceUrl: 'https://x.com/i/status/500', uploadedAt: '2026-12-24T23:35:00Z', text: quote, title: 'Elon Musk · X' },
};
const yt: VerificationLease = { ...x,
  source: { ...x.source, platform: 'youtube', id: 'youtube-openai', platformId: 'channel', leaderId: null, name: 'OpenAI', handle: null },
  item: { platform: 'youtube', authorPlatformId: 'channel', contentId: video, sourceUrl: `https://www.youtube.com/watch?v=${video}`, uploadedAt: '2026-12-24T23:35:00Z', text: 'Transcript: https://openai.com/example-transcript', title: 'A keynote' },
};
const page = (speaker: string, date = '2026-12-20', videoId = video) => `<main><p>Recorded: ${date}</p><iframe src="https://www.youtube.com/embed/${videoId}"></iframe><section data-transcript><p>[00:01:02] ${speaker}: ${quote}</p></section></main>`;
const deps = {
  readX: async () => ({ id: '500', handle: 'elonmusk', utcDay: '2026-12-24', text: quote }),
  readTranscript: async () => null,
  findLeader: async (name: string) => name === 'Sam Altman' ? 'leader-sam' : null,
};

test('the public X source must match author and original text; the source date follows Beijing time', async () => {
  const accepted = await verifyCoreSourceCandidate(x, now, deps);
  assert.equal(accepted.kind, 'verified');
  if (accepted.kind === 'verified') {
    assert.equal(accepted.views[0].leaderId, 'leader-musk');
    assert.equal(accepted.views[0].publishedAt, '2026-12-25');
    assert.equal(accepted.views[0].evidenceQuote, quote);
  }
  const wrong = await verifyCoreSourceCandidate(x, now, { ...deps, readX: async () => ({ id: '500', handle: 'otheruser', utcDay: '2026-12-24', text: quote }) });
  assert.deepEqual(wrong, { kind: 'missing_evidence', reason: 'speaker_unverified' });
  assert.deepEqual(await verifyCoreSourceCandidate(x, now, { ...deps, readX: async () => null }), { kind: 'missing_evidence', reason: 'source_unreadable' });
});

test('a verifiable X post without an AI viewpoint is not published', async () => {
  const text = 'We expect this year to be a remarkable year for sailing.';
  assert.deepEqual(await verifyCoreSourceCandidate({ ...x, item: { ...x.item, text } }, now, { ...deps,
    readX: async () => ({ id: '500', handle: 'elonmusk', utcDay: '2026-12-24', text }) }), { kind: 'out_of_scope' });
});

test('a publisher transcript must link to the exact video and give a recording date and named quoted speaker', async () => {
  assert.equal(parsePublisherTranscript(page('Sam Altman', '2026-12-20', 'oth12345678'), video), null);
  assert.equal(parsePublisherTranscript('<main><p>Uploaded: 2026-12-25</p><p>Sam Altman: summary</p></main>', video), null);
  assert.equal(parsePublisherTranscript(page('Sam Altman', '2026-12-20', 'oth12345678')
    .replace('</main>', `<a href="https://youtu.be/${video}">Related video</a></main>`), video), null);
  assert.equal(parsePublisherTranscript(page('Sam Altman').replace('</main>', `<section data-transcript><p>Someone: ${quote}</p></section></main>`), video), null);
  const readTranscript = async () => ({ url: 'https://openai.com/example-transcript', ...parsePublisherTranscript(page('Sam Altman'), video)! });
  const result = await verifyCoreSourceCandidate(yt, now, { ...deps, readTranscript });
  assert.equal(result.kind, 'verified');
  if (result.kind === 'verified') {
    assert.equal(result.views[0].publishedAt, '2026-12-20');
    assert.equal(result.views[0].leaderId, 'leader-sam');
    assert.equal(result.views[0].videoTimestampSec, 62);
    assert.equal(result.views[0].evidenceQuote, quote);
  }
});

test('transcript reports, quotations and event calls to action are leads, not the host’s opinions', async () => {
  const host = 'Sam Altman';
  const text = [
    'Andrej Karpathy says AI models will become more capable over the next few years.',
    'As Jensen Huang put it, “AI models will make existing workflows obsolete.”',
    'You can sign up for the AI event and find the livestream link below.',
    'Will AI models make these processes less expensive?',
  ];
  const html = page(host).replace(quote, text.join(`</p><p>${host}: `));
  const transcript = parsePublisherTranscript(html, video);
  const result = await verifyCoreSourceCandidate(yt, now, { ...deps,
    readTranscript: async () => transcript && { ...transcript, url: 'https://openai.com/example-transcript' } });
  assert.notEqual(result.kind, 'verified');
  const mixed = parsePublisherTranscript(page(host).replace('</section>', `<p>${host}: ${text[0]}</p></section>`), video)!;
  const accepted = await verifyCoreSourceCandidate(yt, now, { ...deps,
    readTranscript: async () => ({ ...mixed, url: 'https://openai.com/example-transcript' }) });
  assert.equal(accepted.kind, 'verified');
  if (accepted.kind === 'verified') assert.deepEqual(accepted.views.map(v => v.evidenceQuote), [quote]);
});

test('a description or unregistered guest stays a lead; it is never assigned to the channel', async () => {
  assert.deepEqual(await verifyCoreSourceCandidate(yt, now, deps), { kind: 'missing_evidence', reason: 'missing_transcript' });
  const readTranscript = async () => ({ url: 'https://openai.com/example-transcript', ...parsePublisherTranscript(page('Unregistered Guest'), video)! });
  assert.deepEqual(await verifyCoreSourceCandidate(yt, now, { ...deps, readTranscript }), { kind: 'missing_evidence', reason: 'speaker_not_registered' });
});

test('X embed extracts the bound original paragraph without media links, never the quoted post', async () => {
  const body = { author_url: 'https://twitter.com/elonmusk', html: `<blockquote class="twitter-tweet"><p>${quote}
    <a href="https://t.co/image">pic.twitter.com/example</a></p><a href="https://twitter.com/elonmusk/status/500">December 24, 2026</a>
    <blockquote><p>Other person's words</p></blockquote></blockquote>` };
  const proof = await readCoreXEmbed(x, async () => Response.json(body), now);
  assert.deepEqual(proof, { id: '500', handle: 'elonmusk', utcDay: '2026-12-24', text: quote });
  assert.equal(await readCoreXEmbed(x, async () => Response.json({ ...body, author_url: 'https://twitter.com/another' }), now), null);
  assert.equal(await readCoreXEmbed(x, async () => Response.json({ ...body, html: body.html.replace('/status/500', '/status/501') }), now), null);
});

test('the public X proof propagates longer provider waits to the verification queue', async () => {
  let issued = false;
  let result: unknown;
  await runCoreVerificationTick(now, { platforms: ['x'], deps: { ...deps, readX: lease => readCoreXEmbed(lease,
    async () => new Response(null, { status: 429, headers: { 'Retry-After': '21600' } }), now) }, repo: {
    async claimVerification() { if (issued) return null; issued = true; return x; },
    async finishVerification(_lease, value) { result = value; return true; },
  } });
  const expected = new Date(now.getTime() + 21_600_000);
  assert.deepEqual(result, { kind: 'retryable', reason: 'rate_limited', nextAt: expected, notBefore: expected });
});

test('verification write failure preserves a known provider hold', async () => {
  let issued = false;
  const records: unknown[] = [];
  await runCoreVerificationTick(now, { platforms: ['x'], deps: { ...deps, readX: lease => readCoreXEmbed(lease,
    async () => new Response(null, { status: 429, headers: { 'Retry-After': '21600' } }), now) }, repo: {
    async claimVerification() { if (issued) return null; issued = true; return x; },
    async finishVerification(_lease, value) { records.push(value); if (records.length === 1) throw new Error('transaction rolled back'); return true; },
  } });
  const expected = new Date('2026-12-25T06:20:00Z');
  assert.deepEqual(records.at(-1), { kind: 'retryable', reason: 'write_failed', nextAt: expected, notBefore: expected });
});

test('missing transcripts get only the next three Beijing natural-day checks', () => {
  const days = [25, 26, 27, 28].map(day => nextTranscriptCheckAt(now, new Date(`2026-12-${day}T00:20:00Z`))?.toISOString() ?? null);
  assert.deepEqual(days, ['2026-12-26T00:15:00.000Z', '2026-12-27T00:15:00.000Z', '2026-12-28T00:15:00.000Z', null]);
});
