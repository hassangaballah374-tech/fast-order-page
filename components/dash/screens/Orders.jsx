'use client';
import { useT } from '../../I18n';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useDash, PageHead, Modal, Field, Empty, Spin, Tabs, Pager, useDebounced, Badge, Stat, CopyBtn, Tog } from '../ui';
import { useTable, useProducts, api, useInterval } from '../hooks';
import { useNetRisk, NetBadge } from '../netRisk';
import { Crud } from '../forms';
import { MANUAL_COURIERS, courierName } from '../../../lib/couriers';
import {
  useOrders, useRange, RangeBar, inRange, StatusBadge, PayBadge, RiskBadge, FLAG_LABEL, useWa, orderProfit, isLive, downloadCsvFile, fdate, fday,
} from '../shared';
import { STATUS, GOVERNORATES, money, toCSV, normalizePhone, isValidEgPhone, trackUrl, ago } from '../../../lib/storeKit';
import { supabase } from '../../../lib/supabase';

const PER = 25;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* محتوى الباقة بيتكتب جنب اسمها عشان التاجر يشوف بيبيع إيه بالظبط */
const bundleInside = (i) => (Array.isArray(i.bundle) && i.bundle.length ? ` [${i.bundle.map((b) => `${b.title}${Number(b.qty) > 1 ? ` ×${b.qty}` : ''}`).join(' + ')}]` : '');
const itemsText = (o) => (Array.isArray(o.items) ? o.items : []).map((i) => `${i.title}${i.options && Object.keys(i.options).length ? ` (${Object.values(i.options).join('/')})` : ''}${bundleInside(i)} ×${i.qty}`).join('، ');

function printWaybills(list, storeName, cur, tx) {
  const w = window.open('', '_blank');
  if (!w) return false;
  const pages = list.map((o) => `
    <section>
      <header><b>${esc(storeName)}</b><span>${esc(tx('طلب #{1}', [o.order_no ?? o.id]))}</span></header>
      <p><b>${esc(o.customer_name)}</b> — <span dir="ltr">${esc(o.customer_phone)}</span>${o.phone2 ? ` / <span dir="ltr">${esc(o.phone2)}</span>` : ''}</p>
      <p>${esc(o.governorate)} — ${esc(o.address)}</p>
      <p class="it">${esc(itemsText(o))}</p>
      ${o.notes ? `<p class="nt">${esc(tx('ملاحظات'))}: ${esc(o.notes)}</p>` : ''}
      <div class="cod">${esc(tx('المطلوب تحصيله'))}: <b>${esc(Math.round(Number(o.total_price) || 0))} ${esc(cur)}</b></div>
      ${o.tracking_number ? `<p dir="ltr">Tracking: ${esc(o.tracking_number)}</p>` : ''}
    </section>`).join('');
  w.document.write(`<!doctype html><html lang="${tx('ar')}" dir="${tx('rtl')}"><head><meta charset="utf-8"><title>${esc(tx('بوالص الشحن'))}</title>
    <style>body{font-family:Tahoma,Arial,sans-serif;margin:0;padding:12px}section{border:2px solid #222;border-radius:10px;padding:14px;margin:0 0 12px;page-break-inside:avoid;max-width:520px}
    header{display:flex;justify-content:space-between;border-bottom:1px dashed #888;padding-bottom:8px;margin-bottom:8px;font-size:16px}p{margin:6px 0}.it{background:#f4f4f4;padding:8px;border-radius:6px}.nt{color:#a00}
    .cod{margin-top:10px;font-size:18px;border:2px solid #000;padding:8px;text-align:center}</style></head><body>${pages}<script>window.onload=function(){window.print()}<\/script></body></html>`);
  w.document.close();
  return true;
}

/* ====================== كل الطلبات ====================== */
export function OrdersScreen() {
  const tx = useT();
  const { say, cur, store, uid } = useDash();
  const t = useOrders(3000);
  const [st, setSt] = useState('all');
  const [q, setQ] = useState('');
  const dq = useDebounced(q);
  const r = useRange('all');
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState(() => new Set());
  const [viewId, setViewId] = useState(null);
  const [manual, setManual] = useState(false);
  const [busy, setBusy] = useState(false);
  const [bulkStatus, setBulkStatus] = useState('confirmed');
  const prevPending = useRef(null);

  useInterval(() => { t.refresh(); }, 60000);

  useEffect(() => {
    const n = t.rows.filter((o) => (o.status || 'pending') === 'pending').length;
    if (prevPending.current !== null && n > prevPending.current) say(tx('🔔 وصلك {1} طلب جديد', [n - prevPending.current]));
    prevPending.current = n;
  }, [t.rows]);

  const counts = useMemo(() => {
    const c = { all: 0, archived: 0 };
    Object.keys(STATUS).forEach((k) => { c[k] = 0; });
    t.rows.forEach((o) => { if (o.archived_at) { c.archived += 1; return; } c.all += 1; const k = o.status || 'pending'; c[k] = (c[k] || 0) + 1; });
    return c;
  }, [t.rows]);

  const list = useMemo(() => {
    const s = dq.trim().toLowerCase();
    return t.rows.filter((o) => (st === 'archived' ? !!o.archived_at : (!o.archived_at && (st === 'all' || (o.status || 'pending') === st)))
      && inRange(o.created_at, r.from)
      && (!s || [o.order_no, o.customer_name, o.customer_phone, o.governorate, o.tracking_number].some((v) => String(v ?? '').toLowerCase().includes(s))));
  }, [t.rows, st, dq, r.key, r.from]);

  useEffect(() => { setPage(1); setSel(new Set()); }, [st, dq, r.key]);

  const rows = list.slice((page - 1) * PER, page * PER);
  const netOf = useNetRisk(rows.map((o) => normalizePhone(o.customer_phone)));
  const allOnPage = rows.length > 0 && rows.every((o) => sel.has(o.id));
  const toggle = (id) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const toggleAll = () => setSel((s) => { const n = new Set(s); rows.forEach((o) => (allOnPage ? n.delete(o.id) : n.add(o.id))); return n; });
  const selected = t.rows.filter((o) => sel.has(o.id));
  const viewing = t.rows.find((o) => o.id === viewId);

  const changeStatus = async (ids, status) => {
    if (!ids.length) return;
    setBusy(true);
    const res = await api('/api/dashboard/orders', { action: 'status', ids, status });
    setBusy(false);
    if (!res.results) { say(res.error || tx('تعذر تحديث الحالة')); return; }
    const fails = res.results.filter((x) => !x.ok);
    say(fails.length ? tx('تم تحديث {1} وتعذر {2}: {3}', [res.results.length - fails.length, fails.length, fails[0].error]) : tx('✅ تم تحويل الحالة إلى «{1}»', [STATUS[status].ar]));
    await t.refresh();
  };

  const [manualIds, setManualIds] = useState(null);
  const sendManual = async (courier, items) => {
    setBusy(true);
    const res = await api('/api/shipping/manual', { courier, items });
    setBusy(false);
    if (!res.results) { say(res.error || tx('تعذر التسجيل')); return false; }
    const ok = res.results.filter((x) => x.ok).length;
    const fail = res.results.find((x) => !x.ok);
    say(ok ? tx('🚚 تم تسجيل {1} شحنة', [ok]) + `${fail ? tx(' — تعذر: {1}', [fail.error]) : ''}` : tx('تعذر التسجيل: {1}', [fail?.error || '']));
    await t.refresh();
    return ok > 0;
  };

  const sendBosta = async (ids) => {
    if (!ids.length) return;
    setBusy(true);
    const res = await api('/api/shipping/send', { order_ids: ids });
    setBusy(false);
    if (!res.results) { say(res.error || tx('تعذر الإرسال')); return; }
    const ok = res.results.filter((x) => x.ok).length;
    const fail = res.results.find((x) => !x.ok);
    say(ok ? tx('🚚 تم إرسال {1} طلب لبوسطة', [ok]) + `${fail ? tx(' — تعذر: {1}', [fail.error]) : ''}` : tx('تعذر الإرسال: {1}', [fail?.error || '']));
    await t.refresh();
  };

  const exportCsv = (list2) => {
    const csv = toCSV(list2, [
      { label: tx('رقم الطلب'), get: (o) => o.order_no ?? o.id },
      { label: tx('التاريخ'), get: (o) => fdate(o.created_at) },
      { label: tx('العميل'), key: 'customer_name' },
      { label: tx('الهاتف'), key: 'customer_phone' },
      { label: tx('المحافظة'), key: 'governorate' },
      { label: tx('العنوان'), key: 'address' },
      { label: tx('المنتجات'), get: itemsText },
      { label: tx('الإجمالي'), key: 'total_price' },
      { label: tx('الحالة'), get: (o) => STATUS[o.status || 'pending']?.ar },
      { label: tx('شركة الشحن'), key: 'courier' },
      { label: tx('رقم التتبع'), key: 'tracking_number' },
      { label: tx('كود الخصم'), key: 'coupon_code' },
      { label: tx('المصدر'), get: (o) => o.utm?.source || '' },
    ]);
    downloadCsvFile(`orders-${new Date().toISOString().slice(0, 10)}.csv`, csv);
  };

  const print = (list2) => { if (!printWaybills(list2, store?.store_name || tx('سبايك'), cur, tx)) say(tx('اسمح بالنوافذ المنبثقة للطباعة')); };

  return (
    <>
      <PageHead title={tx('كل الطلبات')} sub={tx('{1} طلب', [t.rows.length])}>
        <button type="button" className="btn" onClick={() => exportCsv(list)}>{tx('⬇️ تصدير CSV')}</button>
        <button type="button" className="btn p" onClick={() => setManual(true)}>{tx('+ طلب يدوي')}</button>
      </PageHead>
      {t.err && <div className="card errbox">⚠️ {t.err}<br /><small>{tx('شغّل ملف spike_store_all.sql في Supabase.')}</small></div>}

      <Tabs
        value={st} onChange={setSt}
        tabs={[['all', tx('الكل'), counts.all], ...Object.entries(STATUS).map(([k, v]) => [k, v.ar, counts[k] || 0]), ['archived', tx('📦 الأرشيف'), counts.archived || 0]]}
      />
      <div className="tl">
        <input className="in" placeholder={tx('بحث بالاسم أو الهاتف أو رقم الطلب…')} value={q} onChange={(e) => setQ(e.target.value)} />
        <RangeBar r={r} />
      </div>

      {selected.length > 0 && (
        <div className="bulk">
          <b>{tx('{1} محدد', [selected.length])}</b>
          <select className="in sm" style={{ width: 150 }} value={bulkStatus} onChange={(e) => setBulkStatus(e.target.value)}>
            {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.ar}</option>)}
          </select>
          <button type="button" className="btn sm p" disabled={busy} onClick={() => changeStatus(selected.map((o) => o.id), bulkStatus)}>{tx('تطبيق الحالة')}</button>
          <button type="button" className="btn sm" disabled={busy} onClick={() => sendBosta(selected.map((o) => o.id))}>{tx('🚚 إرسال لبوسطة')}</button>
          <button type="button" className="btn sm" onClick={() => setManualIds(selected.map((o) => o.id))}>{tx('📦 شحن يدوي')}</button>
          <button type="button" className="btn sm" onClick={() => print(selected)}>{tx('🖨️ طباعة البوالص')}</button>
          <button type="button" className="btn sm" onClick={() => exportCsv(selected)}>{tx('⬇️ تصدير المحدد')}</button>
          <button type="button" className="btn sm" onClick={() => setSel(new Set())}>{tx('إلغاء التحديد')}</button>
        </div>
      )}

      <div className="card tw">
        {t.loading ? <div className="c"><Spin /></div> : rows.length === 0 ? (
          <Empty icon="📦" t={tx('لا توجد طلبات')} d={t.rows.length ? tx('جرّب تغيير الفلاتر') : tx('ستظهر هنا طلبات متجرك فور وصولها')} />
        ) : (
          <table className="tbl ord">
            <thead><tr>
              <th style={{ width: 36 }}><input type="checkbox" checked={allOnPage} onChange={toggleAll} aria-label={tx('تحديد الكل')} /></th>
              <th>{tx('الطلب')}</th><th>{tx('العميل')}</th><th>{tx('المحافظة')}</th><th>{tx('المنتجات')}</th><th>{tx('الإجمالي')}</th><th>{tx('الحالة')}</th><th>{tx('مخاطرة')}</th><th>{tx('الشحن')}</th><th />
            </tr></thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id} className={sel.has(o.id) ? 'sel' : ''}>
                  <td><input type="checkbox" checked={sel.has(o.id)} onChange={() => toggle(o.id)} aria-label={tx('تحديد')} /></td>
                  <td><b className="num">#{o.order_no ?? o.id}</b><small>{ago(o.created_at)} · {fday(o.created_at)}</small></td>
                  <td><b>{o.customer_name}</b><small className="num" dir="ltr" style={{ textAlign: 'start' }}>{o.customer_phone}</small><NetBadge r={netOf(normalizePhone(o.customer_phone))} /></td>
                  <td>{o.governorate}</td>
                  <td style={{ maxWidth: 220 }}><span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{itemsText(o)}</span></td>
                  <td className="num"><b>{money(o.total_price, cur)}</b>{o.coupon_code && <small>🏷️ {o.coupon_code}</small>}</td>
                  <td><StatusBadge s={o.status} /> <PayBadge o={o} />{o.verified && <small className="ok">{tx('✓ موثّق')}</small>}</td>
                  <td><RiskBadge score={o.risk_score} />{(Array.isArray(o.flags) ? o.flags : []).filter((f) => f !== 'needs_verify').slice(0, 2).map((f) => <small key={f} className="mut" title={tx(FLAG_LABEL[f] || f)}>⚠️ {tx(FLAG_LABEL[f] || f)}</small>)}</td>
                  <td>{o.tracking_number ? <><small className="num">{courierName(o.courier)}</small><a className="num" href={trackUrl(o.courier, o.tracking_number)} target="_blank" rel="noreferrer">{o.tracking_number}</a></> : <span className="mut">—</span>}</td>
                  <td className="acts"><button type="button" className="btn sm p" onClick={() => setViewId(o.id)}>{tx('عرض')}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <Pager total={list.length} page={page} per={PER} onPage={setPage} />
      </div>

      {manualIds && (
        <ManualShipModal
          orders={t.rows.filter((o) => manualIds.includes(o.id))} busy={busy}
          onClose={() => setManualIds(null)}
          onSubmit={async (courier, items) => { if (await sendManual(courier, items)) setManualIds(null); }}
        />
      )}

      {viewing && (
        <OrderView
          order={viewing} onClose={() => setViewId(null)} busy={busy}
          onStatus={(s) => changeStatus([viewing.id], s)} onBosta={() => sendBosta([viewing.id])} onManual={() => setManualIds([viewing.id])}
          onPrint={() => print([viewing])} onChanged={() => t.refresh()}
          onDeleted={() => { setViewId(null); t.reload(); }}
        />
      )}
      {manual && <ManualOrder onClose={() => setManual(false)} onDone={() => { setManual(false); t.reload(); }} />}
    </>
  );
}

function ManualShipModal({ orders, busy, onClose, onSubmit }) {
  const tx = useT();
  const [courier, setCourier] = useState('aramex');
  const [nums, setNums] = useState({});
  const items = orders.map((o) => ({ id: o.id, tracking: String(nums[o.id] || '').trim() }));
  const ready = items.length > 0 && items.every((x) => x.tracking);
  return (
    <Modal t={tx('📦 شحن يدوي')} x={onClose}>
      <p className="mut" style={{ marginTop: 0 }}>{tx('سلّم الطرد لأي شركة شحن، واكتب هنا رقم التتبع اللي أخدته منها. الطلب يتحول «في الشحن» ورقم التتبع يظهر للعميل.')}</p>
      <Field l={tx('شركة الشحن')}>
        <select className="in" value={courier} onChange={(e) => setCourier(e.target.value)}>
          {MANUAL_COURIERS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      {orders.map((o) => (
        <div className="pls" key={o.id}>
          <p><b>#{o.order_no ?? o.id}</b> {o.customer_name}<small>{o.governorate}</small></p>
          <input className="in num" dir="ltr" style={{ maxWidth: 200 }} placeholder={tx('رقم التتبع')} value={nums[o.id] || ''} onChange={(e) => setNums({ ...nums, [o.id]: e.target.value })} />
        </div>
      ))}
      <div className="row" style={{ marginTop: 12 }}>
        <button type="button" className="btn p" disabled={busy || !ready} onClick={() => onSubmit(courier, items)}>{busy ? '...' : tx('تسجيل الشحنات')}</button>
        <button type="button" className="btn" onClick={onClose}>{tx('إلغاء')}</button>
      </div>
    </Modal>
  );
}

function OrderView({ order: o, onClose, onStatus, onBosta, onManual, onPrint, onChanged, onDeleted, busy }) {
  const tx = useT();
  const { cfg, cur, say, uid } = useDash();
  const wa = useWa();
  const [note, setNote] = useState(o.internal_note || '');
  const [savingNote, setSavingNote] = useState(false);
  const [hist, setHist] = useState([]);
  useEffect(() => {
    let off = false;
    supabase.from('order_status_log').select('from_status,to_status,by_role,created_at').eq('order_id', String(o.id)).order('created_at', { ascending: true })
      .then(({ data }) => { if (!off) setHist(data || []); });
    return () => { off = true; };
  }, [o.id, o.status]);
  const st = o.status || 'pending';
  const items = Array.isArray(o.items) ? o.items : [];
  const courier = Number(cfg.shipping.courier_cost) || 0;
  const profit = orderProfit(o, courier);
  const waVars = { name: o.customer_name, order_no: o.order_no ?? o.id, total: o.total_price, tracking: o.tracking_number, lang: o.utm?.lang };

  const saveNote = async () => {
    setSavingNote(true);
    const { error } = await supabase.from('orders').update({ internal_note: note, updated_at: new Date().toISOString() }).eq('id', o.id).eq('store_id', uid);
    setSavingNote(false);
    if (error) say(tx('تعذر الحفظ: {1}', [error.message])); else { say(tx('✅ تم حفظ الملاحظة')); onChanged(); }
  };
  const confirmTransfer = async () => {
    if (!window.confirm(tx('تأكد إن التحويل وصل حسابك فعلاً قبل التأكيد. متأكد؟'))) return;
    const r = await api('/api/dashboard/orders', { action: 'paid', id: o.id });
    if (!r.ok) { say(r.error || tx('تعذر تأكيد الدفع')); return; }
    say(tx('✅ تم تأكيد استلام التحويل')); onChanged();
  };
  const markVerified = async () => {
    const { error } = await supabase.from('orders').update({ verified: true, verified_at: new Date().toISOString() }).eq('id', o.id).eq('store_id', uid);
    if (error) say(error.message); else { say(tx('✓ تم توثيق الطلب')); onChanged(); }
  };
  const block = async () => {
    if (!window.confirm(tx('حظر الرقم {1} من الطلب؟', [o.customer_phone]))) return;
    const { error } = await supabase.from('store_blocklist').upsert({ store_id: uid, phone: normalizePhone(o.customer_phone), kind: 'order', reason: tx('من الطلب #{1}', [o.order_no ?? o.id]) }, { onConflict: 'store_id,phone,kind' });
    say(error ? error.message : tx('🚫 تم حظر الرقم'));
  };
  const del = async () => {
    const archiving = !o.archived_at;
    if (!window.confirm(archiving ? tx('أرشفة هذا الطلب؟ هيختفي من القايمة ويظهر في تبويب الأرشيف.') : tx('إرجاع الطلب من الأرشيف؟'))) return;
    const { error } = await supabase.from('orders').update({ archived_at: archiving ? new Date().toISOString() : null }).eq('id', o.id).eq('store_id', uid);
    if (error) say(tx('تعذر التنفيذ: {1}', [error.message])); else { say(archiving ? tx('📦 تمت الأرشفة') : tx('↩️ تم الإرجاع')); onDeleted(); }
  };
  const openWa = (key) => {
    const text = wa.message(key, waVars);
    window.open(wa.url(o.customer_phone, text), '_blank', 'noopener');
    wa.log(normalizePhone(o.customer_phone), key);
  };

  return (
    <Modal wide t={tx('طلب #{1}', [o.order_no ?? o.id])} x={onClose}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div><StatusBadge s={st} /> <PayBadge o={o} /> <span className="mut">{fdate(o.created_at)}</span></div>
        {o.payment_status === 'awaiting' ? <div className="err" style={{ marginTop: 8 }}>{tx('في انتظار الدفع — ما تشحنش الطلب لحد ما يتأكد')}</div> : null}
        <div className="chips">
          {Object.entries(STATUS).map(([k, v]) => (
            <button key={k} type="button" disabled={busy || k === st} className={'chip' + (k === st ? ' act' : '')} onClick={() => onStatus(k)}>{v.ar}</button>
          ))}
        </div>
      </div>

      <div className="two">
        <div className="card">
          <h3>{tx('👤 العميل')}</h3>
          <div className="pls"><p><b>{o.customer_name}</b></p></div>
          <div className="pls"><p className="num" dir="ltr" style={{ textAlign: 'start' }}>{o.customer_phone}{o.phone2 ? ` · ${o.phone2}` : ''}</p>
            <a className="btn sm" href={`tel:${o.customer_phone}`}>{tx('اتصال')}</a>
            <button type="button" className="btn sm wa" onClick={() => openWa('confirm')}>{tx('واتساب')}</button></div>
          {o.email && <div className="pls"><p className="num" dir="ltr" style={{ textAlign: 'start' }}>{o.email}</p></div>}
          <div className="pls"><p>{o.governorate}<small>{o.address}</small></p><CopyBtn text={`${o.customer_name}\n${o.customer_phone}\n${o.governorate} - ${o.address}`} label={tx('نسخ')} /></div>
          {o.notes && <div className="pls"><p>📝 {o.notes}</p></div>}
        </div>

        <div className="card">
          <h3>{tx('🧾 الحساب')}</h3>
          <div className="pls"><p>{tx('المنتجات')}</p><b className="num">{money(o.subtotal, cur)}</b></div>
          {Number(o.discount) > 0 && <div className="pls"><p>{tx('خصم')} {o.coupon_code ? `(${o.coupon_code})` : ''}</p><b className="num ok">- {money(o.discount, cur)}</b></div>}
          <div className="pls"><p>{tx('الشحن')}</p><b className="num">{Array.isArray(o.flags) && o.flags.includes('shipping_pending') ? tx('يتأكد على واتساب') : money(o.shipping_cost, cur)}</b></div>
          {Number(o.cod_fee) > 0 && <div className="pls"><p>{tx('رسوم الدفع عند الاستلام')}</p><b className="num">{money(o.cod_fee, cur)}</b></div>}
          <div className="pls"><p><b>{tx('الإجمالي (يُحصَّل من العميل)')}</b></p><b className="num" style={{ fontSize: 18 }}>{money(o.total_price, cur)}</b></div>
          <div className="pls"><p>{tx('التكلفة')}</p><b className="num">{money(o.cost_total, cur)}</b></div>
          <div className="pls"><p>{tx('صافي الربح التقديري')}</p><b className={'num ' + (profit >= 0 ? 'ok' : 'warn')}>{money(profit, cur)}</b></div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h3>{tx('🛍️ المنتجات')}</h3>
        {items.map((i, k) => (
          <div className="pls" key={k}>
            {i.image ? <img src={i.image} alt="" className="thumb" /> : <span className="thumb ph">🖼️</span>}
            <p><b>{i.title}</b>{i.bump && <> <Badge c="#e08f4f">Order Bump</Badge></>}{Array.isArray(i.bundle) && i.bundle.length ? <> <Badge c="#0E8FC0">{tx('باقة {1} قطع', [i.bundle.reduce((a, b) => a + (Number(b.qty) || 1), 0)])}</Badge></> : null}
              <small>{i.options && Object.keys(i.options).length ? Object.entries(i.options).map(([a, b]) => `${a}: ${b}`).join(' · ') : ''}{i.offer ? ` · ${i.offer}` : ''}</small>
              {Array.isArray(i.bundle) && i.bundle.length ? <small className="mut" style={{ display: 'block' }}>{i.bundle.map((b) => `${b.title}${Number(b.qty) > 1 ? ` ×${b.qty}` : ''}${b.options && Object.keys(b.options).length ? ` (${Object.values(b.options).join('/')})` : ''}`).join(' + ')}</small> : null}</p>
            <span className="num">×{i.qty}</span><b className="num">{money(i.line_total, cur)}</b>
          </div>
        ))}
      </div>

      <div className="two" style={{ marginTop: 14 }}>
        <div className="card">
          <h3>{tx('🛡️ الحماية والتوثيق')}</h3>
          <div className="pls"><p>{tx('نسبة المخاطرة')}</p><RiskBadge score={o.risk_score} /></div>
          {o.payment_method === 'instapay' ? (
            <div className="pls"><p>{tx('⚡ انستا باي')}{o.payment_ref ? <> · {tx('رقم العملية')}: <b className="num">{o.payment_ref}</b></> : null}</p>
              {o.payment_status === 'awaiting' ? <button type="button" className="btn sm p" onClick={confirmTransfer}>{tx('✓ تأكيد استلام التحويل')}</button> : null}</div>
          ) : null}
          {(Array.isArray(o.flags) ? o.flags : []).map((f) => <div key={f} className="pls"><p>⚠️ {tx(FLAG_LABEL[f] || f)}</p></div>)}
          <div className="pls"><p>{tx('المصدر')}</p><span className="num">{o.utm?.source || o.source || '—'}{o.utm?.campaign ? ` / ${o.utm.campaign}` : ''}{o.utm?.ref ? ` · ref:${o.utm.ref}` : ''}</span></div>
          <div className="row" style={{ marginTop: 10, marginBottom: 0 }}>
            {o.verified ? <Badge c="#2f855a">{tx('✓ موثّق')}</Badge> : <button type="button" className="btn sm" onClick={markVerified}>{tx('✓ تحديد كموثّق')}</button>}
            <button type="button" className="btn sm" onClick={() => openWa('verify')}>{tx('رسالة توثيق')}</button>
            <button type="button" className="btn sm dng" onClick={block}>{tx('🚫 حظر الرقم')}</button>
          </div>
        </div>
        <div className="card">
          <h3>{tx('🚚 الشحن')}</h3>
          {o.tracking_number ? (
            <>
              <div className="pls"><p>{courierName(o.courier)}</p><b className="num">{o.tracking_number}</b></div>
              <div className="row" style={{ marginBottom: 0 }}>
                {trackUrl(o.courier, o.tracking_number) && <a className="btn sm" href={trackUrl(o.courier, o.tracking_number)} target="_blank" rel="noreferrer">{tx('تتبع الشحنة')}</a>}
                <button type="button" className="btn sm wa" onClick={() => openWa('shipped')}>{tx('إبلاغ العميل')}</button>
              </div>
            </>
          ) : (
            <>
              <p className="mut">{tx('لم يُرسل للشحن بعد.')}</p>
              <div className="row" style={{ marginBottom: 0 }}>
                <button type="button" className="btn p sm" disabled={busy || !['pending', 'confirmed'].includes(st)} onClick={onBosta}>{tx('🚚 إرسال لبوسطة')}</button>
                <button type="button" className="btn sm" disabled={busy || !['pending', 'confirmed'].includes(st)} onClick={onManual}>{tx('📦 شحن يدوي (أي شركة)')}</button>
                <button type="button" className="btn sm" onClick={onPrint}>{tx('🖨️ طباعة بوليصة')}</button>
              </div>
              <small className="hint">{tx('«إرسال لبوسطة» يتطلب تفعيل بوسطة من «التطبيقات». «شحن يدوي» يشتغل مع أي شركة: اكتب رقم التتبع بنفسك.')}</small>
            </>
          )}
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        {hist.length > 0 && (
          <div style={{ marginBottom: 14, paddingBottom: 12, borderBottom: '1px solid var(--ln, #e2e8f0)' }}>
            <h3>{tx('🕓 سجل الحالة')} <small>{tx('لا يمكن تعديله')}</small></h3>
            {hist.map((h, i) => (
              <p key={i} className="mut" style={{ margin: '4px 0', fontSize: 12 }}>
                {fdate(h.created_at)} — {h.from_status ? `${STATUS[h.from_status]?.ar || h.from_status} ← ` : ''}<b>{STATUS[h.to_status]?.ar || h.to_status}</b> ({h.by_role === 'merchant' ? tx('أنت') : h.by_role === 'admin' ? tx('الأدمن') : tx('النظام')})
              </p>
            ))}
          </div>
        )}
        <h3>{tx('🗒️ ملاحظة داخلية')} <small>{tx('لا تظهر للعميل')}</small></h3>
        <textarea className="in ta" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="row" style={{ marginTop: 10, marginBottom: 0 }}>
          <button type="button" className="btn p sm" disabled={savingNote || note === (o.internal_note || '')} onClick={saveNote}>{tx('حفظ الملاحظة')}</button>
          {(o.archived_at || ['cancelled', 'returned', 'delivered'].includes(st)) && <button type="button" className="btn sm" onClick={del}>{o.archived_at ? tx('↩️ إرجاع من الأرشيف') : tx('📦 أرشفة الطلب')}</button>}
        </div>
      </div>
    </Modal>
  );
}

function ManualOrder({ onClose, onDone }) {
  const tx = useT();
  const { say, slug, uid, cur } = useDash();
  const prods = useProducts();
  const [c, setC] = useState({ name: '', phone: '', governorate: '', address: '', notes: '' });
  const [lines, setLines] = useState([{ product_id: '', qty: 1, options: {} }]);
  const [coupon, setCoupon] = useState('');
  const [quote, setQuote] = useState(null);
  const [busy, setBusy] = useState(false);

  const active = prods.rows.filter((p) => (p.status || 'active') === 'active');
  const setLine = (i, patch) => setLines((ls) => ls.map((l, k) => (k === i ? { ...l, ...patch } : l)));
  const valid = lines.filter((l) => l.product_id);
  const qkey = JSON.stringify([valid, c.governorate, coupon]);

  useEffect(() => {
    if (!valid.length || !c.governorate || !slug) { setQuote(null); return undefined; }
    const h = setTimeout(async () => {
      try {
        const res = await fetch('/api/store/quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, items: valid, governorate: c.governorate, coupon }) });
        setQuote(await res.json());
      } catch { setQuote(null); }
    }, 350);
    return () => clearTimeout(h);
  }, [qkey, slug]);

  const create = async () => {
    setBusy(true);
    const res = await api('/api/dashboard/orders', { action: 'create', store_id: uid, customer: c, items: valid, coupon });
    setBusy(false);
    if (!res.ok) { say(res.error || tx('تعذر إنشاء الطلب')); return; }
    say(tx('✅ تم إنشاء الطلب #{1}', [res.order_no]));
    onDone();
  };

  return (
    <Modal
      wide t={tx('طلب يدوي')} x={onClose}
      foot={<><button type="button" className="btn" onClick={onClose}>{tx('إلغاء')}</button><button type="button" className="btn p" disabled={busy || !valid.length} onClick={create}>{busy ? '...' : tx('إنشاء الطلب')}</button></>}
    >
      <div className="fgrid">
        <Field l={tx('اسم العميل')}><input className="in" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} /></Field>
        <Field l={tx('رقم الموبايل')}><input className="in num" dir="ltr" value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} /></Field>
        <Field l={tx('المحافظة')}>
          <select className="in" value={c.governorate} onChange={(e) => setC({ ...c, governorate: e.target.value })}>
            <option value="">{tx('اختر')}</option>{GOVERNORATES.map(([g]) => <option key={g} value={g}>{tx(g)}</option>)}
          </select>
        </Field>
        <Field l={tx('كود خصم (اختياري)')}><input className="in num" dir="ltr" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} /></Field>
        <Field l={tx('العنوان بالتفصيل')} full><input className="in" value={c.address} onChange={(e) => setC({ ...c, address: e.target.value })} /></Field>
        <Field l={tx('ملاحظات')} full><input className="in" value={c.notes} onChange={(e) => setC({ ...c, notes: e.target.value })} /></Field>
      </div>
      <h3>{tx('المنتجات')}</h3>
      {lines.map((l, i) => {
        const p = active.find((x) => String(x.id) === l.product_id);
        const groups = Array.isArray(p?.variants) ? p.variants : [];
        return (
          <div className="row" key={i}>
            <select className="in" style={{ flex: 2 }} value={l.product_id} onChange={(e) => setLine(i, { product_id: e.target.value, options: {} })}>
              <option value="">{tx('اختر منتجاً')}</option>
              {active.map((x) => <option key={x.id} value={String(x.id)}>{x.title} — {money(x.price, cur)}</option>)}
            </select>
            {groups.map((g) => (
              <select key={g.name} className="in" value={l.options[g.name] || ''} onChange={(e) => setLine(i, { options: { ...l.options, [g.name]: e.target.value } })}>
                <option value="">{g.name}</option>{(g.values || []).map((v) => <option key={v}>{v}</option>)}
              </select>
            ))}
            <input className="in num" type="number" min="1" style={{ maxWidth: 80 }} value={l.qty} onChange={(e) => setLine(i, { qty: Math.max(1, parseInt(e.target.value, 10) || 1) })} />
            {lines.length > 1 && <button type="button" className="btn sm dng" onClick={() => setLines((ls) => ls.filter((_, k) => k !== i))}>✕</button>}
          </div>
        );
      })}
      <button type="button" className="btn sm" onClick={() => setLines((ls) => [...ls, { product_id: '', qty: 1, options: {} }])}>{tx('+ منتج آخر')}</button>

      {quote && (
        <div className="card" style={{ marginTop: 14 }}>
          {quote.ok ? (
            <>
              <div className="pls"><p>{tx('المنتجات')}</p><b className="num">{money(quote.subtotal, cur)}</b></div>
              {quote.discount > 0 && <div className="pls"><p>{tx('الخصم')}</p><b className="num ok">- {money(quote.discount, cur)}</b></div>}
              <div className="pls"><p>{tx('الشحن')}</p><b className="num">{money(quote.shipping, cur)}</b></div>
              <div className="pls"><p><b>{tx('الإجمالي')}</b></p><b className="num" style={{ fontSize: 18 }}>{money(quote.total, cur)}</b></div>
              {coupon && <small className="mut">{quote.couponMsg}</small>}
            </>
          ) : <span className="warn">{quote.error}</span>}
        </div>
      )}
    </Modal>
  );
}

/* ====================== الطلبات المفقودة ====================== */
export function AbandonedScreen() {
  const tx = useT();
  const { cfg, say, cur, uid } = useDash();
  const t = useTable('abandoned_carts', { order: 'updated_at', limit: 1000 });
  const wa = useWa();
  const [showAll, setShowAll] = useState(false);
  const list = t.rows.filter((a) => showAll || !a.recovered);
  const pendingSend = list.filter((a) => !a.recovered && !a.wa_sent_at);

  const send = async (a) => {
    const text = wa.message('abandoned', { name: a.customer_name });
    window.open(wa.url(a.phone, text), '_blank', 'noopener');
    wa.log(a.phone, 'abandoned');
    await t.update(a.id, { wa_sent_at: new Date().toISOString() });
  };
  const summary = (a) => (Array.isArray(a.items) ? a.items : []).map((i) => `${i.title} ×${i.qty}`).join(tx('، '));
  const totalLost = list.filter((a) => !a.recovered).reduce((x, a) => x + (Number(a.total) || 0), 0);

  return (
    <>
      <PageHead title={tx('الطلبات المفقودة')} sub={tx('عملاء كتبوا أرقامهم ولم يكملوا الطلب')}>
        <button type="button" className="btn p" disabled={!pendingSend.length} onClick={() => send(pendingSend[0])}>{tx('📲 تواصل مع التالي ({1})', [pendingSend.length])}</button>
      </PageHead>
      {t.err && <div className="card errbox">⚠️ {t.err}</div>}
      <div className="grid3">
        <Stat label={tx('سلات يمكن استرجاعها')} value={list.filter((a) => !a.recovered).length} />
        <Stat label={tx('قيمتها المحتملة')} value={money(totalLost, cur)} color="var(--b)" />
        <Stat label={tx('لم يُتواصل معهم')} value={pendingSend.length} color="#b7791f" />
      </div>
      <div className="tl"><div className="tgrow"><Tog on={showAll} set={setShowAll} /><span>{tx('إظهار المسترجَعة أيضاً')}</span></div></div>
      <div className="card tw">
        {t.loading ? <div className="c"><Spin /></div> : list.length === 0 ? <Empty icon="🛒" t={tx('لا توجد طلبات مفقودة')} d={tx('تُسجَّل السلة تلقائياً عندما يكتب العميل رقمه ولا يكمل الطلب')} /> : (
          <table className="tbl">
            <thead><tr><th>{tx('العميل')}</th><th>{tx('المنتجات')}</th><th>{tx('القيمة')}</th><th>{tx('منذ')}</th><th>{tx('الحالة')}</th><th /></tr></thead>
            <tbody>
              {list.map((a) => (
                <tr key={a.id}>
                  <td><b>{a.customer_name || tx('بدون اسم')}</b><small className="num" dir="ltr" style={{ textAlign: 'start' }}>{a.phone}</small></td>
                  <td style={{ maxWidth: 240 }}>{summary(a)}</td>
                  <td className="num">{money(a.total, cur)}</td>
                  <td>{ago(a.updated_at || a.created_at)}</td>
                  <td>{a.recovered ? <Badge c="#2f855a">{tx('اكتمل')}</Badge> : a.wa_sent_at ? <Badge c="var(--b)">{tx('تم التواصل')}</Badge> : <Badge c="#b7791f">{tx('جديد')}</Badge>}</td>
                  <td className="acts">
                    {!a.recovered && <button type="button" className="btn sm wa" onClick={() => send(a)}>{tx('واتساب')}</button>}
                    {!a.recovered && <button type="button" className="btn sm" onClick={() => t.update(a.id, { recovered: true })}>{tx('تم')}</button>}
                    <button type="button" className="btn sm dng" onClick={async () => { if (window.confirm(tx('حذف؟'))) t.remove(a.id); }}>{tx('حذف')}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

/* ====================== الأرقام المحظورة ====================== */
export function BlockedScreen({ kind = 'order' }) {
  const tx = useT();
  const isOtp = kind === 'otp';
  return (
    <Crud
      table="store_blocklist" filter={{ kind }} noun={tx('رقم')}
      title={isOtp ? tx('الأرقام المحظورة OTP') : tx('الأرقام المحظورة من الطلب')}
      desc={isOtp
        ? tx('أرقام لا يُرسل لها رسائل توثيق، ويُعلَّم أي طلب منها «للمراجعة اليدوية» تلقائياً قبل الشحن.')
        : tx('أي عميل برقم هنا لن يستطيع إتمام طلب من متجرك (تظهر له رسالة للتواصل معك).')}
      search={(r) => `${r.phone} ${r.reason}`}
      columns={[
        { l: tx('الرقم'), render: (r) => <b className="num" dir="ltr">{r.phone}</b> },
        { l: tx('السبب'), k: 'reason' },
        { l: tx('التاريخ'), render: (r) => fday(r.created_at) },
      ]}
      fields={[
        { k: 'phone', l: tx('رقم الموبايل'), type: 'ltr', ph: '01012345678' },
        { k: 'reason', l: tx('السبب (اختياري)'), ph: tx('مثال: رفض الاستلام مرتين') },
      ]}
      validate={(e) => (isValidEgPhone(normalizePhone(e.phone)) ? '' : tx('اكتب رقم موبايل مصري صحيح (مثال 01012345678)'))}
      transform={(e) => ({ ...e, phone: normalizePhone(e.phone), kind })}
      emptyText={tx('لا توجد أرقام محظورة')}
    />
  );
}

/* ====================== العملاء ====================== */
export function CustomersScreen() {
  const tx = useT();
  const { cur, go } = useDash();
  const t = useOrders(5000);
  const wa = useWa();
  const [seg, setSeg] = useState('all');
  const [q, setQ] = useState('');
  const dq = useDebounced(q);

  const customers = useMemo(() => {
    const m = new Map();
    t.rows.forEach((o) => {
      const k = normalizePhone(o.customer_phone) || o.customer_phone;
      if (!k) return;
      const c = m.get(k) || { phone: k, name: o.customer_name, orders: 0, spent: 0, last: o.created_at, bad: 0, govs: {} };
      if (isLive(o)) { c.orders += 1; c.spent += Number(o.total_price) || 0; } else c.bad += 1;
      if (new Date(o.created_at) > new Date(c.last)) { c.last = o.created_at; c.name = o.customer_name || c.name; }
      if (o.governorate) c.govs[o.governorate] = (c.govs[o.governorate] || 0) + 1;
      m.set(k, c);
    });
    return [...m.values()].map((c) => ({
      ...c,
      gov: Object.entries(c.govs).sort((a, b) => b[1] - a[1])[0]?.[0] || '',
      seg: c.bad >= 2 || (c.bad >= 1 && c.orders === 0) ? 'risky' : c.orders >= 3 ? 'vip' : c.orders === 2 ? 'repeat' : 'new',
    })).sort((a, b) => b.spent - a.spent);
  }, [t.rows]);

  const SEG = { vip: ['VIP', '#6b46c1'], repeat: [tx('متكرر'), 'var(--b)'], new: [tx('جديد'), '#2f855a'], risky: [tx('خطر مرتجعات'), '#c53030'] };
  const counts = customers.reduce((a, c) => { a[c.seg] = (a[c.seg] || 0) + 1; return a; }, {});
  const list = customers.filter((c) => (seg === 'all' || c.seg === seg) && (!dq || `${c.name} ${c.phone}`.toLowerCase().includes(dq.toLowerCase())));
  const netOf = useNetRisk(list.slice(0, 200).map((c) => c.phone));
  const repeatRate = customers.length ? Math.round(((counts.vip || 0) + (counts.repeat || 0)) / customers.length * 100) : 0;
  const ltv = customers.length ? customers.reduce((x, c) => x + c.spent, 0) / customers.length : 0;

  const promo = (c) => {
    window.open(wa.url(c.phone, wa.message('promo', { name: c.name })), '_blank', 'noopener');
    wa.log(c.phone, 'promo');
  };
  const exportCsv = () => downloadCsvFile('customers.csv', toCSV(list, [
    { label: tx('الاسم'), key: 'name' }, { label: tx('الهاتف'), key: 'phone' }, { label: tx('المحافظة'), key: 'gov' },
    { label: tx('عدد الطلبات'), key: 'orders' }, { label: tx('إجمالي المشتريات'), get: (c) => Math.round(c.spent) },
    { label: tx('آخر طلب'), get: (c) => fday(c.last) }, { label: tx('الشريحة'), get: (c) => SEG[c.seg][0] },
  ]));

  return (
    <>
      <PageHead title={tx('العملاء')} sub={tx('مبنية تلقائياً من طلباتك')}><button type="button" className="btn" onClick={exportCsv}>{tx('⬇️ تصدير CSV')}</button></PageHead>
      <div className="grid4">
        <Stat label={tx('إجمالي العملاء')} value={customers.length} />
        <Stat label={tx('نسبة العملاء المتكررين')} value={`${repeatRate}%`} color="var(--b)" />
        <Stat label={tx('متوسط قيمة العميل')} value={money(ltv, cur)} />
        <Stat label={tx('عملاء VIP')} value={counts.vip || 0} color="#6b46c1" />
      </div>
      <Tabs value={seg} onChange={setSeg} tabs={[['all', tx('الكل'), customers.length], ...Object.entries(SEG).map(([k, v]) => [k, v[0], counts[k] || 0])]} />
      <div className="tl"><input className="in" placeholder={tx('بحث بالاسم أو الهاتف…')} value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="card tw">
        {t.loading ? <div className="c"><Spin /></div> : list.length === 0 ? <Empty icon="👥" t={tx('لا يوجد عملاء بعد')} /> : (
          <table className="tbl">
            <thead><tr><th>{tx('العميل')}</th><th>{tx('المحافظة')}</th><th>{tx('الطلبات')}</th><th>{tx('إجمالي المشتريات')}</th><th>{tx('آخر طلب')}</th><th>{tx('الشريحة')}</th><th /></tr></thead>
            <tbody>
              {list.slice(0, 200).map((c) => (
                <tr key={c.phone}>
                  <td><b>{c.name}</b><small className="num" dir="ltr" style={{ textAlign: 'start' }}>{c.phone}</small></td>
                  <td>{c.gov}</td><td className="num">{c.orders}{c.bad > 0 && <small className="warn">{tx('{1} ملغي/مرتجع', [c.bad])}</small>}</td>
                  <td className="num"><b>{money(c.spent, cur)}</b></td><td>{fday(c.last)}</td>
                  <td><Badge c={SEG[c.seg][1]}>{SEG[c.seg][0]}</Badge><NetBadge r={netOf(c.phone)} /></td>
                  <td className="acts"><button type="button" className="btn sm wa" onClick={() => promo(c)}>{tx('عرض واتساب')}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

/* ====================== النشرة البريدية ====================== */
export function NewsletterScreen() {
  const tx = useT();
  const wa = useWa();
  const sendWa = (r) => {
    window.open(wa.url(r.contact, wa.message('promo', {})), '_blank', 'noopener');
    wa.log(r.contact, 'promo');
  };
  return (
    <Crud
      table="store_newsletter" noun={tx('مشترك')}
      title={tx('النشرة البريدية')}
      desc={tx('المشتركون من قسم «اشترك ليصلك كل جديد» في متجرك. أرقام الموبايل يمكنك مراسلتها عبر واتساب مباشرة.')}
      search={(r) => r.contact}
      columns={[
        { l: tx('جهة الاتصال'), render: (r) => <b className="num" dir="ltr">{r.contact}</b> },
        { l: tx('النوع'), render: (r) => (r.contact.includes('@') ? tx('✉️ بريد') : tx('📱 موبايل')) },
        { l: tx('تاريخ الاشتراك'), render: (r) => fday(r.created_at) },
      ]}
      fields={[{ k: 'contact', l: tx('بريد إلكتروني أو رقم موبايل'), type: 'ltr' }]}
      validate={(e) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.contact || '') || isValidEgPhone(normalizePhone(e.contact)) ? '' : tx('اكتب بريداً أو رقماً صحيحاً'))}
      transform={(e) => ({ ...e, contact: String(e.contact).includes('@') ? String(e.contact).trim().toLowerCase() : normalizePhone(e.contact) })}
      canEdit={false}
      extraActions={(r) => (!r.contact.includes('@') ? <button type="button" className="btn sm wa" onClick={() => sendWa(r)}>{tx('واتساب')}</button> : null)}
      toolbar={(t) => <button type="button" className="btn" onClick={() => downloadCsvFile('newsletter.csv', toCSV(t.rows, [{ label: tx('جهة الاتصال'), key: 'contact' }, { label: tx('التاريخ'), get: (r) => fday(r.created_at) }]))}>{tx('⬇️ تصدير')}</button>}
    />
  );
}
