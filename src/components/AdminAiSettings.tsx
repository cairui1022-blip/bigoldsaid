import { useEffect, useState, type FormEvent } from 'react';
import { useLanguage } from '../context/LanguageContext.tsx';
import { apiGet, apiPut } from '../lib/api.ts';

const ENDPOINT = '/api/admin/ai-settings';
type AiSettings = { deepseekConfigured: boolean };

export function AdminAiSettings() {
  const { t } = useLanguage();
  const [configured, setConfigured] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    void apiGet<AiSettings>(ENDPOINT, { fresh: true })
      .then((result) => { if (active) setConfigured(result.deepseekConfigured); })
      .catch((err: Error) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function save(value: string | null) {
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const result = await apiPut<AiSettings>(ENDPOINT, { deepseekApiKey: value });
      setConfigured(result.deepseekConfigured);
      setApiKey('');
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('保存失败。', 'Unable to save.'));
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (apiKey.trim()) void save(apiKey.trim());
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-xl space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#11151E]">
      <div>
        <h2 className="text-base font-semibold">{t('AI 设置', 'AI Settings')}</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {t('用于 AI 投研、生成摘要和联网采集。保存前会验证密钥。', 'Used for AI research, summaries, and web collection. The key is verified before saving.')}
        </p>
      </div>
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label htmlFor="admin-deepseek-key" className="text-sm font-medium">DeepSeek API Key</label>
          <span className="text-xs text-slate-500 dark:text-slate-400" role="status">
            {loading ? t('读取中…', 'Loading…') : configured ? t('已配置', 'Configured') : t('未配置', 'Not configured')}
          </span>
        </div>
        <input
          id="admin-deepseek-key"
          type="password"
          autoComplete="new-password"
          spellCheck={false}
          value={apiKey}
          onChange={(event) => { setApiKey(event.target.value); setSaved(false); }}
          maxLength={512}
          disabled={loading || saving}
          placeholder={configured ? t('输入新密钥以替换', 'Enter a new key to replace') : t('输入 DeepSeek API Key', 'Enter your DeepSeek API Key')}
          className="w-full rounded-md border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
        />
      </div>
      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {saved && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">
        {configured ? t('密钥已验证并保存。', 'Key verified and saved.') : t('密钥已移除。', 'Key removed.')}
      </p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={loading || saving || !apiKey.trim()}
          className="rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
          {saving ? t('处理中…', 'Saving…') : t('验证并保存', 'Verify and save')}
        </button>
        {configured && (
          <button type="button" onClick={() => void save(null)} disabled={saving}
            className="rounded-md px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800">
            {t('移除密钥', 'Remove key')}
          </button>
        )}
      </div>
    </form>
  );
}
