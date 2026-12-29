'use client';
import { useT } from '../I18n';
import React, { createContext, useContext, useEffect, useState } from 'react';

export const DashCtx = createContext(null);
export const useDash = () => useContext(DashCtx);
 
export const Tog = ({ on, set, disabled }) => (
  <button type="button" role="switch" aria-checked={!!on} disabled={disabled} className={'tog' + (on ? ' on' : '')} onClick={() => set(!on)}><i /></button>
);

export const Modal = ({ t, x, children, wide, foot }) => {
  const tx = useT();
  return (
  <div className="ov" onClick={x}>
    <div className={'mod' + (wide ? ' wide' : '') + (foot ? ' has-foot' : '')} onClick={(e) => e.stopPropagation()}>
      <div className="mh"><b>{tz(tx, t)}</b><button type="button" className="btn sm" onClick={x}>{tx('إغلاق')}</button></div>
      <div className="mb">{children}</div>
      {foot && <div className="mf">{foot}</div>}
    </div>
  </div>
);
};

/* أي نص نصي ممرَّر للمكونات دي بيتترجم تلقائياً (لو ملهوش ترجمة بيفضل زي ما هو) */
const tz = (tx, v) => (typeof v === 'string' ? tx(v) : v);

export const Field = ({ l, hint, children, full }) => {
  const tx = useT();
  return (
    <label className={'fld' + (full ? ' full' : '')}>
      {l && <span>{tz(tx, l)}</span>}
      {children}
      {hint && <em className="hint">{tz(tx, hint)}</em>}
    </label>
  );
};

export const PageHead = ({ title, sub, children }) => {
  const tx = useT();
  return (
    <div className="phd">
      <h1>{tz(tx, title)}{sub ? <small>{tz(tx, sub)}</small> : null}</h1>
      <div className="phr">{children}</div>
    </div>
  );
};

export const Empty = ({ icon = '📭', t, d, children }) => {
  const tx = useT();
  return <div className="empty"><span>{icon}</span><b>{tz(tx, t)}</b>{d && <p>{tz(tx, d)}</p>}{children}</div>;
};

export const Badge = ({ c = '#718096', children }) => {
  const tx = useT();
  return <span className="bdg" style={{ color: c, background: `color-mix(in srgb, ${c} 14%, transparent)` }}>{tz(tx, children)}</span>;
};

export const Stat = ({ label, value, hint, color, children }) => {
  const tx = useT();
  return (
    <div className="card kpi">
      <small>{tz(tx, label)}</small>
      <b style={color ? { color } : undefined}>{value}</b>
      {hint && <em className="hint">{tz(tx, hint)}</em>}
      {children}
    </div>
  );
};

export const Spin = () => <div className="spin" aria-label="loading" />;

export function Tabs({ tabs, value, onChange }) {
  const tx = useT();
  return (
    <div className="tabs" role="tablist">
      {tabs.map(([k, t, n]) => (
        <button key={k} type="button" role="tab" aria-selected={value === k} className={'tb' + (value === k ? ' act' : '')} onClick={() => onChange(k)}>
          {tz(tx, t)}{n !== undefined && n !== null ? <em>{n}</em> : null}
        </button>
      ))}
    </div>
  );
}

export function CopyBtn({ text, label = 'نسخ', className = 'btn sm' }) {
  const tx = useT();
  const { say } = useDash();
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try { await navigator.clipboard.writeText(text); setOk(true); say(tx('تم النسخ')); setTimeout(() => setOk(false), 1500); } catch { say(tx('تعذر النسخ')); }
      }}
    >
      {ok ? tx('✓ تم') : tx(label)}
    </button>
  );
}

export function useDebounced(v, ms = 250) {
  const [d, setD] = useState(v);
  useEffect(() => { const t = setTimeout(() => setD(v), ms); return () => clearTimeout(t); }, [v, ms]);
  return d;
}

export function Pager({ total, page, per, onPage }) {
  const tx = useT();
  const pages = Math.max(1, Math.ceil(total / per));
  if (pages <= 1) return null;
  return (
    <div className="pager">
      <button type="button" className="btn sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>{tx('السابق')}</button>
      <span className="num">{page} / {pages}</span>
      <button type="button" className="btn sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>{tx('التالي')}</button>
    </div>
  );
}
