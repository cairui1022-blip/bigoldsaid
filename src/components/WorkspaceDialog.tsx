import { useLayoutEffect, useRef, type ReactNode } from 'react';

let openDialogCount = 0;
let previousOverflow = '';

export function WorkspaceDialog({ label, className, onClose, children, open = true }: {
  label: string;
  className: string;
  onClose: () => void;
  children: ReactNode;
  open?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    dialog?.showModal();
    if (openDialogCount === 0) {
      previousOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = 'hidden';
    }
    openDialogCount += 1;
    return () => {
      dialog?.close();
      openDialogCount = Math.max(0, openDialogCount - 1);
      if (openDialogCount === 0) {
        document.documentElement.style.overflow = previousOverflow;
      }
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-label={label}
      aria-modal="true"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      className={`fixed inset-0 m-0 h-full w-full max-h-none max-w-none overscroll-none bg-transparent p-0 open:flex text-slate-900 dark:text-slate-100 backdrop:bg-slate-950/50 ${className}`}
    >
      {children}
    </dialog>
  );
}
