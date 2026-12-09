import { publicationDate } from './publicationWindow.ts';

export function selectBriefingUnread<T extends { createdAt: string }>(
  viewpoints: T[],
  publishedDate: (viewpoint: T) => string,
  range: { since?: string; oldestPublicationDate: string; generatedAt: string; includeRecent?: boolean },
): T[] {
  // The current client acknowledges the actual IDs it renders, not a creation-time cursor.
  if (range.includeRecent) return viewpoints.filter(viewpoint => publishedDate(viewpoint) >= range.oldestPublicationDate);
  const sinceMs = Date.parse(range.since ?? '');
  const snapshotMs = Date.parse(range.generatedAt);
  if (!Number.isFinite(sinceMs) || !Number.isFinite(snapshotMs) || sinceMs >= snapshotMs) return [];
  const sinceDate = publicationDate(new Date(sinceMs));
  return viewpoints.filter((viewpoint) => {
    const date = publishedDate(viewpoint);
    const recordedAt = Date.parse(viewpoint.createdAt);
    return recordedAt <= snapshotMs && date >= range.oldestPublicationDate &&
      (date > sinceDate || recordedAt > sinceMs);
  });
}
