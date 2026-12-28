import React, { useEffect, useState } from 'react';
import { Loader2, Lock, Phone, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../context/LanguageContext.tsx';
import { WorkspaceDialog } from './WorkspaceDialog.tsx';

const COUNTRY_CODES = [
  { code: '+86', label: '中国 +86' },
  { code: '+1', label: 'US/CA +1' },
  { code: '+852', label: '香港 +852' },
  { code: '+65', label: 'SG +65' },
  { code: '+44', label: 'UK +44' },
  { code: '+81', label: 'JP +81' },
];

export function AuthModal() {
  const {
    authModalOpen,
    closeAuthModal,
    authError,
    clearAuthError,
    loginWithPhone,
    registerWithPhone,
    signInWithGoogle,
  } = useAuth();
  const { t } = useLanguage();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [countryCode, setCountryCode] = useState('+86');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  useEffect(() => {
    if (!authModalOpen) {
      setPassword('');
      setSubmitting(false);
      setGoogleSubmitting(false);
    }
  }, [authModalOpen]);

  if (!authModalOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() || !password) return;
    setSubmitting(true);
    try {
      const ok =
        mode === 'register'
          ? await registerWithPhone({
              countryCode,
              phone: phone.trim(),
              password,
              displayName: displayName.trim() || undefined,
            })
          : await loginWithPhone({
              countryCode,
              phone: phone.trim(),
              password,
            });
      if (ok) {
        setPassword('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (googleSubmitting || submitting) return;
    setGoogleSubmitting(true);
    try {
      await signInWithGoogle();
    } finally {
      setGoogleSubmitting(false);
    }
  };

  return (
    <WorkspaceDialog
      label={mode === 'login' ? t('登录研究账号', 'Sign In to Workspace') : t('手机号注册账号', 'Register with Phone')}
      className="items-center justify-center p-4"
      onClose={closeAuthModal}
    >
      <div
        className="w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11151E] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {mode === 'login'
                ? t('登录研究账号', 'Sign In to Workspace')
                : t('手机号注册账号', 'Register with Phone')}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t(
                '同步我的关注、个人研报本与大佬对话历史',
                'Sync your watchlist, thesis notebooks & chat history'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
            aria-label={t('关闭', 'Close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/70">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                clearAuthError();
              }}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t('手机号登录', 'Phone Sign In')}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                clearAuthError();
              }}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {t('新用户注册', 'Create Account')}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t('昵称（选填）', 'Display Name (Optional)')}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder={t('例如：张研究员', 'e.g. Alex Chen')}
                    maxLength={50}
                    className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-900/20 dark:focus:ring-slate-100/20"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-phone" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('手机号码', 'Phone Number')}
              </label>
              <div className="flex gap-2">
                <select
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="px-2.5 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none"
                >
                  {COUNTRY_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <div className="relative flex-1">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-phone"
                    type="tel"
                    autoComplete="tel-national"
                    aria-describedby="auth-phone-note"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={countryCode === '+86' ? '13800138000' : '4155550199'}
                    className="w-full pl-9 pr-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-900/20 dark:focus:ring-slate-100/20"
                  />
                </div>
              </div>
              <p id="auth-phone-note" className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {t('手机号仅用作账号，使用密码登录。系统不发送验证码，也不验证号码归属。', 'Your phone number is a username. Sign in with a password; we do not send codes or verify ownership.')}
              </p>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('登录密码', 'Password')}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === 'register'
                      ? t('至少 8 位字符', 'At least 8 characters')
                      : t('请输入登录密码', 'Enter your password')
                  }
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-slate-900/20 dark:focus:ring-slate-100/20"
                />
              </div>
            </div>

            {authError && (
              <p className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 rounded-md px-3 py-2">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-xs font-semibold rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 disabled:opacity-50 transition-opacity flex items-center justify-center gap-2"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {mode === 'login' ? t('手机号登录', 'Sign In with Phone') : t('立即注册并登录', 'Register & Sign In')}
            </button>
          </form>

          <div className="relative flex items-center">
            <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
            <span className="px-3 text-[11px] text-slate-400 dark:text-slate-500">
              {t('或使用第三方账号', 'or continue with')}
            </span>
            <div className="flex-1 border-t border-slate-200 dark:border-slate-800" />
          </div>

          <button
            type="button"
            disabled={googleSubmitting || submitting}
            onClick={() => void handleGoogleSignIn()}
            className="w-full py-2.5 px-4 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
          >
            {googleSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{t('使用 Google 账号一键登录', 'Continue with Google')}</span>
          </button>
        </div>
      </div>
    </WorkspaceDialog>
  );
}
