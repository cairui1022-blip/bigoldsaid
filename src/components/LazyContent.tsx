import { Component, Suspense, useEffect, useState, type ReactNode } from 'react';
import { useLanguage } from '../context/LanguageContext.tsx';
import { WorkspaceDialog } from './WorkspaceDialog.tsx';

class ContentBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function LazyContent({ children, onClose, onReturnHome, hideFallback = false }: {
  children: ReactNode;
  onClose?: () => void;
  onReturnHome?: () => void;
  hideFallback?: boolean;
}) {
  const { t } = useLanguage();
  const wrap = (failed: boolean) => {
    const loadingLabel = onClose ? t('正在加载窗口…', 'Loading dialog…') : t('正在加载页面…', 'Loading page…');
    const label = failed ? t('暂时无法打开此内容。', 'This content could not be opened.') : loadingLabel;
    const panel = (
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
        <p role={failed ? 'alert' : 'status'}>{label}</p>
        {(failed || onClose || onReturnHome) && (
          <div className="mt-3 flex flex-wrap items-center gap-4">
            {failed && (
              <button type="button" className="font-medium underline" onClick={() => window.location.reload()}>
                {t('刷新页面', 'Reload page')}
              </button>
            )}
            {onClose && <button type="button" className="underline" onClick={onClose}>{t('关闭', 'Close')}</button>}
            {onReturnHome && <button type="button" className="underline" onClick={onReturnHome}>{t('返回用户端', 'User App')}</button>}
          </div>
        )}
      </div>
    );
    return onClose
      ? <WorkspaceDialog label={label} className="items-center justify-center p-4" onClose={onClose}>{panel}</WorkspaceDialog>
      : panel;
  };

  return (
    <ContentBoundary fallback={hideFallback ? null : wrap(true)}>
      <Suspense fallback={hideFallback ? null : wrap(false)}>{children}</Suspense>
    </ContentBoundary>
  );
}

export function LazyDialog({ open, onClose, children }: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const [opened, setOpened] = useState(open);
  useEffect(() => {
    if (open) setOpened(true);
  }, [open]);
  // Once loaded, keep the original component's draft, selection, and close lifecycle.
  if (!open && !opened) return null;
  return <LazyContent onClose={onClose} hideFallback={!open}>{children}</LazyContent>;
}
