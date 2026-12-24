'use client';
import { useT } from '../I18n';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useDash } from './ui';

const n = (v) => Number(v) || 0;

/* جرس إشعارات التاجر: يحدّث لحظياً ويصدر صوت + إشعار متصفح لو مفعّل */
export function MerchantBell() {
  const tx = useT();
  const { uid, go } = useDash();
  const [unread, setUnread] = useState(0);
  const seen = useRef(null);

  const load = useCallback(async () => {
    if (!uid) return;
    const { data } = await supabase.from('platform_notifications').select('id, title, body, read').eq('audience', String(uid)).order('created_at', { ascending: false }).limit(30);
    const rows = data || [];
    setUnread(rows.filter((r) => !r.read).length);
    if (seen.current) {
      const fresh = rows.filter((r) => !seen.current.has(r.id) && !r.read);
      if (fresh.length) {
        try {
          const C = window.AudioContext || window.webkitAudioContext;
          const c = new C(); const o = c.createOscillator(); const g = c.createGain();
          o.connect(g); g.connect(c.destination); o.frequency.value = 880; g.gain.value = 0.08;
          o.start(); setTimeout(() => { o.stop(); c.close(); }, 180);
        } catch { /* تجاهل */ }
        fresh.forEach((r) => { try { if (typeof Notification !== 'undefined' && Notification.permission === 'granted') new Notification(r.title, { body: r.body || '' }); } catch { /* تجاهل */ } });
      }
    }
    seen.current = new Set(rows.map((r) => r.id));
  }, [uid]);

  useEffect(() => {
    seen.current = null;
    load();
    const t = setInterval(load, 30000);
    const ch = supabase.channel(`mbell-${uid}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'platform_notifications', filter: `audience=eq.${uid}` }, load).subscribe();
    return () => { clearInterval(t); supabase.removeChannel(ch); };
  }, [load, uid]);

  return (
    <button type="button" className="btn" onClick={() => go('notifs')} title={tx('الإشعارات')} style={{ position: 'relative' }}>
      🔔
      {unread > 0 && <span style={{ position: 'absolute', top: -6, insetInlineStart: -6, background: '#dc2626', color: '#fff', borderRadius: 999, fontSize: 10, fontWeight: 800, minWidth: 18, height: 18, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px' }}>{unread > 99 ? '99+' : unread}</span>}
    </button>
  );
}

/* شريط تنبيه أعلى كل شاشة: موقوف من الأدمن / خلص المجاني / قرب يخلص */
export function UsageBanner() {
  const tx = useT();
  const { store, go, act } = useDash();
  if (!store) return null;
  const state = act?.state || 'ok';
  let msg = '';
  let color = '#d97706';
  if (state === 'inactive') msg = tx('متجرك موقوف مؤقتاً من إدارة {1}. تقدر تجهّز متجرك وبياناتك، لكن البيع متوقف لحين رجوع التفعيل.', ['Spike']);
  else if (state === 'due') { msg = tx('الطلبات المجانية خلصت، ولوحة التحكم متوقفة لحين الدفع. متجرك لسه بيستقبل طلبات عادي.'); color = '#dc2626'; }
  else if (state === 'quota') { msg = tx('الطلبات المجانية خلصت والمتجر متوقف عن البيع. اشحن رصيدك أو اشترك في الباقة لتشغيله.'); color = '#dc2626'; }
  else if (act?.warn) msg = tx('استخدمت {1} من {2} طلب مجاني — فاضل {3}. اشحن رصيدك أو اشترك قبل ما يخلصوا.', [act.used, act.allowance, act.remaining]);
  if (!msg) return null;
  return (
    <div className="card" style={{ marginBottom: 14, borderColor: color, background: `${color}12` }}>
      <div className="row" style={{ marginBottom: 0 }}>
        <b style={{ color }}>⚠️ {msg}</b>
        <button type="button" className="btn p sm" onClick={() => go('plans')}>{tx('الباقات والاشتراك')}</button>
      </div>
    </div>
  );
}

/* كارت «طلباتك المجانية»: بيظهر في كل شاشات اللوحة، وبيوضّح كام طلب مستخدم من المنحة */
export function UsageCard() {
  const tx = useT();
  const { store, go, act } = useDash();
  if (!store || !act || !act.allowance) return null;
  const pct = Math.max(0, Math.min(100, Math.round((act.used / act.allowance) * 100)));
  const color = act.over ? '#dc2626' : act.warn ? '#d97706' : '#0E8FC0';
  return (
    <div className="card" style={{ marginBottom: 14, borderColor: color }}>
      <div className="row" style={{ marginBottom: 8 }}>
        <b>{tx('الطلبات المجانية')}</b>
        <span className="num" style={{ color, fontWeight: 800 }}>{tx('{1} من {2}', [act.used, act.allowance])}</span>
      </div>
      <div style={{ height: 8, borderRadius: 99, background: 'rgba(128,128,128,.18)', overflow: 'hidden' }}>
        <i style={{ display: 'block', height: '100%', width: `${pct}%`, background: color }} />
      </div>
      <p className="mut" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>
        {act.over ? tx('خلصت الطلبات المجانية. اشحن رصيدك أو اشترك في الباقة، ومتجرك يفضل بيع في الحالتين.') : tx('فاضل {1} طلب مجاني.', [act.remaining])}
        {act.warn && !act.over ? ' ' + tx('قربت تخلص — اشحن رصيدك أو اشترك في الباقة من دلوقتي.') : null}
      </p>
      <button type="button" className="btn sm" style={{ marginTop: 10 }} onClick={() => go('plans')}>{tx('الباقات والاشتراك')}</button>
    </div>
  );
}
