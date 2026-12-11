import assert from 'node:assert/strict';
import test from 'node:test';
import { formatNotebookMarkdown } from './format.ts';
import type { ResearchNotebookRecord, ViewpointRecord } from '../types/research.ts';

function notebook(itemType: 'chat' | 'roundtable' | 'viewpoint'): ResearchNotebookRecord {
  const date = '2026-12-04T00:00:00Z';
  return {
    id: 'notebook', title: 'AI 市场', thesisSummary: '调查', domainTag: 'AI与世界模型', createdAt: date, updatedAt: date,
    items: [{ id: 'item', notebookId: 'notebook', title: '样本', itemType, excerpt: '内容', viewpoint: null,
      viewpointId: null, personalNote: null, metadata: {}, createdAt: date }],
  };
}

test('exports identify AI dialogue and roundtable excerpts independently of the UI', () => {
  assert.match(formatNotebookMarkdown(notebook('chat')), /AI 推演 · 非本人言论/);
  assert.match(formatNotebookMarkdown(notebook('roundtable')), /AI 推演 · 非本人言论/);
  assert.doesNotMatch(formatNotebookMarkdown(notebook('viewpoint')), /AI 推演 · 非本人言论/);
});

test('exports news material as a paraphrase, including old automatically generated excerpts', () => {
  const record = notebook('viewpoint');
  const [item] = record.items;
  const quote = 'He said companies should submit safety evaluations before release.';
  const viewpoint: ViewpointRecord = {
    id: 'viewpoint', leaderId: 'leader', rawContentId: 'source', summary: '企业应提交安全评估',
    evidenceQuote: quote, evidenceTranslation: null, videoTimestampSec: null, screenshotUrl: null,
    sourceCitation: null, viewpointType: 'judgment', domainTag: 'AI与世界模型', timeHorizon: 'none',
    targetYear: null, reasoningPremise: null, verificationStatus: 'pending', verificationNote: null,
    verificationEvidenceUrl: null, verifiedAt: null, createdAt: record.createdAt, publishedAt: record.createdAt,
    sourceDateVerified: true, sourcePublishedDate: '2026-12-04',
    leader: { id: 'leader', name: 'Fixture Leader', nameCn: null, title: '', company: '', avatarInitials: '', avatarTone: '', avatarUrl: null, xHandle: null },
    source: { id: 'source', platform: 'news', sourceUrl: 'https://example.com/story', title: null, rawText: quote },
  };
  item.viewpoint = viewpoint;
  item.viewpointId = viewpoint.id;
  item.personalNote = '我自己的研判：仍需查找采访全文。';

  for (const legacyLabel of ['原声证据', '原始文案']) {
    item.excerpt = `收藏时的摘要\n${legacyLabel}：“${quote}”`;
    const markdown = formatNotebookMarkdown(record);
    assert.match(markdown, /收藏时的摘要\n媒体转述：He said/);
    assert.match(markdown, /^> 媒体转述.*：He said/m);
    assert.doesNotMatch(markdown, /(?:原声证据|原始文案)：|[“"]He said/);
    assert.match(markdown, /来源链接：https:\/\/example\.com\/story/);
    assert.ok(markdown.includes(item.personalNote));
  }

  item.excerpt = '自行整理\n原声证据：“不同的引文”';
  assert.ok(formatNotebookMarkdown(record).includes(item.excerpt), 'preserve manually authored excerpts');
});
