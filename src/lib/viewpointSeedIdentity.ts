import { createHash } from 'node:crypto';

type SeedQuote = { leaderId: string; evidenceQuote: string; originalQuoteFingerprint: string | null };

export function seedQuoteKey(leaderId: string, quote: string) {
  return createHash('sha256').update(JSON.stringify([leaderId, quote])).digest('hex');
}

export function rememberSeedQuoteKey(row: SeedQuote, nextQuote?: string) {
  if (nextQuote === undefined || nextQuote === row.evidenceQuote) return undefined;
  return row.originalQuoteFingerprint ?? seedQuoteKey(row.leaderId, row.evidenceQuote);
}

export function existingSeedQuoteKeys(rows: SeedQuote[]) {
  const keys = new Set<string>();
  for (const row of rows) {
    keys.add(seedQuoteKey(row.leaderId, row.evidenceQuote));
    // A correction must not make the original entry look unseeded on restart.
    if (row.originalQuoteFingerprint) keys.add(row.originalQuoteFingerprint);
  }
  return keys;
}
