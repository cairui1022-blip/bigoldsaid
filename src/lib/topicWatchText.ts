// Keep numeric signs, decimals, and magnitudes intact. Only discard formatting
// outside the statement when identifying the same quote across publications.
export const foldTopicText = (value: string) => value.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase();
export const topicStatementKey = (value: string) => foldTopicText(value).replace(/[.!?。！？]+$/u, '').trim();
const numberPattern = /[+−-]?\d+(?:[.,]\d+)*(?:\s*(?:%|万亿|[万亿兆]|(?:thousand|million|billion|trillion)\b|[kmb](?![a-z])))?/giu;
const priceAmountPrefix = /(?:\b(?:price target|target price|price|target)(?:\s+(?:is|was|of|at|will be))?|(?:价格目标|目标价|币价|价位|价格)(?:\s*(?:为|是|达到|至))?)\s*(?:[:：$¥€£]|(?:\b(?:usd|cny|hkd|eur)\b))?\s*$/iu;

export function containsTopicExcerpt(source: string, excerpt: string, requireNumber = false): boolean {
  const text = foldTopicText(source);
  const needle = foldTopicText(excerpt);
  if (!needle) return false;
  const numbers = [...text.matchAll(numberPattern)];
  for (let start = text.indexOf(needle); start >= 0; start = text.indexOf(needle, start + 1)) {
    const end = start + needle.length;
    if ((/^[a-z]/u.test(needle) && /[a-z]/u.test(text[start - 1] ?? '')) ||
        (/[a-z]$/u.test(needle) && /[a-z]/u.test(text[end] ?? ''))) continue;
    const overlapping = numbers.filter(number => number.index < end && number.index + number[0].length > start);
    if ((!requireNumber || overlapping.length > 0) && overlapping.every(number => number.index >= start && number.index + number[0].length <= end)) return true;
  }
  return false;
}

const currency = '(?:us\\$|[$¥€£]|(?:usd|cny|rmb|hkd|eur|gbp|(?:us )?dollars?|yuan|euros?)\\b|美元|人民币|港元|欧元|英镑|元)';
const beforeAmount = new RegExp(`${currency}\\s*$`, 'u');
const afterAmount = new RegExp(`^\\s*${currency}`, 'u');
const englishPriceCue = /\b(?:(?:price target|target price|(?:my|our) target)(?:\s+(?:is|will be)|\s*:)|(?:bitcoin|btc|price)\s+(?:could|may|might|will|would)\s+(?:reach|hit|(?:rise|fall|climb|drop) to|trade (?:at|above|below))|(?:expect|project|forecast)\s+(?:bitcoin|btc|(?:the )?price)\s+to\s+(?:reach|hit|(?:rise|fall) to))\s*$/u;
const chinesePriceCue = /(?:(?:价格目标|目标价格|目标价|币价目标)\s*(?:为|是|:)?|(?:预计|预测|预期)\s*(?:比特币(?:价格)?|币价|btc|bitcoin)?\s*(?<horizon>(?:到|在)?(?:今年底|明年底|年底|年末|20\d{2}年(?:底|末)?))?\s*(?:将|可能|有望)?\s*(?:达到|升至|涨至|跌至|突破|为|是)?)\s*$/u;
const historicalCue = /\b(?:yesterday|previously|last (?:year|month|week)|back then)\b|昨天|昨日|此前|曾经|去年/u;
const deniedOrReportedCue = /\b(?:not|never|no longer|unlikely|doubt|deny|denied|reject|according to|in the words of|said|says|stated|wrote|expects|believes|thinks|forecasts|predicts|estimated)\b|n['’]t\b|不(?:会|认为|预计|预期|预测|可能|太可能)|并非|否认|难以|转述|援引|引用|据.{1,32}(?:称|说|表示)/u;
const conditionCue = /^(?:(?:only if|if|assuming|provided(?: that)?|so long as)\s+|(?:如果|只要|若|假设|前提是)\s*)\S/u;
const explicitTrailingCondition = /^(?:(?:only if|assuming|provided(?: that)?|so long as)\s+|(?:只要|前提是)\s*)\S/u;
const asideCue = /\b(?:i|we|you|they)\s+(?:can|could|will|would|should|may|might)\s+(?:discuss|talk|mention|revisit|explain)\b|(?:我们|我|你)(?:还|也)?(?:可以|会|再)(?:讨论|聊|解释)/u;
const horizonAfterAmount = /^(?:(?:by|before|within)\s+(?:\d+\s+(?:days?|weeks?|months?|years?)|(?:the end of )?(?:this|next) (?:year|month|quarter|week)|december|january|february|march|april|may|june|july|august|september|october|november|20\d{2})(?:\s+20\d{2})?\b|(?:到|截至|至)(?:今年底|明年底|年底|年末|20\d{2}年(?:底|末)?))/u;

// Only expose structured fields for an unambiguous price prediction. The
// originating quote always remains available, including unsupported forms.
export function explicitTopicPriceForecast(quote: string) {
  const matches: { targets: string[]; units: string[]; horizons: string[]; conditions: string[] }[] = [];
  for (const sentence of foldTopicText(quote).split(/[;；。!?！？]+|(?<!\d)\.|\.(?!\d)/u)) {
    const clauses = sentence.split(/(?<!\d),|,(?!\d)/u).map(clause => clause.trim());
    for (const [index, clause] of clauses.entries()) {
      if (conditionCue.test(clause)) continue;
      // An attribution can come before a comma; a condition directly before
      // the target, on the other hand, is part of the original prediction.
      const qualifiers = clauses.slice(0, index).filter(part => !conditionCue.test(part)).join(' ');
      for (const amount of clause.matchAll(numberPattern)) {
        const left = clause.slice(0, amount.index), right = clause.slice(amount.index + amount[0].length);
        const leadingUnit = left.match(beforeAmount), trailingUnit = right.match(afterAmount);
        if (!leadingUnit && !trailingUnit) continue;
        const prefix = left.slice(0, leadingUnit?.index ?? left.length);
        const chinese = prefix.match(chinesePriceCue);
        if (historicalCue.test(prefix) || deniedOrReportedCue.test(`${qualifiers} ${prefix}`) || (!chinese && !englishPriceCue.test(prefix))) continue;
        const tail = right.slice(trailingUnit?.[0].length ?? 0).trim();
        if (/^(?:[-–~]|to\b|or\b|至|到|或)\s*(?:[$¥€£]|\d)/u.test(tail)) continue;
        const suffixHorizon = tail.match(horizonAfterAmount)?.[0];
        const conditionInTail = tail.slice(suffixHorizon?.length ?? 0).trim();
        const previous = clauses[index - 1], next = clauses[index + 1];
        const conditions = [previous, conditionInTail || (next && explicitTrailingCondition.test(next) ? next : '')]
          .filter(value => value && conditionCue.test(value) && !asideCue.test(value));
        matches.push({
          targets: [amount[0], `${leadingUnit?.[0] ?? ''}${amount[0]}`, `${amount[0]}${trailingUnit?.[0] ?? ''}`,
            `${leadingUnit?.[0] ?? ''}${amount[0]}${trailingUnit?.[0] ?? ''}`],
          units: [leadingUnit?.[0].trim(), trailingUnit?.[0].trim()].filter((value): value is string => !!value),
          horizons: [chinese?.groups?.horizon, suffixHorizon].filter((value): value is string => !!value),
          conditions,
        });
      }
    }
  }
  return matches.length === 1 ? matches[0] : undefined;
}

// Only label a contrast when the surrounding price statement is the same,
// including its units, timing and conditions. Distinct prose alone is not proof.
export function contrastingTopicPrices(left: string, right: string): boolean {
  const a = topicStatementKey(left), b = topicStatementKey(right);
  if (!/\b(?:price|target|trade above|trade below)\b|价格|币价|价位|目标价/u.test(a)) return false;
  const first = [...a.matchAll(numberPattern)], second = [...b.matchAll(numberPattern)];
  if (!first.length || first.length !== second.length || a.replace(numberPattern, '#') !== b.replace(numberPattern, '#')) return false;
  let changed = 0;
  for (const [index, match] of first.entries()) {
    const parts = (token: string) => token.match(/^([+−-]?\d+(?:[.,]\d+)*)(.*)$/u)!;
    const [, amount, units] = parts(match[0]);
    const [, otherAmount, otherUnits] = parts(second[index][0]);
    if (units.trim() !== otherUnits.trim()) return false;
    if (amount === otherAmount) continue;
    // Ambiguous localized numbers and changes to the horizon or assumptions
    // do not establish a difference in the stated price target.
    const asValue = (value: string) => /^[+−-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/u.test(value)
      ? Number(value.replaceAll(',', '').replace('−', '-')) : NaN;
    const x = asValue(amount), y = asValue(otherAmount);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    if (x !== y) {
      if (!priceAmountPrefix.test(a.slice(0, match.index))) return false;
      changed++;
    }
  }
  return changed === 1;
}
