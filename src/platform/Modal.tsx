import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { controlLabel, useT } from './i18n';

export function Modal({ title, close, children, className = '', restoreFocus = true }: {
  title: string; close: () => void; children: ReactNode; className?: string; restoreFocus?: boolean;
}) {
  const t = useT();
  const localizedTitle = controlLabel(t, title);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    dialog?.showModal();
    dialog?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    return () => {
      dialog?.close();
      if (restoreFocus && previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, [restoreFocus]);
  return <dialog ref={ref} className={'op-dialog ' + className} aria-label={localizedTitle}
    onCancel={event => { event.preventDefault(); close(); }}
    onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className="op-dialog-body">
      <div className="op-modal-header"><h2>{localizedTitle}</h2><button type="button" aria-label={t('Close {title}', { title: localizedTitle })} onClick={close}><X size={18} /></button></div>
      {children}
    </div>
  </dialog>;
}
