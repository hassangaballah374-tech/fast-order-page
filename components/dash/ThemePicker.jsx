'use client';
import { useT } from '../I18n';
import React, { useEffect, useMemo, useState } from 'react';
import { SHOP_CSS } from '../shop/style';
import { THEMES } from '../../lib/storeKit';
import { THEME_CATS, allThemeCss, FONTS_ALL } from '../../lib/themes100';
const CATS = ['الكل', 'المجالات', ...THEME_CATS.slice(1)];

/* اختيار الثيم: بحث + تصنيفات + معاينة حية مصغّرة لكل ثيم بنفس CSS المتجر الحقيقي */
const fontsHref = `https://fonts.googleapis.com/css2?${FONTS_ALL.map((f) => `family=${f.replace(/ /g, '+')}`).join('&')}&display=swap`;
const onColor = (hex) => {
  const m = String(hex).replace('#', ''); const f = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16));
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? '#111111' : '#ffffff';
};

function Mini({ t }) {
  const tx = useT();
  const style = {
    '--c': t.color, '--onc': onColor(t.color), '--bg': t.bg, '--card': t.card, '--ink': t.ink, '--mut': t.mut, '--ln': t.ln,
    '--r': `${t.radius}px`, '--cols': 2, '--font': `'${t.font}'`,
    width: 330, minHeight: 0, zoom: 0.5, pointerEvents: 'none', fontFamily: `'${t.font}', sans-serif`, padding: 12, color: t.ink, background: t.bg,
  };
  return (
    <div className="spk soft" data-p={t.p || 'clean'} data-pat={t.pat || 'none'} style={style} dir="rtl">
      <div className="hd" style={{ position: 'static', display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', marginBottom: 10 }}>
        <b className="logo" style={{ fontSize: 18 }}>{tx('متجري')}</b>
        <span style={{ marginInlineStart: 'auto', fontSize: 13, color: t.mut }}>{tx('السلة 🛒')}</span>
      </div>
      <div className="hero" style={{ marginTop: 0, marginBottom: 12 }}>
        <div className="hero-in" style={{ padding: '22px 18px' }}>
          <h1 style={{ fontSize: 24, margin: 0 }}>{tx('عروض الموسم')}</h1>
          <p style={{ margin: '6px 0 12px', fontSize: 13 }}>{tx('خصم حتى 40%')}</p>
          <span className="b" style={{ display: 'inline-block', padding: '7px 16px', fontSize: 13 }}>{tx('تسوّق الآن')}</span>
        </div>
      </div>
      <div className="sh" style={{ marginBottom: 8 }}><h2 style={{ fontSize: 18, margin: 0 }}>{tx('الأكثر مبيعاً')}</h2></div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {[1, 2].map((i) => (
          <div className="pc" key={i}>
            <div className="pc-img" style={{ aspectRatio: '4/3' }} />
            <div className="pc-b">
              <div className="pc-t" style={{ minHeight: 0 }}>{tx('منتج رقم {1}', [i])}</div>
              <div className="pc-p"><b>{tx('199 ج.م')}</b></div>
              <span className="b p" style={{ display: 'block', textAlign: 'center', padding: '6px 0', fontSize: 12, marginTop: 4 }}>{tx('اطلب الآن')}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ThemePicker({ value, onPick }) {
  const tx = useT();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('الكل');
  /* المعاينات بتتحمّل على دفعات (12 كل مرة) بدل 100 مرة واحدة، فالصفحة تفتح بسرعة والكل بيظهر في ثواني */
  const [shown, setShown] = useState(12);
  useEffect(() => {
    if (shown >= THEMES.length) return undefined;
    const t = setTimeout(() => setShown((n) => n + 12), 90);
    return () => clearTimeout(t);
  }, [shown]);
  const css = useMemo(() => `${SHOP_CSS}\n${allThemeCss()}`, []);
  const list = useMemo(() => THEMES.filter((t) => (cat === 'الكل' || t.cat === cat) && (!q.trim() || `${t.name} ${t.desc} ${t.cat} ${tx(t.name)} ${tx(t.desc)} ${tx(t.cat)}`.toLowerCase().includes(q.trim().toLowerCase()))), [q, cat]);
  return (
    <div style={{ marginTop: 16 }}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <link rel="stylesheet" href={fontsHref} />
      <h3 style={{ marginBottom: 8 }}>{tx('🎨 اختر الثيم')} <small className="mut">{tx('({1} من {2})', [list.length, THEMES.length])}</small></h3>
      <input
        className="in" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx('ابحث عن ثيم: ذهبي، نيون، أطفال، مينيمال…')}
        style={{ width: '100%', marginBottom: 10 }}
      />
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        {CATS.map((c) => (
          <button key={c} type="button" onClick={() => setCat(c)} className={'btn sm' + (cat === c ? ' p' : '')}>{tx(c)}</button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 12 }}>
        {list.map((t, i) => {
          const act = value === t.id;
          return (
            <button
              key={t.id} type="button" onClick={() => onPick(t)}
              style={{ textAlign: 'start', padding: 8, borderRadius: 16, cursor: 'pointer', background: 'var(--card, #fff)', border: act ? '2.5px solid var(--b)' : '1.5px solid rgba(0,0,0,.1)', boxShadow: act ? '0 0 0 4px rgba(1,77,111,.15)' : 'none' }}
            >
              <div style={{ height: 200, overflow: 'hidden', borderRadius: 10, background: t.bg }}>{i < shown ? <Mini t={t} /> : null}</div>
              <b style={{ display: 'block', marginTop: 8 }}>{act ? '✓ ' : ''}{tx(t.name)}</b>
              <small className="mut" style={{ display: 'block' }}>{tx(t.desc)} · {tx(t.cat)}</small>
            </button>
          );
        })}
        {!list.length && <p className="mut">{tx('مفيش ثيم بالاسم ده، جرّب كلمة تانية.')}</p>}
      </div>
    </div>
  );
}
