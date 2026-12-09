'use client';
import { useT } from '../../I18n';
import React, { useEffect, useState } from 'react';
import { useDash, Field, Spin, Tog, CopyBtn } from '../ui';
import { api } from '../hooks';

/* الدفع الأونلاين: ربط حساب التاجر عند Paymob و/أو فوري. المفاتيح السرية بتتحفظ على السيرفر ومبترجعش للمتصفح. */
function Gateway({ id, title, icon, desc, fields, g, webhook, onSaved }) {
  const tx = useT();
  const { say } = useDash();
  const [enabled, setEnabled] = useState(!!g.enabled);
  const [pub, setPub] = useState(g.pub || {});
  const [sec, setSec] = useState({});
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    const r = await api('/api/dashboard/payments', { action: 'save', provider: id, enabled, pub, sec });
    setBusy(false);
    if (!r.ok) { say(r.error || tx('تعذر الحفظ')); return; }
    setSec({}); say(tx('✅ تم الحفظ')); onSaved();
  };

  return (
    <div className="card">
      <div className="appc">
        <div className="top2">
          <span className="ai">{icon}</span>
          <div style={{ flex: 1 }}><b>{title}</b><p>{desc}</p></div>
          <Tog on={enabled} set={setEnabled} />
        </div>
        <div className="fgrid">
          {fields.map((f) => (f.toggle ? (
            <Field key={f.k} l={f.l} hint={f.hint}><Tog on={pub[f.k] === '1'} set={(v) => setPub({ ...pub, [f.k]: v ? '1' : '' })} /></Field>
          ) : (
            <Field key={f.k} l={f.l} hint={f.secret ? (g.has?.[f.k] ? tx('محفوظ ✓ اتركه فارغاً للإبقاء عليه') : f.hint) : f.hint}>
              <input
                className="in num" dir="ltr" autoComplete="off"
                type={f.secret ? 'password' : 'text'}
                placeholder={f.secret && g.has?.[f.k] ? '••••••••' : ''}
                value={f.secret ? (sec[f.k] || '') : (pub[f.k] || '')}
                onChange={(e) => (f.secret ? setSec({ ...sec, [f.k]: e.target.value }) : setPub({ ...pub, [f.k]: e.target.value }))}
              />
            </Field>
          )))}
        </div>
        {webhook ? (
          <Field l={tx('رابط الـ Webhook (ضيفه في لوحة البوابة)')} hint={tx('البوابة هتبعت عليه تأكيد الدفع')}>
            <div style={{ display: 'flex', gap: 6 }}>
              <input className="in num" dir="ltr" readOnly value={webhook} onFocus={(e) => e.target.select()} />
              <CopyBtn text={webhook} />
            </div>
          </Field>
        ) : null}
        <button type="button" className="btn p" disabled={busy} onClick={save}>{busy ? tx('جاري الحفظ...') : tx('حفظ')}</button>
      </div>
    </div>
  );
}

export function PaymentsScreen() {
  const tx = useT();
  const [data, setData] = useState(undefined);
  const load = async () => { const r = await api('/api/dashboard/payments', { action: 'get' }); setData(r.ok ? r : null); };
  useEffect(() => { load(); }, []);

  if (data === undefined) return <Spin />;
  if (data === null) return <div className="card"><p>{tx('تعذر تحميل إعدادات الدفع')}</p></div>;
  return (
    <div>
      <div className="card" style={{ marginBottom: 12 }}>
        <p className="mut">{tx('اربط حسابك عند بوابة الدفع. الفلوس بتروح لحسابك أنت مباشرة، وسبايك مش بتستلم أي مبالغ. المفاتيح بتتخزن على السيرفر ومش بتظهر هنا تاني.')}</p>
        <p className="mut" style={{ marginTop: 6 }}>{tx('لحد ما نفعّل الدفع في صفحة الطلب، بيفضل الدفع عند الاستلام هو الشغال.')}</p>
      </div>
      <Gateway
        id="instapay" icon="⚡" title={tx('انستا باي (تحويل يدوي)')}
        desc={tx('العميل يحوّل المبلغ على عنوان انستا باي بتاعك، وإنت بتأكد استلام الفلوس من تفاصيل الطلب. مفيش ربط تلقائي: انستا باي مش بتوفر ربط للتجار الأفراد.')}
        g={data.gateways.instapay || { enabled: false, pub: {}, has: {} }} webhook="" onSaved={load}
        fields={[
          { k: 'address', l: tx('عنوان انستا باي (IPA) أو رقم الموبايل'), hint: tx('مثال: name@instapay أو 01012345678') },
          { k: 'account_name', l: tx('اسم صاحب الحساب (اختياري)'), hint: tx('بيظهر للعميل عشان يتأكد قبل التحويل') },
          { k: 'note', l: tx('ملاحظة للعميل (اختياري)'), hint: tx('مثال: ابعت لقطة التحويل على واتساب') },
        ]}
      />
      <Gateway
        id="paymob" icon="💳" title="Paymob"
        desc={tx('كروت بنكية ومحافظ إلكترونية (فودافون كاش وغيرها).')}
        g={data.gateways.paymob} webhook={data.webhooks.paymob} onSaved={load}
        fields={[
          { k: 'secret_key', l: 'Secret Key', secret: true, hint: tx('من لوحة Paymob ← Settings ← Account Info') },
          { k: 'public_key', l: 'Public Key', hint: tx('من لوحة Paymob ← Settings ← Account Info') },
          { k: 'hmac_secret', l: 'HMAC Secret', secret: true, hint: tx('من لوحة Paymob ← Settings ← Account Info') },
          { k: 'integration_card', l: tx('Integration ID — كارت'), hint: tx('رقم الـ Integration لدفع الكروت') },
          { k: 'integration_wallet', l: tx('Integration ID — محفظة (اختياري)'), hint: tx('لو عايز تفعّل المحافظ') },
        ]}
      />
      <Gateway
        id="fawry" icon="🏪" title={tx('فوري')}
        desc={tx('كود دفع فوري: العميل بيدفع بالكود من أي منفذ فوري أو التطبيق أو ATM.')}
        g={data.gateways.fawry} webhook={data.webhooks.fawry} onSaved={load}
        fields={[
          { k: 'merchant_code', l: 'Merchant Code', hint: tx('من لوحة فوري') },
          { k: 'security_key', l: 'Security Key', secret: true, hint: tx('من لوحة فوري') },
          { k: 'sandbox', l: tx('بيئة التجربة (Staging)'), toggle: true, hint: tx('فعّلها للتجربة قبل الإطلاق الفعلي') },
        ]}
      />
    </div>
  );
}
