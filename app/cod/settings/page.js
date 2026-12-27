'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Shell from '../../../components/cod/Shell';
import Icon from '../../../components/cod/icons';
import { Btn, Card, CardHead, Field, Loading, ToastHost, Confirm, Badge, useToast } from '../../../components/cod/ui';
import { AccountsPanel } from '../../../components/cod/sec-ads';
import { api, useProjects } from '../../../components/cod/data';
import { num } from '../../../lib/cod/metrics';

function SettingsView() {
  const toast = useToast();
  const { loading, projects, settings, reload } = useProjects();
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState('');
  const [restore, setRestore] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => { if (settings) setForm(settings); }, [settings]);

  const save = async (patch) => {
    const next = { ...(form || {}), ...patch };
    setForm(next);
    try {
      await api('/api/cod/settings', { method: 'PATCH', body: { settings: next } });
      toast('اتحفظ');
    } catch (e) { toast(e.message); }
  };

  const download = async () => {
    setBusy('backup');
    try {
      const res = await api('/api/cod/backup', { raw: true });
      if (!res.ok) throw new Error('تعذر إنشاء النسخة');
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `cod-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      toast('اتنزلت النسخة');
    } catch (e) { toast(e.message); } finally { setBusy(''); }
  };

  const pickFile = async (file) => {
    if (!file) return;
    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      if (payload.app !== 'cod-tracker') { toast('الملف ده مش نسخة من الأداة'); return; }
      setRestore(payload);
    } catch {
      toast('الملف مش JSON صالح');
    }
  };

  const doRestore = async () => {
    setBusy('restore');
    try {
      const d = await api('/api/cod/restore', { method: 'POST', body: { confirm: true, payload: restore } });
      toast(`اترجع ${d.projects} مشروع و${d.daily} سطر`);
      setRestore(null);
      reload();
    } catch (e) { toast(e.message); } finally { setBusy(''); }
  };

  return (
    <Shell
      title="الإعدادات" sub="القيم الافتراضية، حسابات Meta، والنسخ الاحتياطي"
      actions={<Link href="/cod" className="btn">كل المشاريع</Link>}
    >
      <div className="crumbs"><Link href="/cod">المشاريع</Link><span>/</span><span>الإعدادات</span></div>

      {loading || !form ? <Loading rows={3} /> : (
        <>
          <div className="grid g2e" style={{ marginBottom: 14 }}>
            <Card i={0}>
              <CardHead title="القيم الافتراضية" icon="sliders" sub="المشاريع الجديدة بتاخد القيم دي، وكل مشروع يقدر يغيّرها لوحده." />
              <div className="fields">
                <Field label="اسمك (بيظهر في التقرير)">
                  <input className="inp" value={form.buyerName || ''} onChange={(e) => setForm((f) => ({ ...f, buyerName: e.target.value }))} onBlur={() => save({ buyerName: form.buyerName })} />
                </Field>
                <Field label="العملة">
                  <input className="inp" value={form.currency || ''} onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))} onBlur={() => save({ currency: form.currency })} />
                </Field>
                {[
                  ['defReturn', 'نسبة المرتجع الافتراضية %'],
                  ['noOrderSpend', 'صرف من غير طلبات يطلّع تنبيه'],
                  ['creativesWeek', 'عدد الكرييتف في الأسبوع'],
                  ['killX', 'وقف لو صرف أكتر من × CPA'],
                  ['scaleStep', 'نسبة زيادة الميزانية %'],
                  ['scaleHours', 'كل كام ساعة نراجع'],
                  ['scaleMargin', 'هامش فوق التعادل قبل التكبير %'],
                  ['minDelivScale', 'أقل طلبات متسلّمة قبل التكبير'],
                  ['ctrMin', 'الحد الأدنى لـCTR %'],
                  ['hookMin', 'الحد الأدنى لـHook rate %'],
                  ['holdMin', 'الحد الأدنى لـHold rate %'],
                  ['targetMargin', 'هامش الربح المستهدف %'],
                  ['vatRate', 'نسبة الضريبة %'],
                ].map(([k, label]) => (
                  <Field key={k} label={label}>
                    <input
                      className="inp" inputMode="decimal" defaultValue={form[k]}
                      onBlur={(e) => save({ [k]: num(e.target.value) })}
                    />
                  </Field>
                ))}
                <label className="chk" style={{ gridColumn: '1 / -1' }}>
                  <input type="checkbox" checked={!!form.vatOn} onChange={(e) => save({ vatOn: e.target.checked })} />
                  <span>احسب ضريبة القيمة المضافة على الإعلان</span>
                </label>
                <label className="chk" style={{ gridColumn: '1 / -1' }}>
                  <input type="checkbox" checked={!!form.retShipFollow} onChange={(e) => save({ retShipFollow: e.target.checked })} />
                  <span>شحن المرتجع زي شحن الطلب</span>
                </label>
              </div>
            </Card>

            <div className="stack">
              <AccountsPanel accounts={[]} projects={projects.map((p) => ({ id: p.id, name: p.name }))} onChanged={reload} />
              <Card i={1}>
                <CardHead title="نسخة احتياطية" icon="download" sub="نزّل كل بياناتك كملف JSON، وارجعها في أي وقت." />
                <div className="row">
                  <Btn icon="download" onClick={download} disabled={busy === 'backup'}>{busy === 'backup' ? 'بنزّل…' : 'نزّل نسخة'}</Btn>
                  <input ref={fileRef} type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={(e) => pickFile(e.target.files?.[0])} />
                  <Btn icon="upload" tone="ghost" onClick={() => fileRef.current?.click()}>ارجع نسخة</Btn>
                </div>
                <p className="hint">
                  الاسترجاع بيستبدل كل المشاريع والسطور الحالية. توكنات حسابات Meta مش بتتحفظ في النسخة لأسباب أمنية — بعد الاسترجاع هتحتاج تدخل التوكن تاني.
                </p>
              </Card>
              <Card i={2}>
                <CardHead title="متغيرات السيرفر المطلوبة" icon="lock" sub="بتتظبط مرة واحدة على Vercel" />
                <ul className="list" style={{ gap: 6 }}>
                  <li><b>COD_TOKEN_KEY</b> — مفتاح تشفير توكنات Meta (64 حرف hex). ولّده بـ <code dir="ltr">openssl rand -hex 32</code></li>
                  <li><b>CRON_SECRET</b> — سر بيحمي الكرون اليومي.</li>
                  <li><b>META_GRAPH_VERSION</b> — اختياري، الافتراضي v26.0.</li>
                </ul>
                <p className="hint">من غير COD_TOKEN_KEY مش هتقدر تضيف حساب Meta (التوكن مش هيتخزن من غير تشفير).</p>
              </Card>
            </div>
          </div>
        </>
      )}

      <Confirm
        open={!!restore} title="استرجاع نسخة احتياطية" danger
        text={restore ? `النسخة فيها ${restore.projects?.length || 0} مشروع و${restore.daily?.length || 0} سطر. كل البيانات الحالية هتتمسح وتتحل محلها.` : ''}
        confirmLabel={busy === 'restore' ? 'بيرجع…' : 'امسح وارجع النسخة'}
        onConfirm={doRestore} onClose={() => setRestore(null)}
      />
    </Shell>
  );
}

export default function Page() {
  return <ToastHost><SettingsView /></ToastHost>;
}
