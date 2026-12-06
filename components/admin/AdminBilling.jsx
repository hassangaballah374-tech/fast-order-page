'use client';
import { useT } from '../I18n';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { storeStateOf, commissionOf, ordersLeft, monthlyActive, toEgp, egpFmt, usdFmt, setPlatformCommission } from '../../lib/billing';
import { useUsdRate } from '../useUsdRate';

const n = (v) => Number(v) || 0; 
const money = (v) => Math.round(n(v) * 100) / 100;

export const storeState = (s) => storeStateOf(s);
const STATE = {
  ok: ['يعمل', 'bg-emerald-500/15 text-emerald-600'],
  inactive: ['غير مفعّل', 'bg-slate-500/15 text-slate-500'],
  quota: ['الرصيد خلص', 'bg-rose-500/15 text-rose-500'],
  expired: ['انتهى الاشتراك', 'bg-amber-500/15 text-amber-600'],
};

function Card({ title, value, sub, tone }) {
  return (
    <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
      <div className="text-[11px] text-slate-400 font-bold">{title}</div>
      <div className={`text-2xl font-black mt-1 ${tone || ''}`}>{value}</div>
      {sub ? <div className="text-[10px] text-slate-400 mt-0.5">{sub}</div> : null}
    </div>
  );
}

export default function AdminBilling({ isDark, initial = 'stores', onChanged }) {
  const tx = useT();
  const [tab, setTab] = useState(initial);
  const [stores, setStores] = useState([]);
  const [plans, setPlans] = useState([]);
  const [reqs, setReqs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [draft, setDraft] = useState({});
  const [pc, setPc] = useState('0.02');
  const [manual, setManual] = useState('');
  const { rate, source } = useUsdRate();

  const load = useCallback(async () => {
    const [a, b, c, k] = await Promise.all([
      supabase.from('store_profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('platform_plans').select('*').order('sort_order'),
      supabase.from('plan_requests').select('*').order('created_at', { ascending: false }).limit(200),
      supabase.from('platform_kv').select('key,value').in('key', ['commission_usd', 'usd_egp_manual']),
    ]);
    (k.data || []).forEach((x) => {
      if (x.key === 'commission_usd') { setPc(x.value || '0.02'); setPlatformCommission(Number(x.value) || 0); }
      if (x.key === 'usd_egp_manual') setManual((cur) => (cur === '' ? x.value || '' : cur));
    });
    if (a.error) setMsg(tx('تعذر تحميل المتاجر: ') + a.error.message);
    setStores(a.data || []); setPlans(b.data || []); setReqs(c.data || []);
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 20000);
    const ch = supabase.channel('admin-billing')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'orders' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'plan_requests' }, load)
      .subscribe();
    return () => { clearInterval(t); supabase.removeChannel(ch); };
  }, [load]);

  const flash = (m) => { setMsg(m); setTimeout(() => setMsg(''), 4000); };
  const after = async (m) => { await load(); if (onChanged) onChanged(); flash(m); };
  const patch = async (s, p, m) => {
    setBusy(true);
    const { error } = await supabase.from('store_profiles').update(p).eq('id', s.id);
    setBusy(false);
    if (error) { flash(tx('خطأ: ') + error.message); return; }
    await after(m || tx('تم الحفظ'));
  };

  const mailActivated = async (id) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) fetch('/api/mail/store-event', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` }, body: JSON.stringify({ type: 'activated', store_id: id }) }).catch(() => {});
    } catch { /* الإيميل اختياري */ }
  };
  const toggle = async (s) => { await patch(s, s.is_active === true ? { is_active: false } : { is_active: true, activated_at: s.activated_at || new Date().toISOString() }, s.is_active === true ? tx('تم تعطيل المتجر') : tx('تم تفعيل المتجر')); if (s.is_active !== true) mailActivated(s.id); };
  const addBalance = (s) => {
    const v = prompt(tx('كم دولار تضيف لرصيد هذا التاجر؟ (المبلغ الذي حوّله)'), '10');
    if (v === null) return;
    const add = money(n(v));
    if (add <= 0) return;
    patch(s, { wallet_balance_usd: money(n(s.wallet_balance_usd) + add), amount_paid: money(n(s.amount_paid) + add) }, tx('تمت إضافة {1} للرصيد', [usdFmt(add)]));
  };
  const addFree = (s) => {
    const v = prompt(tx('كم طلب مجاني تضيف لهذا التاجر؟'), '25');
    if (v === null) return;
    const add = Math.floor(n(v));
    if (add <= 0) return;
    patch(s, { free_orders_left: n(s.free_orders_left) + add, free_orders_total: n(s.free_orders_total) + add }, tx('تمت إضافة {1} طلب مجاني', [add]));
  };
  const setBalance = (s) => {
    const v = prompt(tx('اضبط الرصيد الحالي بالدولار (تصحيح):'), money(s.wallet_balance_usd));
    if (v === null) return;
    patch(s, { wallet_balance_usd: Math.max(0, money(n(v))) }, tx('تم ضبط الرصيد'));
  };
  const setCommission = (s) => {
    const v = prompt(tx('عمولة الطلب لهذا التاجر بالدولار (فارغ = عمولة المنصة):'), s.commission_usd ?? '');
    if (v === null) return;
    patch(s, { commission_usd: v.trim() === '' ? null : Math.max(0, n(v)) }, tx('تم تحديث العمولة'));
  };
  const renew = (s) => {
    const v = prompt(tx('اشتراك شهري: مدّ كم يوم من الآن؟ (0 = إلغاء الاشتراك الشهري)'), '30');
    if (v === null) return;
    const d = Math.floor(n(v));
    patch(s, { subscription_ends_at: d > 0 ? new Date(Date.now() + d * 86400000).toISOString() : null }, tx('تم تحديث الاشتراك الشهري'));
  };
  const toggleWa = (s) => patch(s, { whatsapp_button: s.whatsapp_button === false }, s.whatsapp_button === false ? tx('تم إظهار زر الواتساب') : tx('تم إخفاء زر الواتساب'));

  const rows = useMemo(() => stores.filter((s) => {
    const st = storeState(s);
    if (filter !== 'all' && st !== filter) return false;
    const t = q.trim().toLowerCase();
    return !t || [s.store_name, s.store_slug, s.owner_name, s.phone].some((x) => String(x || '').toLowerCase().includes(t));
  }), [stores, q, filter]);

  const totals = useMemo(() => {
    const t = { stores: stores.length, ok: 0, inactive: 0, quota: 0, expired: 0, used: 0, remaining: 0, balance: 0, topped: 0, payers: 0, monthly: 0 };
    stores.forEach((s) => {
      t[storeState(s)] += 1;
      t.used += n(s.orders_used); t.balance += n(s.wallet_balance_usd); t.topped += n(s.wallet_topped_usd);
      const r = ordersLeft(s); if (r != null) t.remaining += r; else t.monthly += 1;
      if (n(s.amount_paid) > 0) t.payers += 1;
    });
    return t;
  }, [stores]);

  const storeName = (id) => { const s = stores.find((x) => String(x.user_id) === String(id)); return s ? (s.store_name || s.store_slug) : id; };
  const planName = (id) => plans.find((p) => p.id === id)?.name || '—';

  const approve = async (r) => {
    setBusy(true);
    const pl = plans.find((x) => x.id === r.plan_id);
    /* باقة «مبلغ مفتوح» (شحن وسعرها 0): الرصيد يتضاف بالمبلغ اللي كتبه التاجر في الطلب */
    if (pl && pl.kind !== 'monthly' && (n(pl.price) <= 0 || (n(r.amount) > 0 && money(r.amount) !== money(pl.price)))) {
      const add = money(n(r.amount));
      const s = stores.find((x) => String(x.user_id) === String(r.store_id));
      if (!(add > 0) || !s) { setBusy(false); flash(tx('خطأ: المبلغ أو المتجر غير صالح')); return; }
      const up = await supabase.from('store_profiles').update({ wallet_balance_usd: money(n(s.wallet_balance_usd) + add), wallet_topped_usd: money(n(s.wallet_topped_usd) + add), amount_paid: money(n(s.amount_paid) + add), is_active: true, activated_at: s.activated_at || new Date().toISOString() }).eq('id', s.id);
      if (up.error) { setBusy(false); flash(tx('خطأ: ') + up.error.message); return; }
      const rq = await supabase.from('plan_requests').update({ status: 'approved', decided_at: new Date().toISOString() }).eq('id', r.id);
      await supabase.from('platform_notifications').insert([{ audience: String(r.store_id), kind: 'plan', title: tx('تم قبول طلب الشحن'), body: tx('أُضيف {1} لرصيدك', [usdFmt(add)]) }]);
      setBusy(false);
      if (rq.error) { flash(tx('تم الشحن لكن تعذر تحديث الطلب: ') + rq.error.message); return; }
      await after(tx('تمت الموافقة: أُضيف {1} للرصيد', [usdFmt(add)]));
      return;
    }
    const { error } = await supabase.rpc('approve_plan_request', { p_id: r.id });
    setBusy(false);
    if (error) { flash(tx('خطأ: ') + error.message); return; }
    await after(tx('تمت الموافقة: أُضيف الرصيد/الاشتراك وفُعّل المتجر'));
  };
  const reject = async (r) => {
    const note = prompt(tx('سبب الرفض (يصل للتاجر):'), '');
    if (note === null) return;
    setBusy(true);
    await supabase.from('plan_requests').update({ status: 'rejected', note, decided_at: new Date().toISOString() }).eq('id', r.id);
    await supabase.from('platform_notifications').insert([{ audience: String(r.store_id), kind: 'plan', title: tx('تم رفض طلب الاشتراك'), body: note || '' }]);
    setBusy(false);
    await after(tx('تم رفض الطلب'));
  };

  const dv = (p, k) => (draft[p.id] && k in draft[p.id] ? draft[p.id][k] : (k === 'features' ? (p.features || []).join('\n') : p[k]));
  const setD = (p, k, v) => setDraft((d) => ({ ...d, [p.id]: { ...(d[p.id] || {}), [k]: v } }));
  const savePlan = async (p) => {
    const d = draft[p.id] || {};
    const row = { ...d };
    if ('features' in d) row.features = String(d.features).split('\n').map((x) => x.trim()).filter(Boolean);
    ['price', 'sort_order'].forEach((k) => { if (k in row) row[k] = n(row[k]); });
    if (!Object.keys(row).length) return;
    setBusy(true);
    const { error } = await supabase.from('platform_plans').update(row).eq('id', p.id);
    setBusy(false);
    if (error) { flash(tx('خطأ: ') + error.message); return; }
    setDraft((x) => { const c = { ...x }; delete c[p.id]; return c; });
    await after(tx('تم حفظ الباقة'));
  };
  const addPlan = async () => {
    const code = (prompt(tx('كود الباقة بالإنجليزية (مثال: gold):'), '') || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (!code) return;
    const { error } = await supabase.from('platform_plans').insert([{ code, name: code, price: 0, currency: 'USD', kind: 'topup', sort_order: plans.length + 1 }]);
    if (error) { flash(tx('خطأ: ') + error.message); return; }
    await after(tx('تمت إضافة الباقة'));
  };
  /* تحريك الباقة لفوق/تحت: بنعيد ترقيم كل الباقات 1..n عشان الترتيب يبقى مضبوط */
  const movePlan = async (p, dir) => {
    const list = [...plans].sort((a, b) => n(a.sort_order) - n(b.sort_order) || String(a.id).localeCompare(String(b.id)));
    const i = list.findIndex((x) => x.id === p.id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    setBusy(true);
    const res = await Promise.all(list.map((x, k) => supabase.from('platform_plans').update({ sort_order: k + 1 }).eq('id', x.id)));
    setBusy(false);
    const bad = res.find((r) => r.error);
    if (bad) { flash(tx('خطأ: ') + bad.error.message); return; }
    await after(tx('تم تغيير الترتيب'));
  };
  const delPlan = async (p) => {
    if (!confirm(tx('حذف باقة «{1}»؟', [p.name]))) return;
    const { error } = await supabase.from('platform_plans').delete().eq('id', p.id);
    if (error) { flash(tx('خطأ: ') + error.message); return; }
    await after(tx('تم حذف الباقة'));
  };

  const savePricing = async () => {
    const c = n(pc);
    if (!(c > 0 && c < 5)) { flash(tx('عمولة غير صحيحة')); return; }
    const m = String(manual).trim();
    if (m !== '' && !(n(m) > 1)) { flash(tx('سعر الدولار اليدوي غير صحيح')); return; }
    const { error } = await supabase.from('platform_kv').upsert([
      { key: 'commission_usd', value: String(c), updated_at: new Date().toISOString() },
      { key: 'usd_egp_manual', value: m, updated_at: new Date().toISOString() },
    ], { onConflict: 'key' });
    if (error) { flash(tx('خطأ: ') + error.message); return; }
    setPlatformCommission(c);
    await after(tx('تم حفظ التسعير'));
  };

  const box = `rounded-2xl border ${isDark ? 'bg-[#0A2A3E] border-slate-800' : 'bg-white border-slate-200'}`;
  const inp = 'w-full p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs outline-none focus:border-[#014D6F]';
  const btn = 'px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-bold cursor-pointer hover:bg-slate-500/10 disabled:opacity-50';
  const pending = reqs.filter((r) => r.status === 'pending').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        {[['stores', tx('المتاجر والأرصدة')], ['reqs', tx('طلبات الاشتراك{1}', [pending ? ` (${pending})` : ''])], ['plans', tx('الباقات والأسعار')]].map(([id, l]) => (
          <button key={id} onClick={() => setTab(id)} className={`px-4 py-2 rounded-xl text-xs font-black cursor-pointer border ${tab === id ? 'bg-[#014D6F] text-white border-[#014D6F]' : 'border-slate-300 dark:border-slate-700'}`}>{l}</button>
        ))}
        {msg ? <span className="text-xs font-bold text-[#014D6F] mx-2">{msg}</span> : null}
      </div>

      {tab === 'stores' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Card title={tx('إجمالي التجار')} value={totals.stores} sub={tx('{1} يعمل · {2} غير مفعّل · {3} اشتراك شهري', [totals.ok, totals.inactive, totals.monthly])} />
            <Card title={tx('دفعوا / شحنوا رصيداً')} value={totals.payers} sub={tx('إجمالي المشحون {1}{2}', [usdFmt(totals.topped), rate ? ` ≈ ${egpFmt(toEgp(totals.topped, rate))}` : ''])} tone="text-emerald-600" />
            <Card title={tx('إجمالي الطلبات المستخدمة')} value={totals.used} sub={tx('المتبقي لدى التجار {1} طلب', [totals.remaining])} />
            <Card title={tx('متاجر متوقفة (الرصيد خلص)')} value={totals.quota} sub={tx('{1} غير مفعّل', [totals.inactive])} tone="text-rose-500" />
            <Card title={tx('إجمالي أرصدة التجار')} value={usdFmt(totals.balance)} sub={rate ? `≈ ${egpFmt(toEgp(totals.balance, rate))}` : ''} tone="text-amber-600" />
            <Card title={tx('سعر الدولار الآن')} value={rate ? tx('{1} ج.م', [rate]) : '...'} sub={source === 'manual' ? tx('سعر يدوي من الأدمن') : source ? tx('تلقائي ({1})', [source]) : ''} />
          </div>

          <div className={`${box} p-4`}>
            <div className="flex flex-wrap gap-2 mb-3">
              <input className={`${inp} max-w-xs`} placeholder={tx('بحث باسم المتجر/المالك/الهاتف')} value={q} onChange={(e) => setQ(e.target.value)} />
              <select className={`${inp} max-w-[160px]`} value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="all">{tx('كل الحالات')}</option>
                {Object.entries(STATE).map(([k, v]) => <option key={k} value={k}>{tx(v[0])}</option>)}
              </select>
              <button className={btn} onClick={load}>{tx('🔄 تحديث')}</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400">
                    {[tx('المتجر'), tx('الحالة'), tx('الرصيد'), tx('إجمالي الشحن'), tx('الطلبات'), tx('المتبقي'), tx('الاشتراك الشهري'), tx('العمولة'), tx('إجراءات')].map((h) => <th key={h} className="p-2 text-right whitespace-nowrap">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((s) => {
                    const st = storeState(s); const rem = ordersLeft(s);
                    return (
                      <tr key={s.id} className="border-b border-slate-100 dark:border-slate-800/60 align-top">
                        <td className="p-2"><b>{s.store_name || s.store_slug}</b><div className="text-[10px] text-slate-400" dir="ltr">{s.store_slug} · {s.phone || ''}</div></td>
                        <td className="p-2"><span className={`px-2 py-0.5 rounded-full font-bold whitespace-nowrap ${STATE[st][1]}`}>{tx(STATE[st][0])}</span></td>
                        <td className="p-2 font-mono">{usdFmt(s.wallet_balance_usd)}{rate ? <div className="text-[10px] text-slate-400">{egpFmt(toEgp(s.wallet_balance_usd, rate))}</div> : null}</td>
                        <td className="p-2 font-mono">{usdFmt(s.wallet_topped_usd)}</td>
                        <td className="p-2 font-mono">{n(s.orders_used)}</td>
                        <td className={`p-2 font-mono font-bold ${rem === 0 ? 'text-rose-500' : ''}`}>{rem == null ? '∞' : rem}{n(s.free_orders_left) > 0 ? <div className="text-[10px] text-slate-400 font-normal">{tx('منها {1} مجاني', [n(s.free_orders_left)])}</div> : null}</td>
                        <td className="p-2 whitespace-nowrap font-mono">{monthlyActive(s) ? new Date(s.subscription_ends_at).toLocaleDateString() : '—'}</td>
                        <td className="p-2 font-mono">{usdFmt(commissionOf(s))}{s.commission_usd ? <div className="text-[10px] text-slate-400">{tx('خاصة')}</div> : null}</td>
                        <td className="p-2">
                          <div className="flex flex-wrap gap-1 min-w-[260px]">
                            <button disabled={busy} className={`${btn} ${s.is_active === true ? 'text-rose-500' : 'text-emerald-600'}`} onClick={() => toggle(s)}>{s.is_active === true ? tx('تعطيل') : tx('تفعيل')}</button>
                            <button disabled={busy} className={btn} onClick={() => addBalance(s)}>{tx('+ رصيد $')}</button>
                            <button disabled={busy} className={btn} onClick={() => addFree(s)}>{tx('+ طلبات مجانية')}</button>
                            <button disabled={busy} className={btn} onClick={() => setBalance(s)}>{tx('ضبط الرصيد')}</button>
                            <button disabled={busy} className={btn} onClick={() => setCommission(s)}>{tx('العمولة')}</button>
                            <button disabled={busy} className={btn} onClick={() => renew(s)}>{tx('اشتراك شهري')}</button>
                            <button disabled={busy} className={btn} onClick={() => toggleWa(s)}>{tx('واتساب:')} {s.whatsapp_button === false ? tx('مخفي') : tx('ظاهر')}</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {!rows.length && <tr><td colSpan={9} className="p-8 text-center text-slate-400">{tx('لا توجد متاجر مطابقة')}</td></tr>}
                </tbody>
              </table>
            </div>
            <p className="text-[10px] text-slate-400 mt-3">{tx('كل طلب يخصم العمولة من رصيد التاجر. المتجر يتوقف تلقائياً (لا طلبات ولا بكسل) لو الرصيد أقل من عمولة طلب ولا يوجد اشتراك شهري ساري أو لم يُفعَّل، ويرجع تلقائياً بمجرد الشحن. الاشتراك الشهري الساري = طلبات بلا خصم.')}</p>
          </div>
        </>
      )}

      {tab === 'reqs' && (
        <div className={`${box} p-4`}>
          <h3 className="font-black mb-3">{tx('طلبات الاشتراك والشحن')}</h3>
          {(() => {
            const ok = reqs.filter((r) => r.status === 'approved');
            const sum = ok.reduce((a, r) => a + n(r.amount), 0);
            const pend = reqs.filter((r) => r.status === 'pending').reduce((a, r) => a + n(r.amount), 0);
            return (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3 text-xs">
                <div className="p-2 rounded-lg bg-slate-500/10">{tx('إجمالي المشحون (مقبول)')}<b className="block text-base">{usdFmt(sum)}</b></div>
                <div className="p-2 rounded-lg bg-slate-500/10">{tx('عدد الطلبات المقبولة')}<b className="block text-base">{ok.length}</b></div>
                <div className="p-2 rounded-lg bg-slate-500/10">{tx('متوسط الشحنة')}<b className="block text-base">{usdFmt(ok.length ? sum / ok.length : 0)}</b></div>
                <div className="p-2 rounded-lg bg-slate-500/10">{tx('قيد المراجعة')}<b className="block text-base">{usdFmt(pend)}</b></div>
              </div>
            );
          })()}
          {!reqs.length ? <div className="text-center text-slate-400 py-10 text-xs">{tx('لا توجد طلبات')}</div> : (
            <div className="space-y-2">
              {reqs.map((r) => (
                <div key={r.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap gap-3 items-center text-xs">
                  {r.proof_url ? <a href={r.proof_url} target="_blank" rel="noopener noreferrer"><img src={r.proof_url} alt={tx('إثبات الدفع')} className="w-16 h-16 rounded-lg object-cover border" /></a> : <div className="w-16 h-16 rounded-lg bg-slate-500/10 flex items-center justify-center text-slate-400">{tx('بدون صورة')}</div>}
                  <div className="flex-1 min-w-[180px]">
                    <b>{storeName(r.store_id)}</b> · {planName(r.plan_id)}
                    <div className="text-slate-400">{tx('المبلغ: {1} · {2}', [money(r.amount), new Date(r.created_at).toLocaleString()])}</div>
                    {r.note ? <div className="text-slate-500">{tx('ملاحظة: {1}', [r.note])}</div> : null}
                  </div>
                  {r.status === 'pending' ? (
                    <div className="flex gap-2">
                      <button disabled={busy} className={`${btn} text-emerald-600`} onClick={() => approve(r)}>{tx('موافقة وتفعيل')}</button>
                      <button disabled={busy} className={`${btn} text-rose-500`} onClick={() => reject(r)}>{tx('رفض')}</button>
                    </div>
                  ) : <span className={`px-2 py-0.5 rounded-full font-bold ${r.status === 'approved' ? 'bg-emerald-500/15 text-emerald-600' : 'bg-rose-500/15 text-rose-500'}`}>{r.status === 'approved' ? tx('تمت الموافقة') : tx('مرفوض')}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'plans' && (
        <div className={`${box} p-4 mb-4`}>
          <h3 className="font-black mb-3">{tx('التسعير العام')}</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs items-end">
            <label>{tx('عمولة الطلب بالدولار (الافتراضي 0.02 = 2 سنت، بتتخصم عند تسليم الطلب)')}<input className={inp} type="number" step="0.001" min="0" value={pc} onChange={(e) => setPc(e.target.value)} /></label>
            <label>{tx('سعر الدولار يدوي بالجنيه (فارغ = تلقائي، الآن')} {rate || '...'})<input className={inp} type="number" step="0.01" min="0" value={manual} onChange={(e) => setManual(e.target.value)} placeholder={tx('اتركه فارغاً للسعر التلقائي')} /></label>
            <button className="py-2 bg-[#014D6F] text-white rounded-lg font-bold cursor-pointer" onClick={savePricing}>{tx('حفظ التسعير')}</button>
          </div>
        </div>
      )}

      {tab === 'plans' && (
        <div className={`${box} p-4`}>
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-black">{tx('الباقات وأسعارها (تظهر للتاجر داخل لوحته)')}</h3>
            <button className={btn} onClick={addPlan}>{tx('+ باقة جديدة')}</button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {plans.map((p, idx) => (
              <div key={p.id} className={`p-4 rounded-xl border space-y-2 text-xs ${p.highlight ? 'border-[#014D6F]' : 'border-slate-200 dark:border-slate-800'}`}>
                <div className="flex justify-between items-center"><span className="font-mono text-slate-400" dir="ltr">{p.code}</span><span className="flex gap-1"><button disabled={busy || idx === 0} className="px-2 py-0.5 border rounded cursor-pointer disabled:opacity-30" title={tx('قبل')} onClick={() => movePlan(p, -1)}>→</button><button disabled={busy || idx === plans.length - 1} className="px-2 py-0.5 border rounded cursor-pointer disabled:opacity-30" title={tx('بعد')} onClick={() => movePlan(p, 1)}>←</button></span><button className="text-rose-500 font-bold cursor-pointer" onClick={() => delPlan(p)}>{tx('حذف')}</button></div>
                <label className="block">{tx('الاسم')}<input className={inp} value={dv(p, 'name')} onChange={(e) => setD(p, 'name', e.target.value)} /></label>
                <div className="grid grid-cols-2 gap-2">
                  <label>{tx('السعر ($)')}<input className={inp} type="number" min="0" value={dv(p, 'price')} onChange={(e) => setD(p, 'price', e.target.value)} /></label>
                  <label>{tx('النوع')}<select className={inp} value={dv(p, 'kind') || 'topup'} onChange={(e) => setD(p, 'kind', e.target.value)}><option value="topup">{tx('شحن رصيد')}</option><option value="monthly">{tx('اشتراك شهري (30 يوم)')}</option></select></label>
                  <label>{tx('الترتيب')}<input className={inp} type="number" value={dv(p, 'sort_order')} onChange={(e) => setD(p, 'sort_order', e.target.value)} /></label>
                </div>
                <label className="block">{tx('المميزات (سطر لكل ميزة)')}<textarea rows={4} className={inp} value={dv(p, 'features')} onChange={(e) => setD(p, 'features', e.target.value)} /></label>
                <div className="flex gap-4">
                  <label className="flex gap-1 items-center"><input type="checkbox" checked={!!dv(p, 'highlight')} onChange={(e) => setD(p, 'highlight', e.target.checked)} />{tx('مميزة')}</label>
                  <label className="flex gap-1 items-center"><input type="checkbox" checked={dv(p, 'enabled') !== false} onChange={(e) => setD(p, 'enabled', e.target.checked)} />{tx('ظاهرة للتجار')}</label>
                </div>
                <button disabled={busy || !draft[p.id]} className="w-full py-2 bg-[#014D6F] text-white rounded-lg font-bold cursor-pointer disabled:opacity-40" onClick={() => savePlan(p)}>{tx('حفظ')}</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
