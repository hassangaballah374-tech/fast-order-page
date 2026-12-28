'use client';
import { useT } from '../I18n';
import React, { useState } from 'react';
import { useDash } from './ui';
import { api } from './hooks';

/* حذف بيانات المتجر في مدى تاريخ — معاينة الأول، وبعدين حذف فعلي بعد تأكيد.
   بيتنفذ على السيرفر عشان الحذف ميفشلش بصمت، والرسالة بتقول عدد اللي اتحذف في كل جدول. */
const n = (v) => Number(v) || 0;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export default function PurgeStats({ uid, productId = null, label, onDone }) {
  const tx = useT();
  const { say } = useDash();
  const [open, setOpen] = useState(false);
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [withOrders, setWithOrders] = useState(true);
  const [busy, setBusy] = useState('');
  const ok = DAY.test(a) && DAY.test(b) && a <= b;

  const found = (c) => {
    const out = [];
    if (!productId) {
      if (n(c.orders)) out.push(tx('{1} طلب', [n(c.orders)]));
      if (n(c.carts)) out.push(tx('{1} سلة متروكة', [n(c.carts)]));
    }
    if (n(c.dailyStats)) out.push(tx('{1} يوم إحصائيات متجر', [n(c.dailyStats)]));
    if (n(c.productStats)) out.push(tx('{1} يوم إحصائيات منتج', [n(c.productStats)]));
    return out;
  };

  const run = async () => {
    if (!ok || busy || !uid) return;
    const body = { store_id: uid, from: a, to: b, orders: productId ? false : withOrders, product_id: productId };
    setBusy('preview');
    const pv = await api('/api/dashboard/purge', { ...body, dry_run: true });
    if (!pv.ok) { setBusy(''); say(tx('تعذر الحذف: {1}', [pv.error || ''])); return; }
    const list = found(pv.counts || {});
    if (!list.length) { setBusy(''); say(tx('مفيش حاجة في المدى ده — اتأكد من التواريخ')); return; }
    const extra = !productId && withOrders ? `\n${tx('الطلبات بتتشال نهائياً، والمخزون مش هيتغيّر.')}` : '';
    if (!window.confirm(tx('هيتحذف نهائياً من {1} إلى {2}: {3}.{4}\nمفيش رجوع بعد كده. متأكد؟', [a, b, list.join('، '), extra]))) { setBusy(''); return; }
    setBusy('run');
    const r = await api('/api/dashboard/purge', { ...body, dry_run: false });
    setBusy('');
    if (!r.ok) { say(tx('تعذر الحذف: {1}', [r.error || ''])); return; }
    const done = found(r.counts || {});
    say(done.length ? tx('تم الحذف: {1}', [done.join('، ')]) : tx('مفيش حاجة اتطابقت'));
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
              : tx('هيتحذف في المدى ده: الطلبات والسلات المتروكة وإحصائيات الزيارات. المنتجات والإعدادات وصلاحيات الفريق مش بتتأثر.')}
          </p>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <input type="date" className="in" style={{ width: 'auto' }} value={a} max={b || undefined} onChange={(e) => setA(e.target.value)} aria-label={tx('من')} />
            <span className="mut">{tx('إلى')}</span>
            <input type="date" className="in" style={{ width: 'auto' }} value={b} min={a || undefined} onChange={(e) => setB(e.target.value)} aria-label={tx('إلى')} />
            {!productId && (
              <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}>
                <input type="checkbox" checked={withOrders} onChange={(e) => setWithOrders(e.target.checked)} />
                {tx('امسح الطلبات كمان')}
              </label>
            )}
            <button type="button" className="btn sm dng" disabled={!ok || !!busy} onClick={run}>
              {busy === 'preview' ? tx('بنجهّز المعاينة...') : busy === 'run' ? tx('جاري الحذف...') : tx('راجع واحذف')}
            </button>
          </div>
          <p className="mut" style={{ marginTop: 8, marginBottom: 0, fontSize: 12 }}>
            {tx('هتشوف عدد اللي هيتحذف قبل ما يتأكد، ومفيش حاجة بتتحذف غير بعد موافقتك.')}
          </p>
        </div>
      )}
    </div>
  );
}
