import assert from 'node:assert/strict';
import test from 'node:test';
import { matchGroundingChunk, quoteAttributedToSpeaker, quoteFoundInSource, resolvePublishedDate } from './autoCrawlVerify.ts';

const quote = 'We expect capacity to double before the end of next year.';
const window = { from: '2026-12-06', to: '2026-12-07' };

test('punctuation, case and spacing differences still count as the same quote', () => {
  const page = 'Remarks: “we expect   capacity to double, before the end of next year!” — transcript';
  assert.equal(quoteFoundInSource(quote, page), true);
});

test('a quote that is not on the page is not verified', () => {
  assert.equal(quoteFoundInSource(quote, 'An article about cooking pasta for a family dinner.'), false);
});

test('an excerpt joined with an ellipsis is verified when both halves are on the page', () => {
  const excerpt = 'We expect capacity to double before the end of next year … and prices will fall sharply afterwards.';
  const page = 'First: we expect capacity to double before the end of next year. Later: and prices will fall sharply afterwards.';
  assert.equal(quoteFoundInSource(excerpt, page), true);
});

test('half of a quote on the page is not enough', () => {
  const excerpt = 'We expect capacity to double before the end of next year and prices will fall sharply afterwards.';
  const page = 'We expect capacity to double before the end of next year.';
  assert.equal(quoteFoundInSource(excerpt, page), false);
});

test('a short quote must appear verbatim', () => {
  assert.equal(quoteFoundInSource('AI will win', 'Somebody said AI will win eventually.'), true);
  assert.equal(quoteFoundInSource('AI will win', 'AI loses this round.'), false);
});

test('an empty page never verifies a quote', () => {
  assert.equal(quoteFoundInSource(quote, ''), false);
});

test('a statement nested inside someone else’s quotation does not transfer attribution', () => {
  assert.equal(quoteAttributedToSpeaker(quote, `“The analyst said, ‘${quote}’” said Mei Chen.`, ['Mei Chen']), false);
  assert.equal(quoteAttributedToSpeaker(quote, `Mei Chen: The analyst said, ‘${quote}’`, ['Mei Chen']), false);
});

test('a direct quotation with a standard honorific still identifies the full speaker', () => {
  assert.equal(quoteAttributedToSpeaker(quote, `“${quote}” said Dr. Mei Chen, chief scientist.`, ['Mei Chen']), true);
});

test('the grounding result for the same link is matched even with tracking parameters', () => {
  const chunk = { title: 'Interview', url: 'https://example.com/interview?utm_source=search' };
  assert.deepEqual(matchGroundingChunk({ sourceTitle: 'Interview', sourceUrl: 'https://example.com/interview' }, [chunk]), chunk);
});

test('a matching title can supply the link when the item has none', () => {
  const chunk = { title: 'Interview with the researcher — full transcript', url: 'https://example.com/interview' };
  assert.deepEqual(matchGroundingChunk({ sourceTitle: 'Interview with the researcher', sourceUrl: null }, [chunk]), chunk);
});

test('an unrelated result is never borrowed as the source', () => {
  const chunks = [{ title: 'A completely different topic', url: 'https://example.com/unrelated' }];
  assert.equal(matchGroundingChunk({ sourceTitle: 'Interview with the researcher', sourceUrl: 'https://example.com/original' }, chunks), null);
  assert.equal(matchGroundingChunk({ sourceTitle: 'Interview with the researcher', sourceUrl: null }, []), null);
});

test('the date printed on the source wins over the claimed date', () => {
  assert.deepEqual(resolvePublishedDate('2026-12-07', '2026-12-06', window), { date: '2026-12-06' });
});

test('a source published outside the window is reported instead of backdated', () => {
  assert.deepEqual(resolvePublishedDate('2026-12-07', '2026-11-01', window), { date: null, reason: 'stale' });
  assert.deepEqual(resolvePublishedDate('2026-12-07', '2026-12-20', window), { date: null, reason: 'future' });
});

test('a plausible claimed date is not evidence when the source date is missing or impossible', () => {
  assert.deepEqual(resolvePublishedDate('2026-12-07', '', window), { date: null, reason: 'unverified' });
  assert.deepEqual(resolvePublishedDate('2026-12-07', '2026-02-30', window), { date: null, reason: 'unverified' });
});
