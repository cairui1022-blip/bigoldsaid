import React, { lazy, useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Globe,
  KeyRound,
  Loader2,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { apiGet, invalidateApiCache } from '../lib/api.ts';
import type { LeaderRecord, ViewpointRecord } from '../types/research.ts';
import { AdminClipperView, type AdminTab } from './AdminClipperView.tsx';
import { LazyDialog } from './LazyContent.tsx';

const EvidenceDrawer = lazy(() => import('./EvidenceDrawer.tsx').then(m => ({ default: m.EvidenceDrawer })));

interface AdminPortalShellProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onNavigateUserApp: (chatLeaderId?: string) => void;
}

type AdminMode = 'env' | 'claimed' | 'unclaimed' | 'disabled';

interface AdminAuthStatus {
  mode: AdminMode;
  authenticatedAsAdmin: boolean;
}

export function AdminPortalShell({
  darkMode,
  onToggleDarkMode,
  onNavigateUserApp,
}: AdminPortalShellProps) {
  const {
    user,
    adminSessionUser,
    isAdmin,
    authError,
    clearAuthError,
    setupAdminPasscode,
    loginAdminWithPasscode,
    signInWithGoogle,
    signOutAdmin,
  } = useAuth();
  const { lang, toggleLang, t } = useLanguage();

  const [statusLoading, setStatusLoading] = useState(true);
  const [adminMode, setAdminMode] = useState<AdminMode>('claimed');
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [leaders, setLeaders] = useState<LeaderRecord[]>([]);
  const [refreshTick, setRefreshTick] = useState(0);
  const [evidenceVp, setEvidenceVp] = useState<ViewpointRecord | null>(null);

  const searchParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const initialTabParam = searchParams?.get('tab') as AdminTab | null;
  const initialLeaderParam = searchParams?.get('leader') ?? null;

  const checkAdminStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await apiGet<AdminAuthStatus>('/api/admin/auth/status');
      setAdminMode(res.mode);
    } catch {
      // keep default
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const loadLeaders = useCallback(async () => {
    try {
      const res = await apiGet<{ leaders: LeaderRecord[] }>('/api/leaders', { fresh: true });
      setLeaders(res.leaders);
    } catch (err) {
      console.error('Admin failed to load leaders:', err);
    }
  }, []);

  useEffect(() => {
    void checkAdminStatus();
  }, [checkAdminStatus, isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      void loadLeaders();
    }
  }, [isAdmin, loadLeaders, refreshTick]);

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();

    if (adminMode === 'unclaimed') {
      if (passcode.length < 8) {
        setLocalError(t('初始管理员密码至少需要 8 位字符。', 'Admin password must be at least 8 characters.'));
        return;
      }
      if (passcode !== confirmPasscode) {
        setLocalError(t('两次输入的密码不一致。', 'Passwords do not match.'));
        return;
      }
      setSubmitting(true);
      try {
        const ok = await setupAdminPasscode(passcode);
        if (ok) {
          setPasscode('');
          setConfirmPasscode('');
          setAdminMode('claimed');
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      const ok = await loginAdminWithPasscode(passcode);
      if (ok) {
        setPasscode('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const activeAdminLabel =
    adminSessionUser?.displayName || user?.email || user?.displayName || 'Admin';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB] dark:bg-[#090B10] text-slate-900 dark:text-slate-100">
      {/* Standalone Admin Console Top Bar */}
      <header className="h-14 px-4 sm:px-8 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E121A] sticky top-0 z-30 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
            <ShieldCheck className="w-4 h-4 text-slate-900 dark:text-slate-100 shrink-0" />
            <span>{t('听大佬的话 · 独立管理端', 'Voice of Leaders · Admin Console')}</span>
          </div>
          <span className="hidden sm:inline text-xs font-mono text-slate-400 dark:text-slate-500">
            /admin
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Globe className="w-3.5 h-3.5" />
            {lang === 'zh' ? 'EN' : '中文'}
          </button>
          <button
            onClick={onToggleDarkMode}
            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={t('切换明暗主题', 'Toggle theme')}
          >
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => onNavigateUserApp()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t('返回用户端', 'User App')}
          </button>
          {isAdmin && (
            <button
              onClick={() => void signOutAdmin()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md text-slate-500 hover:text-red-600 dark:hover:text-red-400 whitespace-nowrap"
              title={activeAdminLabel}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{t('退出管理端', 'Sign Out')}</span>
            </button>
          )}
        </div>
      </header>

      {/* Admin Gate or Active Console */}
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-8 py-8">
        {statusLoading ? (
          <div className="py-24 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{t('正在核验管理端安全状态...', 'Verifying admin console access...')}</span>
          </div>
        ) : !isAdmin ? (
          <div className="max-w-md mx-auto mt-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151E] p-6 sm:p-8 shadow-xs space-y-6">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <KeyRound className="w-4 h-4" />
                <span>{t('独立后台认证入口', 'Isolated Admin Authentication')}</span>
              </div>
              <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
                {adminMode === 'unclaimed'
                  ? t('首次初始化管理员密码', 'Initialize Admin Password')
                  : t('登录管理端控制台', 'Sign In to Admin Console')}
              </h1>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {adminMode === 'unclaimed'
                  ? t(
                      '管理端已与普通用户端隔离。请设置至少 8 位管理员密码以完成一次性认领（后续也可在环境变量中配置 ADMIN_PASSCODE）。',
                      'The admin console is isolated from the user workspace. Set an initial 8+ character password once to claim admin access.'
                    )
                  : t(
                      '用于管理大佬档案、Skill 人格配置、AI 语料投喂与原声证据校对。',
                      'Manage leader profiles, Skill persona configurations, AI clipper ingestion, and provenance verification.'
                    )}
              </p>
            </div>

            {adminMode === 'disabled' ? (
              <p role="status" className="text-xs text-amber-700 dark:text-amber-300">
                {t('未启用口令登录。请联系部署者配置管理员口令，或使用已获授权的 Google 账号。', 'Passcode sign-in is disabled. Ask your deployer to configure it, or use an authorized Google account.')}
              </p>
            ) : (
            <form onSubmit={handlePasscodeSubmit} className="space-y-3.5">
              <div>
                <label htmlFor="admin-passcode" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {adminMode === 'unclaimed'
                    ? t('设置管理员密码（至少 8 位）', 'New Admin Password (8+ chars)')
                    : t('管理员口令 / 密码', 'Admin Passcode')}
                </label>
                <input
                  id="admin-passcode"
                  type="password"
                  required
                  minLength={adminMode === 'unclaimed' ? 8 : 1}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-900/20 dark:focus:ring-slate-100/20"
                />
              </div>

              {adminMode === 'unclaimed' && (
                <div>
                  <label htmlFor="admin-passcode-confirm" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t('确认管理员密码', 'Confirm Password')}
                  </label>
                  <input
                    id="admin-passcode-confirm"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-900/20 dark:focus:ring-slate-100/20"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 disabled:opacity-50 transition-opacity flex items-center justify-center gap-2"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {adminMode === 'unclaimed'
                  ? t('设置密码并进入管理端', 'Save Password & Enter Admin')
                  : t('验证并进入管理端', 'Unlock Admin Console')}
              </button>
            </form>
            )}

            {(localError || authError) && (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400">{localError || authError}</p>
            )}

            <div className="relative flex items-center">
              <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
              <span className="px-3 text-[11px] text-slate-400 dark:text-slate-500">
                {t('或使用管理员 Google 账号', 'or admin Google account')}
              </span>
              <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
            </div>

            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="w-full py-2.5 px-4 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              {t('管理员 Google 账号登录', 'Sign In with Admin Google Account')}
            </button>

            {user && !isAdmin && (
              <p className="text-[11px] text-amber-700 dark:text-amber-400 text-center">
                {t(
                  `当前登录账号（${user.phone || user.email}）为普通用户权限，请使用管理员口令或管理员账号登录。`,
                  `Signed in as ${user.phone || user.email} (standard user). Enter the admin passcode or switch to an admin account.`
                )}
              </p>
            )}
          </div>
        ) : (
          <AdminClipperView
            leaders={leaders}
            initialTab={initialTabParam && ['autocrawl', 'ai-settings', 'skills', 'clipper', 'candidates', 'coverage', 'curate', 'sources'].includes(initialTabParam)
              ? initialTabParam : 'autocrawl'}
            initialSkillLeaderId={initialLeaderParam}
            onDataChanged={() => {
              invalidateApiCache();
              setRefreshTick((tick) => tick + 1);
            }}
            onSelectEvidence={setEvidenceVp}
            onOpenChatWithLeader={(leaderId) => onNavigateUserApp(leaderId)}
          />
        )}
      </main>

      <LazyDialog open={Boolean(evidenceVp)} onClose={() => setEvidenceVp(null)}>
        <EvidenceDrawer
          viewpoint={evidenceVp}
          onClose={() => setEvidenceVp(null)}
          onOpenLeader={() => onNavigateUserApp()}
          onStartPk={() => onNavigateUserApp()}
          onChatWithLeader={(leaderId) => onNavigateUserApp(leaderId)}
          onViewpointUpdated={(updated) => {
            setEvidenceVp(updated);
            invalidateApiCache();
            setRefreshTick((tick) => tick + 1);
          }}
        />
      </LazyDialog>
    </div>
  );
}
