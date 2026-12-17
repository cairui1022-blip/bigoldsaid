import { useEffect, useState } from 'react';
import { Clock, RefreshCw } from 'lucide-react';
import { apiGet } from '../lib/api.ts';
import { publicationDate } from '../lib/publicationWindow.ts';
import { topicCoverageLabel, topicFailureLabel, topicSourceLabel, topicSyncLabel, topicTime } from '../lib/topicWatchLabels.ts';
import { TOPIC_OPS_PAGE_SIZE } from '../lib/topicWatchPolicy.ts';
import type { TopicFailureReason, TopicOpsAttempt, TopicOpsPage } from '../types/topicWatch.ts';

const controls = 'h-9 rounded-md border border-slate-200 px-3 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800';
const brief = 'text-xs text-slate-600 dark:text-slate-400';

function Attempt({ item }: { item: TopicOpsAttempt }) {
  const status = item.status === 'completed' && item.inserted === 0 ? '已完成 · 无已核验新增' : topicSyncLabel[item.status];
  return <details className="px-4 py-3 sm:px-5">
    <summary className="cursor-pointer">
      <span className="text-sm font-medium">{status}</span>{' '}
      <time className={brief} dateTime={item.startedAt}>{topicTime(item.startedAt)} 开始</time>
    </summary>
    <div className={`mt-2 space-y-2 pl-4 ${brief}`}>
      <p>结束：{item.finishedAt ? <time dateTime={item.finishedAt}>{topicTime(item.finishedAt)}</time> : '—'}</p>
      <ul aria-label="本次尝试计数" className="flex flex-wrap gap-x-4 gap-y-1">
        <li>候选 {item.discovered}</li><li>入池 {item.inserted}</li><li>重复 {item.duplicates}</li><li>受阻 {item.blocked}</li>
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

export function TopicWatchRunLog() {
  const [today, setToday] = useState(() => publicationDate(new Date()));
  const [picked, setPicked] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; data?: TopicOpsPage; error?: string }>();
  const date = picked ?? today;
  const key = `${date}/${page}`;
  const current = loaded?.key === key ? loaded : undefined;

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
      try {
        const data = await apiGet<TopicOpsPage>(`/api/admin/topic-watch/logs?date=${encodeURIComponent(date)}&page=${page}`, {
          noStore: true, signal: controller.signal,
        });
        if (!controller.signal.aborted) setLoaded({ key, data });
      } catch {
        if (!controller.signal.aborted) setLoaded(old => ({ key, data: old?.key === key ? old.data : undefined, error: '加载话题日志失败。' }));
      } finally { pending = false; }
    };
    void load();
    const timer = date === today && page === 1 ? window.setInterval(() => { if (!document.hidden) void load(); }, 15_000) : undefined;
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [date, key, page, refresh, today]);

  const selectDate = (value: string) => { setPicked(!value || value === today ? null : value); setPage(1); };
  const data = current?.data;
  return <section aria-labelledby="daily-crawl-log-heading" className="overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#11141B]">
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-5 dark:border-slate-800">
      <div className="max-w-xl">
        <h2 id="daily-crawl-log-heading" className="flex items-center gap-2 text-sm font-semibold"><Clock aria-hidden="true" className="size-4 text-slate-500" />每日抓取同步日志</h2>
        <p className={`mt-1 leading-relaxed ${brief}`}>话题尝试按实际开始时间（北京时间）归档。只展示运行状态、计数和信源分类，不展示用户或话题内容。</p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className={`grid gap-1 ${brief}`}>日志日期（北京时间）
          <input type="date" value={date} max={today} onChange={e => selectDate(e.target.value)} className={`${controls} bg-white font-mono dark:bg-[#11141B] dark:[color-scheme:dark]`} />
        </label>
        {picked && <button type="button" className={controls} onClick={() => selectDate(today)}>回到今天</button>}
        <button type="button" onClick={() => setRefresh(n => n + 1)} className={`${controls} inline-flex items-center gap-1.5`}><RefreshCw aria-hidden="true" className="size-3.5" />刷新日志</button>
      </div>
    </div>
    {!current && <p role="status" className={`px-5 py-7 text-center ${brief}`}>正在读取话题日志…</p>}
    {current?.error && <div role="alert" className="px-5 py-3 text-xs text-rose-700 dark:text-rose-400"><p>{current.error} {data ? '当前显示上次成功加载的记录。' : '请点击「刷新日志」重试。'}</p></div>}
    {!!data && <>
      {data.attempts > data.total && <p className={`border-b border-slate-100 px-5 py-3 dark:border-slate-800 ${brief}`}>该日共运行 {data.attempts} 次，其中 {data.attempts - data.total} 次仅保留匿名计数。</p>}
      {data.items.length ? <div className="divide-y divide-slate-100 dark:divide-slate-800">{data.items.map((item, index) => <Attempt key={`${item.startedAt}/${index}`} item={item} />)}</div>
        : <p className={`px-5 py-7 text-center ${brief}`}>{data.total ? '当前页没有更多记录。' : data.attempts ? '该日没有可展示的运行明细。' : '该日未运行话题采集。'}</p>}
    </>}
    {(page > 1 || (data?.total ?? 0) > TOPIC_OPS_PAGE_SIZE) && <nav aria-label="话题日志分页" className={`flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 px-5 py-3 dark:border-slate-800 ${brief}`}>
      <button type="button" disabled={page <= 1} className={controls} onClick={() => setPage(n => n - 1)}>上一页</button>
      <span>第 {page} 页</span>
      <button type="button" disabled={!data || page * TOPIC_OPS_PAGE_SIZE >= data.total} className={controls} onClick={() => setPage(n => n + 1)}>下一页</button>
    </nav>}
  </section>;
}
