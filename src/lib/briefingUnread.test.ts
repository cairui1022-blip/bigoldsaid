import assert from 'node:assert/strict';
import { test } from 'node:test';
import { selectBriefingUnread } from './briefingUnread.ts';

const records = [
  { id: 'existing', published: '2026-12-08', createdAt: '2026-12-08T01:00:00.000Z' },
  { id: 'arrived-during-read', published: '2026-12-08', createdAt: '2026-12-08T01:00:00.001Z' },
  { id: 'backfill', published: '2026-11-25', createdAt: '2026-12-08T00:59:59.000Z' },
];

test('item-based unread candidates include a late commit even when its transaction predates the prior read', () => {
  const lateCommit = { id: 'committed-late', published: '2026-12-08', createdAt: '2026-12-08T00:57:00.000Z' };
  const ids = selectBriefingUnread([records[0], lateCommit, records[2]], record => record.published, {
    since: '2026-12-08T01:01:00.000Z', generatedAt: '2026-12-08T01:02:00.000Z',
    oldestPublicationDate: '2026-12-07', includeRecent: true,
  }).map(record => record.id);
  assert.deepEqual(ids, ['existing', 'committed-late']);
});

test('new arrivals are not acknowledged by the earlier snapshot', () => {
  const ids = (since: string, generatedAt: string) => selectBriefingUnread(records, record => record.published, {
    since, generatedAt, oldestPublicationDate: '2026-12-07',
  }).map(record => record.id);
  assert.deepEqual(ids('2026-12-07T10:00:00.000Z', '2026-12-08T01:00:00.000Z'), ['existing']);
  assert.deepEqual(ids('2026-12-08T01:00:00.000Z', '2026-12-08T01:01:00.000Z'), ['arrived-during-read']);
});
