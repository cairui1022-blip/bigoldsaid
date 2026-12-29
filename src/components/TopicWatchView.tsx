import { useCallback, useEffect, useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react';
import { BellPlus, ExternalLink } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiDelete, apiGet, apiPatch, apiPost } from '../lib/api.ts';
import { beijingDayBounds, publicationDate } from '../lib/publicationWindow.ts';
import { publicCrawlCitationUrl } from '../lib/sourceEvidence.ts';
import { shouldPollTopicStatus } from '../lib/topicWatchPolling.ts';
import { topicCoverageLabel, topicFailureLabel, topicHighlightLabel, topicSourceLabel, topicSyncLabel, topicTime } from '../lib/topicWatchLabels.ts';
import { TOPIC_FEED_KEYWORD_MAX, type TopicAvailability, type TopicDayResponse, type TopicEntryCard, type TopicEntryRef, type TopicFeedPage, type TopicFeedScope, type TopicInput, type TopicPerspectiveRange, type TopicPerspectiveStatement, type TopicPerspectivesResponse, type TopicSubscription, type TopicSyncSummary } from '../types/topicWatch.ts';
import { WorkspaceDialog } from './WorkspaceDialog.tsx';

const surface = 'rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900';
const button = 'rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-sky-500 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800';
const toggleButton = `${button} aria-pressed:border-sky-500 aria-pressed:ring-1 aria-pressed:ring-sky-500`;
const primary = 'rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-sky-500 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900';
const field = 'mt-1 min-w-0 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700 dark:[color-scheme:dark]';
const quiet = 'text-sm text-slate-600 dark:text-slate-400';
const dialogPanel = `${surface} w-full max-w-lg max-h-[85dvh] overflow-y-auto p-5 shadow-xl`;
const privacy = '外部搜源仅接收必要的检索词；分析只接收话题与必要的公开证据节选。请勿输入姓名、账号或其他私人信息。';
const scopeLabels = { today: '今日新增', unread: '未读', history: '历史' } as const;
const perspectiveRangeLabels = { '7d': '近7天', '30d': '近30天', all: '全部' } as const;
const perspectiveModeLabels = { groups: '按相似判断', speakers: '按发言人' } as const;
const sectionLabels = { pool: '我的关注池', perspectives: '各方观点', analysis: '总结结论' } as const;

type Section = keyof typeof sectionLabels | 'manage';
type PerspectiveMode = keyof typeof perspectiveModeLabels;
type FormState = { kind: 'create' } | { kind: 'edit' | 'delete'; topic: TopicSubscription };
type TopicNavigation = {
  section: Section; scope: TopicFeedScope; selected: string; page: number; pageDay: string;
  day: string; perspectiveRange: TopicPerspectiveRange; perspectiveMode: PerspectiveMode; keyword: string;
};
const initialNavigation: TopicNavigation = {
  section: 'pool', scope: 'today', selected: '', page: 1, pageDay: '', day: '', perspectiveRange: '7d', perspectiveMode: 'groups', keyword: '',
};
const topicPollMs = 30_000;
const activeFeedPollMs = 5_000;

function usePrivateRead<T>(url: string | null, revision: number | string) {
  const [result, setResult] = useState<{ url: string; data?: T; error?: string; receivedAt?: string }>();
  const current = useRef<AbortController | null>(null);
  const loadCurrent = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (!url) return;
    const load = () => {
      // Background ticks never replace an in-flight request. Navigation and writes still invalidate it.
      if (document.hidden || current.current) return;
      const controller = new AbortController();
      current.current = controller;
      void apiGet<T>(url, { noStore: true, signal: controller.signal }).then(data => {
        if (!controller.signal.aborted) setResult({ url, data, receivedAt: new Date().toISOString() });
      }, error => {
        if (!controller.signal.aborted) setResult(old => ({ ...(old?.url === url ? old : undefined), url,
          error: error instanceof Error ? error.message : '连接异常，请重试。' }));
      }).finally(() => { if (current.current === controller) current.current = null; });
    };
    loadCurrent.current = load;
    load();
    return () => { loadCurrent.current = null; current.current?.abort(); current.current = null; };
  }, [url, revision]);
  const applyWrite = useCallback((update: (data: T) => T) => {
    current.current?.abort();
    setResult(old => old?.url === url && old.data !== undefined ? { url, data: update(old.data) } : old);
  }, [url]);
  const reload = useCallback(() => loadCurrent.current?.(), []);
  return [result?.url === url ? result : undefined, applyWrite, reload] as const;
}

function ErrorLine({ children }: { children?: string }) {
  return children ? <p role="alert" className="text-sm text-red-700 dark:text-red-300">{children}</p> : null;
}

function EvidenceContent({ item }: { item: TopicEntryCard }) {
  const link = publicCrawlCitationUrl(item.canonicalUrl);
  return <>
    <div className={`flex flex-wrap gap-x-3 gap-y-1 ${quiet}`}>
      <strong className="text-slate-800 dark:text-slate-100">{item.speaker}</strong><span>{topicSourceLabel[item.kind]}</span>
      {item.isBackfill && <span>历史回填</span>}
    </div>
    {item.summary !== item.quote && <p className="font-medium [overflow-wrap:anywhere]">{item.summary}</p>}
    <div className={quiet}>原文节选</div>
    <blockquote className="border-l-2 border-slate-200 pl-3 text-sm whitespace-pre-wrap [overflow-wrap:anywhere] dark:border-slate-700">{item.quote}</blockquote>
    {item.forecast && <dl className={`grid gap-1 sm:grid-cols-[6em_1fr] ${quiet}`}>
      <dt>原文目标</dt><dd>{item.forecast.targetQuote}</dd>
      {item.forecast.unitQuote && <><dt>计价单位</dt><dd>{item.forecast.unitQuote}</dd></>}
      {item.forecast.horizonQuote && <><dt>时间区间</dt><dd>{item.forecast.horizonQuote}</dd></>}
      {item.forecast.conditionQuote && <><dt>前提</dt><dd>{item.forecast.conditionQuote}</dd></>}
    </dl>}
    <div className={`flex flex-wrap gap-x-4 gap-y-1 ${quiet}`}>
      <span title={item.sourcePublishedAt ?? '来源只提供日期'}>原文日期 {item.publishedDay}</span>
      <time dateTime={item.firstAddedAt} title="北京时间">首次入池 {item.firstAddedDay} · 北京时间 {topicTime(item.firstAddedAt).split(' ').at(-1)}</time>
    </div>
    {link && <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <a className="inline-flex items-center gap-1 text-sm font-medium text-sky-700 underline underline-offset-2 dark:text-sky-300" href={link.href} target="_blank" rel="noreferrer noopener"><ExternalLink size={14} aria-hidden="true" /> 查看原文</a>
      {item.sourceTitle && <span className={`${quiet} [overflow-wrap:anywhere]`}>{item.sourceTitle}</span>}
    </div>}
  </>;
}

function topicSyncUnavailable(sync: TopicSyncSummary, liveDay: boolean, active: boolean) {
  return liveDay && !active && ['waiting_first', 'waiting_daily', 'running', 'verifying'].includes(sync.state);
}

function TopicSyncOverviewRow({ topic, today, available, revision, onSelect }: {
  topic: TopicSubscription; today: string; available: boolean; revision: number | string; onSelect(id: string): void;
}) {
  const [read] = usePrivateRead<TopicDayResponse>(`/api/topics/${topic.id}/day?day=${today}`, revision);
  const sync = read?.error ? undefined : read?.data?.sync;
  const pending = sync?.pendingCandidates ?? 0;
  const latest = sync?.latest;
  const coverage = latest?.day === today ? coverageNotice(latest) : undefined;
  const status = !sync ? read ? '状态暂不可用' : '正在读取状态…'
    : !topic.enabled ? topicSyncLabel.paused
    : topicSyncUnavailable(sync, true, available) ? '自动采集不可用'
    : sync.state === 'failed' ? '检索失败'
    : sync.state === 'partial' ? '检索部分完成'
    : sync.state === 'completed' && latest?.day === today && pending === 0 && latest.inserted === 0
      ? coverage ?? '本轮无已核验新增'
      : topicSyncLabel[sync.state];
  return <li className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2">
    <button type="button" className="min-w-0 text-left text-sm font-medium text-sky-700 underline underline-offset-2 [overflow-wrap:anywhere] focus-visible:outline-2 dark:text-sky-300" onClick={() => onSelect(topic.id)}>{topic.query}</button>
    <span className={quiet}>{status}</span>
    {coverage && status !== coverage && <span className={quiet}>{coverage}</span>}
    {pending > 0 && <span className={quiet}>{pending} 个候选待核验</span>}
    {sync?.waitReason && available && <span className={quiet}>{topicFailureLabel[sync.waitReason]}</span>}
  </li>;
}

function coverageNotice(run: TopicSyncSummary['latest']) {
  if (!run) return undefined;
  const notices: string[] = [];
  if (run.coverage.some(source => source.status === 'read_limited')) notices.push('部分来源读取或核验受限');
  else if (run.blocked > 0) notices.push('有候选未通过或无法核验');
  if (run.coverage.some(source => source.status !== 'unavailable' && source.gap)) notices.push('存在未补采时段');
  if (run.coverage.some(source => ['pending', 'search_failed', 'deferred'].includes(source.status))) notices.push('部分来源尚未完成');
  if (run.coverage.some(source => source.status === 'unavailable')) notices.push('部分来源未接入');
  return notices.length ? notices.join('；') : undefined;
}

function TopicSync({ sync, day, liveDay, active, refreshMs, todayCount, receivedAt, stale, onToday }: {
  sync: TopicSyncSummary; day: string; liveDay: boolean; active: boolean; refreshMs?: number; todayCount?: number;
  receivedAt?: string; stale?: boolean; onToday?(): void;
}) {
  const latest = sync.latest;
  const currentRun = latest?.day === day ? latest : null;
  const coverage = coverageNotice(currentRun);
  const pending = liveDay ? sync.pendingCandidates ?? 0 : 0;
  const activeSources = latest?.coverage.filter(source => source.status !== 'unavailable').length ?? 0;
  const checkedSources = latest?.coverage.filter(source => source.status !== 'pending' && source.status !== 'unavailable').length ?? 0;
  const unavailable = topicSyncUnavailable(sync, liveDay, active);
  return <section aria-label="话题同步状态" className={`${surface} space-y-2 px-3 py-2.5 sm:px-4`}>
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h2 className="text-sm font-semibold">同步状态</h2>
        <span role="status" className={quiet}>{stale ? '状态刷新失败，显示上一次结果' : unavailable ? '自动采集不可用' : topicSyncLabel[sync.state]}</span>
        {refreshMs && !stale && <span className={quiet}>每 {refreshMs / 1_000} 秒自动更新</span>}
      </div>
      {onToday && <button type="button" className="text-sm font-medium text-sky-700 underline underline-offset-2 focus-visible:outline-2 dark:text-sky-300" onClick={onToday}>查看今日新增</button>}
    </div>
    {active && liveDay && sync.waitReason && <p className={quiet}>{topicFailureLabel[sync.waitReason]}</p>}
    {!stale && active && sync.state === 'waiting_first' && <p className={quiet}>已安排首轮检索，后台开始后会显示进度。</p>}
    {coverage && <p className="text-sm text-amber-800 dark:text-amber-300">{coverage}。不能据此判断来源没有更新。</p>}
    {currentRun && sync.state !== 'waiting_first' && sync.state !== 'waiting_daily' && (
      <dl className={`flex flex-wrap gap-x-4 gap-y-1 ${quiet} tabular-nums`}>
        <div className="flex gap-1"><dt>本轮发现候选</dt><dd className="font-semibold">{currentRun.discovered}</dd></div>
        <div className="flex gap-1"><dt>已核验入池</dt><dd className="font-semibold">{currentRun.inserted}</dd></div>
      </dl>
    )}
    <p className={quiet}>
      {todayCount !== undefined && (todayCount > 0 || (!stale && active && currentRun && sync.state === 'completed' && !coverage && pending === 0)) && `今日新增 ${todayCount} 条 · `}
      {pending > 0
        ? active ? `有 ${pending} 个候选待核验，通过后自动入池。` : `保留 ${pending} 个待核验候选，恢复采集后再处理。`
        : `上次检索完成：${sync.lastCompletedAt ? `${topicTime(sync.lastCompletedAt)}（北京时间）` : '尚无'}`}
    </p>
    {receivedAt && <p className={`${quiet} !text-xs`}>状态更新于 <time dateTime={receivedAt}>{topicTime(receivedAt)}</time>（北京时间）</p>}
    {latest && <details key={latest.day} className="text-sm">
      <summary className="cursor-pointer">{latest.day} · 查看信源明细</summary>
      <dl className={`mt-2 flex flex-wrap gap-x-4 gap-y-1 ${quiet}`}>
        {!currentRun && <div className="flex gap-1"><dt>该轮发现 / 入池</dt><dd>{latest.discovered} / {latest.inserted}</dd></div>}
        {activeSources > 0 && <div className="flex gap-1"><dt>已返回检查状态</dt><dd>{checkedSources}/{activeSources}</dd></div>}
      </dl>
      {(latest.duplicates > 0 || latest.blocked > 0) && <p className={`mt-2 ${quiet}`}>
        {latest.duplicates > 0 && `重复未再次入池 ${latest.duplicates} 条`}
        {latest.duplicates > 0 && latest.blocked > 0 && ' · '}
        {latest.blocked > 0 && `未通过或原文受限 ${latest.blocked} 个`}
      </p>}
      <ul className={`mt-2 space-y-2 ${quiet}`}>
        {latest.coverage.map(source => <li key={source.kind}>
          <span>{topicSourceLabel[source.kind]}：{topicCoverageLabel[source.status]}</span>
          {source.status !== 'unavailable' && <span>（{source.from} 至 {source.to}）</span>}
          {source.gap && source.status !== 'unavailable' && <p>回溯上限之外未补采：{source.gap.from} 至 {source.gap.to}</p>}
          {Object.entries(source.reasons).map(([key, total]) => <p key={key}>{topicFailureLabel[key as keyof typeof topicFailureLabel] ?? '信源受限'}：{total}</p>)}
        </li>)}
      </ul>
    </details>}
  </section>;
}

function PerspectiveStatement({ statement, onEvidence }: { statement: TopicPerspectiveStatement; onEvidence(): void }) {
  return <li className="space-y-2 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
    <div className={`flex flex-wrap gap-x-3 gap-y-1 ${quiet}`}>
      <strong className="text-slate-800 dark:text-slate-100">{statement.speaker}</strong>
      <span>{topicSourceLabel[statement.kind]}</span>
      {!statement.isCurrentRule && <span>旧规则收录</span>}
      {statement.duplicateCount > 1 && <span>同原话收录 {statement.duplicateCount} 条</span>}
    </div>
    <blockquote className="text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{statement.quote}</blockquote>
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${quiet}`}>
      <span>原文日期 {statement.publishedDay}</span><span>首次入池 {statement.firstAddedDay}</span>
      <button type="button" className={button} aria-label={`查看 ${statement.speaker} 的原话证据`} onClick={onEvidence}>查看原话证据</button>
    </div>
  </li>;
}

function TopicPerspectives({ read, range, mode, onRange, onMode, onEvidence }: {
  read?: { data?: TopicPerspectivesResponse; error?: string };
  range: TopicPerspectiveRange; mode: PerspectiveMode;
  onRange(value: TopicPerspectiveRange): void; onMode(value: PerspectiveMode): void; onEvidence(entryId: string): void;
}) {
  const data = read?.data;
  const statementById = new Map(data?.statements.map(statement => [statement.id, statement]) ?? []);
  return <section aria-label="各方观点比较" className={`${surface} space-y-4 p-4`}>
    <div className="space-y-1">
      <h2 className="font-semibold">各方观点与相近判断</h2>
      <p className={quiet}>按已核验的公开原话比较不同发言人。人数按当前范围内的不同发言人计数；重复转载、同一人的重复表达不会增加发言人数。统计只代表已收录材料，不代表全网民意或预测准确率。</p>
    </div>
    <div role="group" aria-label="首次入池时间范围" className="flex flex-wrap gap-2">
      {(Object.keys(perspectiveRangeLabels) as TopicPerspectiveRange[]).map(key =>
        <button key={key} type="button" aria-pressed={range === key} className={toggleButton} onClick={() => onRange(key)}>{perspectiveRangeLabels[key]}</button>)}
    </div>
    <ErrorLine>{read?.error}</ErrorLine>
    {!read && <p role="status" className={quiet}>正在比较各方观点…</p>}
    {data && <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/70"><div className="text-xl font-semibold">{data.counts.speakers}</div><div className={quiet}>位不同发言人</div></div>
        <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/70"><div className="text-xl font-semibold">{data.counts.statements}</div><div className={quiet}>条不同表述</div></div>
        <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/70"><div className="text-xl font-semibold">{data.counts.sources}</div><div className={quiet}>篇来源</div></div>
        <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/70"><div className="text-xl font-semibold">{data.counts.groups}</div><div className={quiet}>组相近判断</div></div>
      </div>
      <p className={quiet}>范围按首次入池日期计算；每条原话仍单独展示原文日期。分析于 {topicTime(data.generatedAt)}（北京时间）。</p>
      {data.semanticState === 'unavailable' && <p role="status" className={`rounded-lg bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200`}>跨措辞的相似观点统计暂不可用；以下仅保留口径明确的价格目标相近组，逐人观点仍完整可用。</p>}
      {data.truncated && <p role="status" className={quiet}>共 {data.totalEntries} 条入池材料，当前只比较最近 {data.analyzedStatements} 条不同表述；未比较的表述不会计入下面的数量。</p>}
      {!data.statements.length ? <p className={`rounded-lg bg-slate-50 p-4 ${quiet} dark:bg-slate-800/60`}>这个时间范围内还没有已核验观点。</p> : <>
        <div role="group" aria-label="观点展示方式" className="flex flex-wrap gap-2">
          {(Object.keys(perspectiveModeLabels) as PerspectiveMode[]).map(key =>
            <button key={key} type="button" aria-pressed={mode === key} className={toggleButton} onClick={() => onMode(key)}>{perspectiveModeLabels[key]}</button>)}
        </div>
        {mode === 'groups' ? <section aria-label="相似观点统计" className="space-y-3">
          <div><h3 className="font-semibold">相似观点统计</h3><p className={quiet}>AI 只建议相近组；服务端按发言人、原话和原文来源重算人数，并拒绝口径冲突的价格预测归组。</p></div>
          {!data.groups.length ? <p className={`rounded-lg bg-slate-50 p-3 ${quiet} dark:bg-slate-800/60`}>当前没有足够证据组成相似观点组。切换到「按发言人」可查看所有已核验原话。</p>
            : data.counts.ungroupedStatements > 0 && <p className={quiet}>另有 {data.counts.ungroupedStatements} 条不同表述未归组，可在「按发言人」中查看。</p>}
          {data.groups.map(group => <article key={group.id} aria-label={`相近判断：${group.label}`} className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="space-y-1"><h4 className="font-semibold">{group.label}</h4>
              <div className={`flex flex-wrap gap-x-3 gap-y-1 ${quiet}`}><span>{group.speakerCount} 位发言人 · {group.statementCount} 条不同表述</span><span>独立原文 {group.sourceCount} 篇</span>
                {group.sourceReferenceCount > group.sourceCount && <span>共找到 {group.sourceReferenceCount} 篇引用</span>}
              </div>
              {group.independentSourceWarning && <p className="text-sm text-amber-800 dark:text-amber-300">其中部分发言人来自同一原文，不代表独立来源共同支持。</p>}
            </div>
            <ul className="space-y-2">{group.statements.map(statement => <PerspectiveStatement key={`${group.id}-${statement.id}`} statement={statement} onEvidence={() => onEvidence(statement.entryId)} />)}</ul>
          </article>)}
        </section> : <section aria-label="逐人观点" className="space-y-3">
          <div><h3 className="font-semibold">逐人观点</h3><p className={quiet}>按核验时的发言人显示名归并，尚未建立全局人物 ID；同名可能不是同一人，同一人的多条不同判断会全部保留。</p></div>
          {data.speakers.map(speaker => <article key={speaker.speaker} className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <div className="flex flex-wrap items-baseline justify-between gap-2"><h4 className="font-semibold">{speaker.speaker}</h4><span className={quiet}>{speaker.statementIds.length} 条不同表述 · 最近入池 {speaker.latestFirstAddedDay}</span></div>
            <ul className="space-y-2">{speaker.statementIds.map(id => {
              const statement = statementById.get(id);
              return statement ? <PerspectiveStatement key={id} statement={statement} onEvidence={() => onEvidence(statement.entryId)} /> : null;
            })}</ul>
          </article>)}
        </section>}
      </>}
    </>}
  </section>;
}

function TopicFollow({ navigation, setNavigation }: {
  navigation: TopicNavigation; setNavigation: Dispatch<SetStateAction<TopicNavigation>>;
}) {
  const [revision, setRevision] = useState(0);
  const [availabilityRevision, setAvailabilityRevision] = useState(0);
  const [autoRevision, setAutoRevision] = useState(0);
  const refresh = useCallback(() => setRevision(value => value + 1), []);
  const [config, applyConfig] = usePrivateRead<{ topics: TopicSubscription[]; availability: TopicAvailability }>('/api/topics', revision + availabilityRevision);
  const topics = config?.data?.topics ?? [];
  const availability = config?.error ? undefined : config?.data?.availability;
  const { section, scope, selected, day, perspectiveRange, perspectiveMode, keyword } = navigation;
  const [searchDraft, setSearchDraft] = useState(keyword);
  const [composingSearch, setComposingSearch] = useState(false);
  const [today, setToday] = useState(() => publicationDate(new Date()));
  useEffect(() => {
    const next = searchDraft.trim();
    if (section !== 'pool' || composingSearch || next === keyword) return;
    const timer = window.setTimeout(() => setNavigation(value => ({ ...value, keyword: next, page: 1, pageDay: today })), 250);
    return () => window.clearTimeout(timer);
  }, [composingSearch, keyword, searchDraft, section, setNavigation, today]);
  const page = scope === 'today' && navigation.pageDay !== today ? 1 : navigation.page;
  const [form, setForm] = useState<FormState | null>(null);
  const [ref, setRef] = useState<TopicEntryRef | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const write = useRef<AbortController | null>(null);
  useEffect(() => () => write.current?.abort(), []);
  const currentTopic = topics.find(item => item.id === selected) ?? (section === 'pool' ? undefined : topics[0]);
  const topicId = currentTopic?.id;
  const dayQuery = section === 'analysis' && day ? day : today;
  const liveDay = dayQuery === today;
  const enabledSelection = currentTopic ? currentTopic.enabled : topics.some(topic => topic.enabled);
  const allTopics = section === 'pool' && !topicId;
  const selectedTodayPool = section === 'pool' && scope === 'today' && !!topicId;
  // A health transition must re-read today's data even if its polling was paused.
  const healthRevision = `${revision}:${availability ?? ''}`;
  const liveRevision = `${healthRevision}:${autoRevision}`;
  const selectedRevision = selectedTodayPool ? healthRevision : liveRevision;
  const feedParams = new URLSearchParams({ scope, page: String(page), ...(scope === 'today' ? { day: today } : {}),
    ...(topicId ? { topicId } : {}), ...(keyword ? { keyword } : {}) });
  const [feed, , reloadFeed] = usePrivateRead<TopicFeedPage>(topics.length && section === 'pool' ? `/api/topics/feed?${feedParams}` : null,
    scope === 'today' ? selectedRevision : revision);
  const [daily, , reloadDaily] = usePrivateRead<TopicDayResponse>(topicId && (section === 'pool' || section === 'analysis')
    ? `/api/topics/${topicId}/day?day=${dayQuery}` : null, liveDay ? selectedRevision : revision);
  const [perspectives] = usePrivateRead<TopicPerspectivesResponse>(topicId && section === 'perspectives'
    ? `/api/topics/${topicId}/perspectives?range=${perspectiveRange}` : null, revision);
  const [evidence] = usePrivateRead<{ item: TopicEntryCard }>(ref ? `/api/topics/${ref.topicId}/entries/${ref.entryId}` : null, revision);
  const sync = daily?.data?.sync;
  const analysis = daily?.data?.analysis;
  const canUpdate = availability === 'ready' && currentTopic?.enabled === true;
  const monitorAvailability = (section === 'pool' || (section === 'analysis' && liveDay)) && (!config?.data || !!config.error || enabledSelection);
  const shouldPoll = (availability === 'ready' && section === 'pool' && enabledSelection && (allTopics || scope === 'today')) || shouldPollTopicStatus({
    availability, topicEnabled: currentTopic?.enabled === true, currentDay: liveDay, section, sync, analysis,
  });
  const activePoolPolling = selectedTodayPool && canUpdate && (!sync ||
    (sync.state === 'waiting_first' && !sync.waitReason) || sync.state === 'running' || sync.state === 'verifying' || (sync.pendingCandidates ?? 0) > 0);
  useEffect(() => {
    if (!activePoolPolling) return;
    const timer = window.setInterval(() => { reloadFeed(); reloadDaily(); }, activeFeedPollMs);
    return () => window.clearInterval(timer);
  }, [activePoolPolling, reloadDaily, reloadFeed, topicId]);
  useEffect(() => {
    let lastVisibleRefreshAt = 0;
    const checkDay = () => {
      if (!document.hidden) setToday(publicationDate(new Date()));
    };
    const whenVisible = () => {
      if (document.hidden) return;
      checkDay();
      const now = Date.now();
      if (now - lastVisibleRefreshAt < 15_000) return;
      lastVisibleRefreshAt = now;
      refresh();
    };
    document.addEventListener('visibilitychange', whenVisible);
    const timer = shouldPoll || monitorAvailability ? window.setInterval(() => {
      if (document.hidden) return;
      checkDay();
      if (monitorAvailability) setAvailabilityRevision(value => value + 1);
      if (shouldPoll && !selectedTodayPool) setAutoRevision(value => value + 1);
      if (shouldPoll && selectedTodayPool && !activePoolPolling) { reloadFeed(); reloadDaily(); }
    }, topicPollMs) : undefined;
    const midnight = window.setTimeout(checkDay, Math.max(1, beijingDayBounds(today).end.getTime() - Date.now()));
    return () => { document.removeEventListener('visibilitychange', whenVisible); window.clearInterval(timer); window.clearTimeout(midnight); };
  }, [activePoolPolling, monitorAvailability, refresh, reloadDaily, reloadFeed, selectedTodayPool, shouldPoll, today]);

  function changeNavigation(patch: Partial<TopicNavigation>) {
    setNavigation(value => ({ ...value, ...patch }));
  }
  function selectTopic(id: string) { changeNavigation({ selected: id, page: 1 }); }
  function goToPage(page: number) { changeNavigation({ page, pageDay: today }); }

  function saveInList(topic: TopicSubscription) {
    applyConfig(data => ({ ...data, topics: data.topics.some(item => item.id === topic.id)
      ? data.topics.map(item => item.id === topic.id ? topic : item) : [...data.topics, topic] }));
  }
  function showToday() {
    changeNavigation({ selected: topicId ?? '', section: 'pool', scope: 'today', page: 1 });
  }
  function openForm(value: FormState | null) { setActionError(''); setForm(value); }
  async function perform<T>(request: (signal: AbortSignal) => Promise<T>, onSuccess?: (value: T) => void) {
    if (write.current) return;
    const controller = new AbortController();
    write.current = controller;
    setBusy(true); setActionError('');
    try {
      const result = await request(controller.signal);
      if (!controller.signal.aborted) { onSuccess?.(result); refresh(); }
    } catch (error) {
      if (!controller.signal.aborted) setActionError(error instanceof Error ? error.message : '操作失败，请重试。');
    } finally {
      write.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const split = (key: string) => String(values.get(key) ?? '').split(/[,，\n]/u).map(term => term.trim()).filter(Boolean);
    const input: TopicInput = { query: String(values.get('query') ?? '').trim(), aliases: split('aliases'), excludes: split('excludes') };
    const editing = form?.kind === 'edit' ? form.topic.id : null;
    void perform(signal => editing
      ? apiPatch<{ topic: TopicSubscription }>(`/api/topics/${editing}`, input, { signal })
      : apiPost<{ topic: TopicSubscription }>('/api/topics', input, { signal }), result => {
      saveInList(result.topic);
      openForm(null);
      setSearchDraft('');
      setComposingSearch(false);
      changeNavigation({ selected: result.topic.id, section: 'pool', day: '', scope: 'today', page: 1, keyword: '' });
    });
  }
  const formTopic = form && 'topic' in form ? form.topic : undefined;
  const firstAdd = !topics.length && !!config?.data;
  const todayCount = section === 'pool' && scope === 'today' && !keyword ? feed?.data?.total : undefined;
  const currentCoverage = sync?.latest?.day === dayQuery ? coverageNotice(sync.latest) : undefined;
  const confirmedNoUpdates = availability === 'ready' && !daily?.error && sync?.state === 'completed'
    && sync.latest?.day === dayQuery && sync.latest.inserted === 0 && (sync.pendingCandidates ?? 0) === 0 && !currentCoverage;
  const noResults = keyword ? '当前范围内没有匹配的已入池观点。' : scope === 'unread' ? '没有未读观点。'
    : scope !== 'today' ? '暂无已核验的历史观点。'
    : currentCoverage ? `${currentCoverage}。今天尚未收到已核验观点，可查看历史。`
    : confirmedNoUpdates ? '本轮无已核验新增。'
    : sync?.state === 'failed' && !daily?.error ? '本轮检索失败，无法确认是否有新增；仍可查看历史观点。'
    : currentTopic ? '今天尚未收到已核验观点。核验通过后会自动入池。'
    : '今天尚未收到已核验观点。可选择话题查看同步状态。';
  const analysisDeferred = liveDay && canUpdate && analysis?.waitReason === 'budget';
  const analysisWaitingText = !liveDay
    ? analysis?.lastGood ? '所选日期的总结未更新，以下为该日上一次成功结果。' : '所选日期暂无已保存的总结。'
    : availability !== 'ready'
      ? '自动搜源与总结当前不可用，已核验观点仍可阅读。'
    : analysis?.lastGood
      ? analysis.retryPending ? '正在更新总结结论，以下为上一次成功结果。' : '总结结论暂未更新，以下为上一次成功结果。'
      : sync?.state === 'paused'
        ? '话题已暂停；恢复后会继续公开搜源并生成总结结论。'
        : sync?.state === 'running'
        ? '任务正在处理，完成后会自动更新此页。'
        : sync?.state === 'verifying'
          ? '公开搜源已完成，正在后台读取原文并核验观点；逐条核验结果会自动进入关注池并更新本页。'
          : sync?.state === 'completed'
            ? currentCoverage ? '本轮覆盖不完整；总结仅依据已核验观点。' : analysis?.retryPending ? '搜源已完成，正在整理总结结论。' : '搜源已完成；本轮总结暂未生成。'
            : sync && ['partial', 'failed'].includes(sync.state)
              ? analysis?.retryPending ? '本轮搜源尚未完成，系统会自动补采并继续生成总结。' : '本轮搜源尚未完成，已核验观点仍可在关注池阅读。'
              : sync?.state === 'waiting_daily'
                ? '下一次公开搜源已进入队列，完成后会自动输出新的总结结论。'
                : '首轮公开搜源已进入队列，开始后会自动完成核验并在此输出总结结论。';
  return <div className="space-y-4">
    <div role="group" aria-label="话题操作" className="flex flex-wrap items-center gap-2">
      <button type="button" className={primary} disabled={!config?.data || busy || topics.length >= 5} onClick={() => openForm({ kind: 'create' })}>新增话题</button>
      <button type="button" className={button} onClick={refresh}>刷新关注池</button>
      {!!topics.length && <button type="button" className={toggleButton} aria-pressed={section === 'manage'} onClick={() => changeNavigation({ section: 'manage', page: 1 })}>话题管理</button>}
      <span className={quiet}>{topics.length} / 5 个话题</span>
    </div>
    <ErrorLine>{config?.error}</ErrorLine>
    {!form && <ErrorLine>{actionError}</ErrorLine>}
    {availability === 'worker_disabled' && <p role="status" className={`${surface} ${quiet} p-3`}>自动搜源已暂停，历史观点仍可阅读。</p>}
    {availability === 'search_unconfigured' && <p role="status" className={`${surface} ${quiet} p-3`}>公开搜源或分析服务尚未配置，历史观点仍可阅读。</p>}
    {availability === 'provider_unavailable' && <p role="status" className={`${surface} ${quiet} p-3`}>暂时无法读取搜源或分析配置，历史观点仍可阅读。</p>}
    {!config && <p role="status" className={quiet}>正在读取话题…</p>}
    {firstAdd && <div className={`${surface} p-5`}><h2 className="font-semibold">还没有关注话题。</h2><p className={`mt-1 ${quiet}`}>先添加一个想长期追踪的问题，例如「比特币的价格 / 发展预测」。保存后立即安排首轮公开搜源，核验完成后自动生成总结结论；可离开页面，后台继续执行。</p></div>}
    {!!topics.length && <>
      <nav aria-label="话题功能" className="flex flex-wrap gap-2">{(Object.keys(sectionLabels) as (keyof typeof sectionLabels)[]).map(key => <button key={key} type="button" className={toggleButton} aria-pressed={section === key} onClick={() => changeNavigation({ section: key, page: 1 })}>{sectionLabels[key]}</button>)}</nav>
      {section === 'manage' ? <section aria-label="已配置话题" className="space-y-3">{topics.map(item => <article key={item.id} className={`${surface} p-4 space-y-2`}>
        <div className="font-medium [overflow-wrap:anywhere]">{item.query}</div>
        <p className={quiet}>{item.enabled ? '追踪中' : '已暂停，保留历史'}{item.rulesChangedAt && ` · 规则更新于 ${topicTime(item.rulesChangedAt)}`}</p>
        <div className="flex flex-wrap gap-2"><button className={button} disabled={busy} onClick={() => openForm({ kind: 'edit', topic: item })}>编辑</button>
          <button className={button} disabled={busy} onClick={() => void perform(signal => apiPatch<{ topic: TopicSubscription }>(`/api/topics/${item.id}`, { enabled: !item.enabled }, { signal }), result => saveInList(result.topic))}>{item.enabled ? '暂停' : '恢复'}</button>
          <button className={button} disabled={busy} onClick={() => openForm({ kind: 'delete', topic: item })}>删除</button></div>
      </article>)}</section> : <>
        <ErrorLine>{daily?.error}</ErrorLine>
        {sync && <TopicSync sync={sync} day={dayQuery} liveDay={liveDay} active={canUpdate}
          receivedAt={daily?.receivedAt} stale={!!daily?.error}
          refreshMs={activePoolPolling ? activeFeedPollMs : shouldPoll ? topicPollMs : undefined} todayCount={feed?.error ? undefined : todayCount}
          onToday={section === 'analysis' || scope !== 'today' ? showToday : undefined} />}
        {allTopics && <section aria-label="全部话题同步状态" className={`${surface} px-3 py-2.5 sm:px-4`}>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-sm font-semibold">今日话题同步状态</h2>
            {todayCount !== undefined && <span className={quiet}>今日新增 {todayCount} 条</span>}
            {shouldPoll && <span className={quiet}>每 30 秒自动更新</span>}
          </div>
          <ul className="mt-1 divide-y divide-slate-100 dark:divide-slate-800">
            {topics.map(topic => <TopicSyncOverviewRow key={topic.id} topic={topic} today={today} available={availability === 'ready'}
              revision={topic.enabled ? liveRevision : revision} onSelect={selectTopic} />)}
          </ul>
        </section>}
        <div className="flex flex-wrap items-end gap-3">
          <label className={`min-w-0 w-full sm:w-72 ${quiet}`}>筛选话题<select className={field} value={topicId ?? ''} onChange={event => selectTopic(event.target.value)}>
            {section === 'pool' && <option value="">全部话题</option>}{topics.map(item => <option key={item.id} value={item.id}>{item.query}</option>)}
          </select></label>
          {section === 'pool' ? <div role="group" aria-label="按入池范围筛选" className="flex flex-wrap gap-2">{(Object.keys(scopeLabels) as TopicFeedScope[]).map(key => <button key={key} type="button" aria-pressed={scope === key} className={toggleButton} onClick={() => changeNavigation({ scope: key, page: 1 })}>{scopeLabels[key]}</button>)}</div>
            : section === 'analysis' ? <label className={quiet}>总结日期（北京时间）<input type="date" className={field} max={today} value={dayQuery} onChange={event => changeNavigation({ day: event.target.value === today ? '' : event.target.value })} /></label>
              : <span className={quiet}>观点范围按首次入池日期筛选</span>}
        </div>
        {section === 'pool' ? <section aria-label="关注池观点" className="space-y-3">
          <div role="search" aria-label="关注池关键词检索" className="flex flex-wrap items-end gap-2">
            <label className={`min-w-0 flex-1 ${quiet}`}>检索已入池观点
              <input type="search" aria-describedby="topic-pool-search-help" className={field} value={searchDraft}
                placeholder="发言人、摘要、原文或来源标题" maxLength={TOPIC_FEED_KEYWORD_MAX}
                onChange={event => setSearchDraft(event.target.value)}
                onCompositionStart={() => setComposingSearch(true)} onCompositionEnd={() => setComposingSearch(false)} />
            </label>
            {searchDraft && <button type="button" className={button} onClick={() => {
              setSearchDraft('');
              setComposingSearch(false);
              changeNavigation({ keyword: '', page: 1, pageDay: today });
            }}>清空检索</button>}
            <p id="topic-pool-search-help" className={`w-full ${quiet}`}>只检索当前筛选范围内已核验入池的观点，不会触发联网抓取。</p>
          </div>
          <ErrorLine>{feed?.error}</ErrorLine>
          {feed?.error && feed.receivedAt && <p className={quiet}>暂显示上次成功结果 · <time dateTime={feed.receivedAt}>{topicTime(feed.receivedAt)}</time>（北京时间）</p>}
          {!feed && <p role="status" className={quiet}>{keyword ? '正在检索已入池观点…' : '正在读取关注池…'}</p>}
          {keyword && !!feed?.data?.total && <p role="status" className={quiet}>匹配 {feed.data.total} 条观点</p>}
          {feed?.data?.total === 0 && !feed.error && <div className={`${surface} ${quiet} space-y-2 p-4`}>
            <p>{noResults}</p>
            {scope === 'today' && sync?.latest && sync.latest.day === today && sync.latest.discovered > 0 && (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                今日已从公开渠道检索到 {sync.latest.discovered} 条线索（核验未通过 {sync.latest.blocked} 条），暂无同时满足「可信发布日期 + 本人原话」的新观点入池。
              </p>
            )}
            {scope !== 'history' && <button type="button" className={button} onClick={() => changeNavigation({ scope: 'history', page: 1 })}>查看历史观点</button>}
          </div>}
          {feed?.data?.items.map(item => <article key={item.evidenceKey} className={`${surface} space-y-2 p-4`}>
            <EvidenceContent item={item} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <ul aria-label="命中话题" className="flex flex-wrap gap-1">{item.topics.map(topic => <li key={topic.entryId} className="rounded-md bg-slate-100 px-2 py-1 text-xs [overflow-wrap:anywhere] dark:bg-slate-800">{topic.query}{!topic.usesCurrentRule && ' · 旧规则'}</li>)}</ul>
              {item.isRead ? <span className={quiet}>已读</span> : <button className={button} disabled={busy} onClick={() => void perform(signal => apiPost('/api/topics/read', { items: item.topics.map(({ topicId, entryId }) => ({ topicId, entryId })) }, { signal }), () => {
                if (scope === 'unread' && feed.data?.items.length === 1 && page > 1) {
                  setNavigation(value => value.section === 'pool' && value.scope === scope && value.selected === selected && value.page === page
                    ? { ...value, page: page - 1 } : value);
                }
              })}>标记已读</button>}
            </div>
          </article>)}
          {feed?.data && (page > 1 || feed.data.total > 25) && <div className="flex flex-wrap items-center gap-2"><button className={button} disabled={page <= 1} onClick={() => goToPage(page - 1)}>上一页</button>
            <span className={quiet}>第 {page} 页 · 共 {feed.data.total} 条</span><button className={button} disabled={page * 25 >= feed.data.total} onClick={() => goToPage(page + 1)}>下一页</button></div>}
        </section> : section === 'analysis' ? <section aria-label="话题总结结论" className={`${surface} space-y-3 p-4`}>
          <h2 className="font-semibold">话题总结结论</h2><p className={quiet}>AI 基于本轮已核验材料归纳；未找到证据的结论不会补写，内容不是平台预测或投资建议。</p>
          {!daily && <p role="status" className={quiet}>正在读取抓取进度与总结结论…</p>}
          {analysisDeferred && <p role="status" className={quiet}>总结因今日额度用尽而延后。{analysis?.lastGood ? '以下保留上一次成功结果。' : '已核验观点仍可在关注池阅读。'}</p>}
          {!analysisDeferred && analysis?.state === 'failed' && <p role="status" className={quiet}>{analysis.lastGood
            ? analysis.retryPending && canUpdate && liveDay ? '本轮总结暂未生成，以下为上一次成功结果；系统会自动重试。' : '本轮总结暂未更新，以下为上一次成功结果。'
            : availability !== 'ready' && liveDay ? '自动总结当前不可用，已核验观点仍可在关注池阅读。'
              : analysis.retryPending && canUpdate && liveDay ? '总结暂未生成，系统会自动重试；已核验观点仍可在关注池阅读。' : '本轮总结暂未生成，已核验观点仍可在关注池阅读。'}</p>}
          {!analysisDeferred && analysis?.state === 'waiting' && <p role="status" className={quiet}>{analysisWaitingText}</p>}
          {analysis?.state === 'empty' && <p role="status" className={quiet}>{currentCoverage
            ? `${currentCoverage}，暂无足够的已核验观点生成总结。`
            : liveDay && confirmedNoUpdates ? '本轮没有新增可核验观点，因此不生成无证据结论。' : '所选日期暂无可归纳的已核验观点。'}</p>}
          {analysis?.lastGood && <>
            <p className={quiet}>生成于 {topicTime(analysis.lastGood.generatedAt)}（北京时间）{analysis.lastGood.truncated && ' · 仅基于近期可用样本'}</p>
            <ol className="divide-y divide-slate-200 dark:divide-slate-800">{analysis.lastGood.highlights.map((item, index) => <li key={index} className="space-y-2 py-3">
              <p className="text-sm font-semibold">{item.aspect} · {topicHighlightLabel[item.kind]}</p><blockquote className="text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{item.text}</blockquote>
              <div className="flex flex-wrap gap-2">{item.evidenceIds.map((entryId, i) => <button key={entryId} className={button} onClick={() => topicId && setRef({ topicId, entryId })}>查看证据 {i + 1}</button>)}</div>
            </li>)}</ol>
          </>}
        </section> : <TopicPerspectives read={perspectives} range={perspectiveRange} mode={perspectiveMode}
          onRange={range => changeNavigation({ perspectiveRange: range })} onMode={mode => changeNavigation({ perspectiveMode: mode })}
          onEvidence={entryId => topicId && setRef({ topicId, entryId })} />}
      </>}
    </>}
    {form && <WorkspaceDialog label={form.kind === 'delete' ? '删除话题' : form.kind === 'edit' ? '编辑话题' : '新增话题'} className="items-center justify-center p-4" onClose={() => !busy && openForm(null)}>
      <div className={dialogPanel}>
        {form.kind === 'delete' ? <div className="space-y-3"><h2 className="font-semibold">删除这个话题？</h2><p className={quiet}>「{form.topic.query}」及其关注池、已读和分析将被删除，此操作不能撤销。</p>
          <ErrorLine>{actionError}</ErrorLine><div className="flex flex-wrap gap-2"><button className={button} disabled={busy} onClick={() => openForm(null)}>取消</button>
            <button className={primary} disabled={busy} onClick={() => void perform(signal => apiDelete(`/api/topics/${form.topic.id}`, { signal }), () => {
              applyConfig(data => ({ ...data, topics: data.topics.filter(item => item.id !== form.topic.id) }));
              openForm(null);
              changeNavigation({ selected: '', section: 'pool', page: 1 });
            })}>确认删除</button></div></div>
          : <form onSubmit={submit} className="space-y-3"><h2 className="font-semibold">{form.kind === 'edit' ? '编辑话题' : '新增话题'}</h2>
            <p className={quiet}>{privacy}</p>
            <label className={`block ${quiet}`}>我想追踪<input className={field} name="query" required maxLength={240} autoFocus defaultValue={formTopic?.query} placeholder="例如：比特币的价格 / 发展预测" /></label>
            <label className={`block ${quiet}`}>同义词（可选）<input className={field} name="aliases" defaultValue={formTopic?.aliases.join('，')} placeholder="最多 8 项，用逗号分隔，例如 BTC，Bitcoin" /></label>
            <label className={`block ${quiet}`}>排除词（可选）<input className={field} name="excludes" defaultValue={formTopic?.excludes.join('，')} placeholder="最多 8 项，用逗号分隔" /></label>
            {formTopic && <p className={quiet}>修改规则后，历史条目保留，后续按新规则收录。</p>}
            <ErrorLine>{actionError}</ErrorLine><div className="flex flex-wrap gap-2"><button type="submit" disabled={busy} className={primary}>保存并开始追踪</button><button type="button" disabled={busy} className={button} onClick={() => openForm(null)}>取消</button></div>
          </form>}
      </div>
    </WorkspaceDialog>}
    {ref && <WorkspaceDialog label="观点证据" className="items-center justify-center p-4" onClose={() => setRef(null)}>
      <div className={`${dialogPanel} space-y-3`}><div className="flex items-center justify-between"><h2 className="font-semibold">观点证据</h2><button className={button} onClick={() => setRef(null)}>关闭</button></div>
        <ErrorLine>{evidence?.error}</ErrorLine>{!evidence && <p className={quiet} role="status">正在读取原文证据…</p>}{evidence?.data && <EvidenceContent item={evidence.data.item} />}
      </div>
    </WorkspaceDialog>}
  </div>;
}

function TopicWatchSession({ active }: { active: boolean }) {
  // Preserve only navigation in memory; leaving the tab tears down reads and dialogs.
  const [navigation, setNavigation] = useState(initialNavigation);
  return active ? <TopicFollow navigation={navigation} setNavigation={setNavigation} /> : null;
}

export function TopicWatchView({ active }: { active: boolean }) {
  const { user, loading, openAuthModal } = useAuth();
  return <div hidden={!active} className="mx-auto max-w-4xl space-y-4 py-2">
    <header className="space-y-1"><p className={`inline-flex items-center gap-2 ${quiet}`}><BellPlus size={16} aria-hidden="true" /> 个人投研</p>
      <h1 className="text-2xl font-bold">话题追踪</h1><p className={quiet}>追踪一个问题，不局限于站内人物。公开来源核验后自动进入个人关注池；这不是全网覆盖，也不保证每天有新增。</p></header>
    {user ? <TopicWatchSession key={`${user.authProvider}:${user.uid}`} active={active} /> : loading ? <p className={quiet} role="status">正在检查登录…</p> :
      <section className={`${surface} space-y-3 p-5`}><h2 className="font-semibold">让关注的问题每天更新</h2><p className={quiet}>保存话题后立即安排首轮公开搜源，完成后自动生成总结结论；之后每天 09:00 后继续追踪官网、机构和媒体的新观点。</p>
        <button className={primary} onClick={openAuthModal}>登录后开始追踪</button></section>}
  </div>;
}
