import React, { useEffect, useRef } from 'react';
import { useLang } from './lang.jsx';

export const today = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
export const addDays = (date, n) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
export const money = (paise = 0) => `${paise < 0 ? '−' : ''}₹${(Math.abs(paise) / 100).toLocaleString('en-IN')}`;
export const toPaise = (v) => Math.round((Number(String(v).replace(/[^\d.]/g, '')) || 0) * 100);
export const newId = () => crypto.randomUUID();
export const prettyPhone = (p = '') => p.replace(/^\+91(\d{5})(\d{5})$/, '$1 $2');
export const METHODS = [['cash', 'Cash', 'नकद'], ['upi', 'UPI', 'UPI'], ['cheque', 'Cheque', 'चेक'], ['card', 'Card', 'कार्ड'], ['bank', 'Bank transfer', 'बैंक ट्रांसफ़र']];

export function useDates() {
  const { lang, t } = useLang();
  return (date) => {
    if (!date) return '';
    if (date === today()) return t('Today', 'आज');
    if (date === addDays(today(), -1)) return t('Yesterday', 'कल (बीता)');
    if (date === addDays(today(), 1)) return t('Tomorrow', 'कल (आने वाला)');
    return new Date(`${date}T12:00:00Z`).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };
}

export function Sheet({ title, close, children }) {
  const { t } = useLang();
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; if (!d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} className="sheet" aria-label={title} onCancel={(e) => { e.preventDefault(); close(); }}>
      <div className="sheet-head"><h2>{title}</h2><button type="button" className="plain" onClick={close}>{t('Close', 'बंद करें')}</button></div>
      {children}
    </dialog>
  );
}

export const Field = ({ label, hint, children }) => <label className="field"><span>{label}{hint && <small>{hint}</small>}</span>{children}</label>;

export function Choice({ label, options, value, onChange }) {
  return (
    <fieldset className="choice"><legend>{label}</legend>
      <div>{options.map(([id, text]) => <button type="button" key={id} aria-pressed={value === id} onClick={() => onChange(value === id ? '' : id)}>{text}</button>)}</div>
    </fieldset>
  );
}

export const Problem = ({ children }) => (children ? <p className="problem" role="alert">{children}</p> : null);

export function useProblem() {
  const { t } = useLang();
  return (e) => {
    if (e?.status === 403) return t('You do not have permission for this. Ask the manager.', 'आपको इसकी अनुमति नहीं है। मैनेजर से पूछें।');
    if (e?.status && e.status < 500) return e.message;
    return t('Not saved. Check the internet and try again.', 'सेव नहीं हुआ। इंटरनेट देखकर दोबारा कोशिश करें।');
  };
}
