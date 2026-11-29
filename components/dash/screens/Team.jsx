'use client';
import { useT } from '../../I18n';
import React, { useCallback, useEffect, useState } from 'react';
import { useDash, PageHead, Empty, Spin } from '../ui';
import { supabase } from '../../../lib/supabase';
import { fday } from '../shared';

/* فريق العمل: موظف بإيميله وصلاحيات محدودة (طلبات / منتجات) من غير ما يعرف باسورد حسابك. */
const PERMS = [['orders', 'الطلبات', 'يشوف الطلبات ويغيّر حالتها ويكتب ملاحظات'], ['products', 'المنتجات والمخزون', 'يشوف المنتجات ويعدّل المخزون والبيانات (من غير حذف أو إضافة)']];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function TeamScreen() {
  const tx = useT();
  const { uid, origin, say } = useDash();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    if (!uid) return;
    const { data, error } = await supabase.from('store_staff').select('*').eq('owner_id', uid).order('created_at', { ascending: false });
    if (error) say(tx('تعذر التحميل: {1}', [error.message]));
    setRows(data || []); setLoading(false);
  }, [uid, say]);
  useEffect(() => { load(); }, [load]);
  const t = {
    rows, loading,
    insert: async (row) => { const { data, error } = await supabase.from('store_staff').insert([row]).select().single(); if (error) { say(tx('تعذر الحفظ: {1}', [error.message])); return null; } setRows((r) => [data, ...r]); return data; },
    update: async (id, patch) => { const { data, error } = await supabase.from('store_staff').update(patch).eq('id', id).eq('owner_id', uid).select().single(); if (error) { say(tx('تعذر الحفظ: {1}', [error.message])); return null; } setRows((r) => r.map((x) => (x.id === id ? data : x))); return data; },
    remove: async (id) => { const { error } = await supabase.from('store_staff').delete().eq('id', id).eq('owner_id', uid); if (error) { say(tx('تعذر الحذف: {1}', [error.message])); return; } setRows((r) => r.filter((x) => x.id !== id)); },
  };
  const [email, setEmail] = useState('');
  const [perms, setPerms] = useState(['orders']);
  const [busy, setBusy] = useState(false);
  const link = origin ? `${origin}/dashboard?staff=${uid}` : '';

  const add = async () => {
    const e = email.trim().toLowerCase();
    if (!EMAIL.test(e)) { say(tx('اكتب إيميل صحيح')); return; }
    if (!perms.length) { say(tx('اختار صلاحية واحدة على الأقل')); return; }
    if (t.rows.some((r) => r.staff_email === e)) { say(tx('الإيميل ده مضاف قبل كده')); return; }
    setBusy(true);
    const r = await t.insert({ staff_email: e, perms, owner_id: uid, active: true });
    setBusy(false);
    if (r) { setEmail(''); say(tx('تمت إضافة الموظف ✓')); }
  };
  const copy = async () => { try { await navigator.clipboard.writeText(link); say(tx('تم نسخ الرابط')); } catch { say(link); } };
  const toggle = (r, k) => t.update(r.id, { perms: r.perms.includes(k) ? r.perms.filter((x) => x !== k) : [...r.perms, k] });

  return (
    <>
      <PageHead title={tx('فريق العمل')} sub={tx('ضيف موظف بإيميله وحدّد يشوف إيه بالظبط. مش هيعرف باسورد حسابك.')} />
      <div className="card" style={{ marginBottom: 14, lineHeight: 1.9, fontSize: 13 }}>
        <b>{tx('إزاي بيشتغل؟')}</b>
        <ol style={{ margin: '6px 0 0', paddingInlineStart: 18 }}>
          <li>{tx('اكتب إيميل الموظف واختار صلاحياته واضغط «إضافة».')}</li>
          <li>{tx('الموظف يعمل حساب في سبايك بنفس الإيميل ويؤكد الإيميل (ضروري).')}</li>
          <li>{tx('ابعتله رابط الدخول اللي تحت، ويفتحه وهو مسجّل دخول.')}</li>
        </ol>
      </div>
      <div className="card" style={{ marginBottom: 14, display: 'grid', gap: 10 }}>
        <input className="in" dir="ltr" type="email" placeholder="employee@example.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-label={tx('إيميل الموظف')} />
        <div style={{ display: 'grid', gap: 6 }}>
          {PERMS.map(([k, l, h]) => (
            <label key={k} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              <input type="checkbox" checked={perms.includes(k)} onChange={() => setPerms((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]))} />
              <span><b>{tx(l)}</b><br /><small className="mut">{tx(h)}</small></span>
            </label>
          ))}
        </div>
        <button className="btn p" type="button" disabled={busy} onClick={add}>{busy ? '...' : tx('إضافة موظف')}</button>
      </div>
      <div className="card" style={{ marginBottom: 14, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <b>{tx('رابط دخول الموظف:')}</b>
        <code dir="ltr" style={{ flex: 1, minWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>{link}</code>
        <button className="btn" type="button" onClick={copy}>{tx('نسخ')}</button>
      </div>
      {t.loading ? <Spin /> : !t.rows.length ? <div className="card"><Empty icon="👥" t={tx('لسه ما ضفتش موظفين')} /></div> : (
        <div style={{ display: 'grid', gap: 10 }}>
          {t.rows.map((r) => (
            <div key={r.id} className="card" style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', opacity: r.active ? 1 : 0.55 }}>
              <div style={{ flex: 1, minWidth: 180 }}><b dir="ltr">{r.staff_email}</b><br /><small className="mut">{tx('أُضيف {1}', [fday(r.created_at)])}{r.active ? '' : tx(' · موقوف')}</small></div>
              {PERMS.map(([k, l]) => <label key={k} style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}><input type="checkbox" checked={r.perms.includes(k)} onChange={() => toggle(r, k)} />{tx(l)}</label>)}
              <button className="btn" type="button" onClick={() => t.update(r.id, { active: !r.active })}>{r.active ? tx('إيقاف') : tx('تفعيل')}</button>
              <button className="btn" type="button" onClick={() => { if (window.confirm(tx('حذف الموظف؟'))) t.remove(r.id); }}>{tx('حذف')}</button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
export default TeamScreen;
