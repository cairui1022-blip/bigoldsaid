import { useEffect, useState } from 'react';
import { Clock, RefreshCw } from 'lucide-react';
import { apiGet } from '../lib/api.ts';
import { publicationDate } from '../lib/publicationWindow.ts';
import { topicCoverageLabel, topicFailureLabel, topicSourceLabel, topicSyncLabel, topicTime } from '../lib/topicWatchLabels.ts';
import { TOPIC_OPS_PAGE_SIZE } from '../lib/topicWatchPolicy.ts';
import type { TopicFailureReason, TopicOpsAttempt, TopicOpsPage, TopicOpsStats } from '../types/topicWatch.ts';

const controls = 'h-9 rounded-md border border-slate-200 px-3 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800';
const brief = 'text-xs text-slate-600 dark:text-slate-400';

function Attempt({ item }: { item: TopicOpsAttempt }) {
  return <details className="px-4 py-3 sm:px-5">
    <summary className="cursor-pointer">
      <span className="text-sm font-medium">{topicSyncLabel[item.status]}</span>{' '}
      <time className={brief} dateTime={item.startedAt}>{topicTime(item.startedAt)} 开始</time>
    </summary>
    <div className={`mt-2 space-y-2 pl-4 ${brief}`}>
      <p>结束：{item.finishedAt ? <time dateTime={item.finishedAt}>{topicTime(item.finishedAt)}</time> : '—'}</p>
      <ul aria-label="本次尝试计数" className="flex flex-wrap gap-x-4 gap-y-1">
        <li>发现候选 {item.discovered} 个</li><li>已记录入池 {item.inserted} 条</li>
        <li>重复 {item.duplicates} 条</li><li>受阻 {item.blocked} 个</li>
      </ul>
      {item.coverage.length ? <ul aria-label="信源覆盖" className="space-y-1.5">
        {item.coverage.map(source => <li key={source.kind}>
          <span>{topicSourceLabel[source.kind]}：{topicCoverageLabel[source.status]}</span>
          {Object.entries(source.reasons).map(([key, count]) => <p key={key} className="ml-2">{topicFailureLabel[key as TopicFailureReason] ?? '其他读取异常'}：{count}</p>)}
        </li>)}
      </ul> : <p>暂无已记录的信源检查。</p>}
    </div>
  </details>;
}

function OpsStatsPanel({ item, liveDay }: { item: TopicOpsStats; liveDay: boolean }) {
  const cards = [
    ['候选读取尝试', `${item.attempts} 次`], ['通过核验候选', `${item.verified} 个`],
    ['已排除', `${item.rejected} 个`], ['安排重试', `${item.retrying} 次`], ['受限停止', `${item.restricted} 个`],
    ...(liveDay ? [['当前待核验', `${item.backlog.pending + item.backlog.retrying + item.backlog.processing} 个`]] : []),
  ] as const;
  return <section aria-labelledby="topic-health-heading" className="border-b border-slate-200 px-4 py-4 sm:px-5 dark:border-slate-800">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h3 id="topic-health-heading" className="text-sm font-semibold">原文读取与信源健康</h3>
      <p className={brief}>按实际核验时间归档。通过核验的候选不等于新增入池观点。</p>
    </div>
    <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {cards.map(([label, value]) => <div key={label} className="rounded-md bg-slate-50 px-3 py-2 dark:bg-slate-900/60">
        <dt className={brief}>{label}</dt><dd className="mt-0.5 text-lg font-semibold tabular-nums">{value}</dd>
      </div>)}
    </dl>
    {!!item.reasons.length && <div className="mt-3 flex flex-wrap gap-2">
      {item.reasons.map(({ reason, count }) => <span key={reason} className="rounded-full border border-slate-200 px-2.5 py-1 text-xs dark:border-slate-700">
        {topicFailureLabel[reason] ?? '读取异常'} · {count}
      </span>)}
    </div>}
    {item.domains.length ? <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[620px] text-left text-xs">
        <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <tr><th className="py-2 pr-4 font-medium">信源域名</th><th className="py-2 pr-4 font-medium">尝试</th><th className="py-2 pr-4 font-medium">可读率</th><th className="py-2 pr-4 font-medium">通过核验</th><th className="py-2 pr-4 font-medium">受限</th>{liveDay && <th className="py-2 font-medium">当前信源状态</th>}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {item.domains.slice(0, 12).map(domain => <tr key={domain.domain}>
            <td className="py-2 pr-4 font-mono">{domain.domain}</td>
            <td className="py-2 pr-4 tabular-nums">{domain.attempts}</td>
            <td className="py-2 pr-4 tabular-nums">{Math.round(domain.readableRate * 100)}%</td>
            <td className="py-2 pr-4 tabular-nums">{domain.verified}</td>
            <td className="py-2 pr-4 tabular-nums">{domain.restricted}</td>
            {liveDay && <td className="py-2">{domain.breakerActive ? <span className="text-amber-700 dark:text-amber-400">暂停至 {domain.blockedUntil ? topicTime(domain.blockedUntil) : '稍后'}</span> : '正常'}</td>}
          </tr>)}
        </tbody>
      </table>
    </div> : <p className={`mt-4 ${brief}`}>该日还没有候选读取记录。</p>}
  </section>;
}

export function TopicWatchRunLog() {
  const [today, setToday] = useState(() => publicationDate(new Date()));
  const [picked, setPicked] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [settledKey, setSettledKey] = useState<string>();
  const [loaded, setLoaded] = useState<{ key: string; data?: TopicOpsPage; error?: string }>();
  const [health, setHealth] = useState<{ key: string; data?: TopicOpsStats; error?: boolean }>();
  const date = picked ?? today;
  const key = `${date}/${page}`;
  const requestKey = `${key}/${refresh}`;
  const healthKey = date;
  const current = loaded?.key === key ? loaded : undefined;
  const currentHealth = health?.key === healthKey ? health : undefined;
  const checking = settledKey !== requestKey;

  useEffect(() => {
    const updateDay = () => {
      const actual = publicationDate(new Date());
      if (today !== actual) { setToday(actual); if (!picked) setPage(1); }
    };
    const timer = window.setInterval(updateDay, 30_000);
    document.addEventListener('visibilitychange', updateDay);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', updateDay); };
  }, [picked, today]);

  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    const load = async () => {
      if (pending) return;
      pending = true;
      setSettledKey(undefined);
      const [logs, stats] = await Promise.allSettled([
        apiGet<TopicOpsPage>(`/api/admin/topic-watch/logs?date=${encodeURIComponent(date)}&page=${page}`, {
          noStore: true, signal: controller.signal,
        }),
        apiGet<TopicOpsStats>(`/api/admin/topic-watch/stats?date=${encodeURIComponent(date)}`, {
          noStore: true, signal: controller.signal,
        }),
      ]);
      if (!controller.signal.aborted) {
        if (logs.status === 'fulfilled') setLoaded({ key, data: logs.value });
        else setLoaded(old => ({ key, data: old?.key === key ? old.data : undefined, error: '加载话题日志失败。' }));
        if (stats.status === 'fulfilled') setHealth({ key: healthKey, data: stats.value });
        else setHealth(old => ({ key: healthKey, data: old?.key === healthKey ? old.data : undefined, error: true }));
        setSettledKey(requestKey);
      }
      pending = false;
    };
    void load();
    const timer = date === today && page === 1 ? window.setInterval(() => { if (!document.hidden) void load(); }, 15_000) : undefined;
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [date, healthKey, key, page, requestKey, today]);

  const selectDate = (value: string) => { setPicked(!value || value === today ? null : value); setPage(1); };
  const data = current?.data;
  const verificationAttempts = currentHealth?.error ? undefined : currentHealth?.data?.attempts;
  const emptyMessage = data?.total ? '当前页没有更多记录。'
    : data?.attempts ? '该日没有可展示的运行明细。'
    : checking ? '正在刷新话题日志与原文核验指标，暂显示上次成功加载的数据。'
    : current?.error ? '上次成功加载时没有检索或总结记录。'
    : verificationAttempts === undefined ? '该日没有检索或总结记录，原文核验情况尚未确认。'
    : verificationAttempts > 0 ? '该日未启动检索或总结，原文核验记录见上方。' : '该日未运行话题采集。';
  return <section aria-labelledby="daily-crawl-log-heading" className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#11141B]">
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-5 dark:border-slate-800">
      <div className="max-w-xl">
        <h2 id="daily-crawl-log-heading" className="flex items-center gap-2 text-sm font-semibold"><Clock aria-hidden="true" className="size-4 text-slate-500" />每日抓取同步日志</h2>
        <p className={`mt-1 leading-relaxed ${brief}`}>检索与总结按实际开始日期（北京时间）归档，原文核验按实际尝试日期统计。日志不展示用户或话题内容。</p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className={`grid gap-1 ${brief}`}>日志日期（北京时间）
          <input type="date" value={date} max={today} onChange={e => selectDate(e.target.value)} className={`${controls} bg-white font-mono dark:bg-[#11141B] dark:[color-scheme:dark]`} />
        </label>
        {picked && <button type="button" className={controls} onClick={() => selectDate(today)}>回到今天</button>}
        <button type="button" onClick={() => setRefresh(n => n + 1)} className={`${controls} inline-flex items-center gap-1.5`}><RefreshCw aria-hidden="true" className="size-3.5" />刷新日志</button>
      </div>
    </div>
    {currentHealth?.error && <p role="status" className="border-b border-slate-100 px-5 py-2 text-xs text-amber-700 dark:border-slate-800 dark:text-amber-400">原文核验指标暂不可用。{currentHealth.data ? '下方保留上次成功加载的指标。' : '可点击「刷新日志」重试。'}</p>}
    {currentHealth?.data && <OpsStatsPanel item={currentHealth.data} liveDay={date === today} />}
    {!current && <p role="status" className={`px-5 py-7 text-center ${brief}`}>正在读取话题日志…</p>}
    {current?.error && <div role="alert" className="px-5 py-3 text-xs text-rose-700 dark:text-rose-400"><p>{current.error} {data ? '当前显示上次成功加载的记录。' : '请点击「刷新日志」重试。'}</p></div>}
    {!!data && <>
      {data.attempts > data.total && <p className={`border-b border-slate-100 px-5 py-3 dark:border-slate-800 ${brief}`}>该日共运行 {data.attempts} 次，其中 {data.attempts - data.total} 次仅保留匿名计数。</p>}
      {data.items.length ? <div className="divide-y divide-slate-100 dark:divide-slate-800">{data.items.map((item, index) => <Attempt key={`${item.startedAt}/${index}`} item={item} />)}</div>
        : <p role={checking && !data.total && !data.attempts ? 'status' : undefined} className={`px-5 py-7 text-center ${brief}`}>{emptyMessage}</p>}
    </>}
    {(page > 1 || (data?.total ?? 0) > TOPIC_OPS_PAGE_SIZE) && <nav aria-label="话题日志分页" className={`flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 px-5 py-3 dark:border-slate-800 ${brief}`}>
      <button type="button" disabled={page <= 1} className={controls} onClick={() => setPage(n => n - 1)}>上一页</button>
      <span>第 {page} 页</span>
      <button type="button" disabled={!data || page * TOPIC_OPS_PAGE_SIZE >= data.total} className={controls} onClick={() => setPage(n => n + 1)}>下一页</button>
    </nav>}
  </section>;
}
