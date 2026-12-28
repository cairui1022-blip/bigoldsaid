import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { FinishReason, UrlRetrievalStatus, type Content, type GenerateContentParameters, type GenerateContentResponse } from '@google/genai';
import { getSystemSetting, setSystemSetting } from '../db/users.ts';
import { AiServiceError } from './aiServiceError.ts';

const SETTINGS_KEY = 'deepseek_api_key';
const API_URL = 'https://api.deepseek.com';
const MODEL = 'deepseek-flash';
const CIPHER = 'aes-256-gcm';
const SETTINGS_TTL_MS = 30_000;

type EncryptedSetting = { value: string | null; expiresAt: number };
type SettingRead = {
  cached?: EncryptedSetting;
  pending?: { result: Promise<EncryptedSetting>; expiresAt: number };
};
let settingRead: SettingRead = {};

export type TextGenerationRequest = Omit<GenerateContentParameters, 'model' | 'contents'> & {
  contents: string | Content[];
};
export type TextGenerationResponse = Pick<GenerateContentResponse, 'text' | 'candidates'> & {
  webSearchCompleted?: boolean;
  webSearchSources?: Array<{
    url: string; title?: string; siteName?: string; snippet?: string; publishedAt?: string;
  }>;
};

function encryptionKey(): Buffer {
  const secret = process.env.AUTH_SESSION_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new AiServiceError('请先在服务器配置 AUTH_SESSION_SECRET，再保存 DeepSeek API Key。', 503, 'MODEL_ERROR');
  }
  return createHash('sha256').update('bigoldsaid:deepseek:v1:').update(secret).digest();
}

function readEncryptedKey(read: SettingRead): Promise<EncryptedSetting> {
  const now = performance.now();
  if (read.cached && read.cached.expiresAt > now) return Promise.resolve(read.cached);
  if (read.pending && read.pending.expiresAt > now) return read.pending.result;

  // The database may return an older snapshot after another instance has updated it.
  const expiresAt = now + SETTINGS_TTL_MS;
  const result = getSystemSetting(SETTINGS_KEY).then((value) => {
    const entry = { value, expiresAt };
    if (read === settingRead && read.pending?.result === result && expiresAt > performance.now()) read.cached = entry;
    return entry;
  }).finally(() => {
    if (read.pending?.result === result) read.pending = undefined;
  });
  read.pending = { result, expiresAt };
  return result;
}

export async function getDeepSeekCredential(): Promise<{ key: string | null; isCurrent: () => boolean }> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const read = settingRead;
    let entry: EncryptedSetting;
    try {
      entry = await readEncryptedKey(read);
    } catch (cause) {
      if (read !== settingRead) continue;
      throw new AiServiceError('暂时无法读取 DeepSeek 配置，请稍后重试。', 503, 'MODEL_ERROR', cause);
    }
    // Recheck this same snapshot immediately before dispatching an upstream attempt.
    const isCurrent = () => read === settingRead && entry.expiresAt > performance.now();
    if (!isCurrent()) continue;
    if (entry.value === null) return { key: null, isCurrent };
    try {
      const [iv, tag, encrypted] = entry.value.split('.').map((part) => Buffer.from(part, 'base64url'));
      const decipher = createDecipheriv(CIPHER, encryptionKey(), iv);
      decipher.setAuthTag(tag);
      const key = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
      return { key, isCurrent };
    } catch {
      throw new AiServiceError('无法读取 DeepSeek API Key，请在管理端重新保存。', 503, 'AUTH_ERROR');
    }
  }
  throw new AiServiceError('暂时无法读取 DeepSeek 配置，请稍后重试。', 503, 'MODEL_ERROR');
}

export async function getDeepSeekApiKey(): Promise<string | null> {
  return (await getDeepSeekCredential()).key;
}

async function writeEncryptedKey(value: string | null): Promise<void> {
  await setSystemSetting(SETTINGS_KEY, value);
  settingRead = {};
}

export async function saveDeepSeekApiKey(apiKey: string | null): Promise<void> {
  if (apiKey === null) {
    await writeEncryptedKey(null);
    return;
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv(CIPHER, encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(apiKey, 'utf8'), cipher.final()]);
  const models = await requestDeepSeek<{ data?: { id?: string }[] }>('/models', apiKey, 12_000);
  if (!models.data?.some((model) => model.id === MODEL)) {
    throw new AiServiceError('此 DeepSeek API Key 无法访问所需模型。', 422, 'AUTH_ERROR');
  }
  await writeEncryptedKey([iv, cipher.getAuthTag(), encrypted].map((part) => part.toString('base64url')).join('.'));
}

async function requestDeepSeek<T>(
  endpoint: '/models' | '/chat/completions',
  apiKey: string,
  timeoutMs: number,
  body?: object,
): Promise<T> {
  const signal = AbortSignal.timeout(timeoutMs);
  try {
    const response = await fetch(API_URL + endpoint, {
      method: body ? 'POST' : 'GET',
      headers: { Authorization: `Bearer ${apiKey}`, ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
      signal,
      redirect: 'error',
    });
    if ([401, 403].includes(response.status)) {
      throw new AiServiceError('DeepSeek API Key 无效或无权访问，请在管理端检查。', 422, 'AUTH_ERROR');
    }
    if (response.status === 402) {
      throw new AiServiceError('DeepSeek 账户余额不足。', 503, 'MODEL_ERROR');
    }
    if (response.status === 429) {
      throw new AiServiceError('DeepSeek 调用过于频繁，请稍后再试。', 429, 'RATE_LIMIT');
    }
    if ([408, 504].includes(response.status)) {
      throw new AiServiceError('DeepSeek 响应超时，请稍后再试。', 504, 'TIMEOUT');
    }
    if ([500, 502, 503, 529].includes(response.status)) {
      throw new AiServiceError('DeepSeek 暂不可用，请稍后再试。', 503, 'OVERLOADED');
    }
    if (!response.ok) {
      throw new AiServiceError('DeepSeek 无法处理此请求，请稍后再试。', 502, 'MODEL_ERROR');
    }
    return await response.json() as T;
  } catch (error) {
    if (error instanceof AiServiceError) throw error;
    if (signal.aborted) throw new AiServiceError('DeepSeek 响应超时，请稍后再试。', 504, 'TIMEOUT');
    if (error instanceof SyntaxError) throw new AiServiceError('DeepSeek 返回格式异常，请稍后再试。', 502, 'MODEL_ERROR');
    throw new AiServiceError('暂时无法连接 DeepSeek，请稍后再试。', 502, 'NETWORK_ERROR');
  }
}

type WebSource = {
  url: string; title?: string; site_name?: string; snippet?: string; published_at?: string;
};

type DeepSeekCompletion = {
  error?: unknown;
  choices?: Array<{
    finish_reason?: string;
    message?: {
      content?: string | null;
      annotations?: Array<{ url_citation?: WebSource }>;
      server_tool_calls?: Array<{
        calls?: Array<{ status?: string; type?: string; action?: { type?: string }; page?: WebSource; sources?: WebSource[] }>;
      }>;
    };
  }>;
};

export async function generateDeepSeekContent(
  apiKey: string, { contents, config }: TextGenerationRequest, timeoutMs: number,
): Promise<TextGenerationResponse> {
  const webSearch = config?.tools?.some((tool) => 'googleSearch' in tool);
  const readUrl = config?.tools?.some((tool) => 'urlContext' in tool);
  const tools = [
    ...(webSearch ? [{ type: 'deepseek_web_search' }] : []),
    ...(readUrl ? [{ type: 'deepseek_read_url' }] : []),
  ];
  const jsonOutput = config?.responseMimeType === 'application/json';
  const instructions = typeof config?.systemInstruction === 'string' ? [config.systemInstruction] : [];
  if (jsonOutput) {
    const schema = JSON.stringify(config?.responseSchema, (key, value: unknown) =>
      key === 'type' && typeof value === 'string' ? value.toLowerCase() : value);
    instructions.push(`Return only a JSON object matching this schema: ${schema ?? '{}'}`);
  }
  const messages = typeof contents === 'string' ? [{ role: 'user', content: contents }]
    : contents.map(({ role, parts }) => ({
      role: role === 'model' ? 'assistant' : 'user',
      content: parts?.map((part) => part.text ?? '').join('\n') ?? '',
    }));
  if (instructions.length > 0) messages.unshift({ role: 'system', content: instructions.join('\n\n') });

  const payload = await requestDeepSeek<DeepSeekCompletion>('/chat/completions', apiKey, timeoutMs, {
    model: MODEL,
    messages,
    thinking: { type: 'disabled' },
    max_tokens: config?.maxOutputTokens ?? 8192,
    ...(jsonOutput && tools.length === 0 && { response_format: { type: 'json_object' } }),
    ...(tools.length > 0 && { tools }),
  });
  const choice = payload?.choices?.[0];
  if (payload?.error || !choice || choice.finish_reason === 'length') {
    throw new AiServiceError('DeepSeek 未能返回完整结果，请稍后再试。', 502, 'MODEL_ERROR');
  }
  const text = typeof choice.message?.content === 'string' ? choice.message.content : '';
  if (!readUrl && !text.trim() && choice.finish_reason !== 'content_filter') {
    throw new AiServiceError('DeepSeek 未返回有效内容，请稍后再试。', 502, 'EMPTY_RESPONSE');
  }
  const calls = choice.message?.server_tool_calls?.flatMap((step) => step.calls ?? [])
    .filter((call) => call.status === 'completed') ?? [];
  const sourcePages = calls.flatMap((call) => [...(call.sources ?? []), ...(call.page ? [call.page] : [])]);
  const citations = choice.message?.annotations?.flatMap(({ url_citation }) => url_citation ? [url_citation] : []) ?? [];
  const sourceMap = new Map<string, NonNullable<TextGenerationResponse['webSearchSources']>[number]>();
  for (const source of [...sourcePages, ...citations]) {
    const url = source.url?.trim();
    if (!url || !/^https?:\/\//i.test(url)) continue;
    const previous = sourceMap.get(url);
    sourceMap.set(url, {
      url,
      title: source.title?.trim() || previous?.title,
      siteName: source.site_name?.trim() || previous?.siteName,
      snippet: source.snippet?.trim() || previous?.snippet,
      publishedAt: source.published_at?.trim() || previous?.publishedAt,
    });
  }
  const webSearchSources = [...sourceMap.values()];
  const groundingChunks = webSearchSources.map((source) => ({ web: { uri: source.url, title: source.title } }));
  const verifiedReads = calls.flatMap((call) => call.type === 'deepseek_read_url' && call.page?.url
    ? [{ retrievedUrl: call.page.url, urlRetrievalStatus: UrlRetrievalStatus.URL_RETRIEVAL_STATUS_SUCCESS }]
    : []);
  const webSearchCompleted = choice.finish_reason === 'stop' && calls.some(call =>
    call.type === 'deepseek_web_search' && call.action?.type === 'search');
  return {
    text: readUrl && verifiedReads.length === 0 ? '' : text,
    ...(webSearch && { webSearchCompleted, webSearchSources }),
    candidates: [{
      finishReason: choice.finish_reason === 'content_filter' ? FinishReason.SAFETY : undefined,
      groundingMetadata: { groundingChunks },
      ...(readUrl && { urlContextMetadata: { urlMetadata: verifiedReads } }),
    }],
  };
}
