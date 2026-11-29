'use client';
import { useT } from '../../I18n';
import React, { useEffect, useState } from 'react';
import { useDash, PageHead } from '../ui';
import { useTable } from '../hooks';

const STYLES = [
  { k: 'orbit', t: 'المدار', i: '🪐', d: 'منتجات بتدور على مسار منحني، سحب بالعجلة، وإضافة بضغطة على المقاس.' },
  { k: 'store', t: 'شبكة المتجر (بلاطات متلاصقة)', i: '🛍️', d: 'بلاطات صور متلاصقة بنسبة 4:5 زي متاجر الملابس الكبيرة: الصورة تتبدل عند المرور، زر «+» للإضافة السريعة بالمقاس، تحكم في عدد الأعمدة، وظهور تدريجي.' },
  { k: 'arc', t: 'قوس ثلاثي الأبعاد', i: '🎡', d: 'كروت زجاجية بتلف في قوس ثلاثي الأبعاد حوالين صورة القطعة المختارة، سحب وعجلة وأسهم.' },
  { k: 'runway', t: 'ممشى الإطلالات', i: '✨', d: 'حلقة منتجات بتشتغل تلقائياً مع لوحة «في الإطلالة دي» وزر إضافة الإطلالة كاملة للسلة.' },
  { k: 'studio', t: 'الاستوديو', i: '🎬', d: 'مشهد زجاجي داكن: المنتج في النص وتغييره بمسح من فوق لتحت، فلاتر وتأطير، تراجع وإعادة، ومكتبة محفوظات (من غير موديل).' },
  { k: 'rail', t: 'رف الشماعات', i: '👗', d: 'قطع معلّقة على سكة أفقية، القطعة الأوسط تكبر وتتقدم. مناسب للملابس.' },
  { k: 'shuffle', t: 'شبكة الخلط', i: '🔀', d: 'منتجات عايمة في شبكة وزر «اخلط» يعيد ترتيبها. مناسب للأحذية والإكسسوار.' },
  { k: 'grid', t: 'شبكة كلاسيك', i: '▦', d: 'كروت منتجات عادية في شبكة. الأسرع والأبسط.' },
];

function Pick({ value, onChange, allowInherit, name }) {
  const tx = useT();
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(190px,1fr))', gap: 10 }}>
      {allowInherit && (
        <button type="button" className="card" onClick={() => onChange('')} aria-pressed={!value}
          style={{ textAlign: 'start', cursor: 'pointer', outline: !value ? '2px solid var(--b)' : 'none' }}>
          <b>{tx('↩ زي الافتراضي')}</b><div className="mut" style={{ fontSize: 12, marginTop: 4 }}>{tx('بدون تخصيص')}</div>
        </button>
      )}
      {STYLES.map((s) => (
        <button key={s.k} type="button" className="card" onClick={() => onChange(s.k)} aria-pressed={value === s.k} aria-label={`${name || ''} ${tx(s.t)}`}
          style={{ textAlign: 'start', cursor: 'pointer', outline: value === s.k ? '2px solid var(--b)' : 'none' }}>
          <div style={{ fontSize: 26 }}>{s.i}</div>
          <b>{tx(s.t)}</b>
          <div className="mut" style={{ fontSize: 12, marginTop: 4, lineHeight: 1.5 }}>{tx(s.d)}</div>
        </button>
      ))}
    </div>
  );
}

export function BrowseScreen() {
  const tx = useT();
  const { cfg, saveCfg, say } = useDash();
  const cats = useTable('store_categories', { order: 'sort_order', asc: true });
  const [d, setD] = useState(() => ({ style: 'orbit', by_cat: {}, flip: true, ...(cfg.browse || {}) }));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setD({ style: 'orbit', by_cat: {}, flip: true, ...(cfg.browse || {}) }); setDirty(false); }, [cfg.browse]);

  const setCat = (id, v) => {
    const by = { ...(d.by_cat || {}) };
    if (v) by[id] = v; else delete by[id];
    setD({ ...d, by_cat: by }); setDirty(true);
  };
  const save = async () => {
    setBusy(true);
    const ok = await saveCfg('browse', { style: d.style || 'orbit', by_cat: d.by_cat || {}, flip: d.flip !== false });
    setBusy(false);
    if (ok !== false) { setDirty(false); say(tx('تم حفظ شكل عرض المنتجات ✓')); }
  };

  return (
    <>
      <PageHead title={tx('شكل عرض المنتجات')} sub={tx('اختر الطريقة اللي العميل بيتصفح بيها منتجاتك: الصفحة الرئيسية وصفحة كل المنتجات والأقسام.')}>
        <button className="b p" type="button" disabled={!dirty || busy} onClick={save}>{busy ? tx('جاري الحفظ...') : tx('حفظ')}</button>
      </PageHead>
      <div className="card" style={{ marginBottom: 14 }}>
        <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer' }}>
          <input type="checkbox" checked={d.flip !== false} onChange={(e) => { setD({ ...d, flip: e.target.checked }); setDirty(true); }} style={{ marginTop: 4 }} />
          <span><b>{tx('🔄 قلب الكارت (وجه وظهر)')}</b><span className="mut" style={{ display: 'block', fontSize: 12.5, marginTop: 4, lineHeight: 1.6 }}>{tx('لما العميل يضغط على صورة المنتج في الشبكة بيلف ويظهر الظهر، وضغطة تانية ترجعه للوجه. بيشتغل على المنتجات اللي ليها صورتين أو أكتر (الثانية = الظهر). الاسم وزر «عرض التفاصيل» تحت الصورة بيفتحوا صفحة المنتج.')}</span></span>
        </label>
      </div>
      <div className="card" style={{ marginBottom: 14 }}>
        <div><b>{tx('الشكل الافتراضي للمتجر')}</b><p className="mut" style={{ fontSize: 12.5, margin: '4px 0 12px' }}>{tx('بيتطبق على كل المنتجات ما عدا الأقسام اللي تخصصها تحت. العميل يقدر يبدّل بين الأشكال من صفحة المنتجات.')}</p>
          <Pick value={d.style} onChange={(v) => { setD({ ...d, style: v }); setDirty(true); }} name={tx('الافتراضي')} />
        </div>
      </div>
      <div className="card">
        <b>{tx('تخصيص حسب القسم')}</b>
        <p className="mut" style={{ fontSize: 12.5, margin: '4px 0 12px' }}>{tx('مثلاً: الملابس على «رف الشماعات» والأحذية على «شبكة الخلط».')}</p>
        {!cats.rows.length ? <div className="mut">{tx('مفيش أقسام لسه. ضيف أقسام من صفحة المنتجات.')}</div> : cats.rows.map((c) => (
          <div key={c.id} style={{ marginBottom: 16 }}>
            <div style={{ fontWeight: 800, marginBottom: 8 }}>{c.name}</div>
            <Pick value={(d.by_cat || {})[c.id] || ''} onChange={(v) => setCat(c.id, v)} allowInherit name={c.name} />
          </div>
        ))}
      </div>
    </>
  );
}
