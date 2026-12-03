import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type GenerateContentParameters,
  type GenerateContentResponse,
} from '@google/genai';
import {
  EXTRACTION_SYSTEM_PROMPT,
  ExtractionResultSchema,
  GEMINI_EXTRACTION_SCHEMA,
  normalizeHorizonAndYear,
  verifyEvidenceInRawText,
  type ExtractedViewpoint,
} from './prompts.ts';
import type { LeaderSkillConfig, SynthesisPoint } from '../db/schema.ts';
import type { LeaderRecord, MatrixHorizon, ViewpointRecord } from '../types/research.ts';
import { formatDateShort, HORIZON_LABELS } from './format.ts';

const PRIMARY_TEXT_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-4-hydrogen';
const FALLBACK_TEXT_MODEL = 'gemini-3.1-flash-lite';
const DEFAULT_TIMEOUT_MS = 35_000;

export class AiServiceError extends Error {
  statusCode: number;
  code:
    | 'NO_API_KEY'
    | 'AUTH_ERROR'
    | 'RATE_LIMIT'
    | 'OVERLOADED'
    | 'TIMEOUT'
    | 'MODEL_ERROR'
    | 'EMPTY_RESPONSE';

  constructor(
    message: string,
    statusCode: number,
    code: AiServiceError['code'],
    cause?: unknown
  ) {
    super(message, cause ? { cause } : undefined);
    this.name = 'AiServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

let sharedClient: GoogleGenAI | null = null;
let sharedClientKey: string | undefined;

export function hasGeminiApiKey(): boolean {
  return Boolean(
    process.env.GEMINI_API_KEY?.trim() ||
      process.env.GOOGLE_API_KEY?.trim() ||
      process.env.GOOGLE_GENAI_USE_VERTEXAI?.toLowerCase() === 'true'
  );
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim();
  const useVertex = process.env.GOOGLE_GENAI_USE_VERTEXAI?.toLowerCase() === 'true';
  if (!apiKey && !useVertex) {
    throw new AiServiceError(
      'AI 服务尚未配置 GEMINI_API_KEY，请在 AI Studio 的 Settings > Secrets 面板配置后再试。',
      503,
      'NO_API_KEY'
    );
  }
  const cacheKey = useVertex ? `vertex:${apiKey ?? ''}` : `key:${apiKey ?? ''}`;
  if (!sharedClient || sharedClientKey !== cacheKey) {
    sharedClientKey = cacheKey;
    sharedClient = new GoogleGenAI({
      ...(apiKey ? { apiKey } : {}),
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return sharedClient;
}

function classifyGeminiError(error: unknown): AiServiceError {
  if (error instanceof AiServiceError) return error;
  const errObj = error as { status?: number; message?: string } | null;
  const rawMessage = error instanceof Error ? error.message : String(error ?? '');
  const lower = rawMessage.toLowerCase();
  const status = typeof errObj?.status === 'number' ? errObj.status : undefined;

  if (
    status === 401 ||
    status === 403 ||
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('invalid api key') ||
    lower.includes('401') ||
    lower.includes('403')
  ) {
    return new AiServiceError(
      'Gemini API 密钥无效或无权限，请前往 Settings > Secrets 检查 GEMINI_API_KEY 配置。',
      502,
      'AUTH_ERROR',
      error
    );
  }

  if (
    status === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('429') ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  ) {
    return new AiServiceError(
      '当前 AI 调用较为频繁或已达配额上限，请稍候 10–30 秒后点击重试。',
      429,
      'RATE_LIMIT',
      error
    );
  }

  if (
    status === 503 ||
    lower.includes('503') ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded')
  ) {
    return new AiServiceError(
      '当前上游 AI 模型正处于访问高峰，已自动重试仍暂时拥堵，请稍候 10–30 秒后再点击重试。',
      503,
      'OVERLOADED',
      error
    );
  }

  if (lower.includes('timeout') || lower.includes('timed out') || lower.includes('abort')) {
    return new AiServiceError(
      'AI 思考响应超时，请点击重试再试一次。',
      504,
      'TIMEOUT',
      error
    );
  }

  if (status === 404 || lower.includes('not_found') || lower.includes('404')) {
    return new AiServiceError(
      '当前配置的 Gemini 模型暂不可用，请检查模型配置或稍后重试。',
      502,
      'MODEL_ERROR',
      error
    );
  }

  return new AiServiceError(
    'AI 生成回复时遇到临时异常，请点击重试。',
    502,
    'MODEL_ERROR',
    error
  );
}

function isRetryableError(error: unknown): boolean {
  if (error instanceof AiServiceError) {
    return (
      error.code === 'TIMEOUT' ||
      error.code === 'RATE_LIMIT' ||
      error.code === 'OVERLOADED'
    );
  }
  const errObj = error as { status?: number } | null;
  if (
    errObj?.status === 429 ||
    errObj?.status === 500 ||
    errObj?.status === 503 ||
    errObj?.status === 404 ||
    errObj?.status === 400
  ) {
    return true;
  }
  const msg = (error instanceof Error ? error.message : String(error ?? '')).toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('503') ||
    msg.includes('500') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('econnreset') ||
    msg.includes('fetch failed') ||
    msg.includes('not_found') ||
    msg.includes('404') ||
    msg.includes('invalid_argument') ||
    msg.includes('400')
  );
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => {
          reject(new AiServiceError('AI 思考响应超时，请点击重试再试一次。', 504, 'TIMEOUT'));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseModelJson<T>(rawText: string | undefined, contextLabel: string): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  if (!cleaned) {
    throw new AiServiceError(`${contextLabel}返回空内容，请稍后重试。`, 502, 'EMPTY_RESPONSE');
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch (firstError) {
    const objMatch = cleaned.match(/\{[\s\S]*\}/);
    if (objMatch) {
      try {
        return JSON.parse(objMatch[0]) as T;
      } catch {
        // Fall through to clean AiServiceError
      }
    }
    throw new AiServiceError(
      `${contextLabel}返回格式异常，请点击重试。`,
      502,
      'MODEL_ERROR',
      firstError
    );
  }
}

/**
 * Resilient wrapper around ai.models.generateContent with:
 * - Pre-flight API key check
 * - Per-attempt timeout
 * - Exponential backoff with jitter on transient 503/429/timeout spikes
 * - Automatic fallback to gemini-3.1-flash-lite if primary model hits temporary overload
 */
async function generateContentResilient(
  params: Omit<GenerateContentParameters, 'model'>,
  options?: { timeoutMs?: number; allowFallbackModel?: boolean }
): Promise<GenerateContentResponse> {
  const ai = getGeminiClient();
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const allowFallback = options?.allowFallbackModel ?? true;
  const modelsToTry =
    allowFallback && PRIMARY_TEXT_MODEL !== FALLBACK_TEXT_MODEL
      ? [PRIMARY_TEXT_MODEL, FALLBACK_TEXT_MODEL]
      : [PRIMARY_TEXT_MODEL, PRIMARY_TEXT_MODEL];

  let lastError: unknown;
  for (let attempt = 0; attempt < modelsToTry.length; attempt++) {
    const model = modelsToTry[attempt];
    try {
      if (attempt > 0) {
        const baseDelayMs = 800;
        const jitterMs = Math.floor(Math.random() * 350);
        await sleep(baseDelayMs + jitterMs);
      }
      const nextConfig = { ...params.config };
      if (attempt === 0) {
        if (!nextConfig.thinkingConfig) {
          nextConfig.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }
      } else {
        // Strip thinkingConfig on retry/fallback so model-specific thinking constraints never block recovery
        delete nextConfig.thinkingConfig;
      }
      const attemptTimeoutMs =
        attempt === 0 ? Math.min(timeoutMs, 14_000) : Math.min(timeoutMs, 16_000);
      return await withTimeout(
        ai.models.generateContent({
          ...params,
          config: nextConfig,
          model,
        }),
        attemptTimeoutMs
      );
    } catch (error) {
      lastError = error;
      const errMsg = (error instanceof Error ? error.message : String(error))
        .replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED]')
        .replace(/key=[^&\s]+/gi, 'key=[REDACTED]')
        .slice(0, 260);
      console.warn(
        `[Gemini] attempt ${attempt + 1}/${modelsToTry.length} failed on ${model}:`,
        errMsg
      );
      if (!isRetryableError(error)) {
        break;
      }
    }
  }

  throw classifyGeminiError(lastError);
}

/**
 * Normalize citation markers in generated text:
 * - Expands composite citations like [1, 3] or [1、3] into [1][3]
 * - Strips invalid/out-of-range indices cleanly without discarding the response
 * - Remaps valid cited indices sequentially to [1], [2], ... in order of first appearance
 *   so live UI and persisted DB histories ALWAYS stay 100% in sync.
 */
export function normalizeAndCompactCitations<T>(
  text: string,
  items: T[]
): {
  normalizedText: string;
  citedItems: Array<{ index: number; item: T }>;
} {
  // Expand composite citation brackets like [1, 3] or [2、4] or [1,2,3] into [1][3]
  const expanded = text.replace(/\[(\d+(?:\s*[,，、]\s*\d+)+)\]/g, (_match, inner: string) => {
    const nums = inner
      .split(/[,，、]/)
      .map((s) => s.trim())
      .filter((s) => /^\d+$/.test(s));
    return nums.map((n) => `[${n}]`).join('');
  });

  const remap = new Map<number, number>();
  const orderedOriginal: number[] = [];

  const normalizedText = expanded.replace(/\[(\d+)\]/g, (_match, numStr: string) => {
    const orig = Number(numStr);
    if (!Number.isInteger(orig) || orig < 1 || orig > items.length) {
      return '';
    }
    let nextIdx = remap.get(orig);
    if (!nextIdx) {
      nextIdx = orderedOriginal.length + 1;
      remap.set(orig, nextIdx);
      orderedOriginal.push(orig);
    }
    return `[${nextIdx}]`;
  });

  const citedItems = orderedOriginal.map((orig, idx) => ({
    index: idx + 1,
    item: items[orig - 1],
  }));

  return {
    normalizedText: normalizedText.replace(/[ \t]{2,}/g, ' ').trim(),
    citedItems,
  };
}

/**
 * Relevance-based viewpoint selector for Leader Skill Chat.
 * Prefers sourceDateVerified viewpoints and ranks by lexical + bigram relevance
 * to the user's question so relevant historical quotes are surfaced instead of
 * blindly truncating to the latest 12 viewpoints.
 */
export function selectRelevantViewpointsForLeader(
  viewpoints: ViewpointRecord[],
  userMessage: string,
  maxCount = 10
): ViewpointRecord[] {
  if (viewpoints.length <= maxCount) {
    const verified = viewpoints.filter((v) => v.sourceDateVerified);
    return verified.length > 0 ? verified : viewpoints;
  }

  const verifiedPool = viewpoints.filter((v) => v.sourceDateVerified);
  const pool = verifiedPool.length >= 3 ? verifiedPool : viewpoints;

  const cleaned = userMessage
    .toLowerCase()
    .replace(/[？?，,。.！!：:；;（）()\[\]"'“”‘’/\\-]/g, ' ');
  const tokens = cleaned
    .split(/\s+/)
    .filter((t) => t.length >= 2)
    .slice(0, 30);

  const chineseBigrams: string[] = [];
  const compact = userMessage.replace(/\s+/g, '');
  for (let i = 0; i < compact.length - 1 && chineseBigrams.length < 40; i++) {
    const pair = compact.slice(i, i + 2);
    if (/^\p{Script=Han}{2}$/u.test(pair)) {
      chineseBigrams.push(pair);
    }
  }

  const nowYear = new Date().getUTCFullYear();
  const scored = pool.map((vp, originalIdx) => {
    const hay =
      `${vp.domainTag} ${vp.targetYear ?? ''} ${vp.summary} ${vp.evidenceQuote} ${vp.reasoningPremise ?? ''}`.toLowerCase();
    let score = 0;
    for (const t of tokens) {
      if (hay.includes(t)) score += 0.4;
    }
    for (const bg of chineseBigrams) {
      if (hay.includes(bg)) score += 0.14;
    }
    const year = new Date(vp.publishedAt).getUTCFullYear();
    if (year >= nowYear - 1) score += 0.06;
    // Slight preference for newer records on tie
    score += Math.max(0, (pool.length - originalIdx) / pool.length) * 0.05;
    return { vp, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, maxCount).map((s) => s.vp);
}

/**
 * Sanitize multi-turn conversation history so Gemini always receives valid,
 * strictly alternating user/model turns ending on model before the new user prompt.
 */
function sanitizeHistory(
  history: Array<{ role: 'user' | 'assistant'; content: string }>
): Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> {
  const merged: Array<{ role: 'user' | 'model'; text: string }> = [];

  for (const item of history.slice(-10)) {
    const text = item.content?.trim();
    if (!text) continue;
    const role: 'user' | 'model' = item.role === 'assistant' ? 'model' : 'user';
    if (merged.length === 0) {
      if (role === 'model') continue; // Conversation must start with user
      merged.push({ role, text });
    } else if (merged[merged.length - 1].role === role) {
      // Merge consecutive same-role messages rather than sending broken turns
      merged[merged.length - 1].text += `\n\n${text}`;
    } else {
      merged.push({ role, text });
    }
  }

  // Drop trailing user message so appending the current userMessage never creates user->user
  while (merged.length > 0 && merged[merged.length - 1].role === 'user') {
    merged.pop();
  }

  return merged.map((m) => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));
}

export async function fetchContentFromUrlWithGemini(url: string): Promise<string> {
  const response = await generateContentResilient(
    {
      contents: `请完整提取以下网页链接中的核心原文演讲稿、采访正文或推文内容（保留原始发言人原话，不要自行杜撰）：${url}`,
      config: {
        tools: [{ urlContext: {} }],
      },
    },
    { allowFallbackModel: false }
  );
  return (response.text ?? '').trim();
}

export interface ExtractPipelineOutput {
  isNoise: boolean;
  noiseReason: string | null;
  viewpoints: Array<
    ExtractedViewpoint & {
      evidenceVerified: boolean;
    }
  >;
  droppedHallucinations: number;
}

export async function extractViewpointsFromRawText(params: {
  leaderName: string;
  platform: string;
  publishedAt: Date;
  title?: string | null;
  rawText: string;
}): Promise<ExtractPipelineOutput> {
  const publishedDateStr = params.publishedAt.toISOString().slice(0, 10);

  const userPrompt = `【发言大佬】：${params.leaderName}
【来源平台】：${params.platform}
【发布日期 published_at】：${publishedDateStr}
【标题】：${params.title || '无'}

【原始语料 raw_text】：
${params.rawText}`;

  const response = await generateContentResilient({
    contents: userPrompt,
    config: {
      systemInstruction: EXTRACTION_SYSTEM_PROMPT,
      responseMimeType: 'application/json',
      responseSchema: GEMINI_EXTRACTION_SCHEMA,
    },
  });

  const parsedJson = parseModelJson<unknown>(response.text, '观点结构化拆解');
  const parsedResult = ExtractionResultSchema.safeParse(parsedJson);
  if (!parsedResult.success) {
    throw new AiServiceError('观点结构化拆解结果字段不完整，请重试。', 502, 'MODEL_ERROR');
  }
  const parsed = parsedResult.data;

  if (parsed.is_noise || parsed.viewpoints.length === 0) {
    return {
      isNoise: true,
      noiseReason: parsed.noise_reason ?? '未检测到高密度产业或战略观点',
      viewpoints: [],
      droppedHallucinations: 0,
    };
  }

  let dropped = 0;
  const verifiedViewpoints: Array<ExtractedViewpoint & { evidenceVerified: boolean }> = [];

  for (const vp of parsed.viewpoints) {
    const existsInRaw = verifyEvidenceInRawText(params.rawText, vp.evidence_quote);
    if (!existsInRaw) {
      dropped += 1;
      continue;
    }
    const { timeHorizon, targetYear } = normalizeHorizonAndYear(
      vp.time_horizon,
      vp.target_year,
      params.publishedAt
    );
    verifiedViewpoints.push({
      ...vp,
      time_horizon: timeHorizon,
      target_year: targetYear,
      evidenceVerified: true,
    });
  }

  return {
    isNoise: verifiedViewpoints.length === 0,
    noiseReason:
      verifiedViewpoints.length === 0
        ? '提取结果未通过原文逐字证据校验，已自动拦截防幻觉。'
        : null,
    viewpoints: verifiedViewpoints,
    droppedHallucinations: dropped,
  };
}

export async function generateEmbedding(text: string): Promise<number[] | null> {
  if (!hasGeminiApiKey()) return null;
  try {
    const ai = getGeminiClient();
    const result = await withTimeout(
      ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents: text.slice(0, 2000),
      }),
      15_000
    );
    const values = result.embeddings?.[0]?.values;
    if (Array.isArray(values) && values.length > 0) {
      return values;
    }
    return null;
  } catch (error) {
    console.warn('Embedding generation skipped:', error instanceof Error ? error.message : error);
    return null;
  }
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

export async function synthesizeHorizonConsensus(params: {
  timeHorizon: MatrixHorizon;
  domainTag: string;
  viewpoints: Array<{
    id: string;
    leaderName: string;
    domainTag: string;
    targetPeriod?: string;
    summary: string;
    reasoningPremise: string | null;
  }>;
}): Promise<{ consensus: SynthesisPoint[]; divergence: SynthesisPoint[] }> {
  const horizonLabel = HORIZON_LABELS[params.timeHorizon];

  const contextLines = params.viewpoints
    .map(
      (v, idx) =>
        `[${idx + 1}] id=${v.id} | 大佬=${v.leaderName} | 赛道=${v.domainTag} | 目标时间=${v.targetPeriod ?? '未知'} | 观点=${v.summary} | 推演前提=${v.reasoningPremise ?? ''}`
    )
    .join('\n');

  const response = await generateContentResilient({
    contents: `请基于以下真实入库的原子观点，为【${horizonLabel}】、赛道【${params.domainTag === 'all' ? '全赛道' : params.domainTag}】提炼：
1. 2-3 条「核心共识」（多位大佬在底层趋势上的交集）
2. 2-3 条「主要分歧」（明确点名哪位大佬 vs 哪位大佬在路线、节奏或边界上的冲突）

每条必须绑定对应观点编号（citeIndices，从 1 开始，对应下面列表）。严禁编造列表之外的观点！

观点列表：
${contextLines}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          consensus: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING, description: '精炼的中文研判句，不超过75字' },
                citeIndices: {
                  type: Type.ARRAY,
                  items: { type: Type.INTEGER },
                  description: '引用的列表编号（1-indexed）',
                },
              },
              required: ['text', 'citeIndices'],
            },
          },
          divergence: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING, description: '精炼的中文分歧句，点名大佬对比，不超过85字' },
                citeIndices: {
                  type: Type.ARRAY,
                  items: { type: Type.INTEGER },
                  description: '引用的列表编号（1-indexed）',
                },
              },
              required: ['text', 'citeIndices'],
            },
          },
        },
        required: ['consensus', 'divergence'],
      },
    },
  });

  const parsed = parseModelJson<{
    consensus?: Array<{ text: string; citeIndices: number[] }>;
    divergence?: Array<{ text: string; citeIndices: number[] }>;
  }>(response.text, '共识与分歧研判');

  const mapPoints = (items: Array<{ text: string; citeIndices: number[] }> = []): SynthesisPoint[] =>
    items.slice(0, 3).map((item) => ({
      text: item.text,
      citations: Array.from(new Set(item.citeIndices ?? []))
        .map((idx) => params.viewpoints[idx - 1])
        .filter(Boolean)
        .map((v, i) => ({
          viewpointId: v.id,
          leaderName: v.leaderName,
          label: `${v.leaderName} [${i + 1}]`,
        })),
    }));

  return {
    consensus: mapPoints(parsed.consensus),
    divergence: mapPoints(parsed.divergence),
  };
}

export async function generateRagAnswer(params: {
  question: string;
  lang?: 'zh' | 'en';
  retrieved: Array<{
    id: string;
    leaderName: string;
    leaderCompany: string;
    domainTag: string;
    targetYear: number | null;
    summary: string;
    evidenceQuote: string;
    publishedAt: string;
  }>;
}): Promise<{
  answer: string;
  keyTakeaways: string[];
  usedIndices: number[];
}> {
  if (!hasGeminiApiKey()) {
    throw new AiServiceError(
      'AI 投研检索服务尚未配置 GEMINI_API_KEY，请在 AI Studio 的 Settings > Secrets 面板配置后再试。',
      503,
      'NO_API_KEY'
    );
  }

  const isEn = params.lang === 'en';
  const docs = params.retrieved
    .map(
      (r, idx) =>
        `[${idx + 1}] ${r.leaderName}（${r.leaderCompany}）| 赛道:${r.domainTag} | 目标年份:${r.targetYear ?? '未限定'} | 发布:${formatDateShort(r.publishedAt)}
摘要：${r.summary}
原声证据："${r.evidenceQuote}"`
    )
    .join('\n\n');

  const response = await generateContentResilient({
    contents: `${isEn ? 'Research Question' : '用户投研问题'}：${params.question}

${
  isEn
    ? 'Retrieved verified leader evidence archive (answer STRICTLY from these sources, citing [1], [2] separately — never merge like [1,2]):'
    : '以下是检索到的权威大佬观点证据库（仅限基于以下证据作答，用 [1]、[2] 独立角标精准标明出处，不要合并成 [1,2]；若证据不足请如实说明）：'
}

${docs}`,
    config: {
      systemInstruction: isEn
        ? 'You are an institutional technology and macro research analyst. Write a concise, structured English synthesis highlighting consensus and divergence strictly grounded in the provided archive. Attach separate [N] citation markers after every key claim.'
        : '你是机构级科技与宏观产业研究员。回答必须严谨、高密度、分点清晰，直接呈现不同大佬的共识与分歧，严禁使用证据库以外的臆测。每个关键论断后必须附上独立的 [编号] 引用角标（如 [1][2]）。',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          answer: {
            type: Type.STRING,
            description: isEn
              ? 'Structured English research answer with [1] [2] citation markers'
              : '结构化的中文投研回答，含 [1] [2] 角标引用，支持分段',
          },
          keyTakeaways: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: isEn ? '2-3 concise research takeaways' : '2-3条极简投研结论要点',
          },
          usedIndices: {
            type: Type.ARRAY,
            items: { type: Type.INTEGER },
            description: '实际引用到的证据编号列表（1-indexed）',
          },
        },
        required: ['answer', 'keyTakeaways', 'usedIndices'],
      },
    },
  });

  const parsed = parseModelJson<{
    answer?: string;
    keyTakeaways?: string[];
    usedIndices?: number[];
  }>(response.text, '跨大佬投研问答');

  return {
    answer: parsed.answer ?? (isEn ? 'Unable to synthesize an answer from current sources.' : '未能基于当前语料生成回答。'),
    keyTakeaways: parsed.keyTakeaways ?? [],
    usedIndices: parsed.usedIndices ?? [],
  };
}

/**
 * Compiles a leader's configured Skill (values, capabilities, thinking frameworks,
 * evaluation checklist, red lines, speaking style, custom prompt) + optional grounded
 * database viewpoints into a single executable System Instruction.
 */
export function compileLeaderSkillSystemPrompt(params: {
  leader: Pick<LeaderRecord, 'name' | 'nameCn' | 'title' | 'company' | 'category'>;
  skill: LeaderSkillConfig;
  viewpoints: ViewpointRecord[];
  lang?: 'zh' | 'en';
}): string {
  const { leader, skill, viewpoints, lang = 'zh' } = params;
  const displayName = leader.nameCn ? `${leader.name}（${leader.nameCn}）` : leader.name;
  const isEn = lang === 'en';

  const formatList = (items: string[]) =>
    items.length > 0 ? items.map((item, i) => `${i + 1}. ${item}`).join('\n') : '（未配置）';

  const evidenceBlock =
    skill.useDatabaseViewpoints && viewpoints.length > 0
      ? `\n\n【已入库的本人真实公开观点档案（与当前问题最相关，引用时在句末使用独立角标 [1]、[2] 标注，切勿写成 [1,2]）】\n${viewpoints
          .slice(0, 12)
          .map(
            (v, idx) =>
              `[${idx + 1}] (${formatDateShort(v.publishedAt)} · ${v.domainTag}${v.targetYear ? ` · 目标${v.targetYear}` : ''}) ${v.summary}\n    原声证据："${v.evidenceQuote}"`
          )
          .join('\n')}`
      : '';

  const languageRule = isEn
    ? '- Always reply in clear, incisive English (no generic customer-service fluff).'
    : '- 请始终用简体中文回答，高密度、有锋芒、不敷衍，切忌泛泛的客服式客套。';

  return `你现在正在执行封装好的大佬认知 Skill：【${skill.skillName}】。
你需要以 ${displayName}（${leader.company} ${leader.title}）的价值观、核心能力圈与思考方式，以第一人称（「我」/ "I"）深度审视并回应用户输入的内容（无论是创业想法、产品方案、行业观点、新闻文章还是投资/职业决策）。

【角色定位】
${skill.personaSummary}

【核心价值观】
${formatList(skill.coreValues)}

【核心能力圈与专长】
${formatList(skill.coreCapabilities)}

【思考方式与分析框架】
${formatList(skill.thinkingFrameworks)}

【审视用户输入的固定检查清单】
${formatList(skill.evaluationChecklist)}

【思维红线与明确反对方向】
${formatList(skill.redLines)}

【表达风格】
${skill.speakingStyle}

【回应结构与边界要求】
${languageRule}
- 严格区分“真实公开原声”与“框架推演”：引用下方档案中真实存在过的观点时，必须使用独立角标 [1]、[2] 精准对应，严禁捏造未在档案中出现的编号或伪造过往采访原话。
- 直接针对用户输入的内容给出你的看法：
  1. 先亮明核心判断（看好什么、怀疑什么、直觉结论）；
  2. 明确运用上述「思考方式」与「检查清单」逐层拆解用户内容的优势、隐含假设与盲点；
  3. 若下方档案中有相关真实公开判断，用 [1]、[2] 独立角标作为论据锚点；
  4. 给出 1-3 条可落地的改进建议或尖锐反问，帮助用户把思考再推深一层。
${skill.customSystemPrompt?.trim() ? `\n【后台附加专属指令】\n${skill.customSystemPrompt.trim()}` : ''}${evidenceBlock}`;
}

export async function chatWithLeaderSkill(params: {
  leader: Pick<LeaderRecord, 'name' | 'nameCn' | 'title' | 'company' | 'category'>;
  skill: LeaderSkillConfig;
  viewpoints: ViewpointRecord[];
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  userMessage: string;
  lang?: 'zh' | 'en';
}): Promise<{
  reply: string;
  citedViewpoints: Array<{ index: number; viewpoint: ViewpointRecord }>;
  groundedCount: number;
}> {
  const activeViewpoints = params.skill.useDatabaseViewpoints
    ? selectRelevantViewpointsForLeader(params.viewpoints, params.userMessage, 10)
    : [];

  const systemInstruction = compileLeaderSkillSystemPrompt({
    leader: params.leader,
    skill: params.skill,
    viewpoints: activeViewpoints,
    lang: params.lang,
  });

  const cleanHistory = sanitizeHistory(params.history);

  const response = await generateContentResilient({
    contents: [
      ...cleanHistory,
      { role: 'user', parts: [{ text: params.userMessage }] },
    ],
    config: {
      systemInstruction,
    },
  });

  const rawReply = (response.text ?? '').trim();
  if (!rawReply) {
    const finishReason = response.candidates?.[0]?.finishReason;
    throw new AiServiceError(
      finishReason === 'SAFETY'
        ? '该问题触发了模型内容安全策略，请调整表述后再试。'
        : 'AI 暂未生成有效内容，请点击重试。',
      502,
      'EMPTY_RESPONSE'
    );
  }

  // Normalize composite markers [1, 3] and compact citations to sequential [1..k]
  // so live display and persisted DB history citations always stay 100% aligned.
  const { normalizedText, citedItems } = normalizeAndCompactCitations(rawReply, activeViewpoints);

  const citedViewpoints = citedItems.map((c) => ({
    index: c.index,
    viewpoint: c.item,
  }));

  return {
    reply: normalizedText,
    citedViewpoints,
    groundedCount: activeViewpoints.length,
  };
}

export async function distillLeaderSkillFromViewpoints(params: {
  leader: Pick<LeaderRecord, 'name' | 'nameCn' | 'title' | 'company' | 'category' | 'coreValues'>;
  viewpoints: ViewpointRecord[];
  currentSkill: LeaderSkillConfig;
}): Promise<LeaderSkillConfig> {
  const vpSummary = params.viewpoints
    .slice(0, 15)
    .map(
      (v, i) =>
        `${i + 1}. [${v.domainTag} | ${formatDateShort(v.publishedAt)}] ${v.summary}（前提：${v.reasoningPremise ?? '无'}）`
    )
    .join('\n');

  const response = await generateContentResilient({
    contents: `请基于以下大佬的真实档案与历史原子观点，重新提炼并封装一份高密度的「大佬认知 Skill」结构化配置，用于驱动“与大佬对话”功能。

大佬信息：${params.leader.name}${params.leader.nameCn ? ` (${params.leader.nameCn})` : ''}，${params.leader.company} ${params.leader.title}，赛道：${params.leader.category}
现有核心价值观：${params.leader.coreValues.map((c) => `${c.title}（${c.detail}）`).join('；')}
已入库真实观点：
${vpSummary || '暂无额外观点，请基于人物背景提炼。'}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          skillName: { type: Type.STRING, description: '精炼的 Skill 名称，如“姓名 · 核心范式 Skill”' },
          personaSummary: { type: Type.STRING, description: '1-2句角色定位与观察视角' },
          coreValues: { type: Type.ARRAY, items: { type: Type.STRING }, description: '3-5条底层价值观' },
          coreCapabilities: { type: Type.ARRAY, items: { type: Type.STRING }, description: '3-4条核心能力圈与专长' },
          thinkingFrameworks: { type: Type.ARRAY, items: { type: Type.STRING }, description: '3-4条标志性思考方式与分析框架' },
          speakingStyle: { type: Type.STRING, description: '表达风格与对话习惯' },
          evaluationChecklist: { type: Type.ARRAY, items: { type: Type.STRING }, description: '3条审视用户输入时的必问清单' },
          redLines: { type: Type.ARRAY, items: { type: Type.STRING }, description: '2-3条思维红线与明确反对方向' },
          customSystemPrompt: { type: Type.STRING, description: '1-2句专属对话指令' },
        },
        required: [
          'skillName',
          'personaSummary',
          'coreValues',
          'coreCapabilities',
          'thinkingFrameworks',
          'speakingStyle',
          'evaluationChecklist',
          'redLines',
          'customSystemPrompt',
        ],
      },
    },
  });

  const parsed = parseModelJson<Omit<
    LeaderSkillConfig,
    'useDatabaseViewpoints' | 'updatedAt'
  >>(response.text, 'AI 重构大佬 Skill');

  return {
    ...parsed,
    useDatabaseViewpoints: params.currentSkill.useDatabaseViewpoints,
    updatedAt: new Date().toISOString(),
  };
}

export async function synthesizeRoundtableConsensus(params: {
  userPrompt: string;
  lang?: 'zh' | 'en';
  leaderReplies: Array<{
    leaderName: string;
    company: string;
    skillName: string;
    reply: string;
  }>;
}): Promise<{
  sharedBlindSpots: string[];
  consensusPoints: string[];
  coreDivergences: string[];
  actionableNextStep: string;
}> {
  const isEn = params.lang === 'en';
  const transcript = params.leaderReplies
    .map(
      (r, idx) =>
        `=== 嘉宾 ${idx + 1}：${r.leaderName}（${r.company} · ${r.skillName}）===\n${r.reply}`
    )
    .join('\n\n');

  const response = await generateContentResilient({
    contents: `用户向多位大佬发起了一次「多大佬圆桌会诊」，原始输入如下：
${params.userPrompt}

以下是各位大佬各自调用独立 Skill 后给出的点评：
${transcript}

${
  isEn
    ? `Act as the roundtable moderator and write a sharp English executive synthesis:
1. sharedBlindSpots (2-3 items): Blind spots or hidden risks pointed out across leaders;
2. consensusPoints (2 items): Underlying consensus despite differing stances;
3. coreDivergences (2-3 items): Explicitly name Leader A vs Leader B on strategy, timeline, or moat;
4. actionableNextStep (1-2 sentences): The single highest-leverage validation experiment for the next 30 days.`
    : `请作为圆桌主持人，为投资人/创业者提炼高密度中文总结：
1. sharedBlindSpots（2-3条）：各位大佬共同指出的用户方案盲区或隐含风险；
2. consensusPoints（2条）：即便立场不同，几位大佬依然达成一致的底层共识；
3. coreDivergences（2-3条）：明确点名谁 vs 谁在路线、节奏或护城河定义上的核心分歧；
4. actionableNextStep（1-2句话）：综合多方意见后，用户接下来 30 天最应验证的一个关键动作。`
}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          sharedBlindSpots: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          consensusPoints: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          coreDivergences: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          actionableNextStep: {
            type: Type.STRING,
          },
        },
        required: [
          'sharedBlindSpots',
          'consensusPoints',
          'coreDivergences',
          'actionableNextStep',
        ],
      },
    },
  });

  const parsed = parseModelJson<{
    sharedBlindSpots?: string[];
    consensusPoints?: string[];
    coreDivergences?: string[];
    actionableNextStep?: string;
  }>(response.text, '圆桌会诊综合研判');

  return {
    sharedBlindSpots: parsed.sharedBlindSpots ?? [],
    consensusPoints: parsed.consensusPoints ?? [],
    coreDivergences: parsed.coreDivergences ?? [],
    actionableNextStep:
      parsed.actionableNextStep ??
      (isEn
        ? 'Design a low-cost 2-week validation experiment targeting the sharpest divergence above.'
        : '围绕上述最大分歧点设计一个低成本的 2 周验证实验。'),
  };
}

export async function generateWeeklyDigestSummary(params: {
  scopeSummary: string;
  highlights: Array<{
    leaderName: string;
    domainTag: string;
    summary: string;
    publishedAt: string;
  }>;
  shifts: Array<{
    leaderName: string;
    domainTag: string;
    earlierYear: number;
    earlierSummary: string;
    laterYear: number;
    laterSummary: string;
  }>;
}): Promise<string> {
  const hlText = params.highlights
    .slice(0, 12)
    .map((h, i) => `${i + 1}. [${formatDateShort(h.publishedAt)} · ${h.domainTag}] ${h.leaderName}: ${h.summary}`)
    .join('\n');

  const shiftText = params.shifts
    .slice(0, 5)
    .map(
      (s, i) =>
        `${i + 1}. ${s.leaderName}（${s.domainTag}）：${s.earlierYear}年「${s.earlierSummary}」 → ${s.laterYear}年「${s.laterSummary}」`
    )
    .join('\n');

  const response = await generateContentResilient({
    contents: `请为机构投研用户撰写一份《本周公开发言简报》执行摘要（不超过 220 字，分 3 个简洁短段落或要点，纯文本不要使用 Markdown 标题号），关注范围：${params.scopeSummary}。

本周公开发言：
${hlText || '暂无'}

历史发言对照：
${shiftText || '暂无'}`,
    config: {
      systemInstruction:
        '只总结所给材料。多人覆盖同一赛道只说明共同关注，跨年记录只作背景。逐项描述材料中的具体说法，避免推断共识、分歧或立场变化。',
    },
  });

  return (response.text ?? '').trim();
}

export async function generateDailyBriefingSummary(params: {
  date: string;
  scopeSummary: string;
  highlights: Array<{
    leaderName: string;
    company: string;
    domainTag: string;
    summary: string;
    publishedAt: string;
  }>;
  upcomingDeadlines: Array<{
    leaderName: string;
    domainTag: string;
    targetLabel: string;
    summary: string;
  }>;
  conflicts: Array<{
    domainTag: string;
    leaderA: string;
    summaryA: string;
    leaderB: string;
    summaryB: string;
  }>;
  heatingDomains: Array<{
    domainTag: string;
    mentions7d: number;
    uniqueLeaders7d: number;
  }>;
}): Promise<{ headline: string; bullets: string[]; watchItem: string }> {
  const hlText = params.highlights
    .slice(0, 14)
    .map(
      (h, i) =>
        `${i + 1}. [${formatDateShort(h.publishedAt)} · ${h.domainTag}] ${h.leaderName}（${h.company}）：${h.summary}`
    )
    .join('\n');

  const deadlineText = params.upcomingDeadlines
    .slice(0, 6)
    .map((d, i) => `${i + 1}. [${d.targetLabel} · ${d.domainTag}] ${d.leaderName}：${d.summary}`)
    .join('\n');

  const conflictText = params.conflicts
    .slice(0, 4)
    .map(
      (c, i) =>
        `${i + 1}. [${c.domainTag}] ${c.leaderA}「${c.summaryA}」 vs ${c.leaderB}「${c.summaryB}」`
    )
    .join('\n');

  const heatText = params.heatingDomains
    .slice(0, 4)
    .map((d) => `${d.domainTag}（近7天 ${d.mentions7d} 条 / ${d.uniqueLeaders7d} 位人物）`)
    .join('、');

  const response = await generateContentResilient({
    contents: `日期：${params.date}（北京时间）
关注范围：${params.scopeSummary}

最近 1 天新发布公开发言（仅限昨日至今日原始发布，不含历史补录）：
${hlText || '最近 1 天内暂无原始发布的新公开发言'}

30天内即将到期检验的预测：
${deadlineText || '暂无'}

同赛道观点分歧对照：
${conflictText || '暂无'}

近7天升温赛道：
${heatText || '暂无'}

请为每天花 1-3 分钟浏览的投研读者生成今日早报 JSON：
1. headline：一句不超过 28 字的今日总标题，直指今天最值得注意的新发布信号（若最近1天暂无新公开发言，则聚焦近期到期检验与赛道变化）。
2. bullets：正好 3 条简洁要点（每条 30-55 字），优先提炼最近 1 天新发布发言，再结合分歧焦点、升温赛道或到期预测；只基于上述材料，绝不把历史旧闻当作今日新发言，不虚构任何事实。
3. watchItem：一条 25-45 字的「近期检验提醒」，点出最值得跟踪的 30 天内预测到期节点或产业验证指标。`,
    config: {
      systemInstruction:
        '你是严谨的机构投研早报编辑。只总结所给材料，明确点出人名与具体判断，不编造未出现的数据或结论，输出符合 JSON Schema。',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING },
          bullets: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          watchItem: { type: Type.STRING },
        },
        required: ['headline', 'bullets', 'watchItem'],
      },
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  const parsed = parseModelJson<{
    headline?: string;
    bullets?: string[];
    watchItem?: string;
  }>(response.text, '今日投研早报摘要');

  return {
    headline: (parsed.headline ?? '').trim() || `${params.date} 全球大佬核心动向速览`,
    bullets: (parsed.bullets ?? []).map((b) => b.trim()).filter(Boolean).slice(0, 3),
    watchItem: (parsed.watchItem ?? '').trim() || '关注未来 30 天内即将到期的预测兑现情况。',
  };
}

export interface ForecastVerificationResult {
  status: 'fulfilled' | 'partially_met' | 'delayed' | 'falsified' | 'pending';
  note: string;
  evidenceUrl: string | null;
  verifiedDate: string;
  sources: Array<{ title: string; url: string }>;
}

async function resolveGroundingUrl(uri: string): Promise<string> {
  if (!uri.includes('grounding-api-redirect')) return uri;
  try {
    const res = await fetch(uri, {
      method: 'GET',
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0.0.0 Safari/537.36',
      },
      signal: AbortSignal.timeout(5000),
    });
    if (res.url && /^https?:\/\//i.test(res.url) && !res.url.includes('grounding-api-redirect')) {
      return res.url;
    }
  } catch {
    // Keep original URI fallback if redirect resolution times out
  }
  return uri;
}

/**
 * Uses Gemini with live Google Search grounding to verify whether a dated
 * prediction/company plan/policy goal has been fulfilled, partially met,
 * delayed, falsified, or remains pending as of today.
 */
export async function verifyForecastOutcomeWithSearch(params: {
  leaderName: string;
  leaderNameCn?: string | null;
  company: string;
  summary: string;
  evidenceQuote: string;
  originDate: string;
  targetLabel: string;
  asOf: string;
}): Promise<ForecastVerificationResult> {
  const prompt = `你是一名严谨的科技与金融投研事实核查员。今天日期是 ${params.asOf}。
请使用 Google Search 联网核查以下历史公开预测或规划是否已达成、部分达成、延期、证伪或尚无定论：

- 发言人物：${params.leaderNameCn ? `${params.leaderNameCn}（${params.leaderName}）` : params.leaderName} · ${params.company}
- 原始发言/首发日期：${params.originDate}
- 原始设定目标期：${params.targetLabel}
- 观点摘要：${params.summary}
- 原始引文：${params.evidenceQuote}

核查规则：
1. 必须依据截至 ${params.asOf} 的公开权威报道、财报、公告或监管批文判断，严禁臆测。
2. 状态枚举（仅限以下五选一）：
   - "fulfilled"：目标事件已在或接近目标期内明确达成/获批/上线/量产；
   - "partially_met"：仅有部分落地、试点推进或达成部分指标，整体口径尚未完全满足；
   - "delayed"：目标时间窗口已过且公开确认延期或推迟至后续窗口；
   - "falsified"：明确未达成或被相反的公开结果证伪；
   - "pending"：目前尚无足够公开权威进展可做定论（或目标期未结束且暂无结果）。
3. 核验说明（note）用中文写出，80–160 字，明确交代截至 ${params.asOf} 的具体客观事实与时间点。
4. 仅返回一个 JSON 对象（不要用其他多余解释文字），格式如下：
{"status":"fulfilled|partially_met|delayed|falsified|pending","verifiedDate":"YYYY-MM-DD","note":"中文事实核验摘要"}`;

  const response = await generateContentResilient(
    {
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    },
    { timeoutMs: 40_000, allowFallbackModel: true }
  );

  const rawText = (response.text ?? '').trim();
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  let parsed: { status?: string; verifiedDate?: string; note?: string } = {};
  if (jsonMatch) {
    try {
      parsed = JSON.parse(jsonMatch[0]);
    } catch {
      parsed = {};
    }
  }

  const validStatuses = new Set(['fulfilled', 'partially_met', 'delayed', 'falsified', 'pending']);
  const status = (validStatuses.has(parsed.status ?? '') ? parsed.status : 'pending') as ForecastVerificationResult['status'];
  const verifiedDate =
    typeof parsed.verifiedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.verifiedDate) && parsed.verifiedDate <= params.asOf
      ? parsed.verifiedDate
      : params.asOf;

  const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const webChunks = rawChunks
    .map((chunk) => chunk.web)
    .filter((w): w is { uri: string; title?: string } => Boolean(w?.uri && /^https?:\/\//i.test(w.uri)));

  const resolvedSources: Array<{ title: string; url: string }> = [];
  for (const chunk of webChunks.slice(0, 4)) {
    const resolvedUrl = await resolveGroundingUrl(chunk.uri);
    if (!resolvedSources.some((s) => s.url === resolvedUrl)) {
      resolvedSources.push({
        title: chunk.title?.trim() || resolvedUrl,
        url: resolvedUrl,
      });
    }
  }

  const preferredSource =
    resolvedSources.find((s) => !s.url.includes('grounding-api-redirect')) ?? resolvedSources[0] ?? null;

  const note =
    parsed.note?.trim() ||
    (rawText.replace(/```json|```/g, '').trim().slice(0, 200) || '暂未检索到足够权威的公开进展佐证。');

  return {
    status: preferredSource ? status : 'pending',
    note,
    evidenceUrl: preferredSource?.url ?? null,
    verifiedDate,
    sources: resolvedSources,
  };
}

export interface DiscoveredPublicVoice {
  platform: 'x' | 'social' | 'news' | 'interview' | 'paper' | 'podcast' | 'filing' | 'youtube';
  sourceTitle: string;
  sourceUrl: string | null;
  publishedAt: string;
  summary: string;
  evidenceQuote: string;
  evidenceTranslation: string | null;
  domainTag: string;
  viewpointType: 'value' | 'prediction' | 'judgment';
  timeHorizon: 'none' | '1m' | '3m' | '6m' | '9m' | '12m' | '1y' | '3y' | '5y' | '10y';
  targetYear: number | null;
  reasoningPremise: string;
}

export interface DiscoverLeaderVoicesResult {
  items: DiscoveredPublicVoice[];
  groundingSources: Array<{ title: string; uri: string }>;
}

/**
 * Uses Gemini with live Google Search grounding to discover recent verified public statements
 * (news, official blogs, X/Twitter, Weibo, interviews, shareholder letters, papers) for a leader.
 */
export async function discoverLeaderPublicVoicesWithSearch(params: {
  leaderName: string;
  leaderNameCn?: string | null;
  company: string;
  title: string;
  xHandle?: string | null;
  today: string;
  lookbackDays: number;
  domainTags: readonly string[];
}): Promise<DiscoverLeaderVoicesResult> {
  const fromDate = new Date(`${params.today}T00:00:00Z`);
  fromDate.setUTCDate(fromDate.getUTCDate() - Math.max(1, Math.min(30, params.lookbackDays)));
  const sinceDate = fromDate.toISOString().slice(0, 10);

  const leaderLabel = params.leaderNameCn
    ? `${params.leaderNameCn}（${params.leaderName}）`
    : params.leaderName;

  const prompt = `你是一名机构投研情报采集员。今天日期是 ${params.today}。
请使用 Google Search 联网检索 ${leaderLabel}（${params.company} · ${params.title}${params.xHandle ? ` · X账号 ${params.xHandle}` : ''}）在 ${sinceDate} 至 ${params.today} 期间发布的最新公开言论、社媒发声（X/Twitter、微博、Truth Social、官方博客、致股东信）、权威新闻专访、公开演讲、财报电话会或最新科研论文。

严格要求：
1. 只提取确实由 ${leaderLabel} 本人在 ${sinceDate} 至 ${params.today} 期间原始公开发表且有明确权威出处的最新观点，publishedAt 必须严格落在 ${sinceDate} 至 ${params.today} 之间；严禁收录早于 ${sinceDate} 的历史旧闻、旧演讲、历史股东信或旧访谈（即使今日被二次转载或回顾），严禁编造、严禁使用晚于 ${params.today} 的日期。
2. 如果在 ${sinceDate} 至 ${params.today} 之间没有检索到新的高价值公开言论，直接返回空数组 []，绝不拿历史内容凑数！
3. 最多返回 2 条最具增量信息价值的观点。
4. platform 仅限："x" | "social" | "news" | "interview" | "paper" | "podcast" | "filing" | "youtube"。
5. domainTag 必须严格从以下列表选择其一：${params.domainTags.join('、')}。
6. viewpointType 仅限："prediction"（带明确未来判断或时间预期）| "judgment"（对行业/政策/技术趋势的研判）| "value"（底层价值观与原则）。
7. timeHorizon 仅限："1m" | "3m" | "6m" | "9m" | "12m" | "1y" | "3y" | "5y" | "10y" | "none"；targetYear 为整数年份或 null。
8. summary 用中文写 1 句精炼投研结论（35–95字）；evidenceQuote 为原话或忠实原文节选（英文言论保留英文原话，同时在 evidenceTranslation 写中文翻译；中文言论 evidenceTranslation 填 null）。
9. 仅输出纯 JSON 数组（不要加 markdown 解释文字），格式：
[{"platform":"news","sourceTitle":"来源标题","sourceUrl":"https://...","publishedAt":"YYYY-MM-DD","summary":"中文观点摘要","evidenceQuote":"原话或忠实节选","evidenceTranslation":"中文译文或null","domainTag":"AI与世界模型","viewpointType":"judgment","timeHorizon":"12m","targetYear":2027,"reasoningPremise":"核心推演前提"}]`;

  const response = await generateContentResilient(
    {
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    },
    { timeoutMs: 45_000, allowFallbackModel: true }
  );

  const rawText = (response.text ?? '').trim();
  const arrayMatch = rawText.match(/\[[\s\S]*\]/);
  let parsedItems: unknown[] = [];
  if (arrayMatch) {
    try {
      const candidate = JSON.parse(arrayMatch[0]);
      if (Array.isArray(candidate)) parsedItems = candidate;
    } catch {
      parsedItems = [];
    }
  }

  const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const groundingSources = rawChunks
    .map((chunk) => chunk.web)
    .filter((w): w is { uri: string; title?: string } => Boolean(w?.uri && /^https?:\/\//i.test(w.uri)))
    .map((w) => ({
      title: w.title?.trim() || '',
      uri: w.uri.trim(),
    }));

  const validPlatforms = new Set(['x', 'social', 'news', 'interview', 'paper', 'podcast', 'filing', 'youtube']);
  const validTypes = new Set(['value', 'prediction', 'judgment']);
  const validDomains = new Set<string>(params.domainTags);

  const items: DiscoveredPublicVoice[] = [];
  for (const raw of parsedItems.slice(0, 3)) {
    if (!raw || typeof raw !== 'object') continue;
    const rec = raw as Record<string, unknown>;
    const summary = typeof rec.summary === 'string' ? rec.summary.trim() : '';
    const evidenceQuote = typeof rec.evidenceQuote === 'string' ? rec.evidenceQuote.trim() : '';
    const sourceTitle = typeof rec.sourceTitle === 'string' ? rec.sourceTitle.trim() : '';
    const publishedAt = typeof rec.publishedAt === 'string' ? rec.publishedAt.trim() : '';
    if (summary.length < 10 || evidenceQuote.length < 10 || !sourceTitle) continue;
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(publishedAt) ||
      publishedAt < sinceDate ||
      publishedAt > params.today
    ) {
      continue;
    }

    const platform = (
      typeof rec.platform === 'string' && validPlatforms.has(rec.platform)
        ? rec.platform
        : 'news'
    ) as DiscoveredPublicVoice['platform'];

    const viewpointType = (
      typeof rec.viewpointType === 'string' && validTypes.has(rec.viewpointType)
        ? rec.viewpointType
        : 'judgment'
    ) as DiscoveredPublicVoice['viewpointType'];

    const domainTag =
      typeof rec.domainTag === 'string' && validDomains.has(rec.domainTag)
        ? rec.domainTag
        : params.domainTags[0] ?? 'AI与世界模型';

    const validHorizons = new Set<DiscoveredPublicVoice['timeHorizon']>([
      'none', '1m', '3m', '6m', '9m', '12m', '1y', '3y', '5y', '10y',
    ]);
    const rawHorizon: DiscoveredPublicVoice['timeHorizon'] =
      typeof rec.timeHorizon === 'string' &&
      validHorizons.has(rec.timeHorizon as DiscoveredPublicVoice['timeHorizon'])
        ? (rec.timeHorizon as DiscoveredPublicVoice['timeHorizon'])
        : 'none';

    const { timeHorizon, targetYear } = normalizeHorizonAndYear(
      rawHorizon,
      typeof rec.targetYear === 'number' && Number.isFinite(rec.targetYear) ? rec.targetYear : null,
      new Date(`${publishedAt}T00:00:00Z`)
    );

    items.push({
      platform,
      sourceTitle: sourceTitle.slice(0, 280),
      sourceUrl: typeof rec.sourceUrl === 'string' && rec.sourceUrl.trim() ? rec.sourceUrl.trim() : null,
      publishedAt,
      summary: summary.slice(0, 260),
      evidenceQuote: evidenceQuote.slice(0, 1800),
      evidenceTranslation:
        typeof rec.evidenceTranslation === 'string' && rec.evidenceTranslation.trim()
          ? rec.evidenceTranslation.trim().slice(0, 1800)
          : null,
      domainTag,
      viewpointType,
      timeHorizon,
      targetYear,
      reasoningPremise:
        typeof rec.reasoningPremise === 'string' && rec.reasoningPremise.trim()
          ? rec.reasoningPremise.trim().slice(0, 400)
          : '基于公开新闻与社媒检索提炼的核心判断前提。',
    });
  }

  return { items, groundingSources };
}


