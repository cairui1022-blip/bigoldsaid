import { currentForecastAsOf, forecastResearchInput, forecastSynthesisEntries, forecastWindowKey, MAX_FORECAST_QUERY_LENGTH } from './src/lib/forecastTimeline.ts';
import { DateDetailsSchema } from './src/lib/viewpointDateSchema.ts';
import 'dotenv/config';
import express from 'express';
import { analyzeManualSource, transcribeLocalVideo, transcribeSourceVideo } from './src/lib/manualSource.ts';
import { MAX_SOURCE_TEXT, MAX_SOURCE_VIDEO, SOURCE_VIDEO_TYPES } from './src/lib/manualSourceTypes.ts';
import { manualPublicSourceUrl, publicEvidenceUrl } from './src/lib/sourceEvidence.ts';
import { CandidateBatchSchema, reviewCandidates } from './src/db/candidateReview.ts';
import { rankRagViewpoints } from './src/lib/ragRanking.ts';
import { assertDeploymentConfig, allowAdminBootstrap } from './src/lib/deploymentPolicy.ts';
import { createAiBudget, readAiBudgetConfig } from './src/lib/aiBudget.ts';
import { mountProductionFrontend } from './src/lib/staticDelivery.ts';
import { createPool, isAutoCrawlWorkerActive } from './src/db/index.ts';
import { CoreSourceSyncRepository } from './src/db/coreSourceSyncRepository.ts';
import { createCoreSourceRuntime } from './src/lib/coreSourceRuntime.ts';
import { createCoreSourceSyncAdminRouter } from './src/routes/coreSourceSync.ts';
import { TopicWatchRepository } from './src/db/topicWatchRepository.ts';
import { createTopicWatchAdminRouter, createTopicWatchRouter } from './src/routes/topicWatch.ts';
import { createTopicWatchScheduler, topicWatchAvailability, topicWorkerDependencies } from './src/lib/topicWatchScheduler.ts';
import { getDeepSeekApiKey, saveDeepSeekApiKey } from './src/lib/deepseek.ts';
import { publicationWindow } from './src/lib/publicationWindow.ts';
import { createHash } from 'node:crypto';
import { gzip } from 'node:zlib';
import { promisify } from 'node:util';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';

const gzipAsync = promisify(gzip);
import {
  approveAllPendingAutoCrawlCandidates,
  approveAutoCrawlCandidate,
  AutoCrawlActionError,
  getAutoCrawlDashboardState,
  getAutoCrawlRunLogs,
  rejectAutoCrawlCandidate,
  saveAutoCrawlConfig,
  startAutoCrawlRun,
  startAutoCrawlScheduler,
} from './src/lib/autoCrawler.ts';
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  checkRateLimit,
  constantTimeEquals,
  hashPassword,
  normalizePhoneNumber,
  signSessionToken,
  verifyPassword,
} from './src/lib/authCrypto.ts';
import {
  ADMIN_PASSCODE_SETTING_KEY,
  claimAdminPasscodeHashOnce,
  createPhoneUser,
  findUserByPhone,
  getSystemSetting,
} from './src/db/users.ts';
import {
  addNotebookItem,
  importGuestWorkspace,
  buildDailyBriefing,
  buildWeeklyDigest,
  clearLeaderChatMessages,
  createLeader,
  createUserNotebook,
  deleteLeader,
  deleteNotebookItem,
  deleteRoundtableSession,
  deleteUserNotebook,
  deleteViewpoint,
  getHorizonMatrix,
  getLeaderCredibilityLeaderboard,
  getLeaderProfile,
  getLeaderWithSkill,
  getPkComparison,
  getPeopleCoverage,
  getUserWatchlist,
  listLeaderChatMessages,
  listLeaders,
  listPaperProductBridges,
  listRoundtableSessions,
  listUserNotebooks,
  getViewpoint,
  listViewpointPage,
  listViewpointReviewDrafts,
  listViewpoints,
  listViewpointsWithEmbeddings,
  PredictionReviewValidationError,
  SourceEditValidationError,
  resetLeaderSkill,
  saveDailyBriefingSnapshot,
  saveIngestedContent,
  saveLeaderChatTurn,
  saveRoundtableSession,
  saveUserWatchlist,
  updateLeaderAvatar,
  updateLeaderSkill,
  updateNotebookItemNote,
  updateUserNotebook,
  updateViewpoint,
} from './src/db/repository.ts';
import {
  AiServiceError,
  chatWithLeaderSkill,
  compileLeaderSkillSystemPrompt,
  distillLeaderSkillFromViewpoints,
  extractViewpointsFromRawText,
  fetchContentFromUrlWithAi,
  generateDailyBriefingSummary,
  generateEmbedding,
  generateRagAnswer,
  generateWeeklyDigestSummary,
  hasGeminiApiKey,
  hasTextAi,
  normalizeAndCompactCitations,
  synthesizeHorizonConsensus,
  synthesizeRoundtableConsensus,
  verifyForecastOutcomeWithSearch,
} from './src/lib/gemini.ts';
import {
  DOMAIN_TAGS,
  EXTRACTION_SYSTEM_PROMPT,
  PLATFORMS,
  TIME_HORIZONS,
  VIEWPOINT_TYPES,
} from './src/lib/prompts.ts';
import {
  MATRIX_HORIZONS,
  NOTEBOOK_ITEM_TYPES,
  VERIFICATION_STATUSES,
  type DomainTag,
  type MatrixHorizon,
} from './src/lib/constants.ts';
import { extractYouTubeVideoId, getYouTubeThumbnailUrl } from './src/lib/format.ts';
import type { RoundtableResponse } from './src/types/research.ts';

const SafeScreenshotUrlSchema = z
  .string()
  .max(1_500_000)
  .refine(
    (val) =>
      val === '' ||
      /^https?:\/\/.+/i.test(val) ||
      /^\/src\/assets\/.+/.test(val) ||
      /^data:image\/(jpeg|jpg|png|webp);base64,[a-zA-Z0-9+/=]+$/i.test(val),
    { message: '截图链接必须为有效的 HTTPS 图片链接或图片文件' }
  )
  .nullable()
  .optional();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CreateLeaderBodySchema = z.object({
  name: z.string().min(1).max(80),
  nameCn: z.string().max(80).nullable().optional(),
  title: z.string().min(1).max(100),
  company: z.string().min(1).max(100),
  category: z.string().min(1).max(50),
  avatarUrl: z.string().max(1000).nullable().optional(),
  xHandle: z.string().max(60).nullable().optional(),
  youtubeKeywords: z.array(z.string().max(80)).optional(),
});

const PatchViewpointBodySchema = z.object({
  summary: z.string().min(4).max(120).optional(),
  evidenceQuote: z.string().min(4).max(2000).optional(),
  evidenceTranslation: z.string().max(2000).nullable().optional(),
  videoTimestampSec: z.number().int().min(0).max(86400).nullable().optional(),
  screenshotUrl: SafeScreenshotUrlSchema,
  sourceCitation: z.string().max(300).nullable().optional(),
  publishedAt: z.iso.date().optional(),
  dateDetails: DateDetailsSchema.nullable().optional(),
  sourceDateVerified: z.boolean().optional(),
  sourceUrl: z.string().trim().max(600).refine(value => publicEvidenceUrl(value) !== null).optional(),
  sourceEditScope: z.enum(['viewpoint', 'shared']).optional(),
  viewpointType: z.enum(VIEWPOINT_TYPES).optional(),
  domainTag: z.enum(DOMAIN_TAGS).optional(),
  timeHorizon: z.enum(TIME_HORIZONS).optional(),
  targetYear: z.number().int().min(2020).max(2060).nullable().optional(),
  reasoningPremise: z.string().max(240).nullable().optional(),
  verificationStatus: z.enum(VERIFICATION_STATUSES).optional(),
  verificationNote: z.string().max(600).nullable().optional(),
  verificationEvidenceUrl: z.string().max(800).nullable().optional(),
  confirmReview: z.boolean().optional(),
});

const ClipperIngestBodySchema = z.object({
  leaderId: z.string().uuid(),
  platform: z.enum(PLATFORMS).default('manual'),
  sourceUrl: z.string().max(500).optional(),
  title: z.string().max(200).optional(),
  sourceCitation: z.string().max(300).optional(),
  screenshotUrl: SafeScreenshotUrlSchema,
  publishedAt: z.iso.date().optional(),
  sourceDateVerified: z.boolean().optional(),
  rawText: z.string().max(40000).optional(),
});

const RagQueryBodySchema = z.object({
  question: z.string().min(2).max(500),
  domainTag: z.string().optional(),
  leaderIds: z.array(z.string().uuid()).optional(),
  lang: z.enum(['zh', 'en']).optional(),
});

const isUuid = (value: string): boolean => z.string().uuid().safeParse(value).success;

const HorizonSynthesisBodySchema = z.object({
  timeHorizon: z.enum(MATRIX_HORIZONS),
  domainTag: z.string().default('all'),
  leaderIds: z.array(z.string().uuid()).max(200).optional(),
  query: z.string().trim().max(MAX_FORECAST_QUERY_LENGTH).default(''),
  viewpointIds: z.array(z.string().uuid()).max(10_000).optional(),
});

const PatchLeaderAvatarSchema = z.object({
  avatarUrl: z.string().max(1000).nullable(),
});

const LeaderSkillBodySchema = z.object({
  skillName: z.string().min(2).max(120),
  personaSummary: z.string().min(4).max(600),
  coreValues: z.array(z.string().min(1).max(300)).min(1).max(12),
  coreCapabilities: z.array(z.string().min(1).max(300)).min(1).max(12),
  thinkingFrameworks: z.array(z.string().min(1).max(400)).min(1).max(12),
  speakingStyle: z.string().min(2).max(400),
  evaluationChecklist: z.array(z.string().min(1).max(300)).max(10).default([]),
  redLines: z.array(z.string().min(1).max(300)).max(10).default([]),
  customSystemPrompt: z.string().max(3000).default(''),
  useDatabaseViewpoints: z.boolean().default(true),
});

const LeaderChatBodySchema = z.object({
  leaderId: z.string().uuid(),
  message: z.string().min(1).max(12000),
  lang: z.enum(['zh', 'en']).optional(),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(12000),
      })
    )
    .max(20)
    .default([]),
});

const RoundtableBodySchema = z.object({
  leaderIds: z.array(z.string().uuid()).min(2).max(3),
  message: z.string().min(2).max(12000),
  lang: z.enum(['zh', 'en']).optional(),
});

const WatchlistBodySchema = z.object({
  leaderIds: z.array(z.string().uuid()).max(200).default([]),
  domains: z.array(z.enum(DOMAIN_TAGS)).max(30).default([]),
});

const CreateNotebookBodySchema = z.object({
  title: z.string().min(1).max(120),
  thesisSummary: z.string().max(1000).nullable().optional(),
  domainTag: z.enum(DOMAIN_TAGS).optional(),
});

const UpdateNotebookBodySchema = z.object({
  tracking: z.object({
    since: z.string().datetime(),
    leaderIds: z.array(z.string().uuid()).max(200),
    domains: z.array(z.enum(DOMAIN_TAGS)).max(30),
    keyword: z.string().max(150),
  }).nullable().optional(),
  markReadId: z.string().uuid().optional(),
  title: z.string().min(1).max(120).optional(),
  thesisSummary: z.string().max(1000).nullable().optional(),
  domainTag: z.enum(DOMAIN_TAGS).optional(),
});

const AddNotebookItemBodySchema = z.object({
  itemType: z.enum(NOTEBOOK_ITEM_TYPES),
  viewpointId: z.string().uuid().nullable().optional(),
  title: z.string().min(1).max(200),
  excerpt: z.string().min(1).max(8000),
  personalNote: z.string().max(2000).nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

const UpdateNotebookItemNoteSchema = z.object({
  personalNote: z.string().max(2000).nullable(),
});

const AutoCrawlConfigPatchSchema = z.object({
  enabled: z.boolean().optional(),
  publishMode: z.enum(['auto_publish', 'review_queue']).optional(),
  scheduleHourUtc8: z.number().int().min(0).max(23).optional(),
  leadersPerRun: z.number().int().min(1).max(20).optional(),
  lookbackDays: z.number().int().min(1).max(30).optional(),
  focusLeaderIds: z.array(z.string().uuid()).max(80).optional(),
});

const AutoCrawlRunBodySchema = z.object({
  mode: z.enum(['auto_publish', 'review_queue']).optional(),
  leaderIds: z.array(z.string().uuid()).max(20).optional(),
  leadersCount: z.number().int().min(1).max(20).optional(),
  lookbackDays: z.number().int().min(1).max(30).optional(),
});

const AutoCrawlBatchApproveSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(100),
});

const AutoCrawlApproveSchema = z.object({
  confirmedSourceDate: z.iso.date().optional(),
});

const AutoCrawlLogsQuerySchema = z.object({
  date: z.iso.date().optional(),
  page: z.string().regex(/^[1-9]\d{0,3}$/).transform(Number).optional(),
});

async function startServer() {
  assertDeploymentConfig(process.env);
  const allowBootstrap = allowAdminBootstrap(process.env);
  const aiBudget = createAiBudget(readAiBudgetConfig(process.env));
  const tryReserveAi = (req: AuthRequest, units = 1) =>
    aiBudget.reserve(req.user ? 'member' : 'guest', req.user?.uid ?? req.ip ?? 'anon', units);
  const reserveAi = (req: AuthRequest, res: express.Response, units = 1): boolean => {
    const decision = tryReserveAi(req, units);
    if (decision === 'ok') return true;
    res.setHeader('Cache-Control', 'no-store');
    res.status(429).json({ error: decision === 'instance'
      ? '今日 AI 服务额度已用完，原声与档案仍可浏览。额度在北京时间零点刷新。'
      : req.user ? '账号今日 AI 额度已用完，请于北京时间零点后重试。'
        : '今日游客 AI 额度已用完。登录可使用账号额度，原声与档案仍可浏览。' });
    return false;
  };
  const app = express();
  app.disable('x-powered-by');
  const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS ?? 1);
  if (Number.isFinite(trustProxyHops) && trustProxyHops >= 0) {
    app.set('trust proxy', trustProxyHops);
  }
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '6mb' }));

  // Only anonymous reads on these routes may be stored and revalidated.
  const publicApiReads = new Set([
    '/leaders', '/viewpoints', '/horizon-matrix', '/leaderboard/credibility',
    '/paper-product-bridges', '/daily-briefing', '/digest/weekly', '/pk',
  ]);
  app.use('/api', (req, res, next) => {
    res.vary('Accept-Encoding');
    const wantsGzip = req.acceptsEncodings('gzip', 'identity') === 'gzip';
    const publicRoute = (req.method === 'GET' || req.method === 'HEAD') && (
      publicApiReads.has(req.path) || /^\/(?:leaders|viewpoints)\/[a-f\d-]{36}$/i.test(req.path)
    );
    if (publicRoute) {
      res.vary('Authorization');
      res.vary('Cookie');
    }
    const anonymousRead = publicRoute && !req.headers.authorization && !req.headers.cookie &&
      !(req.path === '/digest/weekly' && req.query.withAi === '1');
    const origJson = res.json.bind(res);
    res.json = ((body: unknown) => {
      if (res.headersSent) return res;
      const revalidate = anonymousRead && res.statusCode === 200 && !res.hasHeader('Cache-Control');
      if (!res.hasHeader('Cache-Control')) {
        // Revalidate on the next request so a newly committed crawl can be read immediately.
        res.set('Cache-Control', revalidate ? 'public, no-cache' : 'private, no-store');
      }
      if (!wantsGzip && !revalidate) return origJson(body);
      const json = JSON.stringify(body);
      if (typeof json !== 'string') return origJson(body);
      const raw = Buffer.from(json, 'utf8');
      if (revalidate) {
        res.set('ETag', `W/"${createHash('sha256').update(raw).digest('base64url')}"`);
        if (req.fresh) return res.status(304).end();
      }
      res.set('Content-Type', 'application/json; charset=utf-8');
      if (!wantsGzip || raw.length < 1024) return res.send(raw);
      gzipAsync(raw, { level: 6 }).then(compressed => {
        if (!res.headersSent) res.set('Content-Encoding', 'gzip').send(compressed);
      }, () => {
        if (!res.headersSent) res.send(raw);
      });
      return res;
    }) as typeof res.json;
    return next();
  });

  // Phone Auth Schemas
  const PhoneRegisterBodySchema = z.object({
    countryCode: z.string().min(1).max(6).default('+86'),
    phone: z.string().min(6).max(20),
    password: z.string().min(8).max(72),
    displayName: z.string().trim().min(1).max(50).optional(),
  });

  const PhoneLoginBodySchema = z.object({
    countryCode: z.string().min(1).max(6).default('+86'),
    phone: z.string().min(6).max(20),
    password: z.string().min(1).max(72),
  });

  const AdminPasscodeBodySchema = z.object({
    passcode: z.string().min(8).max(128),
  });

  const AdminLoginBodySchema = z.object({
    passcode: z.string().min(1).max(128),
  });

  // Phone Registration
  app.post('/api/auth/phone/register', async (req, res) => {
    try {
      const clientKey = `phone-reg:${req.ip || 'unknown'}`;
      if (!checkRateLimit(clientKey, 15, 15 * 60 * 1000)) {
        return res.status(429).json({ error: '请求过于频繁，请稍后再试。' });
      }
      const parsed = PhoneRegisterBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '请输入有效的手机号和至少 8 位密码。' });
      }
      const normalized = normalizePhoneNumber(parsed.data.countryCode, parsed.data.phone);
      if (!normalized) {
        return res.status(400).json({ error: '手机号格式无效，请检查区号与号码位数。' });
      }

      const existing = await findUserByPhone(normalized);
      if (existing) {
        return res.status(409).json({ error: '该手机号已注册，请直接登录。' });
      }

      const passwordHash = await hashPassword(parsed.data.password);
      const maskedSuffix = normalized.slice(-4);
      const displayName =
        parsed.data.displayName && parsed.data.displayName.length > 0
          ? parsed.data.displayName
          : `用户 ${maskedSuffix}`;

      const created = await createPhoneUser({
        phone: normalized,
        passwordHash,
        displayName,
      });

      const token = signSessionToken({
        uid: created.uid,
        email: created.email ?? null,
        phone: created.phone ?? normalized,
        name: created.displayName ?? displayName,
        role: created.role === 'admin' ? 'admin' : 'user',
        authProvider: 'phone',
      });

      return res.status(201).json({
        token,
        user: {
          uid: created.uid,
          email: created.email ?? null,
          phone: created.phone ?? normalized,
          name: created.displayName ?? displayName,
          role: created.role === 'admin' ? 'admin' : 'user',
          authProvider: 'phone',
        },
      });
    } catch (error) {
      console.error('Phone registration failed:', error);
      return res.status(500).json({ error: '手机号注册失败，请稍后重试。' });
    }
  });

  // Phone Login
  app.post('/api/auth/phone/login', async (req, res) => {
    try {
      const clientKey = `phone-login:${req.ip || 'unknown'}`;
      if (!checkRateLimit(clientKey, 20, 15 * 60 * 1000)) {
        return res.status(429).json({ error: '登录尝试过于频繁，请 15 分钟后再试。' });
      }
      const parsed = PhoneLoginBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '请输入手机号与密码。' });
      }
      const normalized = normalizePhoneNumber(parsed.data.countryCode, parsed.data.phone);
      if (!normalized) {
        return res.status(400).json({ error: '手机号或密码错误。' });
      }

      const user = await findUserByPhone(normalized);
      if (!user || !user.passwordHash || !(await verifyPassword(parsed.data.password, user.passwordHash))) {
        return res.status(401).json({ error: '手机号或密码错误。' });
      }

      const role = user.role === 'admin' ? 'admin' : 'user';
      const token = signSessionToken({
        uid: user.uid,
        email: user.email ?? null,
        phone: user.phone ?? normalized,
        name: user.displayName ?? normalized,
        role,
        authProvider: 'phone',
      });

      return res.json({
        token,
        user: {
          uid: user.uid,
          email: user.email ?? null,
          phone: user.phone ?? normalized,
          name: user.displayName ?? normalized,
          role,
          authProvider: 'phone',
        },
      });
    } catch (error) {
      console.error('Phone login failed:', error);
      return res.status(500).json({ error: '手机号登录失败，请稍后重试。' });
    }
  });

  // Current authenticated user
  app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
    res.json({
      uid: req.user?.uid,
      email: req.user?.email ?? null,
      phone: req.user?.phone ?? null,
      name: req.user?.name ?? null,
      role: req.user?.role ?? 'user',
      authProvider: req.user?.authProvider ?? 'firebase',
    });
  });

  // Standalone /admin Portal Auth Status, First-Run Claim & Login
  app.get('/api/admin/auth/status', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const envPasscode = (process.env.ADMIN_PASSCODE ?? '').trim();
      let mode: 'env' | 'claimed' | 'unclaimed' | 'disabled' = 'disabled';
      if (envPasscode.length > 0) {
        mode = 'env';
      } else {
        const storedHash = await getSystemSetting(ADMIN_PASSCODE_SETTING_KEY);
        mode = storedHash ? 'claimed' : allowBootstrap ? 'unclaimed' : 'disabled';
      }
      return res.json({
        mode,
        authenticatedAsAdmin: req.user?.role === 'admin',
        adminUser: req.user?.role === 'admin' ? req.user : null,
      });
    } catch (error) {
      console.error('Admin auth status check failed:', error);
      return res.status(500).json({ error: '无法检查管理端验证状态' });
    }
  });

  app.post('/api/admin/auth/setup', async (req, res) => {
    if (!allowBootstrap) {
      return res.status(403).json({ error: '管理员初始化未开放，请由部署者配置 ADMIN_PASSCODE。' });
    }
    try {
      const clientKey = `admin-setup:${req.ip || 'unknown'}`;
      if (!checkRateLimit(clientKey, 10, 15 * 60 * 1000)) {
        return res.status(429).json({ error: '请求过于频繁，请稍后再试。' });
      }
      const envPasscode = (process.env.ADMIN_PASSCODE ?? '').trim();
      if (envPasscode.length > 0) {
        return res.status(409).json({ error: '系统已通过环境变量配置管理员口令，请直接登录。' });
      }

      const parsed = AdminPasscodeBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '管理员密码长度至少需要 8 位字符。' });
      }

      const hash = await hashPassword(parsed.data.passcode);
      const claimed = await claimAdminPasscodeHashOnce(hash);
      if (!claimed) {
        return res.status(409).json({ error: '管理员密码已被初始化，请直接输入密码登录。' });
      }

      const token = signSessionToken({
        uid: 'admin_console_primary',
        email: null,
        phone: null,
        name: 'Admin Console',
        role: 'admin',
        authProvider: 'admin_passcode',
      });

      return res.status(201).json({
        token,
        user: {
          uid: 'admin_console_primary',
          email: null,
          phone: null,
          name: 'Admin Console',
          role: 'admin',
          authProvider: 'admin_passcode',
        },
      });
    } catch (error) {
      console.error('Admin setup failed:', error);
      return res.status(500).json({ error: '初始化管理员密码失败' });
    }
  });

  app.post('/api/admin/auth/login', async (req, res) => {
    try {
      const clientKey = `admin-login:${req.ip || 'unknown'}`;
      if (!checkRateLimit(clientKey, 15, 15 * 60 * 1000)) {
        return res.status(429).json({ error: '管理员登录尝试过多，请稍后再试。' });
      }
      const parsed = AdminLoginBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '请输入管理员密码。' });
      }

      const envPasscode = (process.env.ADMIN_PASSCODE ?? '').trim();
      let ok = false;
      if (envPasscode.length > 0) {
        ok = constantTimeEquals(parsed.data.passcode, envPasscode);
      } else {
        const storedHash = await getSystemSetting(ADMIN_PASSCODE_SETTING_KEY);
        if (!storedHash) {
          return res.status(409).json({ error: '管理员密码尚未初始化，请先设置初始密码。' });
        }
        ok = await verifyPassword(parsed.data.passcode, storedHash);
      }

      if (!ok) {
        return res.status(401).json({ error: '管理员密码不正确。' });
      }

      const token = signSessionToken({
        uid: 'admin_console_primary',
        email: null,
        phone: null,
        name: 'Admin Console',
        role: 'admin',
        authProvider: 'admin_passcode',
      });

      return res.json({
        token,
        user: {
          uid: 'admin_console_primary',
          email: null,
          phone: null,
          name: 'Admin Console',
          role: 'admin',
          authProvider: 'admin_passcode',
        },
      });
    } catch (error) {
      console.error('Admin login failed:', error);
      return res.status(500).json({ error: '管理员登录失败' });
    }
  });

  app.get('/api/admin/ai-settings', requireAdmin, async (_req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      return res.json({ deepseekConfigured: Boolean(await getDeepSeekApiKey()) });
    } catch (error) {
      return res.status(error instanceof AiServiceError ? error.statusCode : 500)
        .json({ error: error instanceof AiServiceError ? error.message : '无法读取 DeepSeek 配置。' });
    }
  });

  app.put('/api/admin/ai-settings', requireAdmin, async (req: AuthRequest, res) => {
    res.set('Cache-Control', 'no-store');
    const parsed = z.object({
      deepseekApiKey: z.string().trim().min(12).max(512).regex(/^[!-~]+$/).nullable(),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: '请输入有效的 DeepSeek API Key。' });
    if (!checkRateLimit(`ai-settings:${req.user!.uid}`, 12, 60_000)) {
      return res.status(429).json({ error: '密钥设置过于频繁，请稍后再试。' });
    }
    try {
      await saveDeepSeekApiKey(parsed.data.deepseekApiKey);
      return res.json({ deepseekConfigured: parsed.data.deepseekApiKey !== null });
    } catch (error) {
      return res.status(error instanceof AiServiceError ? error.statusCode : 500)
        .json({ error: error instanceof AiServiceError ? error.message : '无法保存 DeepSeek 配置。' });
    }
  });

  app.get('/api/admin/coverage', requireAdmin, async (_req, res) => {
    try {
      return res.json(await getPeopleCoverage());
    } catch (error) {
      console.error('Coverage dashboard failed:', error);
      return res.status(500).json({ error: '加载人物覆盖看板失败。' });
    }
  });

  // Daily Automated Web Crawl & Update Endpoints (Admin Only)
  app.get('/api/admin/auto-crawl/status', requireAdmin, async (_req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      const state = await getAutoCrawlDashboardState();
      return res.json(state);
    } catch {
      console.error('[AutoCrawl] Status read failed.');
      return res.status(500).json({ error: '加载自动采集状态失败。' });
    }
  });

  app.get('/api/admin/auto-crawl/logs', requireAdmin, async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const parsed = AutoCrawlLogsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ error: '日志日期或页码无效。请输入有效的北京时间日期和正整数页码。' });
    }
    try {
      return res.json(await getAutoCrawlRunLogs(parsed.data.date, parsed.data.page));
    } catch {
      console.error('[AutoCrawl] Daily log read failed.');
      return res.status(500).json({ error: '加载每日抓取同步日志失败，请重试。' });
    }
  });

  app.put('/api/admin/auto-crawl/config', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const parsed = AutoCrawlConfigPatchSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '自动采集配置参数格式无效。' });
      }
      await saveAutoCrawlConfig(parsed.data);
      const state = await getAutoCrawlDashboardState();
      return res.json(state);
    } catch {
      console.error('[AutoCrawl] Configuration write failed.');
      return res.status(500).json({ error: '保存自动采集配置失败。' });
    }
  });

  app.post('/api/admin/auto-crawl/run', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const clientKey = `auto_crawl_run:${req.user?.uid ?? req.ip ?? 'admin'}`;
      if (!checkRateLimit(clientKey, 6, 10 * 60 * 1000)) {
        return res.status(429).json({ error: '触发抓取过于频繁，请稍后再试。' });
      }
      const parsed = AutoCrawlRunBodySchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        return res.status(400).json({ error: '立即抓取参数格式无效。' });
      }
      const started = await startAutoCrawlRun({
        trigger: 'manual',
        mode: parsed.data.mode,
        leaderIds: parsed.data.leaderIds,
        leadersCount: parsed.data.leadersCount,
        lookbackDays: parsed.data.lookbackDays,
        adminUid: req.user?.uid,
      });
      return res.status(202).json({ started: true, ...started });
    } catch (error) {
      if (error instanceof AutoCrawlActionError) return res.status(error.statusCode).json({ error: error.message });
      console.error('[AutoCrawl] Start request failed.');
      return res.status(500).json({ error: '启动自动联网抓取失败，请稍后重试。' });
    }
  });

  app.post('/api/admin/auto-crawl/candidates/approve-all', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const parsed = AutoCrawlBatchApproveSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        return res.status(400).json({ error: '批量审核参数无效。' });
      }
      const result = await approveAllPendingAutoCrawlCandidates(
        req.user?.uid ?? 'admin_console_primary',
        parsed.data.ids
      );
      return res.json(result);
    } catch {
      console.error('[AutoCrawl] Batch approval failed.');
      return res.status(500).json({ error: '批量通过上线失败，已完成的操作不会撤回，请刷新队列。' });
    }
  });

  app.post('/api/admin/auto-crawl/candidates/:id/approve', requireAdmin, async (req: AuthRequest, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ error: '无效的待审条目 ID。' });
    }
    try {
      const parsed = AutoCrawlApproveSchema.safeParse(req.body ?? {});
      if (!parsed.success) return res.status(400).json({ error: '请填写有效的原文发布日期。' });
      const result = await approveAutoCrawlCandidate(
        req.params.id,
        req.user?.uid ?? 'admin_console_primary',
        parsed.data.confirmedSourceDate,
      );
      return res.json(result);
    } catch (error) {
      if (error instanceof AutoCrawlActionError) return res.status(error.statusCode).json({ error: error.message });
      console.error('[AutoCrawl] Approval request failed.');
      return res.status(500).json({ error: '审核上线失败，请稍后重试。' });
    }
  });

  app.post('/api/admin/auto-crawl/candidates/:id/reject', requireAdmin, async (req: AuthRequest, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ error: '无效的待审条目 ID。' });
    }
    try {
      await rejectAutoCrawlCandidate(req.params.id, req.user?.uid ?? 'admin_console_primary');
      return res.json({ rejected: true });
    } catch (error) {
      if (error instanceof AutoCrawlActionError) return res.status(error.statusCode).json({ error: error.message });
      console.error('[AutoCrawl] Rejection request failed.');
      return res.status(500).json({ error: '驳回条目失败。' });
    }
  });

  // Leaders CRUD
  app.get('/api/leaders', optionalAuth, async (_req, res) => {
    try {
      const data = await listLeaders();
      res.json({ leaders: data });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : '加载大佬列表失败',
      });
    }
  });

  app.get('/api/leaders/:id', optionalAuth, async (req, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ error: '无效的大佬 ID' });
    }
    try {
      const profile = await getLeaderProfile(req.params.id);
      if (!profile) {
        return res.status(404).json({ error: '未找到该大佬档案' });
      }
      return res.json(profile);
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '加载大佬主页失败',
      });
    }
  });

  app.post('/api/leaders', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const parsed = CreateLeaderBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '大佬信息字段不完整或格式错误' });
      }
      const created = await createLeader(parsed.data);
      return res.status(201).json({ leader: created });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '新增大佬失败',
      });
    }
  });

  app.patch('/api/leaders/:id/avatar', requireAdmin, async (req: AuthRequest, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ error: '无效的大佬 ID' });
    }
    try {
      const parsed = PatchLeaderAvatarSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '头像地址格式无效' });
      }
      const ok = await updateLeaderAvatar(req.params.id, parsed.data.avatarUrl);
      if (!ok) return res.status(404).json({ error: '未找到对应大佬' });
      return res.json({ updated: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '更新大佬头像失败',
      });
    }
  });

  app.delete('/api/leaders/:id', requireAdmin, async (req: AuthRequest, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ error: '无效的大佬 ID' });
    }
    try {
      const ok = await deleteLeader(req.params.id);
      if (!ok) return res.status(404).json({ error: '未找到对应大佬' });
      return res.json({ deleted: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '删除大佬失败',
      });
    }
  });

  // Pulse Feed & Viewpoints CRUD
  app.get('/api/viewpoints', optionalAuth, async (req, res) => {
    try {
      const query = z.object({
        dateBasis: z.enum(['source', 'recorded']).optional(),
        day: z.iso.date().optional(),
        days: z.coerce.number().int().min(1).max(366).optional(),
        page: z.coerce.number().int().min(1).max(100000).optional(),
        limit: z.coerce.number().int().min(1).max(100).default(20),
        leaderIds: z.string().transform(value => value.split(',').filter(Boolean)).pipe(z.array(z.string().uuid())).optional(),
        watchLeaderIds: z.string().transform(value => value.split(',').filter(Boolean)).pipe(z.array(z.string().uuid())).optional(),
        watchDomains: z.string().transform(value => value.split(',').filter(Boolean)).pipe(z.array(z.enum(DOMAIN_TAGS))).optional(),
        verification: z.enum(['reviewed', 'pending']).optional(),
        q: z.string().trim().max(120).optional(),
        domain: z.string().trim().max(60).optional(),
        type: z.string().trim().max(30).optional(),
        horizon: z.string().trim().max(20).optional(),
        platform: z.string().trim().max(30).optional(),
      }).safeParse(req.query);
      if (!query.success) return res.status(400).json({ error: '观点筛选参数无效' });
      const { dateBasis, day, days, page, limit, leaderIds, watchLeaderIds, watchDomains, verification, q, domain, type, horizon, platform } = query.data;
      const asOf = new Date();
      const filters = {
        dateBasis,
        day,
        days,
        asOf,
        watchLeaderIds,
        watchDomains,
        verification,
        domainTag: domain ?? null,
        leaderIds,
        viewpointType: type ?? null,
        timeHorizon: horizon ?? null,
        platform: platform ?? null,
        search: q ?? null,
      };
      const result = page === undefined
        ? { viewpoints: (await listViewpointPage(filters, 1000, 0)).viewpoints }
        : await listViewpointPage(filters, limit, (page - 1) * limit);
      const period = day ? publicationWindow(1, new Date(`${day}T00:00:00+08:00`)) : days ? publicationWindow(days, asOf) : null;
      res.json({ ...result, ...(period && { windowStart: period.start.toISOString(), timeZone: period.timeZone }) });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : '加载观点流失败'
      });
    }
  });

  app.get('/api/viewpoints/:id', optionalAuth, async (req, res) => {
    const id = z.string().uuid().safeParse(req.params.id);
    if (!id.success) return res.status(400).json({ error: '无效的观点 ID' });
    try {
      const viewpoint = await getViewpoint(id.data);
      return viewpoint ? res.json({ viewpoint }) : res.status(404).json({ error: '观点不存在' });
    } catch {
      return res.status(500).json({ error: '加载原声证据失败' });
    }
  });

  app.get('/api/admin/viewpoints', requireAdmin, async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      return res.json({ viewpoints: await listViewpointReviewDrafts() });
    } catch {
      return res.status(500).json({ error: '加载观点纠偏列表失败' });
    }
  });

  app.get('/api/admin/viewpoints/:id', requireAdmin, async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const id = z.string().uuid().safeParse(req.params.id);
    if (!id.success) return res.status(400).json({ error: '无效的观点 ID' });
    try {
      const viewpoint = await getViewpoint(id.data, true);
      return viewpoint ? res.json({ viewpoint }) : res.status(404).json({ error: '观点不存在' });
    } catch {
      return res.status(500).json({ error: '加载复盘草稿失败' });
    }
  });

  app.post('/api/viewpoints/:id/verify-outcome', optionalAuth, async (req: AuthRequest, res) => {
    const id = z.string().uuid().safeParse(req.params.id);
    if (!id.success) return res.status(400).json({ error: '无效的观点 ID' });
    const rateKey = `ai-verify:${req.user?.uid ?? req.ip ?? 'anon'}`;
    if (!checkRateLimit(rateKey, 15, 10 * 60 * 1000)) {
      return res.status(429).json({ error: '核验请求过于频繁，请稍候片刻再试。' });
    }
    try {
      const vp = await getViewpoint(id.data);
      if (!vp) return res.status(404).json({ error: '观点不存在' });

      const asOf = currentForecastAsOf();
      const input = forecastResearchInput(vp, asOf);
      if (!input) return res.status(400).json({ error: '仅可检索已核对原话且进入目标期的预测。' });
      if (!reserveAi(req, res, 2)) return;
      const verification = await verifyForecastOutcomeWithSearch({
        leaderName: vp.leader.name,
        leaderNameCn: vp.leader.nameCn,
        company: vp.leader.company,
        summary: vp.summary,
        evidenceQuote: vp.evidenceQuote,
        ...input,
        asOf,
      });

      // This endpoint only previews evidence. Only the admin review action may publish an outcome.
      return res.json({ verification, persisted: false });
    } catch (error) {
      if (error instanceof AiServiceError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      if (error instanceof PredictionReviewValidationError) {
        return res.status(400).json({ error: error.message });
      }
      return res.status(500).json({
        error: error instanceof Error ? error.message : '联网核验预测结果失败',
      });
    }
  });

  app.patch('/api/viewpoints/:id', requireAdmin, async (req: AuthRequest, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ error: '无效的观点 ID' });
    }
    try {
      const parsed = PatchViewpointBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '观点编辑参数校验失败' });
      }
      const { confirmReview, ...fields } = parsed.data;
      const payload = {
        ...fields,
        screenshotUrl: fields.screenshotUrl === '' ? null : fields.screenshotUrl,
      };
      const updated = await updateViewpoint(req.params.id, payload, confirmReview ? req.user!.uid : undefined);
      if (!updated) {
        return res.status(404).json({ error: '未找到该条观点' });
      }
      return res.json({ viewpoint: updated });
    } catch (error) {
      return res.status(error instanceof PredictionReviewValidationError || error instanceof SourceEditValidationError ? 400 : 500).json({
        error: error instanceof Error ? error.message : '更新观点失败',
      });
    }
  });

  app.delete('/api/viewpoints/:id', requireAdmin, async (req: AuthRequest, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ error: '无效的观点 ID' });
    }
    try {
      const ok = await deleteViewpoint(req.params.id);
      if (!ok) return res.status(404).json({ error: '未找到该条观点' });
      return res.json({ deleted: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '删除观点失败',
      });
    }
  });

  // Horizon Matrix & Live AI Consensus/Divergence Synthesis
  app.get('/api/horizon-matrix', optionalAuth, async (req, res) => {
    try {
      const rawHorizon = typeof req.query.horizon === 'string' ? req.query.horizon : '3y';
      const timeHorizon: MatrixHorizon = (MATRIX_HORIZONS as readonly string[]).includes(rawHorizon)
        ? (rawHorizon as MatrixHorizon)
        : '3y';
      const domainTag = typeof req.query.domain === 'string' ? req.query.domain : 'all';
      const leaderIds =
        typeof req.query.leaderIds === 'string' && req.query.leaderIds.trim().length > 0
          ? req.query.leaderIds.split(',').filter(Boolean)
          : undefined;

      const matrix = await getHorizonMatrix({ timeHorizon, domainTag, leaderIds });
      res.json(matrix);
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : '加载年限对比矩阵失败',
      });
    }
  });

  app.post('/api/horizon-synthesis', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const rateKey = `ai-horizon:${req.user?.uid ?? req.ip ?? 'anon'}`;
      if (!checkRateLimit(rateKey, 12, 10 * 60 * 1000)) {
        return res.status(429).json({ error: '研判请求过于频繁，请稍候片刻再试。' });
      }
      const parsed = HorizonSynthesisBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '研判参数无效' });
      }
      const { timeHorizon, domainTag, leaderIds, query, viewpointIds } = parsed.data;
      const matrix = await getHorizonMatrix({ timeHorizon, domainTag, leaderIds });
      const window = matrix.timeline.windows.find(window => window.key === forecastWindowKey(timeHorizon));
      // Only use records that still exist in the server-side window and were in the user's filtered list.
      const entries = forecastSynthesisEntries(window?.entries ?? [], query, viewpointIds);

      if (entries.length === 0) {
        return res.json({
          consensus: [],
          divergence: [],
          updatedAt: new Date().toISOString(),
        });
      }

      if (!reserveAi(req, res)) return;
      const result = await synthesizeHorizonConsensus({
        timeHorizon,
        domainTag,
        viewpoints: entries.map(({ viewpoint: v, target }) => ({
          id: v.id,
          leaderName: v.leader.name,
          domainTag: v.domainTag,
          targetPeriod: target?.label,
          summary: v.summary,
          reasoningPremise: v.reasoningPremise,
        })),
      });

      return res.json({
        consensus: result.consensus,
        divergence: result.divergence,
        updatedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Horizon synthesis failed:', error);
      const status = error instanceof AiServiceError ? error.statusCode : 500;
      return res.status(status).json({
        error:
          error instanceof AiServiceError
            ? error.message
            : error instanceof Error
              ? `AI 研判生成失败：${error.message}`
              : 'AI 研判生成失败，请稍后重试',
      });
    }
  });

  // Dual Leader PK Comparison
  app.get('/api/pk', optionalAuth, async (req, res) => {
    try {
      const leaderA = typeof req.query.leaderA === 'string' ? req.query.leaderA : '';
      const leaderB = typeof req.query.leaderB === 'string' ? req.query.leaderB : '';
      const domain = typeof req.query.domain === 'string' ? req.query.domain : 'all';

      if (!leaderA || !leaderB) {
        return res.status(400).json({ error: '请选择两位大佬进行 PK 对比' });
      }
      if (!isUuid(leaderA) || !isUuid(leaderB)) {
        return res.status(400).json({ error: '所选大佬 ID 格式无效' });
      }
      if (leaderA === leaderB) {
        return res.status(400).json({ error: '请选择两位不同的大佬进行 PK 对比' });
      }
      const comparison = await getPkComparison({
        leaderAId: leaderA,
        leaderBId: leaderB,
        domainTag: domain,
      });
      if (!comparison) {
        return res.status(404).json({ error: '所选大佬不存在' });
      }
      return res.json(comparison);
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '加载双人对比失败',
      });
    }
  });

  // Cross-Leader Natural Language RAG Search
  app.post('/api/rag/query', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const rateKey = `ai-rag:${req.user?.uid ?? req.ip ?? 'anon'}`;
      if (!checkRateLimit(rateKey, 20, 10 * 60 * 1000)) {
        return res.status(429).json({ error: '检索请求过于频繁，请稍候片刻再试。' });
      }
      const parsed = RagQueryBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '请输入至少 2 个字符的投研问题' });
      }
      const { question, domainTag, leaderIds, lang } = parsed.data;
      const pool = await listViewpointsWithEmbeddings({ domainTag, leaderIds });

      if (pool.length === 0) {
        return res.json({
          question,
          answer:
            lang === 'en'
              ? 'No verified leader viewpoints match the current filter. Try widening your domain filter.'
              : '当前筛选下没有已核对来源的观点，请尝试放宽人物或领域筛选。',
          keyTakeaways: [],
          citations: [],
        });
      }

      const hasStoredEmbeddings = pool.some((vp) => Array.isArray(vp.embedding) && vp.embedding.length > 0);
      if (hasStoredEmbeddings && !reserveAi(req, res, 2)) return;
      const queryEmbedding = hasStoredEmbeddings ? await generateEmbedding(question) : null;
      const top = rankRagViewpoints(question, pool, queryEmbedding);
      const insufficient = {
        question,
        answer:
          lang === 'en'
            ? 'Insufficient verified archive evidence to answer this question.'
            : '现有材料不足以回答这个问题。',
        keyTakeaways: [],
        citations: [],
      };
      if (!top.length) return res.json(insufficient);
      if (!hasStoredEmbeddings && !reserveAi(req, res)) return;

      const ragResult = await generateRagAnswer({
        question,
        lang,
        retrieved: top.map((t) => ({
          id: t.vp.id,
          leaderName: t.vp.leader.name,
          leaderCompany: t.vp.leader.company,
          domainTag: t.vp.domainTag,
          targetYear: t.vp.targetYear,
          summary: t.vp.summary,
          evidenceQuote: t.vp.evidenceQuote,
          publishedAt: t.vp.publishedAt,
        })),
      });

      // Normalize composite brackets like [1, 2] and strip stray out-of-range markers
      // instead of discarding valid research memos.
      const combined = [ragResult.answer, ...ragResult.keyTakeaways].join('\n<<<SEP>>>\n');
      const { normalizedText, citedItems } = normalizeAndCompactCitations(combined, top);
      const segments = normalizedText.split('\n<<<SEP>>>\n');
      const normalizedAnswer = (segments[0] ?? '').trim();
      const normalizedTakeaways = segments.slice(1).map((s) => s.trim()).filter(Boolean);

      // Fallback to usedIndices if the model forgot inline brackets but returned valid usedIndices
      let finalCitations = citedItems.map((c) => {
        const { embedding: _emb, ...cleanVp } = c.item.vp;
        return {
          index: c.index,
          score: Number(c.item.score.toFixed(2)),
          viewpoint: cleanVp,
        };
      });

      if (finalCitations.length === 0 && ragResult.usedIndices.length > 0) {
        const validUsed = Array.from(
          new Set(ragResult.usedIndices.filter((i) => Number.isInteger(i) && i >= 1 && i <= top.length))
        );
        finalCitations = validUsed.map((origIdx, idx) => {
          const item = top[origIdx - 1];
          const { embedding: _emb, ...cleanVp } = item.vp;
          return {
            index: idx + 1,
            score: Number(item.score.toFixed(2)),
            viewpoint: cleanVp,
          };
        });
      }

      if (finalCitations.length === 0) {
        return res.json(insufficient);
      }

      return res.json({
        question,
        answer: normalizedAnswer || ragResult.answer,
        keyTakeaways: normalizedTakeaways.length > 0 ? normalizedTakeaways : ragResult.keyTakeaways,
        citations: finalCitations,
      });
    } catch (error) {
      console.error('RAG query failed:', error);
      const status = error instanceof AiServiceError ? error.statusCode : 500;
      return res.status(status).json({
        error:
          error instanceof AiServiceError
            ? error.message
            : error instanceof Error
              ? `跨大佬问答检索失败：${error.message}`
              : '跨大佬问答检索失败',
      });
    }
  });

  for (const action of ['preview', 'confirm'] as const) {
    app.post(`/api/clipper/candidates/${action}`, requireAdmin, async (req: AuthRequest, res) => {
      const input = CandidateBatchSchema.safeParse(req.body);
      if (!input.success) return res.status(400).json({ error: '每批需提交 1 至 200 条候选记录。' });
      try {
        return res.json(await reviewCandidates(input.data.rows, action === 'confirm' ? req.user!.uid : undefined));
      } catch (error) {
        console.error('Candidate review failed:', error);
        return res.status(500).json({ error: '处理候选记录失败，请重试。' });
      }
    });
  }

  const SourcePreviewBody = z.object({
    sourceUrl: z.string().trim().max(600).refine(value => !value || manualPublicSourceUrl(value) !== null).optional(),
    sourceTitle: z.string().trim().max(300).optional(),
    rawText: z.string().trim().max(MAX_SOURCE_TEXT).optional(),
  }).refine(body => Boolean(body.sourceUrl || body.rawText));

  app.post('/api/clipper/source/preview', requireAdmin, async (req: AuthRequest, res) => {
    const parsed = SourcePreviewBody.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: '请提供公开的 HTTP(S) 地址或有效的正文、字幕。' });
    if (!checkRateLimit(`source-preview:${req.user!.uid}`, 24, 10 * 60 * 1000)) {
      return res.status(429).json({ error: '识别请求过多，请稍后再试。' });
    }
    try {
      return res.json(await analyzeManualSource(parsed.data, await listLeaders()));
    } catch (error) {
      console.error('Manual source preview failed:', error);
      return res.status(500).json({ error: '识别材料失败，请重试。' });
    }
  });

  let localTranscriptionBusy = false;
  app.post('/api/clipper/source/transcribe', requireAdmin,
    (req: AuthRequest, res, next) => {
      if (!req.is([...SOURCE_VIDEO_TYPES])) return res.status(415).json({ error: '请选择 MP4、WebM 或 MOV 视频。' });
      if (!checkRateLimit(`source-transcribe:${req.user!.uid}`, 6, 10 * 60 * 1000)) {
        return res.status(429).json({ error: '转写请求过多，请稍后再试。' });
      }
      return next();
    },
    express.raw({ type: [...SOURCE_VIDEO_TYPES], limit: MAX_SOURCE_VIDEO }),
    async (req, res) => {
      if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).json({ error: '视频文件为空。' });
      if (localTranscriptionBusy) return res.status(429).json({ error: '另一段视频正在转写，请稍后再试。' });
      localTranscriptionBusy = true;
      try {
        const local = await transcribeLocalVideo(req.body);
        if (local.status === 'too-long') return res.status(422).json({ error: '本地转写支持 3 分钟以内的短视频。长视频可上传字幕。' });
        if (local.status === 'no-audio' || local.status === 'invalid') {
          return res.status(422).json({ error: '未能从视频读取音频。请检查文件，或上传字幕。' });
        }
        let rawText = local.rawText ?? '';
        if (local.status === 'unavailable') {
          if (!process.env.GEMINI_API_KEY?.trim()) {
            return res.status(503).json({ error: '当前环境未配置视频转写。可粘贴逐字稿或上传字幕继续入库。' });
          }
          rawText = await transcribeSourceVideo({
            data: req.body.toString('base64'),
            mime_type: req.get('Content-Type')!.split(';')[0],
          }, await listLeaders());
        }
        if (!rawText) return res.status(422).json({ error: '视频未识别出可用的逐字稿。可改用字幕文件。' });
        return res.json({ rawText: rawText.slice(0, MAX_SOURCE_TEXT) });
      } catch (error) {
        console.error('Video transcription failed:', error);
        return res.status(502).json({ error: '视频转写暂不可用。请重试，或上传字幕文件。' });
      } finally {
        localTranscriptionBusy = false;
      }
    },
  );

  app.post('/api/clipper/source/confirm', requireAdmin, async (req: AuthRequest, res) => {
    const parsed = CandidateBatchSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: '请至少选一条待入库的引文。' });
    try {
      return res.json(await reviewCandidates(parsed.data.rows, req.user!.uid, 'manual-source'));
    } catch (error) {
      console.error('Manual source confirm failed:', error);
      return res.status(500).json({ error: '确认入库失败，请重试。' });
    }
  });

  // Manual Clipper & AI Structured Extraction Pipeline (Admin Only)
  app.post('/api/clipper/ingest', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const parsed = ClipperIngestBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '提交参数不完整，请选择大佬并提供正文或链接' });
      }

      const { leaderId, platform, title, publishedAt, sourceCitation } = parsed.data;
      let rawText = (parsed.data.rawText ?? '').trim();
      let sourceUrl = (parsed.data.sourceUrl ?? '').trim();
      const uploadedScreenshot =
        parsed.data.screenshotUrl && parsed.data.screenshotUrl.trim().length > 0
          ? parsed.data.screenshotUrl.trim()
          : null;

      if (!rawText && !sourceUrl) {
        return res.status(400).json({ error: '请至少粘贴原始正文/字幕，或提供一个可抓取的链接 URL' });
      }
      if (sourceUrl && !(rawText ? publicEvidenceUrl(sourceUrl) : manualPublicSourceUrl(sourceUrl))) {
        return res.status(400).json({ error: '请提供有效的公开 HTTP(S) 来源链接。' });
      }
      // URL ingestion needs both retrieval and extraction; pasted text only needs extraction.
      if (!reserveAi(req, res, rawText ? 1 : 2)) return;

      const allLeaders = await listLeaders();
      const leader = allLeaders.find((l) => l.id === leaderId);
      if (!leader) {
        return res.status(404).json({ error: '所选大佬不存在' });
      }

      if (!rawText && sourceUrl) {
        rawText = await fetchContentFromUrlWithAi(sourceUrl);
        if (!rawText || rawText.length < 30) {
          return res.status(422).json({
            error: '无法从该链接自动提取有效文本，请直接粘贴原文正文或字幕后重试。',
          });
        }
      }

      if (!sourceUrl) {
        const digest = createHash('sha256').update(rawText.normalize('NFKC').replace(/\s+/g, ' ')).digest('hex');
        sourceUrl = `manual://clipper/${leader.id}/${digest}`;
      }

      const pubDate = publishedAt ? new Date(publishedAt) : new Date();
      const safePubDate = Number.isNaN(pubDate.getTime()) ? new Date() : pubDate;

      const extraction = await extractViewpointsFromRawText({
        leaderName: leader.name,
        platform,
        publishedAt: safePubDate,
        title: title ?? null,
        rawText,
      });

      const autoYtId = platform === 'youtube' ? extractYouTubeVideoId(sourceUrl) : null;
      const defaultScreenshotUrl =
        uploadedScreenshot ?? (autoYtId ? getYouTubeThumbnailUrl(autoYtId) : null);
      const resolvedCitation = sourceCitation?.trim() || title?.trim() || null;

      const withEmbeddings = hasGeminiApiKey();
      const enrichedViewpoints = await Promise.all(
        extraction.viewpoints.map(async (vp) => {
          const emb = withEmbeddings && tryReserveAi(req) === 'ok'
            ? await generateEmbedding(`${leader.name} ${vp.domain_tag} ${vp.summary} ${vp.evidence_quote}`)
            : null;
          return {
            summary: vp.summary,
            evidenceQuote: vp.evidence_quote,
            evidenceTranslation: vp.evidence_translation ?? null,
            videoTimestampSec: vp.video_timestamp_sec ?? null,
            screenshotUrl: defaultScreenshotUrl,
            sourceCitation: resolvedCitation,
            viewpointType: vp.viewpoint_type,
            domainTag: vp.domain_tag,
            timeHorizon: vp.time_horizon,
            targetYear: vp.target_year ?? null,
            reasoningPremise: vp.reasoning_premise,
            embedding: emb,
          };
        })
      );

      const saved = await saveIngestedContent({
        leaderId: leader.id,
        platform,
        sourceUrl,
        title: title?.trim() || `${leader.name} 手动投喂语料`,
        rawText,
        publishedAt: safePubDate,
        sourceDateVerified: Boolean(parsed.data.sourceDateVerified && publishedAt && /^https?:\/\//i.test(sourceUrl)),
        status: extraction.isNoise ? 'noise' : 'processed',
        createdByUid: req.user!.uid,
        viewpoints: enrichedViewpoints,
      });

      return res.status(201).json({
        isNoise: extraction.isNoise,
        noiseReason: extraction.noiseReason,
        droppedHallucinations: extraction.droppedHallucinations,
        rawContentId: saved.rawContentId,
        viewpoints: saved.viewpoints,
      });
    } catch (error) {
      if (error instanceof AiServiceError) {
        return res.status(error.statusCode).json({ error: error.message });
      }
      console.error('Clipper ingest failed:', error);
      return res.status(500).json({
        error:
          error instanceof Error ? `AI 拆解入库失败：${error.message}` : 'AI 拆解入库失败',
      });
    }
  });

  // Expose structured extraction prompt specification
  app.get('/api/prompts-spec', (_req, res) => {
    res.json({
      systemPrompt: EXTRACTION_SYSTEM_PROMPT,
      domains: DOMAIN_TAGS,
      viewpointTypes: VIEWPOINT_TYPES,
      timeHorizons: TIME_HORIZONS,
    });
  });

  // Leader Skill Management (Read / Update / Reset / AI Distill)
  app.get('/api/leaders/:id/skill', optionalAuth, async (req, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ error: '无效的大佬 ID' });
    }
    try {
      const data = await getLeaderWithSkill(req.params.id);
      if (!data) {
        return res.status(404).json({ error: '未找到该大佬档案' });
      }
      const compiledPrompt = compileLeaderSkillSystemPrompt({
        leader: data.leader,
        skill: data.skill,
        viewpoints: data.viewpoints,
      });
      return res.json({
        leader: data.leader,
        skill: data.skill,
        viewpointCount: data.viewpoints.length,
        compiledPrompt,
      });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '加载大佬 Skill 失败',
      });
    }
  });

  app.put('/api/leaders/:id/skill', requireAdmin, async (req: AuthRequest, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ error: '无效的大佬 ID' });
    }
    try {
      const parsed = LeaderSkillBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: 'Skill 配置字段不完整，请确保价值观、能力圈与思考方式至少各保留 1 条。' });
      }
      const updated = await updateLeaderSkill(req.params.id, {
        ...parsed.data,
        updatedAt: new Date().toISOString(),
      });
      if (!updated) {
        return res.status(404).json({ error: '未找到对应大佬' });
      }
      const data = await getLeaderWithSkill(req.params.id);
      const compiledPrompt = data
        ? compileLeaderSkillSystemPrompt({
            leader: data.leader,
            skill: updated,
            viewpoints: data.viewpoints,
          })
        : '';
      return res.json({ skill: updated, compiledPrompt });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '保存 Skill 配置失败',
      });
    }
  });

  app.post('/api/leaders/:id/skill/reset', requireAdmin, async (req: AuthRequest, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ error: '无效的大佬 ID' });
    }
    try {
      const reset = await resetLeaderSkill(req.params.id);
      if (!reset) {
        return res.status(404).json({ error: '未找到对应大佬' });
      }
      const data = await getLeaderWithSkill(req.params.id);
      const compiledPrompt = data
        ? compileLeaderSkillSystemPrompt({
            leader: data.leader,
            skill: reset,
            viewpoints: data.viewpoints,
          })
        : '';
      return res.json({ skill: reset, compiledPrompt });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '重置 Skill 失败',
      });
    }
  });

  app.post('/api/leaders/:id/skill/distill', requireAdmin, async (req: AuthRequest, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ error: '无效的大佬 ID' });
    }
    try {
      const data = await getLeaderWithSkill(req.params.id);
      if (!data) {
        return res.status(404).json({ error: '未找到对应大佬' });
      }
      const distilled = await distillLeaderSkillFromViewpoints({
        leader: data.leader,
        viewpoints: data.viewpoints,
        currentSkill: data.skill,
      });
      const saved = await updateLeaderSkill(req.params.id, distilled);
      const compiledPrompt = compileLeaderSkillSystemPrompt({
        leader: data.leader,
        skill: saved ?? distilled,
        viewpoints: data.viewpoints,
      });
      return res.json({ skill: saved ?? distilled, compiledPrompt });
    } catch (error) {
      console.error('Skill distill failed:', error);
      return res.status(500).json({
        error: error instanceof Error ? `AI 重构 Skill 失败：${error.message}` : 'AI 重构 Skill 失败',
      });
    }
  });

  // Leader Skill Chat Endpoints
  app.get('/api/chat/leader/:leaderId/history', optionalAuth, async (req: AuthRequest, res) => {
    if (!isUuid(req.params.leaderId)) {
      return res.status(400).json({ error: '无效的大佬 ID' });
    }
    try {
      if (!req.user) {
        return res.json({ messages: [], persisted: false });
      }
      const messages = await listLeaderChatMessages(req.user.uid, req.params.leaderId);
      return res.json({ messages, persisted: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '加载对话记录失败',
      });
    }
  });

  app.delete('/api/chat/leader/:leaderId/history', requireAuth, async (req: AuthRequest, res) => {
    if (!isUuid(req.params.leaderId)) {
      return res.status(400).json({ error: '无效的大佬 ID' });
    }
    try {
      await clearLeaderChatMessages(req.user!.uid, req.params.leaderId);
      return res.json({ cleared: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '清空对话历史失败',
      });
    }
  });

  app.post('/api/chat/leader', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const rateKey = `ai-chat:${req.user?.uid ?? req.ip ?? 'anon'}`;
      if (!checkRateLimit(rateKey, 20, 10 * 60 * 1000)) {
        return res.status(429).json({ error: '与大佬对话过于频繁，请稍候片刻再试。' });
      }
      const parsed = LeaderChatBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '请输入想要与大佬探讨的内容' });
      }

      const { leaderId, message, history, lang } = parsed.data;
      const data = await getLeaderWithSkill(leaderId);
      if (!data) {
        return res.status(404).json({ error: '未找到对应大佬' });
      }

      if (!reserveAi(req, res)) return;
      const result = await chatWithLeaderSkill({
        leader: data.leader,
        skill: data.skill,
        viewpoints: data.viewpoints,
        history,
        userMessage: message,
        lang,
      });

      if (req.user) {
        await saveLeaderChatTurn({
          userUid: req.user.uid,
          leaderId,
          userContent: message,
          assistantContent: result.reply,
          skillName: data.skill.skillName,
          citedViewpointIds: result.citedViewpoints.map((c) => c.viewpoint.id),
        });
      }

      return res.json({
        reply: result.reply,
        skillName: data.skill.skillName,
        skillUpdatedAt: data.skill.updatedAt,
        citations: result.citedViewpoints,
        groundedCount: result.groundedCount,
        persisted: Boolean(req.user),
      });
    } catch (error) {
      console.error('Leader Skill chat failed:', error);
      const status = error instanceof AiServiceError ? error.statusCode : 500;
      return res.status(status).json({
        error:
          error instanceof AiServiceError
            ? error.message
            : error instanceof Error
              ? `与大佬对话失败：${error.message}`
              : '与大佬对话失败',
      });
    }
  });

  // Multi-Leader Skill Roundtable History
  app.get('/api/chat/roundtable/history', optionalAuth, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.json({ sessions: [], persisted: false });
      }
      const sessions = await listRoundtableSessions(req.user.uid);
      return res.json({ sessions, persisted: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '加载圆桌会诊历史失败',
      });
    }
  });

  app.delete('/api/chat/roundtable/history/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      if (!z.string().uuid().safeParse(req.params.id).success) {
        return res.status(400).json({ error: '无效的圆桌记录 ID' });
      }
      await deleteRoundtableSession(req.user!.uid, req.params.id);
      return res.json({ deleted: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '删除圆桌记录失败',
      });
    }
  });

  // Multi-Leader Skill Roundtable (resilient partial-failure handling)
  app.post('/api/chat/roundtable', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const rateKey = `ai-roundtable:${req.user?.uid ?? req.ip ?? 'anon'}`;
      if (!checkRateLimit(rateKey, 8, 10 * 60 * 1000)) {
        return res.status(429).json({ error: '圆桌会诊请求过于频繁，请稍候 1–2 分钟再试。' });
      }
      const parsed = RoundtableBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '请勾选 2-3 位大佬并输入要探讨的方案或问题' });
      }
      const uniqueIds = Array.from(new Set(parsed.data.leaderIds)).slice(0, 3);
      if (uniqueIds.length < 2) {
        return res.status(400).json({ error: '请至少选择 2 位不同的大佬开启圆桌会诊' });
      }

      const loaded = await Promise.all(uniqueIds.map((id) => getLeaderWithSkill(id)));
      const validLeaders = loaded.filter((x): x is NonNullable<typeof x> => Boolean(x));
      if (validLeaders.length < 2) {
        return res.status(404).json({ error: '所选大佬档案不完整' });
      }

      if (!reserveAi(req, res, validLeaders.length + 1)) return;
      const settled = await Promise.allSettled(
        validLeaders.map(async (item) => {
          const chatRes = await chatWithLeaderSkill({
            leader: item.leader,
            skill: item.skill,
            viewpoints: item.viewpoints,
            history: [],
            userMessage: parsed.data.message,
            lang: parsed.data.lang,
          });
          return {
            leader: {
              id: item.leader.id,
              name: item.leader.name,
              nameCn: item.leader.nameCn,
              company: item.leader.company,
              title: item.leader.title,
              avatarInitials: item.leader.avatarInitials,
              avatarTone: item.leader.avatarTone,
              avatarUrl: item.leader.avatarUrl,
            },
            skillName: item.skill.skillName,
            reply: chatRes.reply,
            citations: chatRes.citedViewpoints,
            error: null as string | null,
          };
        })
      );

      const leaderResults = settled.map((outcome, idx) => {
        if (outcome.status === 'fulfilled') {
          return outcome.value;
        }
        const item = validLeaders[idx];
        const errMsg =
          outcome.reason instanceof AiServiceError
            ? outcome.reason.message
            : outcome.reason instanceof Error
              ? outcome.reason.message
              : '该嘉宾暂时响应失败，请稍后重试';
        return {
          leader: {
            id: item.leader.id,
            name: item.leader.name,
            nameCn: item.leader.nameCn,
            company: item.leader.company,
            title: item.leader.title,
            avatarInitials: item.leader.avatarInitials,
            avatarTone: item.leader.avatarTone,
            avatarUrl: item.leader.avatarUrl,
          },
          skillName: item.skill.skillName,
          reply: '',
          citations: [],
          error: errMsg,
        };
      });

      const succeededReplies = leaderResults.filter((r) => !r.error && r.reply.trim().length > 0);
      if (succeededReplies.length === 0) {
        const firstRejection = settled.find((s) => s.status === 'rejected');
        const reason = firstRejection && firstRejection.status === 'rejected' ? firstRejection.reason : null;
        const status = reason instanceof AiServiceError ? reason.statusCode : 502;
        return res.status(status).json({
          error:
            reason instanceof AiServiceError
              ? reason.message
              : '各位大佬均暂时响应失败，请稍后重试。',
        });
      }

      let synthesis = {
        sharedBlindSpots: [] as string[],
        consensusPoints: [] as string[],
        coreDivergences: [] as string[],
        actionableNextStep: '',
      };
      let synthesisError: string | null = null;

      if (succeededReplies.length >= 2) {
        try {
          synthesis = await synthesizeRoundtableConsensus({
            userPrompt: parsed.data.message,
            lang: parsed.data.lang,
            leaderReplies: succeededReplies.map((r) => ({
              leaderName: r.leader.name,
              company: r.leader.company,
              skillName: r.skillName,
              reply: r.reply,
            })),
          });
        } catch (synErr) {
          console.warn('Roundtable synthesis partial failure:', synErr);
          synthesisError =
            synErr instanceof AiServiceError
              ? synErr.message
              : '主持人综合总结暂时生成失败，以下已完整保留各位大佬的独立点评。';
        }
      } else {
        synthesisError = '仅 1 位大佬成功回应，已跳过跨立场综合总结，请直接查看下方点评。';
      }

      let responsePayload: RoundtableResponse = {
        prompt: parsed.data.message,
        createdAt: new Date().toISOString(),
        replies: leaderResults,
        synthesis,
        synthesisError,
      };

      if (req.user) {
        try {
          responsePayload = await saveRoundtableSession(req.user.uid, responsePayload);
        } catch (persistErr) {
          console.warn('Roundtable session save skipped:', persistErr);
        }
      }

      return res.json(responsePayload);
    } catch (error) {
      console.error('Roundtable failed:', error);
      const status = error instanceof AiServiceError ? error.statusCode : 500;
      return res.status(status).json({
        error:
          error instanceof AiServiceError
            ? error.message
            : error instanceof Error
              ? `圆桌会诊生成失败：${error.message}`
              : '圆桌会诊生成失败',
      });
    }
  });

  // User Watchlist & Weekly Consensus-Shift Digest
  app.get('/api/watchlist', optionalAuth, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.json({ leaderIds: [], domains: [], persisted: false, updatedAt: null });
      }
      const watchlist = await getUserWatchlist(req.user.uid);
      return res.json(watchlist);
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '加载我的关注失败',
      });
    }
  });

  app.put('/api/watchlist', requireAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = WatchlistBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '关注列表格式错误' });
      }
      const saved = await saveUserWatchlist(req.user!.uid, parsed.data);
      return res.json(saved);
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '保存我的关注失败',
      });
    }
  });

  app.get('/api/digest/weekly', optionalAuth, async (req: AuthRequest, res) => {
    try {
      let leaderIds =
        typeof req.query.leaderIds === 'string' && req.query.leaderIds.trim().length > 0
          ? req.query.leaderIds.split(',').filter(Boolean)
          : undefined;
      let domains =
        typeof req.query.domains === 'string' && req.query.domains.trim().length > 0
          ? (req.query.domains.split(',').filter(Boolean) as DomainTag[])
          : undefined;

      if (!leaderIds && !domains && req.user) {
        const wl = await getUserWatchlist(req.user.uid);
        if (wl.leaderIds.length > 0) leaderIds = wl.leaderIds;
        if (wl.domains.length > 0) domains = wl.domains;
      }

      const archive = z.object({
        archiveLimit: z.coerce.number().int().min(0).max(100).optional(),
        archiveOffset: z.coerce.number().int().min(0).max(100000).optional(),
        archiveAsOf: z.iso.datetime().optional(),
      }).safeParse(req.query);
      if (!archive.success) return res.status(400).json({ error: '周报页码参数无效。' });
      const cachedDigest = await buildWeeklyDigest({
        leaderIds,
        domains,
        ...archive.data,
        archiveLimit: archive.data.archiveLimit ?? 24,
      });
      // Attach request-specific AI results to a copy, never the shared digest.
      const digest = { ...cachedDigest, aiAvailable: await hasTextAi() };

      if (req.query.withAi === '1' && digest.aiAvailable && digest.watchlistHighlights.length > 0) {
        const digestRateKey = `ai-digest:${req.user?.uid ?? req.ip ?? 'anon'}`;
        if (!checkRateLimit(digestRateKey, 10, 10 * 60 * 1000)) {
          return res.status(429).json({ error: '简报 AI 摘要生成过于频繁，请稍后再试。' });
        }
        if (!reserveAi(req, res)) return;
        try {
          digest.aiExecutiveSummary = await generateWeeklyDigestSummary({
            scopeSummary: digest.scopeSummary,
            highlights: digest.watchlistHighlights.map((v) => ({
              leaderName: v.leader.name,
              domainTag: v.domainTag,
              summary: v.summary,
              publishedAt: v.publishedAt,
            })),
            shifts: digest.attitudeShifts.map((s) => ({
              leaderName: s.leaderName,
              domainTag: s.domainTag,
              earlierYear: s.earlierYear,
              earlierSummary: s.earlierSummary,
              laterYear: s.laterYear,
              laterSummary: s.laterSummary,
            })),
          });
        } catch (aiErr) {
          console.warn(
            'Weekly AI summary unavailable:',
            aiErr instanceof Error ? aiErr.message : 'unknown error'
          );
          const status = aiErr instanceof AiServiceError ? aiErr.statusCode : 502;
          return res.status(status).json({
            error:
              aiErr instanceof Error
                ? aiErr.message
                : 'AI 周报摘要生成遇到临时异常，请稍后重试。',
          });
        }
      }

      return res.json(digest);
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '加载本周公开发言简报失败',
      });
    }
  });

  // Daily 3-Minute Briefing (Unread + Forecast Calendar + Conflict Radar + Domain Heat + Historical Replay)
  app.get('/api/daily-briefing', optionalAuth, async (req: AuthRequest, res) => {
    try {
      let leaderIds =
        typeof req.query.leaderIds === 'string' && req.query.leaderIds.trim().length > 0
          ? req.query.leaderIds.split(',').filter(Boolean)
          : undefined;
      let domains =
        typeof req.query.domains === 'string' && req.query.domains.trim().length > 0
          ? (req.query.domains.split(',').filter(Boolean) as DomainTag[])
          : undefined;

      // An explicitly empty selection means all topics, even with a save still in flight.
      if (req.query.scope !== 'explicit' && !leaderIds && !domains && req.user) {
        const wl = await getUserWatchlist(req.user.uid);
        if (wl.leaderIds.length > 0) leaderIds = wl.leaderIds;
        if (wl.domains.length > 0) domains = wl.domains;
      }

      const date =
        typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
          ? req.query.date
          : undefined;
      const since =
        typeof req.query.since === 'string' && req.query.since.trim().length > 0
          ? req.query.since.trim()
          : undefined;

      const briefing = await buildDailyBriefing({ date, since, leaderIds, domains, includeRecentUnread: !date && req.query.unread === 'recent' });
      briefing.aiAvailable = await hasTextAi();
      return res.json(briefing);
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '加载今日早报失败',
      });
    }
  });

  app.post('/api/daily-briefing/generate', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const rateKey = `daily-briefing-ai:${req.user?.uid ?? req.ip ?? 'anon'}`;
      if (!checkRateLimit(rateKey, 10, 10 * 60 * 1000)) {
        return res.status(429).json({ error: 'AI 早报生成过于频繁，请稍后再试。' });
      }

      const bodySchema = z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
        leaderIds: z.array(z.string().uuid()).max(200).optional(),
        domains: z.array(z.enum(DOMAIN_TAGS)).max(30).optional(),
      });
      const parsed = bodySchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        return res.status(400).json({ error: '早报生成参数无效。' });
      }

      const leaderIds = parsed.data.leaderIds?.length ? parsed.data.leaderIds : undefined;
      const domains = parsed.data.domains?.length ? parsed.data.domains : undefined;
      const isDefaultScope = !leaderIds && !domains;

      const briefing = await buildDailyBriefing({
        date: parsed.data.date,
        leaderIds,
        domains,
      });

      if (!reserveAi(req, res)) return;
      const summary = await generateDailyBriefingSummary({
        date: briefing.date,
        scopeSummary: briefing.scopeSummary,
        highlights: briefing.recentHighlights.slice(0, 12).map((v) => ({
          leaderName: v.leader.nameCn || v.leader.name,
          company: v.leader.company,
          domainTag: v.domainTag,
          summary: v.summary,
          publishedAt: v.publishedAt,
        })),
        upcomingDeadlines: briefing.forecastCalendar.upcoming30d.slice(0, 6).map((item) => ({
          leaderName: item.viewpoint.leader.nameCn || item.viewpoint.leader.name,
          domainTag: item.viewpoint.domainTag,
          targetLabel: `${item.targetLabel} (D-${item.daysRemaining})`,
          summary: item.viewpoint.summary,
        })),
        conflicts: briefing.conflictRadar.slice(0, 3).map((c) => ({
          domainTag: c.domainTag,
          leaderA: c.leaderA.leader.nameCn || c.leaderA.leader.name,
          summaryA: c.leaderA.summary,
          leaderB: c.leaderB.leader.nameCn || c.leaderB.leader.name,
          summaryB: c.leaderB.summary,
        })),
        heatingDomains: briefing.domainHeat
          .filter((d) => d.mentions7d > 0)
          .slice(0, 4)
          .map((d) => ({
            domainTag: d.domainTag,
            mentions7d: d.mentions7d,
            uniqueLeaders7d: d.uniqueLeaders7d,
          })),
      });

      const snapshot = {
        date: briefing.date,
        headline: summary.headline,
        bullets: summary.bullets,
        watchItem: summary.watchItem,
        generatedAt: new Date().toISOString(),
        sourceCount: briefing.recentHighlights.length,
      };

      // Persist default-scope snapshots so subsequent visitors and historical replay get instant reads
      if (isDefaultScope) {
        await saveDailyBriefingSnapshot(snapshot);
      }

      return res.json({ snapshot });
    } catch (error) {
      const status = error instanceof AiServiceError ? error.statusCode : 500;
      return res.status(status).json({
        error: error instanceof Error ? error.message : '生成今日 AI 早报失败',
      });
    }
  });

  // Leader Prediction Credibility Leaderboard
  app.get('/api/leaderboard/credibility', optionalAuth, async (_req, res) => {
    try {
      const leaderboard = await getLeaderCredibilityLeaderboard();
      return res.json(leaderboard);
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '加载预测信用榜失败',
      });
    }
  });

  app.post('/api/workspace/import', requireAuth, async (req: AuthRequest, res) => {
    const localId = z.string().min(1).max(120);
    const schema = z.object({
      deviceId:z.string().uuid(), watchlist:WatchlistBodySchema,
      notebooks:z.array(CreateNotebookBodySchema.extend({
        id:localId, tracking:UpdateNotebookBodySchema.shape.tracking, readIds:z.array(z.string().uuid()).optional(),
        items:z.array(AddNotebookItemBodySchema.extend({id:localId})).max(2000),
      })).max(200),
    });
    const input = schema.safeParse(req.body);
    if (!input.success) return res.status(400).json({error:'本机资料格式无法导入，原稿仍保存在本机。'});
    try {
      await importGuestWorkspace(req.user!.uid, input.data.deviceId, input.data.notebooks, input.data.watchlist);
      return res.json({saved:true});
    } catch {
      return res.status(500).json({error:'导入失败，请重试。'});
    }
  });

  // Personal Research Thesis Notebooks CRUD
  app.get('/api/notebooks', requireAuth, async (req: AuthRequest, res) => {
    res.set('Cache-Control', 'private, no-store');
    try {
      const notebooks = await listUserNotebooks(req.user!.uid);
      return res.json({ notebooks, persisted: true });
    } catch {
      return res.status(500).json({ error: '加载研报本失败，请重试。' });
    }
  });

  app.post('/api/notebooks', requireAuth, async (req: AuthRequest, res) => {
    try {
      const parsed = CreateNotebookBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '请输入研报主题名称' });
      }
      const notebook = await createUserNotebook(req.user!.uid, parsed.data);
      return res.status(201).json({ notebook });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '创建研报本失败',
      });
    }
  });

  app.patch('/api/notebooks/:id', requireAuth, async (req: AuthRequest, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ error: '无效的研报本 ID' });
    }
    try {
      const parsed = UpdateNotebookBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '研报本更新字段无效' });
      }
      const ok = await updateUserNotebook(req.user!.uid, req.params.id, parsed.data);
      if (!ok) return res.status(404).json({ error: '未找到该研报本' });
      return res.json({ updated: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '更新研报本失败',
      });
    }
  });

  app.delete('/api/notebooks/:id', requireAuth, async (req: AuthRequest, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ error: '无效的研报本 ID' });
    }
    try {
      const ok = await deleteUserNotebook(req.user!.uid, req.params.id);
      if (!ok) return res.status(404).json({ error: '未找到该研报本' });
      return res.json({ deleted: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '删除研报本失败',
      });
    }
  });

  app.post('/api/notebooks/:id/items', requireAuth, async (req: AuthRequest, res) => {
    if (!isUuid(req.params.id)) {
      return res.status(400).json({ error: '无效的研报本 ID' });
    }
    try {
      const parsed = AddNotebookItemBodySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '收藏条目字段不完整' });
      }
      const item = await addNotebookItem(req.user!.uid, req.params.id, parsed.data);
      if (!item) return res.status(404).json({ error: '目标研报本不存在' });
      return res.status(201).json({ item });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '收入研报本失败',
      });
    }
  });

  app.patch('/api/notebooks/items/:itemId', requireAuth, async (req: AuthRequest, res) => {
    if (!isUuid(req.params.itemId)) {
      return res.status(400).json({ error: '无效的研报条目 ID' });
    }
    try {
      const parsed = UpdateNotebookItemNoteSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: '笔记内容格式无效' });
      }
      const ok = await updateNotebookItemNote(
        req.user!.uid,
        req.params.itemId,
        parsed.data.personalNote
      );
      if (!ok) return res.status(404).json({ error: '未找到该条目' });
      return res.json({ updated: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '保存笔记失败',
      });
    }
  });

  app.delete('/api/notebooks/items/:itemId', requireAuth, async (req: AuthRequest, res) => {
    if (!isUuid(req.params.itemId)) {
      return res.status(400).json({ error: '无效的研报条目 ID' });
    }
    try {
      const ok = await deleteNotebookItem(req.user!.uid, req.params.itemId);
      if (!ok) return res.status(404).json({ error: '未找到该条目' });
      return res.json({ deleted: true });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '移除条目失败',
      });
    }
  });

  // Paper-to-Product Bridge Tracking
  app.get('/api/paper-product-bridges', optionalAuth, async (req, res) => {
    try {
      const domainTag = typeof req.query.domain === 'string' ? req.query.domain : null;
      const stage = typeof req.query.stage === 'string' ? req.query.stage : null;
      const bridges = await listPaperProductBridges({ domainTag, stage });
      return res.json({ bridges });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : '加载科研→产业追踪失败',
      });
    }
  });

  // Liveness only: deployments validate database readiness separately.
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  const topicWatch = new TopicWatchRepository(createPool(), isAutoCrawlWorkerActive);
  const topicWatchScheduler = createTopicWatchScheduler(topicWorkerDependencies(topicWatch, isAutoCrawlWorkerActive));
  app.use('/api/topics', createTopicWatchRouter(
    topicWatch,
    topicWatchAvailability,
    undefined,
    () => topicWatchScheduler.wake(),
    { checkPerspectiveBudget: (req, res) => reserveAi(req, res, 1), checkRateLimit },
  ));
  app.use('/api/admin/topic-watch', createTopicWatchAdminRouter(topicWatch));

  const corePool = createPool();
  const coreSources = new CoreSourceSyncRepository(corePool);
  let lastCoreWarning = 0;
  const coreRuntime = createCoreSourceRuntime({ repo: coreSources,
    findLeader: async (name) => {
      const { rows } = await corePool.query<{ id: string }>(`SELECT id FROM leaders
        WHERE lower(btrim(name))=lower(btrim($1)) OR lower(btrim(name_cn))=lower(btrim($1)) LIMIT 2`, [name]);
      return rows.length === 1 ? rows[0].id : null;
    },
    onError: () => {
      if (Date.now() - lastCoreWarning < 300_000) return;
      lastCoreWarning = Date.now();
      console.warn('定向采集暂不可用，后台将自动重试。');
    },
  });
  app.use('/api/admin/core-source-sync', createCoreSourceSyncAdminRouter(coreSources, coreRuntime.wake, () => coreRuntime.availability));

  // Return clean 404 JSON for unknown /api/* routes instead of falling through to SPA HTML
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API 接口不存在' });
  });

  // Frontend Vite middleware (dev) or static dist serving (prod)
  if (process.env.NODE_ENV !== 'production') {
    const viteReady = import('vite').then(({ createServer: createViteServer }) => createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    }));
    void viteReady.catch(error => console.error('Failed to initialize Vite dev middleware:', error));
    app.use((req, res, next) => {
      void viteReady.then(vite => vite.middlewares(req, res, next)).catch(next);
    });
  } else {
    mountProductionFrontend(app, path.resolve(__dirname, 'dist'));
  }

  const PORT = Number(process.env.PORT || 3000);
  const host = process.env.HOST || '0.0.0.0';
  const server = app.listen(PORT, host, () => {
    console.log(`Server listening on http://${host}:${PORT}`);
    startAutoCrawlScheduler();
    topicWatchScheduler.start();
    coreRuntime.start();
    // Delay public cache warm-up and stagger its reads instead of flooding the pool at boot.
    setTimeout(() => {
      void (async () => {
        await listLeaders();
        await listViewpointPage({ days: 7, asOf: new Date() }, 20, 0);
        await getLeaderCredibilityLeaderboard();
        await getHorizonMatrix({ timeHorizon: '3y' });
        await Promise.allSettled([listPaperProductBridges({}), buildDailyBriefing({})]);
      })().catch(() => { /* Non-fatal; live routes retry on demand. */ });
    }, 3_000).unref();
  });

  const shutdown = (signal: string) => {
    console.info(`Received ${signal}, shutting down gracefully...`);
    coreRuntime.stop();
    server.close(() => {
      void corePool.end().catch(() => {}).finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
