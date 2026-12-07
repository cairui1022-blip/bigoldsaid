export const MIN_CREDIBILITY_SAMPLE = 5;

type Counts = { fulfilled: number; partiallyMet: number; delayed: number; falsified: number };
type Rate = 'accuracyRate' | 'delayRate';
type TrackRecord = Record<Rate, number | null> & { totalReviewed: number; upcomingCount: number; totalPredictions: number };

export function credibilityRates({ fulfilled, partiallyMet, delayed, falsified }: Counts): Record<Rate, number | null> {
  const total = fulfilled + partiallyMet + delayed + falsified;
  return total >= MIN_CREDIBILITY_SAMPLE
    ? { accuracyRate: Math.round((fulfilled + 0.5 * partiallyMet) / total * 100), delayRate: Math.round(delayed / total * 100) }
    : { accuracyRate: null, delayRate: null };
}

export function compareCredibilityRates(a: TrackRecord, b: TrackRecord, key: Rate): number {
  const rate = (row: TrackRecord) => row.totalReviewed >= MIN_CREDIBILITY_SAMPLE ? row[key] ?? -1 : -1;
  return rate(b) - rate(a) || b.totalReviewed - a.totalReviewed ||
    b.upcomingCount - a.upcomingCount || b.totalPredictions - a.totalPredictions;
}
