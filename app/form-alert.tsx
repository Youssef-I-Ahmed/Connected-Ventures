'use client';
// The contact form's alert: a small card that rises at the bottom of the screen in the site's own colours.
// One card for every state: check the fields, sending, sent, could not send. Styles: form-alert.css.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';

export type FormAlertState = { kind: 'check' | 'sending' | 'sent' | 'failed'; title: string; text: string; email?: string };

const never = () => () => {};

export default function FormAlert({ alert, onClose, closeLabel }: { alert: FormAlertState | null; onClose: () => void; closeLabel: string }) {
  const mounted = useSyncExternalStore(never, () => true, () => false); // the server has no body to put it in
  const [last, setLast] = useState(alert);
  if (alert && alert !== last) setLast(alert); // kept while the card slides away
  useEffect(() => {
    if (!alert || alert.kind === 'sending') return;
    const timer = setTimeout(onClose, alert.kind === 'sent' ? 6000 : 9000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alert]);
  if (!mounted) return null;
  return createPortal(
    <div className={`form-alert${alert ? ' is-on' : ''}`} data-kind={last?.kind} role="status" aria-live="polite">
      {last && (
        <>
          <span className="form-alert-icon" aria-hidden="true">
            {last.kind === 'sending' ? <i /> : (
              <svg viewBox="0 0 24 24"><path d={last.kind === 'sent' ? 'M5 12.5l4.5 4.5L19 7.5' : 'M12 7v6M12 17h.01'} /></svg>
            )}
          </span>
          <div className="form-alert-body">
            <b>{last.title}</b>
            <p>{last.text}{last.email && <> <a href={`mailto:${last.email}`} dir="ltr">{last.email}</a></>}</p>
          </div>
          {last.kind !== 'sending' && (
            <button type="button" className="form-alert-close" aria-label={closeLabel} onClick={onClose}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          )}
        </>
      )}
    </div>,
    document.body,
  );
}
