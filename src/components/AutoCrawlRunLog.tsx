import React, { useEffect, useState } from 'react';
import { ChevronDown, Clock, RefreshCw } from 'lucide-react';
import type { AutoCrawlLeaderLog, AutoCrawlTarget } from '../db/schema.ts';
import { apiGet } from '../lib/api.ts';
import { publicationDate } from '../lib/publicationWindow.ts';

export interface AutoCrawlRunRecord {
  id: string;
  trigger: string;
  mode: string;
  status: string;
  targets: AutoCrawlTarget[] | null;
  retryOfRunId: string | null;
  retryOfDate?: string | null;
  leadersScanned: number;
  leadersFailed: number;
  lookbackDays: number;
  itemsDiscovered: number;
  itemsPublished: number;
  itemsPublishedOnX?: number | null;
  itemsQueued: number;
  itemsDeduplicated: number;
  itemsRejected: number;
  errorMessage: string | null;
  details: AutoCrawlLeaderLog[];
  startedAt: string;
  finishedAt: string | null;
}

interface RunPage {
  date: string;
  page: number;
  hasNext: boolean;
  runs: AutoCrawlRunRecord[];
}

export const HOLD_REASON_LABELS: Record<string, string> = {
  source_unreadable: '原文打不开（登录墙 / 反爬 / 死链）',
  quote_not_found: '页面里找不到这段原话',
  speaker_unverified: '找到文字，但无法核实为该人物的直接发言',
  date_mismatch: '原文日期不在采集窗口内',
  date_unverified: '无法核实原文发布日期',
};

const beijingClock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

function timeLabel(value: string | null) {
  return value ? beijingClock.format(new Date(value)) : '—';
}

function durationLabel(start: string, end: string) {
  const seconds = Math.max(0, Math.floor((Date.parse(end) - Date.parse(start)) / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;
  return [hours ? `${hours} 小时` : '', minutes ? `${minutes} 分` : '', `${seconds % 60} 秒`].filter(Boolean).join(' ');
}

function presentation(run: AutoCrawlRunRecord) {
  if (run.status === 'running') return ['执行中', 'text-blue-700 dark:text-blue-400'];
  if (run.status === 'failed') return ['采集失败', 'text-rose-700 dark:text-rose-400'];
  if (run.status === 'interrupted') return ['已中断', 'text-rose-700 dark:text-rose-400'];
  if (run.status === 'completed') {
    if (run.leadersFailed > 0 || run.errorMessage) return ['部分失败', 'text-amber-700 dark:text-amber-400'];
    return [run.itemsPublished > 0 ? '已完成' : '已完成 · 无新增发布', 'text-emerald-700 dark:text-emerald-400'];
  }
  return ['状态未知', 'text-slate-500'];
}

function personStatus(detail: AutoCrawlLeaderLog | undefined, running: boolean) {
  if (!detail) return running ? '等待执行' : '未执行';
  if (detail.status === 'running') return running ? '执行中' : '未完成';
  if (detail.status === 'failed' || detail.error) return '失败';
  if (detail.status !== 'completed') return '历史记录';
  return detail.discovered === 0 ? '完成 · 未发现候选' : '完成';
}

function RunDetails({ run, onSelectDate }: { run: AutoCrawlRunRecord; onSelectDate: (date: string) => void }) {
  const [status, color] = presentation(run);
  const detailsById = new Map(run.details.map(detail => [detail.leaderId, detail]));
  const people = run.targets ?? run.details;
  return (
    <details className="group">
      <summary className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/40 list-none [&::-webkit-details-marker]:hidden">
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
          <ChevronDown aria-hidden="true" className="w-3.5 h-3.5 text-slate-400 transition-transform group-open:rotate-180" />
          <time dateTime={run.startedAt} className="font-mono tabular-nums text-slate-700 dark:text-slate-300">{timeLabel(run.startedAt)}</time>
          <span className="text-slate-500 dark:text-slate-400">{run.trigger === 'scheduled' ? '每日定时' : '手动触发'}</span>
          {run.retryOfRunId && <span className="text-blue-700 dark:text-blue-400">补跑</span>}
          <span className={`font-semibold ${color}`}>{status}</span>
        </span>
        <span className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400">
          <span>完成人物 {run.leadersScanned}{run.targets ? ` / ${run.targets.length}` : ''}</span>
          {run.leadersFailed > 0 && <span className="text-rose-700 dark:text-rose-400">失败 {run.leadersFailed}</span>}
          <span>发现 {run.itemsDiscovered}</span>
          <span className="text-emerald-700 dark:text-emerald-400">发布 {run.itemsPublished}</span>
          {typeof run.itemsPublishedOnX === 'number' && <span>X 原帖来源 {run.itemsPublishedOnX}</span>}
          <span>待核验 {run.itemsQueued}</span>
          <span>去重 {run.itemsDeduplicated}</span>
          <span>过滤 {run.itemsRejected}</span>
        </span>
      </summary>
      <div className="px-4 sm:px-5 py-4 bg-slate-50/70 dark:bg-slate-900/30 space-y-3 text-xs text-slate-600 dark:text-slate-400">
        <dl className="flex flex-wrap gap-x-5 gap-y-2 tabular-nums">
          <div><dt className="inline">开始：</dt><dd className="inline">{timeLabel(run.startedAt)}</dd></div>
          <div><dt className="inline">{run.status === 'interrupted' ? '发现中断：' : '结束：'}</dt><dd className="inline">{timeLabel(run.finishedAt)}</dd></div>
          {run.finishedAt && run.status !== 'interrupted' && (
            <div><dt className="inline">耗时：</dt><dd className="inline">{durationLabel(run.startedAt, run.finishedAt)}</dd></div>
          )}
          <div><dt className="inline">模式：</dt><dd className="inline">{run.mode === 'auto_publish' ? '抓取即更新' : '先审后发'}</dd></div>
          {run.lookbackDays > 0 && <div><dt className="inline">回溯：</dt><dd className="inline">{run.lookbackDays} 天</dd></div>}
        </dl>
        <p className="break-all">任务编号：<code>{run.id}</code></p>
        {run.itemsPublishedOnX === null && <p>发布明细不完整，无法确认本轮有多少条来自 X 原帖。</p>}
        {run.retryOfRunId && (
          <p className="flex flex-wrap items-center gap-2 break-all">
            <span>原轮次：<code>{run.retryOfRunId}</code></span>
            {run.retryOfDate && run.retryOfDate !== publicationDate(new Date(run.startedAt)) && (
              <button type="button" className="text-blue-700 dark:text-blue-400 underline" onClick={() => onSelectDate(run.retryOfDate!)}>
                查看原轮次日期 {run.retryOfDate}
              </button>
            )}
          </p>
        )}
        {run.errorMessage && <p className="text-rose-700 dark:text-rose-400">原因：{run.errorMessage}</p>}
        {run.trigger === 'scheduled' && run.retryOfRunId && run.finishedAt && (run.status !== 'completed' || run.leadersFailed > 0 || run.errorMessage) && (
          <p className="text-amber-700 dark:text-amber-400">定时补跑已用完，下一次定时任务将继续轮巡。</p>
        )}
        {people.length > 0 ? (
          <ul aria-label="人物与信源明细" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {people.map(person => {
              const detail = detailsById.get(person.leaderId);
              return (
                <li key={person.leaderId} className="min-w-0 p-2.5 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11141B] space-y-1.5">
                  <p className="flex flex-wrap justify-between gap-1">
                    <strong className="text-slate-900 dark:text-slate-100">{person.leaderNameCn || person.leaderName}</strong>
                    <span>{personStatus(detail, run.status === 'running')}</span>
                  </p>
                  {detail?.error && <p className="text-rose-700 dark:text-rose-400">{detail.error}</p>}
                  {detail && (
                    <>
                      <p className="text-[11px]">发现 {detail.discovered} · 发布 {detail.published} · 待核验 {detail.queued} · 去重 {detail.deduplicated} · 过滤 {detail.rejected}</p>
                      {detail.finishedAt && (
                        <p className="text-[11px]">{detail.status === 'completed' ? '本轮成功完成：' : '本轮结束：'}<time dateTime={detail.finishedAt}>{timeLabel(detail.finishedAt)}</time></p>
                      )}
                      <div className="border-t border-slate-100 dark:border-slate-800 pt-1.5">
                        {detail.sourceChecks?.length ? (
                          <ul aria-label="原文核验结果" className="space-y-1 text-[11px]">
                            {detail.sourceChecks.map((check, i) => (
                              <li key={`${check.host}-${i}`} className="flex flex-wrap gap-x-2 gap-y-0.5">
                                <span className="font-mono break-all">{check.host}</span>
                                {check.xPost && <span>X 原帖链接</span>}
                                <span>{check.outcome === 'verified' ? '原文核验通过' : HOLD_REASON_LABELS[check.outcome]}</span>
                                {check.checkedAt && <time className="tabular-nums" dateTime={check.checkedAt}>{timeLabel(check.checkedAt)}</time>}
                              </li>
                            ))}
                          </ul>
                        ) : <p className="text-[11px]">{detail.sourceChecks
                          ? '本轮未记录到原文核验，不代表该平台没有新发布。'
                          : '历史日志未记录信源'}</p>}
                      </div>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        ) : <p>{run.targets ? '本轮没有目标人物。' : '历史日志未保留人物明细。'}</p>}
      </div>
    </details>
  );
}

export function AutoCrawlRunLog({ activeRunDate, refreshVersion }: { activeRunDate: string | null; refreshVersion: number }) {
  const [today, setToday] = useState(() => publicationDate(new Date()));
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; response?: RunPage; error?: string } | null>(null);
  const date = selectedDate ?? today;
  const key = `${date}/${page}`;
  const current = loaded?.key === key ? loaded : null;

  useEffect(() => {
    const timer = window.setInterval(() => {
      const actual = publicationDate(new Date());
      if (actual !== today) {
        setToday(actual);
        if (!selectedDate) setPage(1);
      }
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [selectedDate, today]);

  useEffect(() => {
    let currentRequest = true;
    let loading = false;
    const load = async () => {
      if (loading) return;
      loading = true;
      try {
        const response = await apiGet<RunPage>(`/api/admin/auto-crawl/logs?date=${encodeURIComponent(date)}&page=${page}`, { fresh: true });
        if (currentRequest) setLoaded({ key, response });
      } catch (error) {
        const message = error instanceof Error ? error.message : '加载每日抓取同步日志失败。';
        if (currentRequest) setLoaded(prev => ({ key, response: prev?.key === key ? prev.response : undefined, error: message }));
      } finally {
        loading = false;
      }
    };
    void load();
    const timer = page === 1 && (date === today || date === activeRunDate)
      ? window.setInterval(() => { if (!document.hidden) void load(); }, date === activeRunDate ? 2500 : 15_000)
      : null;
    return () => {
      currentRequest = false;
      if (timer !== null) window.clearInterval(timer);
    };
  }, [activeRunDate, date, key, page, refresh, refreshVersion, today]);

  const pickDate = (value: string) => {
    setSelectedDate(!value || value === today ? null : value);
    setPage(1);
  };
  const controls = 'h-9 px-3 rounded-md border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50';
  return (
    <section aria-labelledby="daily-crawl-log-heading" className="rounded-lg bg-white dark:bg-[#11141B] border border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="px-4 sm:px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-xl">
          <h2 id="daily-crawl-log-heading" className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Clock aria-hidden="true" className="w-4 h-4 text-slate-500" />每日抓取同步日志
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            按实际开始时间（北京时间）归档定时、手动与补跑记录。展开可查看人物和已尝试核验的信源；不代表逐平台巡检完成。
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="grid gap-1 text-xs text-slate-600 dark:text-slate-400">
            日志日期（北京时间）
            <input type="date" value={date} max={today} onChange={e => pickDate(e.target.value)} className={`${controls} bg-white dark:bg-[#11141B] font-mono`} />
          </label>
          {selectedDate && <button type="button" className={controls} onClick={() => pickDate(today)}>回到今天</button>}
          <button type="button" onClick={() => setRefresh(n => n + 1)} className={`${controls} inline-flex items-center gap-1.5`}>
            <RefreshCw aria-hidden="true" className="w-3.5 h-3.5" />刷新日志
          </button>
        </div>
      </div>
      {!current && <p role="status" className="px-5 py-7 text-center text-xs text-slate-500">正在加载抓取日志…</p>}
      {current?.error && <p role="alert" className="px-5 py-3 text-xs text-rose-700 dark:text-rose-400">{current.error}{current.response ? ' 当前显示上次成功加载的记录。' : ' 请点击「刷新日志」重试。'}</p>}
      {current?.response && (current.response.runs.length ? (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {current.response.runs.map(run => <RunDetails key={run.id} run={run} onSelectDate={pickDate} />)}
        </div>
      ) : <p className="px-5 py-8 text-center text-xs text-slate-500 dark:text-slate-400">{page === 1 ? '该日没有抓取记录。' : '当前页没有更多记录。'}</p>)}
      {(page > 1 || current?.response?.hasNext) && (
        <nav aria-label="日志分页" className="px-4 sm:px-5 py-3 flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500">
          <button type="button" disabled={page === 1} className={controls} onClick={() => setPage(n => Math.max(1, n - 1))}>上一页</button>
          <span>第 {page} 页</span>
          <button type="button" disabled={!current?.response?.hasNext} className={controls} onClick={() => setPage(n => n + 1)}>下一页</button>
        </nav>
      )}
    </section>
  );
}
