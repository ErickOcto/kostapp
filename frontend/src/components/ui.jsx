import { useCallback, useEffect, useRef, useState } from 'react';
import { STATUS } from '../lib/format';

// ---------- Icons (inline SVG) ----------
const paths = {
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  door: 'M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M3 21h18M14 12h.01',
  users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  card: 'M2 7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM2 10h20',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16M21 21l-4.35-4.35',
  plus: 'M12 5v14M5 12h14',
  upload: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12',
  check: 'M20 6 9 17l-5-5',
  x: 'M18 6 6 18M6 6l12 12',
  menu: 'M3 6h18M3 12h18M3 18h18',
};

export function Icon({ name, size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

// inverse: white mark on teal (auth hero). dark: teal mark, white text (sidebar).
export function Logo({ inverse = false, dark = false }) {
  return (
    <div className={`logo ${inverse ? 'logo--inverse' : ''} ${dark ? 'logo--dark' : ''}`}>
      <span className="logo__mark"><Icon name="home" size={16} /></span>
      <span className="logo__text">KostApp</span>
    </div>
  );
}

// ---------- Status badge (dot + label, never colour alone) ----------
export function Badge({ status, label }) {
  const s = STATUS[status] || { label: label || status, tone: 'neutral' };
  return <span className={`badge badge--${s.tone}`}>{label || s.label}</span>;
}

// ---------- Buttons ----------
export function Button({ variant = 'primary', size, block, className = '', ...props }) {
  const cls = ['btn', `btn--${variant}`, size && `btn--${size}`, block && 'btn--block', className].filter(Boolean).join(' ');
  return <button type="button" className={cls} {...props} />;
}

// ---------- Modal (native <dialog>, closes on Escape) ----------
export function Modal({ open, title, onClose, children, footer, width = 440 }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="modal" style={{ width }} onClose={onClose} onCancel={onClose}>
      {open && (
        <>
          <div className="modal__head">
            <h3>{title}</h3>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
          </div>
          <div className="modal__body">{children}</div>
          {footer && <div className="modal__foot">{footer}</div>}
        </>
      )}
    </dialog>
  );
}

export function ConfirmModal({ open, title, message, confirmLabel = 'Confirm', danger, busy, onConfirm, onClose }) {
  return (
    <Modal open={open} title={title} onClose={onClose}
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button variant={danger ? 'danger' : 'primary'} disabled={busy} onClick={onConfirm}>{busy ? 'Working…' : confirmLabel}</Button>
      </>}>
      <p className="muted">{message}</p>
    </Modal>
  );
}

// ---------- Form field ----------
export function Field({ label, error, hint, children }) {
  return (
    <label className="field">
      <span className="field__label">{label}</span>
      {children}
      {hint && !error && <span className="field__hint">{hint}</span>}
      {error && <span className="field__error">{error}</span>}
    </label>
  );
}

// ---------- Search + segmented tabs ----------
export function SearchInput({ value, onChange, placeholder }) {
  return (
    <div className="search">
      <Icon name="search" />
      <input type="search" value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export function Tabs({ value, onChange, options }) {
  return (
    <div className="tabs" role="tablist">
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={value === o.value}
          className={value === o.value ? 'is-active' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ---------- Toast ----------
export function useToast() {
  const [toast, setToast] = useState(null);
  const show = useCallback((message, tone = 'success') => {
    setToast({ message, tone, id: Date.now() });
  }, []);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);
  const node = toast ? <div className={`toast toast--${toast.tone}`} role="status">{toast.message}</div> : null;
  return [node, show];
}

// ---------- Data loading hook ----------
export function useResource(loader, deps) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      setState({ data: await loader(), loading: false, error: null });
    } catch (e) {
      setState({ data: null, loading: false, error: e.message });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}

export function TableState({ loading, error, empty, colSpan, emptyText = 'Nothing here yet.' }) {
  let content = null;
  if (loading) content = 'Loading…';
  else if (error) content = <span className="text-danger">{error}</span>;
  else if (empty) content = emptyText;
  if (!content) return null;
  return <tr><td colSpan={colSpan} className="table__state">{content}</td></tr>;
}

export function Footnote() {
  return (
    <footer className="footnote">
      <span>Sample data loaded from in-memory JSON — replace with a database before production.</span>
      <span>KostApp · Boarding house management</span>
    </footer>
  );
}
