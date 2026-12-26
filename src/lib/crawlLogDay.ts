export interface CrawlLogDayOverview {
  count: number;
  anomalies: number;
  discovered: number;
  output: number;
  firstAnomalyPage: number | null;
}

// Input must follow the same stable ordering as the paginated detail rows.
export function summarizeCrawlLogDay<T>(rows: readonly T[], pageSize: number, metrics: (row: T) => {
  anomaly: boolean; discovered: number; output: number;
}): CrawlLogDayOverview {
  const result: CrawlLogDayOverview = { count: rows.length, anomalies: 0, discovered: 0, output: 0, firstAnomalyPage: null };
  rows.forEach((row, index) => {
    const item = metrics(row);
    result.discovered += item.discovered;
    result.output += item.output;
    if (item.anomaly) {
      result.anomalies++;
      result.firstAnomalyPage ??= Math.floor(index / pageSize) + 1;
    }
  });
  return result;
}

export function peopleRunAnomaly(run: { status: string; errorMessage: string | null; leadersFailed: number }) {
  return run.status === 'failed' || run.status === 'interrupted' || !!run.errorMessage || run.leadersFailed > 0;
}

export function topicAttemptAnomaly(attempt: { status: string; coverage: readonly { status: string }[] }) {
  return ['failed', 'partial', 'cancelled'].includes(attempt.status)
    || attempt.coverage.some(source => source.status === 'read_limited' || source.status === 'search_failed');
}
