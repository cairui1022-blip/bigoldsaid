import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextTranscriptCheckAt, parsePublisherTranscript, verifyCoreSourceCandidate } from '../src/lib/coreSourceVerification.ts';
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

test('a description or unregistered guest stays a lead; it is never assigned to the channel', async () => {
  assert.deepEqual(await verifyCoreSourceCandidate(yt, now, deps), { kind: 'missing_evidence', reason: 'missing_transcript' });
  const readTranscript = async () => ({ url: 'https://openai.com/example-transcript', ...parsePublisherTranscript(page('Unregistered Guest'), video)! });
  assert.deepEqual(await verifyCoreSourceCandidate(yt, now, { ...deps, readTranscript }), { kind: 'missing_evidence', reason: 'speaker_not_registered' });
});

test('missing transcripts get only the next three Beijing natural-day checks', () => {
  const days = [25, 26, 27, 28].map(day => nextTranscriptCheckAt(now, new Date(`2026-12-${day}T00:20:00Z`))?.toISOString() ?? null);
  assert.deepEqual(days, ['2026-12-26T00:15:00.000Z', '2026-12-27T00:15:00.000Z', '2026-12-28T00:15:00.000Z', null]);
});
