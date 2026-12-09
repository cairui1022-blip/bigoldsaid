export const PUBLICATION_TIME_ZONE = 'Asia/Shanghai';

const publicationDateFormatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: PUBLICATION_TIME_ZONE,
});

export function publicationDate(date: Date) {
  return publicationDateFormatter.format(date);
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
