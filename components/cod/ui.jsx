'use client';

import React, { useEffect, useRef, useState, createContext, useContext, useCallback } from 'react';
import Icon from './icons';

/* ------------------------------ أدوات ------------------------------ */
export function useMeasure() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const cw = entries[0]?.contentRect?.width || 0;
      setW(Math.round(cw));
    });
    ro.observe(el);
    setW(Math.round(el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* رقم بيعدّ لفوق لما الكارت يفتح */
export function CountUp({ value, format, duration = 900 }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const target = Number.isFinite(value) ? value : 0;
    if (reduceMotion()) { setShown(target); from.current = target; return; }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const e = 1 - Math.pow(1 - t, 3);
      setShown(a + (target - a) * e);
      if (t < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{format ? format(shown) : Math.round(shown)}</>;
}

/* ------------------------------ عناصر ------------------------------ */
export function Btn({ children, icon, tone = '', size = '', onClick, disabled, type = 'button', title, block }) {
  return (
    <button
      type={type} onClick={onClick} disabled={disabled} title={title}
      className={`btn ${tone} ${size} ${block ? 'block' : ''}`.trim()}
    >
      {icon ? <Icon name={icon} size={size === 'sm' ? 13 : 15} /> : null}
      {children}
    </button>
  );
}

export function Card({ children, className = '', style, lift = true, i }) {
  return (
    <section className={`card ${lift ? 'lift' : ''} ${className}`.trim()} style={{ ...(i != null ? { '--i': i } : {}), ...style }}>
      {children}
    </section>
  );
}

export function CardHead({ title, icon, sub, right }) {
  return (
    <div className="card-h">
      <div>
        <h2>{icon ? <Icon name={icon} size={15} /> : null}{title}</h2>
        {sub ? <p className="sub">{sub}</p> : null}
      </div>
      {right ? <div className="right">{right}</div> : null}
    </div>
  );
}

const ACCENTS = {
  green: { acc: '#2fa75b', tint: '#eaf6ee' },
  purple: { acc: '#7c5ce6', tint: '#f1ecfe' },
  orange: { acc: '#ef8f2e', tint: '#fff3e3' },
  teal: { acc: '#14a39a', tint: '#e5f6f4' },
  navy: { acc: '#16324f', tint: '#eaeff4' },
  pink: { acc: '#e2574c', tint: '#fdecea' },
};

export function Kpi({ label, value, format, sub, pill, pillDown, icon, accent = 'green', spark, i = 0 }) {
  const a = ACCENTS[accent] || ACCENTS.green;
  return (
    <div className="kpi rise" style={{ '--acc': a.acc, '--tint': a.tint, '--i': i }}>
      <div className="kpi-top">
        <span className="kpi-ic"><Icon name={icon || 'chart'} size={14} /></span>
        <span className="kpi-lbl">{label}</span>
        {pill ? <span className={`kpi-pill ${pillDown ? 'dn' : ''}`}>{pill}</span> : null}
      </div>
      <p className="kpi-val">
        {typeof value === 'number' ? <CountUp value={value} format={format} /> : value}
      </p>
      {sub ? <p className="kpi-sub">{sub}</p> : null}
      {spark ? <div className="kpi-spark">{spark}</div> : null}
    </div>
  );
}

export function Seg({ options, value, onChange, ariaLabel }) {
  return (
    <div className="seg" role="group" aria-label={ariaLabel || 'اختيار'}>
      {options.map((o) => (
        <button key={o.value} type="button" className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)} aria-pressed={value === o.value}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Badge({ children, tone = '', dot }) {
  return (
    <span className={`badge ${tone}`}>
      {dot ? <i className="dot" style={{ background: dot }} /> : null}
      {children}
    </span>
  );
}

export function Field({ label, hint, children, wide }) {
  return (
    <label className="fld" style={wide ? { gridColumn: '1 / -1' } : undefined}>
      <span>{label}</span>
      {children}
      {hint ? <small>{hint}</small> : null}
    </label>
  );
}

export function NumField({ label, hint, value, onChange, wide, suffix, placeholder }) {
  return (
    <Field label={label} hint={hint} wide={wide}>
      <input
        className="inp" type="text" inputMode="decimal" value={value === 0 && placeholder ? '' : (value ?? '')}
        placeholder={placeholder || '0'} onChange={(e) => onChange(e.target.value)}
        style={suffix ? { paddingInlineEnd: 34 } : undefined}
      />
    </Field>
  );
}

export function Empty({ icon = 'box', title, text, action }) {
  return (
    <div className="empty">
      <div style={{ display: 'grid', placeItems: 'center', width: 44, height: 44, borderRadius: 13, background: '#f1f6f3', margin: '0 auto 12px' }}>
        <Icon name={icon} size={20} style={{ color: '#2fa75b' }} />
      </div>
      <b>{title}</b>
      {text ? <p>{text}</p> : null}
      {action}
    </div>
  );
}

export function Kv({ rows }) {
  return (
    <dl className="kv">
      {rows.map(([k, v], idx) => (
        <div key={idx}><dt>{k}</dt><dd>{v}</dd></div>
      ))}
    </dl>
  );
}

/* ------------------------------ توست ------------------------------ */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastHost({ children }) {
  const [msg, setMsg] = useState('');
  const timer = useRef(null);
  const push = useCallback((m) => {
    setMsg(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(''), 2800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      {msg ? <div className="toast-wrap"><div className="toast">{msg}</div></div> : null}
    </ToastCtx.Provider>
  );
}

export function Modal({ open, title, text, onClose, children, footer }) {
  if (!open) return null;
  return (
    <div className="modal-bg" onClick={onClose} role="presentation">
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
        <h3>{title}</h3>
        {text ? <p>{text}</p> : null}
        {children}
        <div className="row end" style={{ marginTop: 16 }}>{footer}</div>
      </div>
    </div>
  );
}

export function Confirm({ open, title, text, confirmLabel = 'تأكيد', onConfirm, onClose, danger = true }) {
  return (
    <Modal
      open={open} title={title} text={text} onClose={onClose}
      footer={<>
        <Btn tone="ghost" onClick={onClose}>إلغاء</Btn>
        <Btn tone={danger ? 'danger' : 'primary'} onClick={onConfirm}>{confirmLabel}</Btn>
      </>}
    />
  );
}

export function Loading({ rows = 3 }) {
  return (
    <div className="stack">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skel" style={{ height: i === 0 ? 96 : 64 }} />
      ))}
    </div>
  );
}

export function Spinner() { return <span className="spin" />; }
