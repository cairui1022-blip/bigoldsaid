export const PUBLICATION_TIME_ZONE = 'Asia/Shanghai';

const publicationDateFormatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: PUBLICATION_TIME_ZONE,
});

export function publicationDate(date: Date) {
  return publicationDateFormatter.format(date);
}

export function validPublicationDay(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : null;
}

export function beijingDayBounds(day: string) {
  const start = new Date(`${day}T00:00:00+08:00`);
  const end = new Date(start.getTime() + 86_400_000);
  return { start, end };
}

export function publicationWindow(days: number, now = new Date()) {
  const day = publicationDate(now);
  const { start } = beijingDayBounds(day);
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return { start, end: now, timeZone: PUBLICATION_TIME_ZONE };
}
