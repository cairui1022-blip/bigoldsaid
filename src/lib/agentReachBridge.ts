import { spawn } from 'node:child_process';
import { access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { z } from 'zod';

export type AgentReachFailure = 'timeout' | 'network' | 'access_denied' | 'rate_limited' | 'not_found' | 'unsupported_format' | 'too_large' | 'unknown';

export interface AgentReachV2exRaw {
  topic: { id?: number; url?: string; content?: string; created?: number; member?: { username?: string } };
  replies: { content?: string; created?: number; member?: { username?: string } }[];
}

export interface AgentReachItem {
  title?: string;
  url?: string;
  author?: string;
  publishedAt?: string;
  text?: string;
  raw?: AgentReachV2exRaw;
}

export interface AgentReachResponse {
  channel: 'web' | 'github' | 'v2ex';
  action: 'search' | 'read';
  backend?: string;
  items: AgentReachItem[];
}

export type AgentReachRequest =
  | { channel: 'web'; action: 'search'; query: string; limit?: number; timeoutMs?: number }
  | { channel: 'github' | 'v2ex'; action: 'read'; target: string; timeoutMs?: number };

export type AgentReachInvoke = (request: AgentReachRequest) => Promise<AgentReachResponse>;

export class AgentReachError extends Error {
  code: string;
  failure: AgentReachFailure;
  constructor(code: string, failure: AgentReachFailure) {
    super(`Agent-Reach request failed: ${failure}`);
    this.name = 'AgentReachError';
    this.code = code;
    this.failure = failure;
  }
}

const MAX_OUTPUT_BYTES = 2 * 1024 * 1024;
const MAX_ERROR_BYTES = 32 * 1024;
const MAX_TEXT_CHARS = 200_000;
const MAX_ITEMS = 20;
const DEFAULT_TIMEOUT_MS = 20_000;

const envelopeSchema = z.object({
  schema_version: z.literal(1),
  ok: z.boolean(),
  channel: z.string().nullable(),
  action: z.string().nullable(),
  backend: z.string().nullable().optional(),
  items: z.array(z.unknown()).max(MAX_ITEMS),
  error: z.object({
    code: z.string().max(80),
    message: z.string().max(1000).optional(),
    hint: z.string().max(1000).optional(),
  }).nullable().optional(),
}).passthrough();

const v2exRawSchema = z.object({
  topic: z.object({
    id: z.number().int().optional(),
    url: z.string().max(500).optional(),
    content: z.string().max(MAX_TEXT_CHARS).optional(),
    created: z.number().int().optional(),
    member: z.object({ username: z.string().max(100).optional() }).optional(),
  }).passthrough(),
  replies: z.array(z.object({
    content: z.string().max(MAX_TEXT_CHARS).optional(),
    created: z.number().int().optional(),
    member: z.object({ username: z.string().max(100).optional() }).optional(),
  }).passthrough()).max(200),
}).passthrough();

function failureForCode(code: string): AgentReachFailure {
  if (code === 'TIMEOUT') return 'timeout';
  if (code === 'RATE_LIMITED') return 'rate_limited';
  if (code === 'NOT_FOUND') return 'not_found';
  if (code === 'NEED_LOGIN' || code === 'PLATFORM_BLOCKED') return 'access_denied';
  if (code === 'BAD_INPUT') return 'unsupported_format';
  return 'network';
}

function optionalString(value: unknown, limit: number) {
  return typeof value === 'string' && value.length <= limit ? value : undefined;
}

function cleanV2exRaw(value: unknown): AgentReachV2exRaw | undefined {
  const parsed = v2exRawSchema.safeParse(value);
  if (!parsed.success) return undefined;
  const topic = parsed.data.topic;
  return {
    topic: {
      ...(topic.id !== undefined && { id: topic.id }),
      ...(optionalString(topic.url, 500) && { url: topic.url }),
      ...(optionalString(topic.content, MAX_TEXT_CHARS) && { content: topic.content }),
      ...(topic.created !== undefined && { created: topic.created }),
      ...(optionalString(topic.member?.username, 100) && { member: { username: topic.member!.username } }),
    },
    replies: parsed.data.replies.map(reply => ({
      ...(optionalString(reply.content, MAX_TEXT_CHARS) && { content: reply.content }),
      ...(reply.created !== undefined && { created: reply.created }),
      ...(optionalString(reply.member?.username, 100) && { member: { username: reply.member!.username } }),
    })),
  };
}

/** Parse the public JSON envelope without preserving untrusted upstream fields. */
export function parseAgentReachEnvelope(raw: string, channel: AgentReachRequest['channel'], action: AgentReachRequest['action']): AgentReachResponse {
  let decoded: unknown;
  try { decoded = JSON.parse(raw.trim()); }
  catch { throw new AgentReachError('BAD_OUTPUT', 'unsupported_format'); }
  const parsed = envelopeSchema.safeParse(decoded);
  if (!parsed.success || parsed.data.channel !== channel || parsed.data.action !== action) {
    throw new AgentReachError('BAD_OUTPUT', 'unsupported_format');
  }
  if (!parsed.data.ok) {
    const code = parsed.data.error?.code ?? 'UPSTREAM_BROKEN';
    throw new AgentReachError(code, failureForCode(code));
  }
  const items = parsed.data.items.map((value): AgentReachItem | undefined => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
    const item = value as Record<string, unknown>;
    const title = optionalString(item.title, 500);
    const url = optionalString(item.url, 2000);
    const author = optionalString(item.author, 200);
    const publishedAt = optionalString(item.published_at, 100);
    const text = channel === 'web' ? undefined : optionalString(item.text, MAX_TEXT_CHARS);
    const raw = channel === 'v2ex' ? cleanV2exRaw(item.raw) : undefined;
    return {
      ...(title && { title }),
      ...(url && { url }),
      ...(author && { author }),
      ...(publishedAt && { publishedAt }),
      ...(text && { text }),
      ...(raw && { raw }),
    };
  }).filter((item): item is AgentReachItem => item !== undefined);
  return {
    channel, action,
    ...(optionalString(parsed.data.backend, 100) && { backend: parsed.data.backend ?? undefined }),
    items,
  };
}

function publicGithubIssueUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname.toLowerCase() === 'github.com' && !url.username && !url.password &&
      !url.port && /^\/[\w.-]+\/[\w.-]+\/(?:issues|pull)\/\d{1,20}$/u.test(url.pathname) ? url : null;
  } catch { return null; }
}

function publicV2exTopicUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && ['v2ex.com', 'www.v2ex.com'].includes(url.hostname.toLowerCase()) &&
      !url.username && !url.password && !url.port && /^\/t\/\d{1,20}\/?$/u.test(url.pathname) ? url : null;
  } catch { return null; }
}

export function buildAgentReachArgs(request: AgentReachRequest): string[] {
  const timeoutMs = Math.max(1_000, Math.min(request.timeoutMs ?? DEFAULT_TIMEOUT_MS, 30_000));
  const cliTimeout = Math.max(1, Math.floor((timeoutMs - 1_000) / 1000));
  if (request.channel === 'web' && request.action === 'search') {
    const query = request.query.replace(/[\u0000-\u001f\u007f]/gu, ' ').replace(/\s+/gu, ' ').trim().slice(0, 300);
    if (!query) throw new AgentReachError('BAD_INPUT', 'unsupported_format');
    const limit = Math.max(1, Math.min(request.limit ?? 8, 12));
    return ['web', 'search', query, '--limit', String(limit), '--backend', 'exa', '--timeout', String(cliTimeout)];
  }
  if (request.channel === 'github' && request.action === 'read') {
    const url = publicGithubIssueUrl(request.target);
    if (!url) throw new AgentReachError('BAD_INPUT', 'unsupported_format');
    url.hash = ''; url.search = '';
    return ['github', 'read', url.href, '--backend', 'github-api', '--timeout', String(cliTimeout)];
  }
  if (request.channel === 'v2ex' && request.action === 'read') {
    const url = publicV2exTopicUrl(request.target);
    if (!url) throw new AgentReachError('BAD_INPUT', 'unsupported_format');
    url.hash = ''; url.search = '';
    if (url.hostname.toLowerCase() === 'v2ex.com') url.hostname = 'www.v2ex.com';
    return ['v2ex', 'read', url.href, '--backend', 'v2ex-api', '--timeout', String(cliTimeout)];
  }
  throw new AgentReachError('BAD_INPUT', 'unsupported_format');
}

export function agentReachConfigured(): boolean {
  if (process.env.AGENT_REACH_ENABLED !== '1') return false;
  return !!(process.env.AGENT_REACH_BIN?.trim() || process.env.AGENT_REACH_PYTHON?.trim());
}

function childEnvironment() {
  const env: NodeJS.ProcessEnv = {
    PATH: process.env.PATH ?? '/usr/local/bin:/usr/bin:/bin',
    HOME: process.env.AGENT_REACH_HOME?.trim() || process.env.HOME || '',
    LANG: process.env.LANG || 'C.UTF-8',
    LC_ALL: process.env.LC_ALL || 'C.UTF-8',
    PYTHONIOENCODING: 'utf-8',
    PYTHONDONTWRITEBYTECODE: '1',
  };
  if (!env.HOME) throw new AgentReachError('NEED_SETUP', 'unsupported_format');
  for (const key of ['TZ', 'SSL_CERT_FILE', 'SSL_CERT_DIR', 'HTTP_PROXY', 'HTTPS_PROXY', 'NO_PROXY', 'http_proxy', 'https_proxy', 'no_proxy']) {
    if (process.env[key]) env[key] = process.env[key];
  }
  const source = process.env.AGENT_REACH_ROOT?.trim();
  if (source) env.PYTHONPATH = source;
  // Forward only an explicitly dedicated pull-only GitHub token, never app secrets.
  const githubToken = process.env.AGENT_REACH_GITHUB_TOKEN?.trim();
  if (githubToken) env.GH_TOKEN = env.GITHUB_TOKEN = githubToken;
  return env;
}

async function executableConfig() {
  const direct = process.env.AGENT_REACH_BIN?.trim();
  if (direct) {
    if (!direct.startsWith('/')) throw new AgentReachError('NEED_SETUP', 'unsupported_format');
    try { await access(direct, constants.X_OK); }
    catch { throw new AgentReachError('NEED_SETUP', 'unsupported_format'); }
    return { command: direct, prefix: [] as string[] };
  }
  const python = process.env.AGENT_REACH_PYTHON?.trim();
  if (!python || !python.startsWith('/')) throw new AgentReachError('NEED_SETUP', 'unsupported_format');
  try { await access(python, constants.X_OK); }
  catch { throw new AgentReachError('NEED_SETUP', 'unsupported_format'); }
  return { command: python, prefix: ['-m', 'agent_reach.cli'] };
}

async function runAgentReach(request: AgentReachRequest): Promise<AgentReachResponse> {
  const args = buildAgentReachArgs(request);
  const executable = await executableConfig();
  let env: NodeJS.ProcessEnv;
  try { env = childEnvironment(); }
  catch (error) { throw error instanceof AgentReachError ? error : new AgentReachError('NEED_SETUP', 'unsupported_format'); }

  const timeoutMs = Math.max(1_000, Math.min(request.timeoutMs ?? DEFAULT_TIMEOUT_MS, 30_000));
  return new Promise((resolve, reject) => {
    const child = spawn(executable.command, [...executable.prefix, ...args], {
      cwd: env.HOME, env, shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
    });
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];
    let outputBytes = 0, errorBytes = 0, settled = false;
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      callback();
    };
    const timer = setTimeout(() => {
      child.kill('SIGTERM');
      setTimeout(() => child.kill('SIGKILL'), 500).unref();
      finish(() => reject(new AgentReachError('TIMEOUT', 'timeout')));
    }, timeoutMs);
    timer.unref();

    child.stdout.on('data', (chunk: Buffer) => {
      outputBytes += chunk.length;
      if (outputBytes > MAX_OUTPUT_BYTES) {
        child.kill('SIGTERM');
        finish(() => reject(new AgentReachError('TOO_LARGE', 'too_large')));
      } else stdout.push(chunk);
    });
    child.stderr.on('data', (chunk: Buffer) => {
      errorBytes += chunk.length;
      if (errorBytes <= MAX_ERROR_BYTES) stderr.push(chunk);
    });
    child.on('error', () => finish(() => reject(new AgentReachError('NEED_SETUP', 'unsupported_format'))));
    child.on('close', () => finish(() => {
      try { resolve(parseAgentReachEnvelope(Buffer.concat(stdout).toString('utf8'), request.channel, request.action)); }
      catch (error) { reject(error instanceof AgentReachError ? error : new AgentReachError('BAD_OUTPUT', 'unsupported_format')); }
    }));
  });
}

export const invokeAgentReach: AgentReachInvoke = runAgentReach;
