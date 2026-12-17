import type { TopicAvailability, TopicDailyAnalysisStatus, TopicSyncSummary } from '../types/topicWatch.ts';

const activeSyncStates = new Set<TopicSyncSummary['state']>(['waiting_first', 'waiting_daily', 'running', 'verifying', 'partial', 'failed']);

export function shouldPollTopicStatus(input: {
  availability?: TopicAvailability;
  topicEnabled: boolean;
  currentDay: boolean;
  section: 'pool' | 'analysis' | 'perspectives' | 'manage';
  sync?: TopicSyncSummary;
  analysis?: Pick<TopicDailyAnalysisStatus, 'retryPending'>;
}): boolean {
  return input.availability === 'ready' && input.topicEnabled && input.currentDay &&
    (input.section === 'pool' || input.section === 'analysis') &&
    (!input.sync || activeSyncStates.has(input.sync.state) || (input.sync.pendingCandidates ?? 0) > 0
      || input.analysis?.retryPending === true);
}
