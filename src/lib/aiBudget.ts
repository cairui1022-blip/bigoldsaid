import { publicationDate } from './publicationWindow.ts';

type Audience = 'guest' | 'member';
type Caps = Record<Audience | 'instance', number>;
type Decision = 'ok' | 'actor' | 'instance';

export function readAiBudgetConfig(env: NodeJS.ProcessEnv): Caps {
  const read = (value: string | undefined, fallback: number) => {
    if (value === undefined || !/^\d+$/.test(value.trim())) return fallback;
    const n = Number(value);
    return Number.isSafeInteger(n) ? n : fallback;
  };
  return {
    guest: read(env.AI_GUEST_DAILY_UNITS, 8),
    member: read(env.AI_MEMBER_DAILY_UNITS, 40),
    instance: read(env.AI_INSTANCE_DAILY_UNITS, 800),
  };
}

export function createAiBudget(caps: Caps) {
  let day = '';
  let used = 0;
  const actors = new Map<string, number>();
  return {
    reserve(audience: Audience, id: string, units: number, now = Date.now()): Decision {
      const currentDay = publicationDate(new Date(now));
      if (currentDay !== day) {
        day = currentDay;
        used = 0;
        actors.clear();
      }
      const key = `${audience}:${id}`;
      const prior = actors.get(key) ?? 0;
      if (prior + units > caps[audience]) return 'actor';
      if (used + units > caps.instance) return 'instance';
      actors.set(key, prior + units);
      used += units;
      return 'ok';
    },
  };
}
