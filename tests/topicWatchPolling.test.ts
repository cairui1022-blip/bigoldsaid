import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shouldPollTopicStatus } from '../src/lib/topicWatchPolling.ts';

const completed = {
  state: 'completed' as const,
  lastCompletedAt: null,
  latest: null,
  waitReason: null,
};

test('a failed summary that has a successful backup keeps polling while its retry is pending', () => {
  assert.equal(shouldPollTopicStatus({
    availability: 'ready', topicEnabled: true, currentDay: true, section: 'analysis',
    sync: completed, analysis: { retryPending: true },
  }), true);
});

test('a verifying summary keeps polling even before the pending count is populated', () => {
  assert.equal(shouldPollTopicStatus({
    availability: 'ready', topicEnabled: true, currentDay: true, section: 'pool',
    sync: { ...completed, state: 'verifying', pendingCandidates: 0 }, analysis: { retryPending: false },
  }), true);
});

test('a completed discovery run keeps polling while queued candidates still need verification', () => {
  assert.equal(shouldPollTopicStatus({
    availability: 'ready', topicEnabled: true, currentDay: true, section: 'analysis',
    sync: { ...completed, pendingCandidates: 2 }, analysis: { retryPending: false },
  }), true);
});

test('a paused topic and an exhausted failed summary stop background polling', () => {
  assert.equal(shouldPollTopicStatus({
    availability: 'ready', topicEnabled: false, currentDay: true, section: 'analysis',
    sync: { ...completed, state: 'paused' }, analysis: { retryPending: false },
  }), false);
  assert.equal(shouldPollTopicStatus({
    availability: 'ready', topicEnabled: true, currentDay: true, section: 'analysis',
    sync: completed, analysis: { retryPending: false },
  }), false);
});
