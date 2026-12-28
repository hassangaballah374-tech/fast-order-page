'use client';
import { useT } from '../I18n';
import React, { useMemo, useState } from 'react';
import { useDash } from './ui';
import { api } from './hooks';

/* حذف بيانات المتجر في مدى تاريخ — المستخدم بيختار أنواع البيانات بنفسه.
   كل بند بيقول بيمسح أنهي أرقام من شاشة الإحصائيات.
   معاينة الأول (أرقام كل نوع مختار)، وبعدين حذف المختار بس بعد تأكيد.
   بيتنفذ على السيرفر عشان الحذف ميفشلش بصمت، والرسالة بتقول عدد اللي اتحذف في كل نوع. */
const n = (v) => Number(v) || 0;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ALL_TYPES = [
  ['orders', 'الطلبات', 'عدد الطلبات، المشترين، متوسط قيمة الطلب، المبيعات'],
  ['carts', 'السلات المتروكة', 'عددها وقيمتها'],
  ['dailyStats', 'الإحصائيات اليومية', 'الزيارات، إضافة للسلة، بدء الشراء، الكروس سيل'],
  ['productStats', 'إحصائيات المنتجات', 'أرقام المنتجات (مشاهدات، سلة، شراء)'],
  ['adSpend', 'مصروف الإعلانات', 'اللي بيتخصم من صافي الربح'],
];
const PRODUCT_TYPE = [['productStats', 'إحصائيات المنتج', 'مشاهدات وسلة وشراء المنتج']];

export default function PurgeStats({ uid, productId = null, label, onDone }) {
  const tx = useT();
  const { say } = useDash();
  const types = useMemo(() => (productId ? PRODUCT_TYPE : ALL_TYPES), [productId]);
  const [open, setOpen] = useState(false);
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [sel, setSel] = useState(() => Object.fromEntries(types.map(([k]) => [k, true])));
  const [busy, setBusy] = useState('');
  const ok = DAY.test(a) && DAY.test(b) && a <= b;
  const picked = types.map(([k]) => k).filter((k) => sel[k]);
  const allOn = picked.length === types.length;

  const toggle = (k) => setSel((s) => ({ ...s, [k]: !s[k] }));
  const toggleAll = () => setSel(Object.fromEntries(types.map(([k]) => [k, !allOn])));

  /* أرقام المعاينة/النتيجة: سطر لكل نوع كان متعلّم */
  const lines = (counts, chosen) => chosen.map((k) => {
    const row = types.find(([t]) => t === k);
    return tx('{1}: {2}', [tx(row ? row[1] : k), n(counts[k])]);
  });

  const run = async () => {
    if (!ok || busy || !uid || !picked.length) return;
    const body = { store_id: uid, from: a, to: b, types: picked, product_id: productId };
    setBusy('preview');
    const pv = await api('/api/dashboard/purge', { ...body, dry_run: true });
    if (!pv.ok) { setBusy(''); say(tx('تعذر الحذف: {1}', [pv.error || ''])); return; }
    const preview = lines(pv.counts || {}, picked);
    const total = picked.reduce((s, k) => s + n((pv.counts || {})[k]), 0);
    if (!total) { setBusy(''); say(tx('مفيش حاجة في المدى ده — اتأكد من التواريخ')); return; }
    const warn = picked.includes('orders') ? `\n${tx('الطلبات بتتشال نهائياً، والمخزون مش هيتغيّر.')}` : '';
    if (!window.confirm(tx('هيتحذف نهائياً من {1} إلى {2}:\n{3}{4}\nمفيش رجوع بعد كده. متأكد؟', [a, b, preview.join('\n'), warn]))) { setBusy(''); return; }
    setBusy('run');
    const r = await api('/api/dashboard/purge', { ...body, dry_run: false });
    setBusy('');
    if (!r.ok) { say(tx('تعذر الحذف: {1}', [r.error || ''])); return; }
    say(tx('تم الحذف — {1}', [lines(r.counts || {}, picked).join('، ')]));
    setOpen(false);
    if (onDone) onDone();
  };

  return (
    <div style={{ marginBottom: 16 }}>
      <button type="button" className="btn sm dng" onClick={() => setOpen(!open)}>{tx('🗑️ حذف بيانات من تاريخ لتاريخ')}</button>
      {open && (
        <div className="card" style={{ marginTop: 10 }}>
          <p className="mut" style={{ marginBottom: 10 }}>
            {productId
              ? tx('هيتحذف: {1}. الطلبات مش بتتأثر.', [label])
              : tx('اختار تحذف إيه في المدى ده. اللي مش متعلّم مش هيتلمس، والمنتجات والإعدادات وصلاحيات الفريق مش بتتأثر.')}
          </p>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 12 }}>
            <input type="date" className="in" style={{ width: 'auto' }} value={a} max={b || undefined} onChange={(e) => setA(e.target.value)} aria-label={tx('من')} />
            <span className="mut">{tx('إلى')}</span>
            <input type="date" className="in" style={{ width: 'auto' }} value={b} min={a || undefined} onChange={(e) => setB(e.target.value)} aria-label={tx('إلى')} />
          </div>
          <div style={{ display: 'grid', gap: 8, marginBottom: 12 }}>
            {types.length > 1 && (
              <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13, fontWeight: 600 }}>
                <input type="checkbox" checked={allOn} onChange={toggleAll} />
                {tx('الكل')}
              </label>
            )}
            {types.map(([k, name, hint]) => (
              <label key={k} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 13 }}>
                <input type="checkbox" style={{ marginTop: 3 }} checked={!!sel[k]} onChange={() => toggle(k)} disabled={types.length === 1} />
                <span>
                  <b>{tx(name)}</b>
                  <small className="mut" style={{ display: 'block' }}>{tx('بيمسح: {1}', [tx(hint)])}</small>
                </span>
              </label>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="btn sm dng" disabled={!ok || !!busy || !picked.length} onClick={run}>
              {busy === 'preview' ? tx('بنجهّز المعاينة...') : busy === 'run' ? tx('جاري الحذف...') : tx('راجع واحذف')}
            </button>
            {!picked.length && <span className="mut" style={{ fontSize: 12 }}>{tx('اختار نوع بيانات واحد على الأقل')}</span>}
          </div>
          <p className="mut" style={{ marginTop: 8, marginBottom: 0, fontSize: 12 }}>
            {tx('هتشوف عدد اللي هيتحذف لكل نوع قبل ما تتأكد، ومفيش حاجة بتتحذف غير بعد موافقتك.')}
          </p>
        </div>
      )}
    </div>
  );
}
