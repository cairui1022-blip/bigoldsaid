import assert from 'node:assert/strict';
import test from 'node:test';
import { formatMarkdownCitation } from './format.ts';
import { publicSourceArchive } from './sourceEvidence.ts';
import type { ViewpointRecord } from '../types/research.ts';

function viewpoint(url: string, verified = true): ViewpointRecord {
  const publishedAt = '2026-11-08T08:00:00Z';
  return {
    id: 'viewpoint', leaderId: 'leader', rawContentId: 'source',
    summary: '一条对技术发展的判断', evidenceQuote: 'An observation.', evidenceTranslation: null,
    videoTimestampSec: null, screenshotUrl: null, sourceCitation: '引用记录', viewpointType: 'judgment',
    domainTag: '软件', timeHorizon: 'none', targetYear: null, reasoningPremise: null,
    verificationStatus: 'pending', verificationNote: null, verificationEvidenceUrl: null, verifiedAt: null,
    humanReviewed: false, archivedReviewSuppressed: false,
    publishedAt, createdAt: publishedAt, sourceDateVerified: verified,
    sourcePublishedDate: verified ? '2026-11-08' : null, dateDetails: null,
    leader: { id: 'leader', name: 'Sample Speaker', nameCn: null, title: 'Founder', company: 'Example',
      avatarInitials: 'SS', avatarTone: 'slate', avatarUrl: null, xHandle: 'sample' },
    source: { id: 'source', sourceUrl: url, platform: 'x', title: '材料', rawText: '' },
  };
}

test('a checked media report does not become a primary source or an X post in a copied citation', () => {
  const result = formatMarkdownCitation(viewpoint('https://publisher.org/coverage/x-post'));
  assert.match(result, /来源链接.*https:\/\/publisher\.org/);
  assert.doesNotMatch(result, /X 帖子|原始出处/);
});

test('an X post permalink can be identified without implying that its quote was checked', () => {
  const result = formatMarkdownCitation(viewpoint('https://mobile.twitter.com/sample/status/1893144426282004601?s=20', false));
  assert.match(result, /待核来源.*X 帖子/);
  assert.match(result, /引文待核/);
});

test('profile links and non-X lookalike hosts are not X post permalinks', () => {
  for (const url of ['https://x.com/sample', 'https://x.com.invalid/sample/status/1893144426282004601',
    'https://x.com@publisher.org/sample/status/1893144426282004601', 'https://x.com/sample/status/unavailable']) {
    assert.doesNotMatch(formatMarkdownCitation(viewpoint(url)), /X 帖子/, url);
  }
});

test('the archive presents the Buffett release without the unsupported legacy title', () => {
  const title = 'Warren Buffett Final Thanksgiving Letter to Berkshire Shareholders (Nov 16, 2026)';
  const archive = {
    sourceUrl: 'https://www.berkshirehathaway.com/news/nov1626.pdf',
    title, rawText: `${title}\n\nAn archived excerpt.`,
  };
  const shown = publicSourceArchive(archive);
  assert.match(shown.title ?? '', /Thanksgiving Message/);
  assert.doesNotMatch(shown.rawText, /Final Thanksgiving Letter/);
  assert.match(shown.rawText, /An archived excerpt\.$/);
  assert.equal(archive.title, title, 'public rendering must not change the shared source row');
  assert.deepEqual(publicSourceArchive({ ...archive, title: 'Editor title' }), {
    title: 'Editor title', rawText: archive.rawText,
  });
});
