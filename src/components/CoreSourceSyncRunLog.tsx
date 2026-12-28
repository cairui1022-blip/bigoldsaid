import { useEffect, useState, type FormEvent } from 'react';
import { apiGet, apiPatch, apiPost } from '../lib/api.ts';
import { summarizeCrawlLogDay } from '../lib/crawlLogDay.ts';
import { publicCrawlCitationUrl } from '../lib/sourceEvidence.ts';
import { CORE_RUN_CANDIDATE_PREVIEW, CORE_RUN_PAGE_SIZE, type CoreCandidatePage, type CoreRunLog, type CoreRunLogPage, type CoreSource, type CoreSourceAvailability, type CoreSourcePatch } from '../types/coreSourceSync.ts';
import type { LeaderRecord, ViewpointRecord } from '../types/research.ts';
import { CrawlLogOverview } from './CrawlLogOverview.tsx';

const base = '/api/admin/core-source-sync';
const control = 'rounded-md border border-slate-300 px-2.5 py-1.5 text-xs disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900';
const muted = 'text-xs text-slate-600 dark:text-slate-400';
const link = 'text-sky-700 underline dark:text-sky-300';
const labels = { pending: '等待执行', running: '采集中', no_updates: '无更新', new_items: '已发现新增', partial: '部分完成', failed: '采集失败' };
const candidateLabels = { pending: '待核验', missing_evidence: '缺少原文证据', retryable: '核验暂时失败', out_of_scope: '非目标观点', duplicate: '已有相同观点', published: '已发布' };
const reasons: Record<string, string> = {
  missing_credentials: '缺少平台凭据', budget_unconfigured: '未配置已批准的请求预算', unauthorized: '平台访问未授权', rate_limited: '达到平台或本日额度上限', timeout: '连接超时',
  upstream: '上游暂不可用', incomplete: '分页未完成，断点未推进', write_failed: '保存失败', paused: '来源已暂停', interrupted: '执行中断',
  missing_transcript: '尚未找到发布方公开逐字稿', source_unreadable: '未读到公开原帖', speaker_unverified: '作者或发言人未核实',
  speaker_not_registered: '发言人未建档或姓名不唯一', date_unverified: '原发言日期未核实', quote_unverified: '原话未核实',
};
const platformName = { x: 'X', youtube: 'YouTube' };
const clock = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'medium' });
const time = (value: string | null) => value ? clock.format(new Date(value)) : '—';
type Roster = CoreSourceAvailability & { sources: CoreSource[] };
type Loaded = { key: string; data?: CoreRunLogPage; error?: boolean };

function BindingForm({ source, leaders, busy, apply }: { source: CoreSource; leaders: LeaderRecord[]; busy: boolean; apply: (patch: CoreSourcePatch) => Promise<boolean> }) {
  const [open, setOpen] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    if (!fd.has('confirmed')) return;
    const ok = await apply({ binding: { confirmed: true, platformId: String(fd.get('platformId') ?? '').trim(),
      handle: source.platform === 'x' ? String(fd.get('handle') ?? '').trim() : null,
      leaderId: source.platform === 'x' ? String(fd.get('leaderId') ?? '') || null : null } });
    if (ok) setOpen(false);
  }
  if (!open) return <button type="button" className={control} disabled={busy} onClick={() => setOpen(true)}>{source.verified ? '查看绑定' : '配置绑定'}</button>;
  return <form className="mt-2 grid gap-2 basis-full rounded-md border border-slate-200 p-3 dark:border-slate-800" onSubmit={event => void submit(event)}>
    <p className={muted}>请通过官方账号或频道核对稳定 ID。已执行过采集的来源不支持换绑。</p>
    <label className="grid gap-1 text-xs">{source.platform === 'x' ? 'X 数字用户 ID' : 'YouTube 频道 ID'}<input className={control} name="platformId" defaultValue={source.platformId ?? ''} required maxLength={24} pattern={source.platform === 'x' ? '[0-9]{1,20}' : 'UC[A-Za-z0-9_\\-]{22}'} /></label>
    {source.platform === 'x' && <>
      <label className="grid gap-1 text-xs">X 账号（含 @）<input className={control} name="handle" defaultValue={source.handle ?? ''} required pattern="@[A-Za-z0-9_]{1,15}" /></label>
      <label className="grid gap-1 text-xs">关联人物档案<select name="leaderId" className={control} required defaultValue={source.leaderId ?? ''}>
        <option value="">选择已建档人物</option>{leaders.map(leader => <option key={leader.id} value={leader.id}>{leader.nameCn || leader.name}</option>)}
      </select></label>
    </>}
    <label className="flex items-start gap-2 text-xs"><input name="confirmed" type="checkbox" required />我已核实归属、绑定及平台接口访问权限</label>
    <div className="flex gap-2"><button className={control} disabled={busy}>保存绑定</button><button type="button" className={control} onClick={() => setOpen(false)} disabled={busy}>关闭绑定</button></div>
  </form>;
}

const runAnomaly = (run: CoreRunLog) => run.status === 'failed' || run.status === 'partial';

function RunDetail({ run, source, today, availability, busy, version, action, open }: { run: CoreRunLog; source: CoreSource; today: string;
  availability: CoreSourceAvailability; busy: boolean; version: number; action: (path: string) => void; open: (id: string) => void }) {
  const [page, setPage] = useState(1);
  const [extra, setExtra] = useState<{ key: string; data?: CoreCandidatePage; error?: boolean }>();
  const [retry, setRetry] = useState(0);
  const key = `${run.id}/${page}/${version}/${retry}/${run.lastAttemptAt ?? ''}/${run.discovered}`;
  useEffect(() => {
    if (page <= 1) return;
    const controller = new AbortController();
    void apiGet<CoreCandidatePage>(`${base}/runs/${run.id}/candidates?page=${page}`, { noStore: true, signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setExtra({ key, data }); })
      .catch(() => { if (!controller.signal.aborted) setExtra({ key, error: true }); });
    return () => controller.abort();
    // A fresh summary snapshot also invalidates later candidate pages without resetting pagination.
  }, [page, run.id, key]);
  const candidates = page === 1 ? run.candidates : extra?.key === key ? extra.data?.items : undefined;
  return <details id={`core-run-${run.id}`} className="mt-2 scroll-mt-20 rounded-md border border-slate-200 p-2.5 dark:border-slate-800">
    <summary className="cursor-pointer text-xs font-medium">查看运行和候选明细</summary>
    <div className={`mt-2 space-y-2 ${muted}`}>
      <p>首次开始 {time(run.startedAt)} · 结束 {time(run.endedAt)}</p>
      {run.checkpointRecovered && <p>旧断点已不可见；完整读完当前公开上传列表后重建断点。</p>}
      {run.nextAt && <p>计划重试 {time(run.nextAt)}（以上游冷却及可用额度为准）</p>}
      {run.attempts.length > 0 && <ol aria-label="执行尝试" className="list-inside list-decimal space-y-1">
        {run.attempts.map(a => <li key={a.number}>第 {a.number} 次 · {labels[a.status]} · {time(a.startedAt)} 至 {time(a.endedAt)}{a.failure && ` · ${reasons[a.failure] ?? '执行异常'}`}</li>)}
      </ol>}
      {source.state === 'enabled' && availability.collect.includes(source.platform) && (run.status === 'partial' || run.status === 'failed') &&
        <button type="button" className={control} disabled={busy || run.manualDay === today} onClick={() => action(`/runs/${run.id}/retry`)}>{run.manualDay === today ? '今日已安排补跑' : '补跑该日任务'}</button>}
      {!candidates && (extra?.key === key && extra.error ? <p role="alert">候选加载失败。 <button className={link} type="button" onClick={() => setRetry(n => n + 1)}>重试加载候选</button></p>
        : <p role="status">正在加载候选…</p>)}
      {!!candidates?.length && <ul aria-label="候选明细" className="space-y-2">
        {candidates.map(c => {
          const url = publicCrawlCitationUrl(c.sourceUrl);
          const evidence = publicCrawlCitationUrl(c.evidenceUrl);
          return <li key={c.id} className="space-y-1 break-words border-t border-slate-200 pt-2 dark:border-slate-800">
            <p>{url ? <a href={url.toString()} target="_blank" rel="noopener noreferrer" className={link}>{c.title || '打开来源'}</a> : c.title} · {candidateLabels[c.state]}{c.reason ? ` · ${reasons[c.reason] ?? '读取异常'}` : ''}</p>
            <p>平台发布日期 {c.uploadDay} · 原发言日 {c.sourceDay ?? '—'} · 入库日 {c.ingestedDay ?? '—'}</p>
            {c.nextAt && <p>下次核验 {time(c.nextAt)}</p>}
            <div className="flex flex-wrap gap-2">
              {evidence && source.platform === 'youtube' && <a className={link} href={evidence.href} target="_blank" rel="noopener noreferrer">发布方逐字稿</a>}
              {c.viewpointIds.map((id, i) => <button type="button" className={link} key={id} disabled={busy} onClick={() => open(id)}>查看观点{c.viewpointIds.length > 1 ? ` ${i + 1}` : ''}</button>)}
              {source.state === 'enabled' && availability.publish.includes(source.platform) && (c.state === 'missing_evidence' || c.state === 'retryable') &&
                <button type="button" className={control} disabled={busy || c.manualDay === today} onClick={() => action(`/candidates/${c.id}/recheck`)}>{c.manualDay === today ? '今日已安排核验' : '重新核验'}</button>}
            </div>
          </li>;
        })}
      </ul>}
      {run.discovered > CORE_RUN_CANDIDATE_PREVIEW && <nav aria-label="定向候选分页" className="flex flex-wrap items-center gap-2">
        <button type="button" className={control} onClick={() => setPage(p => p - 1)} disabled={page <= 1}>上一页候选</button>
        <span>第 {page} 页 · 共 {run.discovered} 条</span>
        <button type="button" className={control} onClick={() => setPage(p => p + 1)} disabled={page * CORE_RUN_CANDIDATE_PREVIEW >= run.discovered}>下一页候选</button>
      </nav>}
    </div>
  </details>;
}

export function CoreSourceSyncRunLog({ date, today, leaders, onSelectEvidence }: {
  date: string; today: string; leaders: LeaderRecord[]; onSelectEvidence: (view: ViewpointRecord) => void;
}) {
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [roster, setRoster] = useState<Roster>();
  const [rosterError, setRosterError] = useState(false);
  const [logs, setLogs] = useState<Loaded>();
  const [working, setWorking] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean }>();
  const key = `${date}/${page}`;
  const active = logs?.key === key ? logs : undefined;

  useEffect(() => {
    setPage(1);
  }, [date]);

  useEffect(() => {
    const controller = new AbortController();
    void apiGet<Roster>(`${base}/sources`, { noStore: true, signal: controller.signal })
      .then(data => {
        if (controller.signal.aborted) return;
        setRoster(data);
        setRosterError(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setRosterError(true);
      });
    return () => controller.abort();
  }, [version]);

  useEffect(() => {
    const controller = new AbortController();
    const opts = { noStore: true, signal: controller.signal };
    let pending = false;
    const load = async () => {
      if (pending) return;
      pending = true;
      try {
        const data = await apiGet<CoreRunLogPage>(`${base}/logs?date=${date}&page=${page}`, opts);
        if (!controller.signal.aborted) setLogs({ key, data });
      } catch {
        if (!controller.signal.aborted) setLogs(old => ({ key, data: old?.key === key ? old.data : undefined, error: true }));
      } finally {
        pending = false;
      }
    };
    void load();
    const timer = date === today ? window.setInterval(() => { if (!document.hidden) void load(); }, 15_000) : undefined;
    return () => { controller.abort(); window.clearInterval(timer); };
  }, [key, date, page, today, version]);

  async function change(task: () => Promise<string>, refresh = true) {
    setWorking(true); setFeedback(undefined);
    try { const text = await task(); if (text) setFeedback({ text }); return true; }
    catch (err) { setFeedback({ text: err instanceof Error ? err.message : '操作未完成，请重试。', error: true }); return false; }
    finally { setWorking(false); if (refresh) setVersion(n => n + 1); }
  }
  const showPage = active?.data;
  const pageRuns = showPage?.items ?? [];
  const rows = new Map(pageRuns.map(run => [run.sourceId, run]));
  const sources = (roster?.sources ?? []).filter(s => rows.has(s.id) || page === 1);
  const firstAnomaly = pageRuns.find(runAnomaly);
  const pageOverview = summarizeCrawlLogDay(pageRuns, CORE_RUN_PAGE_SIZE,
    run => ({ discovered: run.discovered, output: run.published, anomaly: runAnomaly(run) }));
  return <section aria-labelledby="core-sync-heading" className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#11141B]">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h3 id="core-sync-heading" className="text-sm font-semibold">X 与 YouTube 定向采集明细</h3>
        <p className={`mt-1 ${muted}`}>每天 08:15（北京时间）为开启的账号和频道建任务。新增内容与实际发布分别计数。</p></div>
      <div className="flex flex-wrap items-end gap-2">
        <button type="button" className={control} onClick={() => setVersion(n => n + 1)}>刷新定向日志</button>
      </div>
    </div>
    {roster && <p className={muted}>X：{roster.collect.includes('x') ? '采集已开放' : '采集未开放'} · YouTube：{!roster.collect.includes('youtube') ? '采集未开放' : roster.publish.includes('youtube') ? '采集及核验发布已开放' : '仅后台发现视频'}</p>}
    {!active && <p role="status" className={muted}>正在读取定向采集日志…</p>}
    {(active?.error || rosterError) && <p role="alert" className="text-xs text-rose-700 dark:text-rose-400">{rosterError ? '名册暂不可用。' : ''}{active?.error ? '日志加载失败。' : ''}可点击「刷新定向日志」重试。</p>}
    {feedback && <p className={`text-xs ${feedback.error ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}`} role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>}
    <CrawlLogOverview overview={showPage?.overview} pageOverview={pageOverview} page={page} settled={!!active}
      onPage={setPage} countLabel={count => `任务 ${count} 条`} outputLabel="已发布"
      firstAnomalyId={firstAnomaly && `core-run-${firstAnomaly.id}`} />
    {showPage?.total === 0 && <p className={muted}>该计划日没有定向采集记录。</p>}
    <ul className="space-y-2">
      {sources.map(source => {
        const run = rows.get(source.id);
        const patch = (input: CoreSourcePatch) => change(async () => { await apiPatch(`${base}/sources/${source.id}`, input); return '来源配置已保存。'; });
        return <li key={source.id} className="rounded-md border border-slate-200 p-3 dark:border-slate-800">
          <div className="flex flex-wrap justify-between gap-2">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold">{source.name} <span className={muted}>{platformName[source.platform]} {source.handle}</span></h3>
              <p className={muted}>来源配置：{source.state === 'enabled' ? '已开启' : source.state === 'paused' ? '已暂停' : source.verified ? '已核对，未开启' : '待核对'}</p>
            </div>
            <div className="flex flex-wrap items-start gap-2 min-w-0">
              {source.state === 'enabled' || source.verified ? <button type="button" className={control} disabled={working}
                onClick={() => void patch({ state: source.state === 'enabled' ? 'paused' : 'enabled' })}>{source.state === 'enabled' ? '暂停来源' : '启用来源'}</button> : null}
              <BindingForm key={`${source.id}/${source.platformId}/${source.handle}/${source.leaderId}`} source={source} leaders={leaders} busy={working} apply={patch} />
            </div>
          </div>
          {source.platformId && <p className={`mt-1 break-all ${muted}`}>平台 ID：{source.platformId}</p>}
          {showPage && <div className={`mt-2 ${muted}`}><span className="font-semibold">{run ? labels[run.status] : '未执行'}</span> · 计划日 {date}
            {run && <><p className="mt-1">最后尝试 {time(run.lastAttemptAt)} · {run.attempt} 次{run.failure && ` · ${reasons[run.failure] ?? '执行异常'}`}</p>
              <p className="mt-1">发现 {run.discovered} · 重复命中 {run.duplicates} 次 · 已发 {run.published} · 待补证据或重试 {run.missing}</p>
              <RunDetail key={run.id} run={run} source={source} today={today} availability={roster!} busy={working} version={version}
                action={path => { void change(async () => { const r = await apiPost<{ status: string }>(base + path, {}); return r.status === 'already_queued' ? '该记录今日已安排。' : '已加入队列，运行结果请看日志。'; }); }}
                open={id => { void change(async () => { const r = await apiGet<{ viewpoint: ViewpointRecord }>(`/api/admin/viewpoints/${id}`, { noStore: true }); onSelectEvidence(r.viewpoint); return ''; }, false); }} />
            </>}
          </div>}
        </li>;
      })}
    </ul>
    {(page > 1 || (showPage?.total ?? 0) > CORE_RUN_PAGE_SIZE) && <nav aria-label="定向采集日志分页" className="flex items-center justify-end gap-2 text-xs">
      <button type="button" className={control} onClick={() => setPage(p => p - 1)} disabled={page <= 1}>上一页</button>第 {page} 页
      <button type="button" className={control} onClick={() => setPage(p => p + 1)} disabled={!showPage || page * CORE_RUN_PAGE_SIZE >= showPage.total}>下一页</button>
    </nav>}
  </section>;
}
