import assert from 'node:assert/strict';
import test from 'node:test';
import { formatNotebookMarkdown } from './format.ts';
import type { ResearchNotebookRecord } from '../types/research.ts';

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
