'use client';

import React, { useId } from 'react';
import { useMeasure } from './ui';
import { shortNum } from '../../lib/cod/metrics';

/* منحنى ناعم من نقاط (Catmull-Rom → bezier) */
function smoothPath(pts) {
  if (!pts.length) return '';
  if (pts.length === 1) return `M${pts[0][0]},${pts[0][1]}`;
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const t = 0.18;
    const c1x = p1[0] + (p2[0] - p0[0]) * t;
    const c1y = p1[1] + (p2[1] - p0[1]) * t;
    const c2x = p2[0] - (p3[0] - p1[0]) * t;
    const c2y = p2[1] - (p3[1] - p1[1]) * t;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

/* ------------------------------ سباركلاين ------------------------------ */
export function Spark({ values = [], color = '#2fa75b', height = 46 }) {
  const [ref, w] = useMeasure();
  const gid = useId().replace(/[:]/g, '');
  const vals = values.length ? values : [0, 0];
  const max = Math.max(...vals, 0.0001);
  const min = Math.min(...vals, 0);
  const span = max - min || 1;
  const pad = 4;
  const H = height;
  const W = Math.max(60, w || 220);
  const pts = vals.map((v, i) => [
    pad + (i * (W - pad * 2)) / Math.max(1, vals.length - 1),
    H - pad - ((v - min) / span) * (H - pad * 2),
  ]);
  const line = smoothPath(pts);
  const area = `${line} L${pts[pts.length - 1][0]},${H} L${pts[0][0]},${H} Z`;
  const last = pts[pts.length - 1];
  return (
    <div ref={ref} style={{ width: '100%', height: H }} dir="ltr">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={`sg${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#sg${gid})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" className="draw" style={{ '--len': 900 }} />
        <circle cx={last[0]} cy={last[1]} r="2.6" fill="#fff" stroke={color} strokeWidth="1.9" />
      </svg>
    </div>
  );
}

/* ------------------------------ أعمدة مزدوجة ------------------------------ */
export function BarPairs({ labels = [], series = [], height = 208, fmt = shortNum }) {
  const [ref, w] = useMeasure();
  const W = Math.max(240, w || 420);
  const H = height;
  const pl = 40;
  const pr = 8;
  const pt = 10;
  const pb = 22;
  const all = series.flatMap((s) => s.values.filter((v) => Number.isFinite(v)));
  const max = Math.max(1, ...all);
  const pw = W - pl - pr;
  const ph = H - pt - pb;
  const n = Math.max(1, labels.length);
  const grp = pw / n;
  const bw = Math.max(5, Math.min(16, (grp * 0.52) / Math.max(1, series.length)));
  const gap = 3;
  const y = (v) => pt + ph - (Math.max(0, v) / max) * ph;
  const ticks = 4;
  if (!labels.length) return <div className="empty-chart">مفيش بيانات في الفترة دي</div>;
  return (
    <div ref={ref} className="chart" dir="ltr">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label="أعمدة">
        {Array.from({ length: ticks + 1 }).map((_, i) => {
          const v = (max * i) / ticks;
          const yy = y(v);
          return (
            <g key={i}>
              <line className="gl" x1={pl} x2={W - pr} y1={yy} y2={yy} />
              <text className="ax" x={pl - 6} y={yy + 3} textAnchor="end">{fmt(v)}</text>
            </g>
          );
        })}
        {labels.map((lab, i) => {
          const cx = pl + grp * i + grp / 2;
          const totalW = series.length * bw + (series.length - 1) * gap;
          const x0 = cx - totalW / 2;
          return (
            <g key={i}>
              {series.map((s, j) => {
                const v = Number.isFinite(s.values[i]) ? s.values[i] : 0;
                const h = Math.max(1.5, ph - (y(v) - pt));
                return (
                  <rect
                    key={j} x={x0 + j * (bw + gap)} y={y(v)} width={bw} height={h} rx={bw / 2}
                    fill={s.color} opacity={s.opacity || 1}
                    className="bar-r" style={{ animationDelay: `${i * 45 + j * 30}ms`, transformBox: 'fill-box' }}
                  >
                    <title>{`${lab} · ${s.name}: ${fmt(v)}`}</title>
                  </rect>
                );
              })}
              {labels.length <= 14 || i % Math.ceil(labels.length / 8) === 0 ? (
                <text className="ax" x={cx} y={H - 6} textAnchor="middle">{lab}</text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ------------------------------ دونات ------------------------------ */
export function Donut({ segments = [], size = 148, thickness = 17, center, sub }) {
  const total = segments.reduce((t, s) => t + (Number.isFinite(s.value) ? Math.max(0, s.value) : 0), 0);
  const R = 50;
  const C = 2 * Math.PI * R;
  const gapLen = segments.filter((s) => s.value > 0).length > 1 ? 3.2 : 0;
  let off = 0;
  return (
    <div className="donut" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" role="img" aria-label="توزيع">
        <circle cx="60" cy="60" r={R} fill="none" stroke="#edf2ef" strokeWidth={thickness / (size / 120)} />
        <g transform="rotate(-90 60 60)">
          {total > 0 && segments.map((s, i) => {
            const val = Math.max(0, s.value || 0);
            if (!val) return null;
            const len = Math.max(0, (val / total) * C - gapLen);
            const el = (
              <circle
                key={i} cx="60" cy="60" r={R} fill="none" stroke={s.color}
                strokeWidth={thickness / (size / 120)} strokeLinecap="round"
                strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off}
                style={{ animation: 'codFade .6s ease both', animationDelay: `${i * 90}ms` }}
              >
                <title>{`${s.label}: ${val}`}</title>
              </circle>
            );
            off += (val / total) * C;
            return el;
          })}
        </g>
      </svg>
      <div className="donut-c">
        <div>
          <b>{center}</b>
          <span>{sub}</span>
        </div>
      </div>
    </div>
  );
}

export function DonutLegend({ items = [], fmt = (v) => v }) {
  const total = items.reduce((t, i) => t + Math.max(0, i.value || 0), 0);
  return (
    <ul className="dn-list">
      {items.map((it, i) => (
        <li key={i}>
          <i style={{ background: it.color }} />
          <span>{it.label} <small style={{ color: '#9aa8a3' }}>{total ? `${Math.round((it.value / total) * 100)}%` : '—'}</small></span>
          <b>{fmt(it.value)}</b>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------ صفوف تقدم ------------------------------ */
export function ProgressRows({ rows = [], fmt = (v) => v, empty = 'مفيش بيانات' }) {
  if (!rows.length) return <div className="empty-chart">{empty}</div>;
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.value) || 0));
  return (
    <div>
      {rows.map((r, i) => (
        <div className="prow" key={i}>
          <span className="pl" title={r.label}>{r.label}</span>
          <span className="pv">{r.text || fmt(r.value)}</span>
          <span className={`ptrack ${r.thick ? 'thick' : ''}`}>
            <span className="pfill" style={{ width: `${Math.max(2, (Math.abs(r.value) / max) * 100)}%`, animationDelay: `${i * 70}ms`, ...(r.color ? { background: r.color } : {}) }} />
          </span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------ مراحل ------------------------------ */
export function StageBars({ rows = [] }) {
  const max = Math.max(1, ...rows.map((r) => r.value || 0));
  if (!rows.length) return <div className="empty-chart">مفيش بيانات في الفترة دي</div>;
  return (
    <div>
      {rows.map((r, i) => (
        <div className="stage" key={i}>
          <span className="sn"><i className="dot" style={{ background: r.color }} />{r.label}</span>
          <span className="st">
            <span className="sf" style={{ width: `${Math.max(3, ((r.value || 0) / max) * 100)}%`, background: r.color, animationDelay: `${i * 70}ms` }} />
          </span>
          <span className="sv">{r.text || shortNum(r.value || 0)}</span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------ خط بمؤشر ------------------------------ */
export function AreaLine({ labels = [], values = [], target, color = '#2fa75b', height = 210, fmt = shortNum, labelTarget = 'التعادل' }) {
  const [ref, w] = useMeasure();
  const W = Math.max(240, w || 420);
  const H = height;
  const pl = 42;
  const pr = 8;
  const pt = 12;
  const pb = 22;
  const pool = values.filter((v) => Number.isFinite(v));
  if (Number.isFinite(target)) pool.push(target);
  if (!labels.length || !pool.length) return <div ref={ref} className="empty-chart">مفيش بيانات كفاية للرسم</div>;
  const max = Math.max(...pool) * 1.12 || 1;
  const pw = W - pl - pr;
  const ph = H - pt - pb;
  const n = labels.length;
  const grp = pw / Math.max(1, n);
  const x = (i) => pl + grp * i + grp / 2;
  const y = (v) => pt + ph - (v / max) * ph;
  const pts = [];
  values.forEach((v, i) => { if (Number.isFinite(v)) pts.push([x(i), y(v)]); });
  const line = smoothPath(pts);
  const gid = `al${Math.round(W)}`;
  const ty = Number.isFinite(target) ? y(target) : null;
  return (
    <div ref={ref} className="chart" dir="ltr">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label="خط">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.2" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((t, i) => {
          const v = max * (1 - t);
          const yy = pt + ph * t;
          return (
            <g key={i}>
              <line className="gl" x1={pl} x2={W - pr} y1={yy} y2={yy} />
              <text className="ax" x={pl - 6} y={yy + 3} textAnchor="end">{fmt(v)}</text>
            </g>
          );
        })}
        {line ? (
          <>
            <path d={`${line} L${pts[pts.length - 1][0]},${pt + ph} L${pts[0][0]},${pt + ph} Z`} fill={`url(#${gid})`} />
            <path d={line} fill="none" stroke={color} strokeWidth="2.1" strokeLinecap="round" className="draw" style={{ '--len': 1400 }} />
            {pts.map((p, i) => (
              <circle key={i} cx={p[0]} cy={p[1]} r="2.4" fill="#fff" stroke={color} strokeWidth="1.8" />
            ))}
          </>
        ) : null}
        {ty != null ? (
          <>
            <line x1={pl} x2={W - pr} y1={ty} y2={ty} stroke="#e2574c" strokeWidth="1.2" strokeDasharray="5 4" opacity="0.75" />
            <text className="ax" x={W - pr} y={ty - 5} textAnchor="end" fill="#c0392b">{labelTarget} {fmt(target)}</text>
          </>
        ) : null}
        {labels.map((lab, i) => (
          labels.length <= 12 || i % Math.ceil(labels.length / 8) === 0
            ? <text key={i} className="ax" x={x(i)} y={H - 5} textAnchor="middle">{lab}</text>
            : null
        ))}
      </svg>
    </div>
  );
}

export function Legend({ items = [] }) {
  return (
    <div className="legend">
      {items.map((it, i) => (
        <span key={i}><i style={{ background: it.color }} />{it.label}</span>
      ))}
    </div>
  );
}
