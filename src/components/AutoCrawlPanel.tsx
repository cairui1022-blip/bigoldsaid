import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCheck,
  Clock,
  ExternalLink,
  Globe,
  Loader2,
  Play,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { apiGet, apiPost, apiPut } from '../lib/api.ts';
import {
  HORIZON_LABELS,
  PLATFORM_LABELS,
  VIEWPOINT_TYPE_LABELS,
} from '../lib/format.ts';
import { matchesLeaderQuery } from '../lib/leaderSearch.ts';
import { publicationDate, validPublicationDay } from '../lib/publicationWindow.ts';
import type { AutoCrawlBatchApprovalResult } from '../lib/autoCrawler.ts';
import type { ScheduleToday } from '../lib/autoCrawlPolicy.ts';
import { publicCrawlCitationUrl } from '../lib/sourceEvidence.ts';
import type {
  LeaderRecord,
  PlatformType,
  TimeHorizon,
  ViewpointRecord,
  ViewpointType,
} from '../types/research.ts';
import { AutoCrawlRunLog, HOLD_REASON_LABELS, type AutoCrawlRunRecord } from './AutoCrawlRunLog.tsx';
import { LeaderAvatar } from './LeaderAvatar.tsx';
import { TopicWatchRunLog } from './TopicWatchRunLog.tsx';
import { CoreSourceSyncRunLog } from './CoreSourceSyncRunLog.tsx';

type PublishMode = 'auto_publish' | 'review_queue';

interface AutoCrawlConfig {
  enabled: boolean;
  publishMode: PublishMode;
  scheduleHourUtc8: number;
  leadersPerRun: number;
  lookbackDays: number;
  roundRobinOffset: number;
  lastScheduledDate: string | null;
  focusLeaderIds: string[];
  defaultsVersion?: number;
}

interface AutoCrawlCandidateRecord {
  id: string;
  runId: string;
  leaderId: string;
  leaderName: string;
  leaderNameCn: string | null;
  leaderCompany: string;
  leaderAvatarUrl: string | null;
  leaderAvatarInitials: string;
  leaderAvatarTone: string;
  status: string;
  platform: string;
  sourceTitle: string;
  sourceUrl: string;
  urlVerified: boolean;
  contentVerified?: boolean;
  holdReason?: string | null;
  sourceDateVerified: boolean;
  publishedAt: string;
  summary: string;
  evidenceQuote: string;
  evidenceTranslation: string | null;
  domainTag: string;
  viewpointType: string;
  timeHorizon: string;
  targetYear: number | null;
  reasoningPremise: string | null;
  publishedViewpointId: string | null;
  createdAt: string;
}

interface AutoCrawlDashboardState {
  config: AutoCrawlConfig;
  isRunning: boolean;
  activeRunId: string | null;
  hasApiKey: boolean;
  nextScheduledRunLabel: string;
  scheduleToday?: ScheduleToday;
  runs: AutoCrawlRunRecord[];
  hasMorePending: boolean;
  pendingCandidates: AutoCrawlCandidateRecord[];
}

interface AutoCrawlPanelProps {
  leaders: LeaderRecord[];
  onDataChanged: () => void;
  onSelectEvidence: (view: ViewpointRecord) => void;
}

function holdReasonLabel(reason: string | null | undefined): string {
  if (!reason) return '等待人工确认';
  return HOLD_REASON_LABELS[reason] ?? reason;
}

const scheduleTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

function TodayScheduleStatus({ schedule }: { schedule: ScheduleToday }) {
  const threshold = scheduleTime.format(new Date(schedule.alertAt));
  const titles: Record<ScheduleToday['status'], string> = {
    disabled: '定时采集已暂停',
    not_due: `等待 ${scheduleTime.format(new Date(schedule.dueAt))} 触发`,
    waiting: '已到计划时间，等待启动',
    overdue: `截至 ${threshold} 仍未启动`,
    running: schedule.retry === 'in_progress' ? '定时补跑中' : '定时任务运行中',
    completed: '本轮完成',
    completed_zero: '本轮完成 · 无新增发布',
    partial: '定时采集部分失败',
    failed: '定时采集失败或中断',
  };
  const warning = ['overdue', 'partial', 'failed'].includes(schedule.status);
  const blockerHint = schedule.blocker === 'search_unavailable'
    ? '请在「AI 设置」检查联网检索配置。'
    : schedule.blocker === 'another_run' ? '另一个采集轮次仍标为运行中，请检查该轮日志及采集服务。' : null;
  const hint = blockerHint ?? (schedule.status === 'overdue' ? '请检查服务及调度器是否运行；手动采集不计作这次定时任务。' : null);
  const retryHint = schedule.status !== 'disabled' && (schedule.retry === 'exhausted' ? '自动补跑次数已用完，请展开日志检查原因。'
    : schedule.retry === 'eligible' ? '请查看失败明细；调度将按冷却策略检查是否补跑。' : null);
  return (
    <section aria-labelledby="today-schedule-heading" className={`rounded-lg border p-4 ${warning || schedule.startedLate
      ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200'
      : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-[#11141B] dark:text-slate-200'}`}>
      <h2 id="today-schedule-heading" className="text-sm font-semibold">今日定时采集状态</h2>
      <div role={warning ? 'alert' : 'status'} className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs">
        <strong>{titles[schedule.status]}</strong>
        <span className="tabular-nums">{schedule.date} · 北京时间</span>
        {schedule.firstStartedAt && (
          <span className="tabular-nums">首次启动 {scheduleTime.format(new Date(schedule.firstStartedAt))}{schedule.startedLate ? '（启动已超时）' : ''}</span>
        )}
        {schedule.latestRunItemsPublished !== null && <span>最新定时轮次发布 {schedule.latestRunItemsPublished} 条</span>}
      </div>
      {(hint || retryHint) && <p className="mt-1.5 text-xs">{hint ?? retryHint}</p>}
    </section>
  );
}

export function AutoCrawlPanel({ leaders, onDataChanged, onSelectEvidence }: AutoCrawlPanelProps) {
  const [state, setState] = useState<AutoCrawlDashboardState | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [logRefreshVersion, setLogRefreshVersion] = useState(0);
  const [logType, setLogType] = useState<'people' | 'topics' | 'core'>('people');
  const [logToday, setLogToday] = useState(() => publicationDate(new Date()));
  const [logDay, setLogDay] = useState<string | null>(null);
  const logDate = logDay ?? logToday;
  const selectLogDate = (value: string) => {
    const day = validPublicationDay(value);
    if (day && day <= logToday) setLogDay(day === logToday ? null : day);
  };

  useEffect(() => {
    const updateDay = () => setLogToday(publicationDate(new Date()));
    const timer = window.setInterval(updateDay, 30_000);
    document.addEventListener('visibilitychange', updateDay);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', updateDay); };
  }, []);

  // Config draft fields
  const [enabled, setEnabled] = useState(true);
  const [publishMode, setPublishMode] = useState<PublishMode>('auto_publish');
  const [scheduleHourUtc8, setScheduleHourUtc8] = useState(8);
  const [leadersPerRun, setLeadersPerRun] = useState(6);
  const [lookbackDays, setLookbackDays] = useState(1);
  const [focusLeaderIds, setFocusLeaderIds] = useState<string[]>([]);
  const [focusSearch, setFocusSearch] = useState('');
  const [savingConfig, setSavingConfig] = useState(false);

  // Instant run controls
  const [runModeOverride, setRunModeOverride] = useState<'default' | PublishMode>('default');
  const [manualLeaderIds, setManualLeaderIds] = useState<string[]>([]);
  const [manualSearch, setManualSearch] = useState('');
  const [startingRun, setStartingRun] = useState(false);

  // Review queue action states
  const [busyCandidateId, setBusyCandidateId] = useState<string | null>(null);
  const [approvingSelected, setApprovingSelected] = useState(false);
  const [candidateSelection, setCandidateSelection] = useState<string[]>([]);
  const [approvalDates, setApprovalDates] = useState<Record<string, string>>({});
  const [batchReport, setBatchReport] = useState<{ result: AutoCrawlBatchApprovalResult; names: Map<string, string> } | null>(null);
  const today = publicationDate(new Date());
  const pending = state?.pendingCandidates;
  const selectedPendingIds = pending?.filter(candidate => candidateSelection.includes(candidate.id)).map(candidate => candidate.id) ?? [];

  const wasRunningRef = useRef(false);
  const initializedDraftRef = useRef(false);
  const statusRequestRef = useRef(0);
  const statusInFlightRef = useRef(false);

  const syncDraftFromConfig = useCallback((cfg: AutoCrawlConfig) => {
    setEnabled(cfg.enabled);
    setPublishMode(cfg.publishMode);
    setScheduleHourUtc8(cfg.scheduleHourUtc8);
    setLeadersPerRun(cfg.leadersPerRun);
    setLookbackDays(cfg.lookbackDays);
    setFocusLeaderIds(cfg.focusLeaderIds ?? []);
  }, []);

  const loadStatus = useCallback(
    async (silent = false, skipIfBusy = false) => {
      if (skipIfBusy && statusInFlightRef.current) return;
      const request = ++statusRequestRef.current;
      statusInFlightRef.current = true;
      if (!silent) setLoading(true);
      try {
        const res = await apiGet<AutoCrawlDashboardState>('/api/admin/auto-crawl/status', { fresh: true });
        if (request !== statusRequestRef.current) return;
        setState(res);
        setStatusError(null);
        if (!initializedDraftRef.current) {
          syncDraftFromConfig(res.config);
          initializedDraftRef.current = true;
        }
        // If a crawl run just transitioned from running -> finished, refresh main viewpoints
        if (wasRunningRef.current && !res.isRunning) {
          const latestRun = res.runs[0];
          if (latestRun && latestRun.itemsPublished > 0) {
            onDataChanged();
          }
          setNotice(
            latestRun
              ? `本轮抓取结束：成功检索 ${latestRun.leadersScanned} 位大佬${
                  (latestRun.leadersFailed ?? 0) > 0 ? `，${latestRun.leadersFailed} 位检索失败` : ''
                }，发现 ${latestRun.itemsDiscovered} 条，已更新 ${latestRun.itemsPublished} 条，待核验 ${latestRun.itemsQueued} 条，去重 ${latestRun.itemsDeduplicated} 条。`
              : '本轮自动抓取已结束。'
          );
        }
        wasRunningRef.current = res.isRunning;
      } catch (err) {
        if (request === statusRequestRef.current) setStatusError(err instanceof Error ? err.message : '加载自动采集状态失败');
      } finally {
        if (request === statusRequestRef.current) statusInFlightRef.current = false;
        if (!silent) setLoading(false);
      }
    },
    [onDataChanged, syncDraftFromConfig]
  );

  useEffect(() => {
    void loadStatus(false);
  }, [loadStatus]);

  // Also detect a scheduled run that starts while this page is already open.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden) void loadStatus(true, true);
    }, state?.isRunning ? 2500 : 15_000);
    return () => window.clearInterval(timer);
  }, [state?.isRunning, loadStatus]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await apiPut<AutoCrawlDashboardState>('/api/admin/auto-crawl/config', {
        enabled,
        publishMode,
        scheduleHourUtc8,
        leadersPerRun,
        lookbackDays,
        focusLeaderIds,
      });
      // A status poll sent before this mutation may still return the previous configuration.
      statusRequestRef.current += 1;
      statusInFlightRef.current = false;
      setState(updated);
      setStatusError(null);
      syncDraftFromConfig(updated.config);
      setNotice('每日定时采集策略已保存生效。');
    } catch (err) {
      setError(err instanceof Error ? err.message : '保存配置失败');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleTriggerInstantRun = async () => {
    setStartingRun(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiPost<{
        started: boolean;
        runId: string;
        mode: PublishMode;
        targetLeaderCount: number;
      }>('/api/admin/auto-crawl/run', {
        mode: runModeOverride === 'default' ? undefined : runModeOverride,
        leaderIds: manualLeaderIds.length > 0 ? manualLeaderIds : undefined,
        leadersCount: manualLeaderIds.length > 0 ? manualLeaderIds.length : leadersPerRun,
        lookbackDays,
      });
      wasRunningRef.current = true;
      setLogRefreshVersion(version => version + 1);
      setNotice(
        `已启动即时联网采集（目标 ${res.targetLeaderCount} 位大佬，模式：${
          res.mode === 'auto_publish' ? '抓取即更新' : '先审后发'
        }），正在实时检索并打开原文核对原话与日期…`
      );
      await loadStatus(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : '启动立即抓取失败');
    } finally {
      setStartingRun(false);
    }
  };

  const clearApprovalDates = (ids: string[]) => {
    setApprovalDates(previous => {
      const next = { ...previous };
      for (const id of ids) delete next[id];
      return next;
    });
  };

  const handleApproveCandidate = async (candidateId: string, confirmedSourceDate?: string) => {
    setBusyCandidateId(candidateId);
    setError(null);
    setNotice(null);
    try {
      const res = await apiPost<{ status: 'published' | 'duplicate'; viewpointId: string | null }>(
        `/api/admin/auto-crawl/candidates/${candidateId}/approve`,
        confirmedSourceDate ? { confirmedSourceDate } : {}
      );
      clearApprovalDates([candidateId]);
      if (res.status === 'published') {
        setNotice('已人工确认上线，正式写入核心观点库。');
        onDataChanged();
      } else {
        setNotice('该条观点与库内已有原声高度重复，已自动去重归档。');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '审核上线失败');
    } finally {
      await loadStatus(true);
      setBusyCandidateId(null);
    }
  };

  const handleRejectCandidate = async (candidateId: string) => {
    setBusyCandidateId(candidateId);
    setError(null);
    setNotice(null);
    try {
      await apiPost<{ rejected: boolean }>(
        `/api/admin/auto-crawl/candidates/${candidateId}/reject`,
        {}
      );
      clearApprovalDates([candidateId]);
      setNotice('已驳回并移出待核验队列。');
    } catch (err) {
      setError(err instanceof Error ? err.message : '驳回条目失败');
    } finally {
      await loadStatus(true);
      setBusyCandidateId(null);
    }
  };

  const handleApproveSelected = async () => {
    if (selectedPendingIds.length === 0) return;
    const names = new Map(pending?.filter(candidate => selectedPendingIds.includes(candidate.id))
      .map(candidate => [candidate.id, candidate.summary]));
    setApprovingSelected(true);
    setError(null);
    setNotice(null);
    setBatchReport(null);
    try {
      const result = await apiPost<AutoCrawlBatchApprovalResult>(
        '/api/admin/auto-crawl/candidates/approve-all',
        { ids: selectedPendingIds }
      );
      setCandidateSelection([]);
      clearApprovalDates(result.items.filter(item => item.status === 'published' || item.status === 'duplicate').map(item => item.id));
      setBatchReport({ result, names });
      if (result.approved > 0) onDataChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : '批量上线失败');
    } finally {
      // Refresh even if a network error hid the outcome of a committed request.
      await loadStatus(true);
      setApprovingSelected(false);
    }
  };

  const filteredFocusLeaders = useMemo(() => {
    const q = focusSearch.trim();
    if (!q) return leaders.slice(0, 12);
    return leaders.filter((l) => matchesLeaderQuery(l, q)).slice(0, 16);
  }, [leaders, focusSearch]);

  const filteredManualLeaders = useMemo(() => {
    const q = manualSearch.trim();
    if (!q) return leaders.slice(0, 10);
    return leaders.filter((l) => matchesLeaderQuery(l, q)).slice(0, 16);
  }, [leaders, manualSearch]);

  const leaderMap = useMemo(() => {
    const map = new Map<string, LeaderRecord>();
    for (const l of leaders) map.set(l.id, l);
    return map;
  }, [leaders]);

  const toggleIdInList = (
    id: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    max: number
  ) => {
    setter((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= max) return prev;
      return [...prev, id];
    });
  };

  const activeRun = useMemo(
    () => (state?.activeRunId ? state.runs.find((r) => r.id === state.activeRunId) ?? state.runs[0] : null),
    [state]
  );

  return (
    <div className="space-y-6">
      {state?.scheduleToday && !statusError && logDate === logToday && <TodayScheduleStatus schedule={state.scheduleToday} />}
      <section aria-labelledby="daily-crawl-log-title" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="daily-crawl-log-title" className="text-base font-semibold">每日抓取同步日志</h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">切换任务类型会保留所选日期。定向采集按计划日，其余按实际执行日期展示。</p>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <label className="grid gap-1 text-xs text-slate-600 dark:text-slate-400">
              {logType === 'core' ? '定向采集日期（北京时间）' : '日志日期（北京时间）'}
              <input type="date" value={logDate} max={logToday} onChange={event => selectLogDate(event.target.value)}
                className="h-9 rounded-md border border-slate-200 bg-white px-3 font-mono text-xs dark:border-slate-700 dark:bg-slate-900 dark:[color-scheme:dark]" />
            </label>
            {logDay && <button type="button" className="h-9 rounded-md border border-slate-200 px-3 text-xs dark:border-slate-700" onClick={() => setLogDay(null)}>回到今天</button>}
          </div>
        </div>
        <div role="group" aria-label="每日抓取同步日志类型" className="flex flex-wrap gap-2">
          {(['people', 'topics', 'core'] as const).map(type => <button key={type} type="button" onClick={() => setLogType(type)} aria-pressed={type === logType}
            className="rounded-md border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 aria-pressed:border-sky-500 aria-pressed:bg-sky-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 dark:aria-pressed:border-sky-500 dark:aria-pressed:bg-slate-800">
            {type === 'people' ? '人物任务' : type === 'topics' ? '话题任务' : '定向采集'}
          </button>)}
        </div>
        {logType === 'people'
          ? <AutoCrawlRunLog key={logDate} date={logDate} today={logToday} onSelectDate={selectLogDate} activeRunDate={activeRun ? publicationDate(new Date(activeRun.startedAt)) : null} refreshVersion={logRefreshVersion} />
          : logType === 'topics' ? <TopicWatchRunLog key={logDate} date={logDate} today={logToday} /> : <CoreSourceSyncRunLog key={logDate} date={logDate} today={logToday} leaders={leaders} onSelectEvidence={onSelectEvidence} />}
      </section>
      {statusError && (
        <div role="alert" className="p-3 rounded-lg border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 flex flex-wrap items-center gap-3">
          <span>{statusError}</span>
          <button type="button" className="font-semibold underline" onClick={() => void loadStatus()}>重试加载采集状态</button>
        </div>
      )}
      {!state && loading && (
        <p role="status" className="py-8 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin" /> 正在加载每日自动联网采集引擎状态…
        </p>
      )}
      {state && <>
      {/* Top KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            每日定时采集
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                state?.config.enabled ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {state?.config.enabled ? '已开启自动巡检' : '已暂停定时'}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
            {state?.nextScheduledRunLabel ?? '—'}
          </div>
        </div>

        <div className="p-4 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            当前默认入库模式
          </div>
          <div className="mt-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
            {state?.config.publishMode === 'review_queue' ? '先审后发（人工确认）' : '抓取即更新（原文核对通过）'}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            每轮轮询 {state?.config.leadersPerRun ?? 10} 位 · 回溯近 {state?.config.lookbackDays ?? 1} 天起（按轮询周期自动加长）
          </div>
        </div>

        <div className="p-4 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            待核验队列
          </div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {state.pendingCandidates.length}{state.hasMorePending ? '+' : ''}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-1">条</span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            原文没核对上的条目留在这里，不会自动上线
          </div>
        </div>

        <div className="p-4 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            轮询进度覆盖
          </div>
          <div className="mt-1.5 text-xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {leaders.length}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-1">位大佬</span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
            下轮游标 #{state.config.roundRobinOffset + 1}
          </div>
        </div>
      </div>

      {/* Alerts */}
      {state && !state.hasApiKey && state.scheduleToday?.blocker !== 'search_unavailable' && (
        <div className="p-3.5 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-300">
          联网检索服务暂不可用，请在「AI 设置」检查配置。
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="text-rose-500 hover:text-rose-700 dark:hover:text-rose-200"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {notice && (
        <div className="p-3.5 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-800 dark:text-emerald-300 flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-emerald-600 hover:text-emerald-800 dark:hover:text-emerald-200"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Live Progress Banner while Running */}
      {state?.isRunning && activeRun && (
        <div className="p-4 rounded-lg border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/25 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-900 dark:text-blue-200">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
              正在联网检索各大新闻、官方博客与社媒原声，并逐条打开原文核对原话与日期…
            </div>
            <span className="text-[11px] font-mono text-blue-700 dark:text-blue-300">
              模式：{activeRun.mode === 'auto_publish' ? '抓取即更新' : '先审后发'}
            </span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-xs font-mono">
            <div className="px-2.5 py-1.5 rounded bg-white/80 dark:bg-slate-900/70 border border-blue-100 dark:border-blue-900/40">
              <span className="text-[10px] text-slate-500 block">已扫描人物</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">{activeRun.leadersScanned}</span>
            </div>
            <div className="px-2.5 py-1.5 rounded bg-white/80 dark:bg-slate-900/70 border border-blue-100 dark:border-blue-900/40">
              <span className="text-[10px] text-slate-500 block">检索发现</span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">{activeRun.itemsDiscovered}</span>
            </div>
            <div className="px-2.5 py-1.5 rounded bg-white/80 dark:bg-slate-900/70 border border-blue-100 dark:border-blue-900/40">
              <span className="text-[10px] text-slate-500 block">核对通过直发</span>
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">{activeRun.itemsPublished}</span>
            </div>
            <div className="px-2.5 py-1.5 rounded bg-white/80 dark:bg-slate-900/70 border border-blue-100 dark:border-blue-900/40">
              <span className="text-[10px] text-slate-500 block">进入待核验</span>
              <span className="font-semibold text-blue-700 dark:text-blue-400">{activeRun.itemsQueued}</span>
            </div>
            <div className="px-2.5 py-1.5 rounded bg-white/80 dark:bg-slate-900/70 border border-blue-100 dark:border-blue-900/40">
              <span className="text-[10px] text-slate-500 block">重复过滤</span>
              <span className="font-semibold text-slate-600 dark:text-slate-300">{activeRun.itemsDeduplicated}</span>
            </div>
            <div className="px-2.5 py-1.5 rounded bg-white/80 dark:bg-slate-900/70 border border-blue-100 dark:border-blue-900/40">
              <span className="text-[10px] text-slate-500 block">已过滤</span>
              <span className="font-semibold text-amber-700 dark:text-amber-400">{activeRun.itemsRejected}</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Split Grid: Schedule Configuration + Instant Crawl */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Daily Schedule & Policy Configuration */}
        <form
          onSubmit={handleSaveConfig}
          className="lg:col-span-7 p-5 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-5"
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800/80 pb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500" />
                每日定时联网采集配置
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                按北京时间定时轮询人物，联网检索公开新闻、社媒、访谈与论文，并核对原话及发布日期。默认核对通过即更新首页。
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              onClick={() => setEnabled((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                enabled ? 'bg-slate-900 dark:bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
              title={enabled ? '点击关闭每日定时采集' : '点击开启每日定时采集'}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                  enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Publish Mode Switch */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300 block">
              默认入库发布模式
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPublishMode('auto_publish')}
                className={`text-left p-3.5 rounded-lg border transition-colors ${
                  publishMode === 'auto_publish'
                    ? 'border-slate-900 dark:border-blue-500 bg-slate-50 dark:bg-blue-950/20'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-slate-900/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    抓取即更新（默认）
                  </span>
                  {publishMode === 'auto_publish' && (
                    <Check className="w-3.5 h-3.5 text-slate-900 dark:text-blue-400" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  抓到就写入主库、首页即时生效，无需人工点通过。仍会打开原文核对原话与日期，核对不上的转入下方待核验队列。
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPublishMode('review_queue')}
                className={`text-left p-3.5 rounded-lg border transition-colors ${
                  publishMode === 'review_queue'
                    ? 'border-slate-900 dark:border-blue-500 bg-slate-50 dark:bg-blue-950/20'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50/70 dark:hover:bg-slate-900/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    先审后发（临时回退用）
                  </span>
                  {publishMode === 'review_queue' && (
                    <Check className="w-3.5 h-3.5 text-slate-900 dark:text-blue-400" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  全部抓取结果都先留在队列里，管理员逐条确认后才上线。适合需要人工把关的一段时间。
                </p>
              </button>
            </div>
          </div>

          {/* Numeric Parameters */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                每日触发时间（北京时间）
              </span>
              <select
                value={scheduleHourUtc8}
                onChange={(e) => setScheduleHourUtc8(Number(e.target.value))}
                className="w-full h-9 px-2.5 text-xs font-mono rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              >
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>
                    每日 {String(h).padStart(2, '0')}:00 (UTC+8)
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                每轮轮询人物数
              </span>
              <select
                value={leadersPerRun}
                onChange={(e) => setLeadersPerRun(Number(e.target.value))}
                className="w-full h-9 px-2.5 text-xs font-mono rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              >
                {[3, 5, 6, 8, 10, 15, 20].map((n) => (
                  <option key={n} value={n}>
                    每轮 {n} 位大佬
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                检索回溯窗口（仅采窗口内发布）
              </span>
              <select
                value={lookbackDays}
                onChange={(e) => setLookbackDays(Number(e.target.value))}
                className="w-full h-9 px-2.5 text-xs font-mono rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
              >
                {[1, 3, 7, 14, 30].map((d) => (
                  <option key={d} value={d}>
                    {d === 1 ? '最近 1 天（每日更新推荐）' : `最近 ${d} 天`}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Optional Focus Leaders Scope */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                定时巡检人物范围（留空则自动轮询全部 {leaders.length} 位大佬）
              </span>
              {focusLeaderIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setFocusLeaderIds([])}
                  className="text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 underline"
                >
                  清空已选 ({focusLeaderIds.length})
                </button>
              )}
            </div>

            {focusLeaderIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {focusLeaderIds.map((id) => {
                  const l = leaderMap.get(id);
                  if (!l) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleIdInList(id, setFocusLeaderIds, 80)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    >
                      <span>{l.nameCn || l.name}</span>
                      <X className="w-3 h-3 text-slate-400" />
                    </button>
                  );
                })}
              </div>
            )}

            <input
              type="text"
              value={focusSearch}
              onChange={(e) => setFocusSearch(e.target.value)}
              placeholder="搜索并勾选重点巡检人物（如 黄仁勋 / Sam Altman / 梁文锋 / 雷军）…"
              className="w-full h-8 px-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pt-0.5">
              {filteredFocusLeaders.map((l) => {
                const selected = focusLeaderIds.includes(l.id);
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => toggleIdInList(l.id, setFocusLeaderIds, 80)}
                    className={`px-2 py-1 text-[11px] rounded border transition-colors ${
                      selected
                        ? 'border-slate-900 dark:border-blue-500 bg-slate-900 dark:bg-blue-600 text-white'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    {l.nameCn ? `${l.nameCn} · ${l.name}` : l.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800/80">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {enabled
                ? `已启用：每天 ${String(scheduleHourUtc8).padStart(2, '0')}:00 (UTC+8) 自动运行`
                : '当前已关闭每日定时触发，仅支持下方手动触发'}
            </span>
            <button
              type="submit"
              disabled={savingConfig}
              className="inline-flex items-center gap-1.5 px-4 h-9 text-xs font-medium rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white disabled:opacity-50 transition-colors"
            >
              {savingConfig ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              保存定时配置
            </button>
          </div>
        </form>

        {/* Right: One-Click Immediate Crawl Console */}
        <div className="lg:col-span-5 p-5 rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                一键立即联网抓取
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                立即调用联网检索扫描最新公开言论，无需等待定时节点。
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadStatus(false)}
              className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="刷新状态"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <label className="space-y-1.5 block">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              本次抓取入库策略
            </span>
            <select
              value={runModeOverride}
              onChange={(e) => setRunModeOverride(e.target.value as 'default' | PublishMode)}
              className="w-full h-9 px-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            >
              <option value="default">
                跟随默认设置（{publishMode === 'auto_publish' ? '抓取即更新' : '先审后发'}）
              </option>
              <option value="review_queue">仅本次：先审后发（全部进待核验队列）</option>
              <option value="auto_publish">仅本次：抓取即更新（原文核对通过直接上线）</option>
            </select>
          </label>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                指定本次抓取人物（可选，留空按轮询队列抓取 {leadersPerRun} 位）
              </span>
              {manualLeaderIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setManualLeaderIds([])}
                  className="text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-slate-200 underline"
                >
                  清空 ({manualLeaderIds.length})
                </button>
              )}
            </div>

            {manualLeaderIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {manualLeaderIds.map((id) => {
                  const l = leaderMap.get(id);
                  if (!l) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleIdInList(id, setManualLeaderIds, 20)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded border border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200"
                    >
                      <span>{l.nameCn || l.name}</span>
                      <X className="w-3 h-3" />
                    </button>
                  );
                })}
              </div>
            )}

            <input
              type="text"
              value={manualSearch}
              onChange={(e) => setManualSearch(e.target.value)}
              placeholder="快速点选单/多位人物定向抓取（最多 20 位）…"
              className="w-full h-8 px-2.5 text-xs rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pt-0.5">
              {filteredManualLeaders.map((l) => {
                const selected = manualLeaderIds.includes(l.id);
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => toggleIdInList(l.id, setManualLeaderIds, 20)}
                    className={`px-2 py-1 text-[11px] rounded border transition-colors ${
                      selected
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    {l.nameCn || l.name}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={startingRun || Boolean(state?.isRunning) || !state?.hasApiKey}
            onClick={() => void handleTriggerInstantRun()}
            className="w-full h-10 inline-flex items-center justify-center gap-2 text-xs font-semibold rounded-md bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 transition-colors"
          >
            {startingRun || state?.isRunning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {state?.isRunning ? '后台抓取执行中…' : '正在启动抓取任务…'}
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                一键立即抓取
                {manualLeaderIds.length > 0
                  ? `（已选 ${manualLeaderIds.length} 位）`
                  : `（按轮询队列 ${leadersPerRun} 位）`}
              </>
            )}
          </button>

          <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-1 pt-1">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              逐条打开原文核对原话与日期，核对通过才自动上线
            </div>
            <div className="flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              自动解析真实落地链接，拦截死链与窗口外过期内容
            </div>
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              结合原话指纹 + 链接规范化 + 摘要相似度三重去重
            </div>
          </div>
        </div>
      </div>

      {/* Pending Verification Queue */}
      <div className="rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              待核验队列（人工确认）
              <span className="ml-2 text-xs font-mono font-normal text-slate-500 dark:text-slate-400">
                （显示 {state.pendingCandidates.length} 条{state.hasMorePending ? '，还有更多' : ''}）
              </span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              核对通过的新动态默认直接上线。这里只留未通过原文或日期核验的条目，以及「先审后发」模式的结果；请确认来源后再上线。
              批量上线会跳过日期待核的条目，请打开原文逐条补填。
              {state.hasMorePending && ' 当前只显示最近 100 条，其余记录会在处理后依次显示。'}
            </p>
          </div>

          {state.pendingCandidates.length > 0 && (
            <button
              type="button"
              disabled={approvingSelected || busyCandidateId !== null || selectedPendingIds.length === 0}
              onClick={() => void handleApproveSelected()}
              className="inline-flex items-center gap-1.5 px-3.5 h-8 text-xs font-medium rounded-md bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 transition-colors"
              title="仅上线明确勾选并经人工确认的条目"
            >
              {approvingSelected ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCheck className="w-3.5 h-3.5" />
              )}
              确认所选上线 ({selectedPendingIds.length})
            </button>
          )}
        </div>

        {batchReport && (
          <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100">
            <div className="flex items-start justify-between gap-3">
              <div role="status">
                <p className="font-semibold">批量处理结果</p>
                <p className="mt-1">上线 {batchReport.result.approved} 条，重复 {batchReport.result.duplicates} 条，跳过 {batchReport.result.skipped} 条，失败 {batchReport.result.failed} 条。</p>
              </div>
              <button type="button" aria-label="关闭批量处理结果" onClick={() => setBatchReport(null)}
                className="rounded p-1 text-slate-500 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800">
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="mt-2 max-h-56 space-y-1 overflow-y-auto break-words text-slate-700 dark:text-slate-300">
              {batchReport.result.items.map(item => (
                <li key={item.id}>
                  {batchReport.names.get(item.id) ?? '待核验条目'}：{'message' in item
                    ? `${item.status === 'skipped' ? '已跳过' : '失败'}。${item.message}`
                    : item.status === 'published' ? '已上线' : '重复，已归档'}
                </li>
              ))}
            </ul>
          </div>
        )}

        {state.pendingCandidates.length === 0 ? (
          <div className="px-5 py-10 text-center text-xs text-slate-500 dark:text-slate-400">
            当前没有待核验条目：原文核对通过的新动态已直接更新到首页，只有核对不上的才会留在这里等人工确认。
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {state.pendingCandidates.map((cand) => {
              const safeUrl = publicCrawlCitationUrl(cand.sourceUrl)?.href ?? null;
              const approvalDate = approvalDates[cand.id] ?? '';
              const enteredDateValid = validPublicationDay(approvalDate) !== null && approvalDate <= today;
              const dateCanBeApproved = cand.sourceDateVerified
                ? !!validPublicationDay(cand.publishedAt) && cand.publishedAt <= today : enteredDateValid;
              const fullyVerified = cand.contentVerified && cand.sourceDateVerified;
              const isBusy = busyCandidateId === cand.id;
              const actionsDisabled = busyCandidateId !== null || approvingSelected;
              const platformLabel =
                PLATFORM_LABELS[cand.platform as PlatformType] ?? cand.platform;
              const typeLabel =
                VIEWPOINT_TYPE_LABELS[cand.viewpointType as ViewpointType] ?? cand.viewpointType;
              const horizonLabel =
                HORIZON_LABELS[cand.timeHorizon as TimeHorizon] ?? cand.timeHorizon;

              return (
                <div key={cand.id} className="p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        aria-label={`选择待核验条目：${cand.summary}`}
                        checked={selectedPendingIds.includes(cand.id)}
                        disabled={actionsDisabled}
                        onChange={() => toggleIdInList(cand.id, setCandidateSelection, 100)}
                        className="h-4 w-4 shrink-0 accent-blue-600"
                      />
                      <LeaderAvatar
                        name={cand.leaderName}
                        avatarUrl={cand.leaderAvatarUrl}
                        initials={cand.leaderAvatarInitials}
                        tone={cand.leaderAvatarTone}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                            {cand.leaderNameCn
                              ? `${cand.leaderNameCn} (${cand.leaderName})`
                              : cand.leaderName}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">
                            {cand.leaderCompany}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                          <span>{cand.sourceDateVerified ? cand.publishedAt : '日期待核'}</span>
                          <span>·</span>
                          <span>{platformLabel}</span>
                          <span>·</span>
                          <span>{cand.domainTag}</span>
                          <span>·</span>
                          <span>{typeLabel}</span>
                          <span>·</span>
                          <span>
                            {horizonLabel}
                            {cand.targetYear ? ` (${cand.targetYear})` : ''}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={actionsDisabled}
                        onClick={() => void handleRejectCandidate(cand.id)}
                        className="inline-flex items-center gap-1 px-2.5 h-8 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
                      >
                        <X className="w-3.5 h-3.5" />
                        驳回
                      </button>
                      <button
                        type="button"
                        disabled={actionsDisabled || !safeUrl || !dateCanBeApproved}
                        onClick={() => void handleApproveCandidate(cand.id, cand.sourceDateVerified ? undefined : approvalDate)}
                        className="inline-flex items-center gap-1 px-3 h-8 text-xs font-medium rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        {cand.sourceDateVerified ? '人工确认上线' : '确认原文日期并上线'}
                      </button>
                    </div>
                  </div>

                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                    {cand.summary}
                  </p>

                  <blockquote className="pl-3 border-l-2 border-slate-300 dark:border-slate-700 space-y-1">
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                      “{cand.evidenceQuote}”
                    </p>
                    {cand.evidenceTranslation && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        译文：{cand.evidenceTranslation}
                      </p>
                    )}
                  </blockquote>

                  {cand.reasoningPremise && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      <span className="font-medium text-slate-700 dark:text-slate-300">逻辑前提：</span>
                      {cand.reasoningPremise}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                    {safeUrl ? (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-400 hover:underline max-w-full truncate"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">{cand.sourceTitle || safeUrl}</span>
                      </a>
                    ) : (
                      <span className="text-slate-400">{cand.sourceTitle}</span>
                    )}

                    <span
                      className={`font-mono ${
                        fullyVerified
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                      title={
                        fullyVerified
                          ? '已通过采集时的自动核验；可打开原文复核引文、发言人与日期'
                          : '存在待核信息，请打开来源链接人工确认'
                      }
                    >
                      {fullyVerified ? '原文核对通过' : holdReasonLabel(cand.holdReason)}
                    </span>
                  </div>
                  {!cand.sourceDateVerified && safeUrl && (
                    <label className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-700 dark:text-slate-300">
                      <span className="font-medium">原文发布日期</span>
                      <input
                        type="date"
                        aria-label={`原文发布日期：${cand.summary}`}
                        value={approvalDate}
                        max={today}
                        disabled={actionsDisabled}
                        onChange={event => setApprovalDates({ ...approvalDates, [cand.id]: event.target.value })}
                        className="h-8 rounded-md border border-slate-200 bg-slate-50 px-2 tabular-nums dark:border-slate-700 dark:bg-slate-900"
                      />
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">先打开原文核对，再填文中标注的发布日期。</span>
                    </label>
                  )}
                  {!safeUrl && <p className="text-xs text-amber-800 dark:text-amber-300">缺少有效的公开原文链接，不能上线。</p>}
                </div>
              );
            })}
          </div>
        )}
      </div>

      </>}
    </div>
  );
}
