'use client';
import { useT } from '../I18n';
import React from 'react';
import { useDash } from './ui';

/* لوحة التاجر بتتقفل لما الطلبات المجانية تخلص والدفع لسه ما تمّش،
   والمتجر نفسه بيفضل شغّال وبيستقبل طلبات. الشاشة دي بتوضّح ده وبتوديه للباقات. */
export default function PaymentDue() {
  const tx = useT();
  const { go, act, storeUrl } = useDash();
  const used = act?.used ?? 0;
  const allowance = act?.allowance ?? 0;
  return (
    <div className="card" style={{ maxWidth: 560, margin: '24px auto', borderColor: '#dc2626', background: '#dc262608' }}>
      <h3 style={{ marginBottom: 8 }}>{tx('⏸️ لوحة التحكم متوقفة لحين الدفع')}</h3>
      <p className="mut" style={{ marginTop: 0 }}>
        {tx('استخدمت {1} من {2} طلب مجاني. متجرك لسه شغّال وبيستقبل طلبات من العملاء عادي — اللي وقف هو لوحة التحكم بس. اشحن رصيدك أو اشترك في الباقة الشهرية وترجع تفتح فوراً.', [used, allowance])}
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
        <button type="button" className="btn p" onClick={() => go('plans')}>{tx('الباقات والاشتراك')}</button>
        {storeUrl ? <a className="btn" href={storeUrl} target="_blank" rel="noreferrer">{tx('معاينة المتجر ↗')}</a> : null}
      </div>
      <p className="mut" style={{ fontSize: 12, marginTop: 14, marginBottom: 0 }}>
        {tx('الطلبات اللي بتوصل من العملاء دلوقتي بتتسجل عادي وهتلاقيها هنا أول ما تفعّل الدفع.')}
      </p>
    </div>
  );
}
