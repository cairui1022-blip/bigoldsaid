import React, { useEffect, useMemo, useState } from 'react';
import { useResearchWorkspace } from '../context/ResearchWorkspaceContext.tsx';
import { formatDateShort } from '../lib/format.ts';
import { DOMAIN_TAGS } from '../lib/constants.ts';
import { matchesLeaderQuery } from '../lib/leaderSearch.ts';
import type { DomainTag, LeaderRecord, ResearchNotebookRecord, ViewpointRecord } from '../types/research.ts';

interface Props {
  notebook: ResearchNotebookRecord;
  leaders: LeaderRecord[];
  viewpoints: ViewpointRecord[];
  onSelectEvidence: (viewpoint: ViewpointRecord) => void;
}

export function NotebookTrackingPanel({ notebook, leaders, viewpoints, onSelectEvidence }: Props) {
  const { updateNotebook, addItemToNotebook } = useResearchWorkspace();
  const rule = notebook.tracking;
  const [editing, setEditing] = useState(false);
  const [leaderIds, setLeaders] = useState<string[]>(rule?.leaderIds ?? []);
  const [domains, setDomains] = useState<DomainTag[]>(rule?.domains ?? [notebook.domainTag]);
  const [keyword, setKeyword] = useState(rule?.keyword ?? '');
  const [leaderFilter, setLeaderFilter] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Reset form state cleanly whenever the user switches notebooks or updates tracking rules
  useEffect(() => {
    setEditing(false);
    setLeaderFilter('');
    setError('');
    setLeaders(notebook.tracking?.leaderIds ?? []);
    setDomains(notebook.tracking?.domains ?? [notebook.domainTag]);
    setKeyword(notebook.tracking?.keyword ?? '');
  }, [notebook.id, notebook.domainTag, notebook.tracking]);

  const filteredLeaders = useMemo(
    () => leaders.filter((l) => matchesLeaderQuery(l, leaderFilter)),
    [leaders, leaderFilter]
  );

  const read = new Set([...(notebook.readIds ?? []), ...notebook.items.map((item) => item.viewpointId)]);
  const unread = rule
    ? viewpoints
        .filter(
          (v) =>
            v.createdAt > rule.since &&
            !read.has(v.id) &&
            (!rule.leaderIds.length || rule.leaderIds.includes(v.leaderId)) &&
            (!rule.domains.length || rule.domains.includes(v.domainTag)) &&
            [v.summary, v.evidenceQuote, v.source?.title]
              .join(' ')
              .toLowerCase()
              .includes(rule.keyword.toLowerCase())
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    : [];

  async function save(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch {
      setError('保存失败，请重试。');
    } finally {
      setBusy(false);
    }
  }

  const control =
    'rounded-md border border-slate-300 bg-white px-2 py-1 text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-5 text-xs space-y-3 dark:bg-[#11141B] dark:border-slate-800">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-900 dark:text-slate-100">
          新证据{rule && ` · ${unread.length} 条待阅读`}
        </h3>
        <button
          type="button"
          className={control}
          onClick={() => setEditing(!editing)}
        >
          {editing ? '收起设置' : rule ? '追踪设置' : '开启追踪'}
        </button>
      </div>

      {editing && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void save(async () => {
              await updateNotebook(notebook.id, {
                tracking: {
                  since: rule?.since ?? new Date().toISOString(),
                  leaderIds,
                  domains,
                  keyword: keyword.trim(),
                },
              });
              setEditing(false);
            });
          }}
        >
          <label className="block space-y-1">
            <span className="text-slate-600 dark:text-slate-300">关键词</span>
            <input
              className={`${control} ml-2`}
              maxLength={150}
              placeholder="全部关键词"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </label>
          <fieldset>
            <legend className="text-slate-600 dark:text-slate-300">
              赛道 · 可多选，留空查看全部
            </legend>
            <div className="flex flex-wrap gap-2 mt-2">
              {DOMAIN_TAGS.map((d) => (
                <label key={d} className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={domains.includes(d)}
                    onChange={(e) =>
                      setDomains(e.target.checked ? [...domains, d] : domains.filter((x) => x !== d))
                    }
                  />
                  <span>{d}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <details>
            <summary className="cursor-pointer text-slate-700 dark:text-slate-200">
              人物 · 已选 {leaderIds.length} 位，留空查看全部
            </summary>
            <div className="mt-2 space-y-2">
              <input
                type="search"
                value={leaderFilter}
                onChange={(e) => setLeaderFilter(e.target.value)}
                placeholder="筛选人物（中英文姓名、公司或别名如 木头姐 / V神）…"
                className={`${control} w-full`}
              />
              <div className="max-h-44 overflow-y-auto rounded-md border border-slate-200 dark:border-slate-800 p-2.5 flex flex-wrap gap-x-3 gap-y-2">
                {filteredLeaders.length === 0 ? (
                  <p className="text-slate-400">未找到匹配人物</p>
                ) : (
                  filteredLeaders.map((l) => (
                    <label key={l.id} className="inline-flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={leaderIds.includes(l.id)}
                        onChange={(e) =>
                          setLeaders(
                            e.target.checked
                              ? [...leaderIds, l.id]
                              : leaderIds.filter((x) => x !== l.id)
                          )
                        }
                      />
                      <span>{l.nameCn ? `${l.nameCn} · ${l.name}` : l.name}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
          </details>
          <div className="flex items-center gap-3">
            <button type="submit" className={control} disabled={busy}>
              保存追踪条件
            </button>
            {rule && (
              <button
                type="button"
                className="text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
                disabled={busy}
                onClick={() =>
                  void save(async () => {
                    await updateNotebook(notebook.id, { tracking: null });
                    setEditing(false);
                  })
                }
              >
                关闭追踪
              </button>
            )}
          </div>
        </form>
      )}

      {rule && !unread.length && (
        <p className="text-slate-500 dark:text-slate-400">
          暂无未读材料。符合条件的新入库观点会出现在这里。
        </p>
      )}

      {unread.map((v) => (
        <article
          key={v.id}
          className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-2"
        >
          <p className="text-slate-500 dark:text-slate-400">
            {v.leader.nameCn ? `${v.leader.nameCn} · ${v.leader.name}` : v.leader.name} · 发言{' '}
            {v.sourcePublishedDate ?? formatDateShort(v.publishedAt)} · 入库{' '}
            {formatDateShort(v.createdAt)}
          </p>
          <button
            type="button"
            className="text-left text-blue-700 dark:text-blue-400 hover:underline font-medium"
            onClick={() => onSelectEvidence(v)}
          >
            {v.summary}
          </button>
          <div className="flex flex-wrap gap-2">
            {['支持', '反驳', '待判断'].map((judgment) => (
              <button
                type="button"
                key={judgment}
                disabled={busy}
                className={control}
                onClick={() =>
                  void save(() =>
                    addItemToNotebook(notebook.id, {
                      itemType: 'viewpoint',
                      viewpointId: v.id,
                      viewpoint: v,
                      title: v.summary.slice(0, 180),
                      excerpt: v.evidenceQuote.slice(0, 8000),
                      personalNote: judgment,
                      metadata: { judgment },
                    })
                  )
                }
              >
                {judgment} · 纳入笔记
              </button>
            ))}
            <button
              type="button"
              disabled={busy}
              className="text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
              onClick={() => void save(() => updateNotebook(notebook.id, { markReadId: v.id }))}
            >
              标为已读
            </button>
          </div>
        </article>
      ))}
      {error && (
        <p role="alert" className="text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </section>
  );
}
