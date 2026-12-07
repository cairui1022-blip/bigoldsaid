import { LEADER_SEARCH_ALIASES } from './leaderSearch.ts';
import type { ViewpointRecord } from '../types/research.ts';

type Candidate = Pick<ViewpointRecord, 'id' | 'summary' | 'evidenceQuote' | 'evidenceTranslation' |
  'reasoningPremise' | 'sourceDateVerified' | 'publishedAt'> & {
  leader: Pick<ViewpointRecord['leader'], 'name' | 'nameCn'>;
  embedding?: number[] | null;
};

const STOP_TERMS = new Set(['what', 'about', 'think', 'said', 'says', 'does', 'the', 'how', 'and', '怎么看', '怎么', '么看', '如何', '认为', '有何', '什么']);

// Discovery aliases also include companies, products, and topics (e.g. “世界模型”).
// Only personal names/nicknames are stripped from the topical query.
const PERSON_ONLY_ALIASES: Record<string, string[]> = {
  'Jensen Huang': ['黄仁勋', '老黄', '黄教主', '皮衣黄'],
  'Lisa Su': ['苏姿丰', '苏妈'],
  'Elon Musk': ['马斯克', '老马'],
  'Mark Zuckerberg': ['扎克伯格', '小扎'],
  'Cathie Wood': ['木头姐'],
  'Sam Altman': ['奥特曼', '山姆'],
  'Vitalik Buterin': ['v神'],
  'Sundar Pichai': ['皮查伊', '劈柴'],
  'Yann LeCun': ['杨立昆', '勒昆'],
  'Geoffrey Hinton': ['辛顿', 'ai教父'],
  'Warren Buffett': ['巴菲特', '股神'],
  'Yu Chengdong': ['余大嘴'],
  'Pony Ma': ['小马哥'],
  'Eddie Wu': ['吴妈'],
  'Donald Trump': ['特朗普', '川普', '懂王'],
  'Justin Sun': ['孙哥'],
};

const normalizeText = (value: string) => value.normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
const LATIN_OR_DIGIT = /[\p{Script=Latin}\p{N}]/u;

function splitRagQuery(question: string, pool: Candidate[]) {
  const people = new Map<string, Set<string>>();
  const add = (name: string, alias = name) => {
    const key = normalizeText(alias);
    if (!key) return;
    if (!people.has(key)) people.set(key, new Set());
    people.get(key)!.add(normalizeText(name));
  };
  for (const name of Object.keys(LEADER_SEARCH_ALIASES)) add(name);
  for (const [name, aliases] of Object.entries(PERSON_ONLY_ALIASES)) {
    for (const alias of aliases) add(name, alias);
  }
  for (const { leader } of pool) {
    add(leader.name);
    if (leader.nameCn) add(leader.name, leader.nameCn);
  }

  const names = new Set<string>();
  let topic = normalizeText(question);
  for (const [alias, canonicalNames] of [...people].sort(([a], [b]) => b.length - a.length)) {
    const literal = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const before = LATIN_OR_DIGIT.test(alias[0]) ? '(?<![\\p{Script=Latin}\\p{N}])' : '';
    const after = LATIN_OR_DIGIT.test(alias[alias.length - 1]) ? '(?![\\p{Script=Latin}\\p{N}])' : '';
    topic = topic.replace(new RegExp(`${before}${literal}${after}`, 'gu'), () => {
      for (const name of canonicalNames) names.add(name);
      return ' ';
    });
  }
  return { topic, names };
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const score = dot / (Math.sqrt(normA) * Math.sqrt(normB));
  return Number.isFinite(score) ? score : 0;
}

export function rankRagViewpoints<T extends Candidate>(question: string, pool: T[], embedding: number[] | null) {
  const { topic, names } = splitRagQuery(question, pool);
  const terms = new Set(topic.match(/[a-z0-9]{2,}/g) ?? []);
  for (const term of topic.match(/\p{Script=Han}+/gu) ?? []) {
    for (let i = 0; i < term.length - 1; i++) terms.add(term.slice(i, i + 2));
  }
  const scored: Array<{ vp: T; score: number }> = [];
  for (const vp of pool) {
    if (!vp.sourceDateVerified) continue;
    const text = [vp.summary, vp.evidenceQuote, vp.evidenceTranslation, vp.reasoningPremise].join(' ').normalize('NFKC').toLowerCase();
    const textWords = new Set(text.match(/[a-z0-9]{2,}/g) ?? []);
    let lexical = 0;
    for (const term of terms) {
      if (STOP_TERMS.has(term)) continue;
      if (/\p{Script=Han}/u.test(term)) {
        if (text.includes(term)) lexical += 0.12;
      } else if (textWords.has(term)) {
        lexical += 0.35;
      }
    }
    const semantic = embedding && vp.embedding ? cosineSimilarity(embedding, vp.embedding) : 0;
    if (lexical === 0 && semantic < 0.45) continue;
    const affinity = names.has(normalizeText(vp.leader.name)) ? 0.65 : 0;
    scored.push({ vp, score: lexical + Math.max(0, semantic) * 1.4 + affinity });
  }
  return scored.sort((a, b) => b.score - a.score || b.vp.publishedAt.localeCompare(a.vp.publishedAt)).slice(0, 10);
}
