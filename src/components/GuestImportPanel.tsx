import { useState } from 'react';
import { useResearchWorkspace } from '../context/ResearchWorkspaceContext.tsx';
import { apiPost } from '../lib/api.ts';
import type { ResearchNotebookRecord } from '../types/research.ts';

const booksKey = 'listen_leaders_guest_notebooks_v1';
const watchKey = 'listen_leaders_guest_watchlist_v1';

function readSnapshot() {
  const booksText = localStorage.getItem(booksKey);
  const watchText = localStorage.getItem(watchKey);
  const books = JSON.parse(booksText || '[]') as ResearchNotebookRecord[];
  const watchlist = JSON.parse(watchText || '{"leaderIds":[],"domains":[]}') as { leaderIds: string[]; domains: string[] };
  return { books, watchlist, booksText, watchText };
}

export function GuestImportPanel({ account }: { account: string }) {
  const { refreshWorkspace } = useResearchWorkspace();
  const [data] = useState(() => { try { return readSnapshot(); } catch { return null; } });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [imported, setImported] = useState(false);
  if (!data || !(data.books.length + data.watchlist.leaderIds.length + data.watchlist.domains.length)) return null;
  const counts = `${data.books.length} 本笔记、${data.watchlist.leaderIds.length} 位关注人物、${data.watchlist.domains.length} 个关注赛道`;

  async function submit() {
    if (!data || busy || imported) return;
    setBusy(true);
    setError('');
    let saved = false;
    try {
      await refreshWorkspace(async () => {
        let deviceId = localStorage.getItem('bigold_guest_device');
        if (!deviceId) {
          deviceId = crypto.randomUUID();
          localStorage.setItem('bigold_guest_device', deviceId);
        }
        await apiPost('/api/workspace/import', {
          deviceId, watchlist: data.watchlist,
          notebooks: data.books.map(book => ({ ...book, items: book.items.map(({ viewpoint, ...item }) => item) })),
        });
        saved = true;
        setImported(true);
        try {
          // Preserve edits made in another tab while the request was in flight.
          if (localStorage.getItem(booksKey) === data.booksText) localStorage.removeItem(booksKey);
          if (localStorage.getItem(watchKey) === data.watchText) localStorage.removeItem(watchKey);
        } catch {
          // A storage restriction cannot undo the successful import.
        }
      });
    } catch (err) {
      setError(saved ? '资料已导入，但工作区刷新失败。请重试刷新，无需重新导入。' :
        `${err instanceof Error ? err.message : '导入失败，请重试。'} 本机资料未删除。`);
    } finally {
      setBusy(false);
    }
  }

  async function retryRefresh() {
    setBusy(true);
    setError('');
    try {
      await refreshWorkspace();
    } catch {
      setError('资料已导入，但工作区刷新失败。请重试刷新，无需重新导入。');
    } finally {
      setBusy(false);
    }
  }

  return <div className="rounded-lg border p-4 text-xs space-y-2">
    {imported ? <p role="status">已导入当前账号：{counts}。{busy ? '正在刷新工作区…' : ''}</p> : <>
      <p>此设备有 {counts}。</p>
      <button type="button" className="font-semibold text-blue-700 dark:text-blue-400" disabled={busy} onClick={() => void submit()}>
        {busy ? '正在导入…' : '确认导入当前账号 · ' + account}
      </button>
    </>}
    {error && <p role="alert">{error}</p>}
    {imported && error && <button type="button" className="font-semibold text-blue-700 dark:text-blue-400" onClick={() => void retryRefresh()}>
      重试刷新工作区
    </button>}
  </div>;
}
