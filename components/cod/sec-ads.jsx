'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Card, CardHead, Btn, Badge, Field, Seg, Confirm, Empty, Spinner, useToast } from './ui';
import Icon from './icons';
import { ANGLES, ENTRY_FIELDS, ENTRY_KEYS, VCLS, VLABEL } from '../../lib/cod/angles';
import { autoMap, buildRows, parseDelimited, SAMPLE_CSV, TARGETS } from '../../lib/cod/csv';
import { aggFull, dayStr, fmt, groupRows, metrics, money, num, pct, rangeDays, verdict, xr } from '../../lib/cod/metrics';
import { api } from './data';

const today = () => dayStr(new Date());
const sd = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;

/* ------------------------------ لوحة حسابات Meta ------------------------------ */
export function AccountsPanel({ accounts = [], projectId, projects, onChanged, compact }) {
  const toast = useToast();
  const [form, setForm] = useState({ ad_account_id: '', token: '', label: '', project_id: projectId || '' });
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState(null);
  const [open, setOpen] = useState(!accounts.length);

  const add = async () => {
    setBusy('add'); setMsg(null);
    try {
      const d = await api('/api/cod/accounts', { method: 'POST', body: form });
      setMsg({ ok: true, text: `اتأكد الحساب: ${d.verified.name || form.ad_account_id} · ${d.verified.currency || ''} ${d.verified.statusText || ''}` });
      setForm({ ad_account_id: '', token: '', label: '', project_id: form.project_id });
      toast('الحساب اتضاف');
      onChanged?.();
    } catch (e) {
      setMsg({ ok: false, text: e.message });
    } finally { setBusy(''); }
  };

  const sync = async (id, days = 1) => {
    setBusy(id);
    try {
      const d = await api(`/api/cod/accounts/${id}/sync`, { method: 'POST', body: { days } });
      toast(d.skipped ? `اتزامن ${d.rows} سطر (${d.skipped} يوم اتساب لأن فيه تصحيح يدوي)` : `اتزامن ${d.rows} سطر من ${d.until}`);
      onChanged?.();
    } catch (e) {
      toast(e.message);
      onChanged?.();
    } finally { setBusy(''); }
  };

  const remove = async (id) => {
    try {
      await api(`/api/cod/accounts/${id}`, { method: 'DELETE' });
      toast('اتمسح الحساب');
      onChanged?.();
    } catch (e) { toast(e.message); }
  };

  return (
    <Card>
      <CardHead
        title="حساب Meta الإعلاني" icon="link"
        sub="سحب الصرف اليومي تلقائياً من Meta. التوكن بيتخزن مشفّر على السيرفر ومبيترجعش للواجهة أبداً."
        right={!compact ? <Btn size="sm" tone={open ? 'ghost' : ''} onClick={() => setOpen((v) => !v)}>{open ? 'إغلاق' : 'ضيف حساب'}</Btn> : null}
      />

      {accounts.length ? (
        <div className="stack" style={{ gap: 8, marginBottom: open ? 12 : 0 }}>
          {accounts.map((a) => (
            <div key={a.id} className="row" style={{ border: '1px solid var(--line)', borderRadius: 11, padding: '9px 11px' }}>
              <div style={{ minWidth: 0 }}>
                <b style={{ fontSize: 12.5 }}>{a.label || a.ad_account_id}</b>
                <div className="hint" style={{ margin: 0 }}>
                  {a.ad_account_id} · توكن {a.token_hint}
                  {a.last_sync_at ? ` · آخر مزامنة ${new Date(a.last_sync_at).toLocaleString('ar-EG', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : ' · لسه مزامنش'}
                </div>
                {a.last_sync_error ? <div className="hint" style={{ margin: 0, color: '#c0392b' }}>{a.last_sync_error}</div> : null}
              </div>
              <div className="spacer" />
              <Badge tone={a.status === 'active' ? 'v-good' : a.status === 'token_expired' ? 'v-stop' : 'v-watch'}>
                {a.status === 'active' ? 'متصل' : a.status === 'token_expired' ? 'التوكن انتهى' : 'مشكلة'}
              </Badge>
              <Btn size="sm" icon="sync" onClick={() => sync(a.id, 1)} disabled={busy === a.id}>{busy === a.id ? 'بيزامن…' : 'زامن دلوقتي'}</Btn>
              <Btn size="sm" tone="ghost" onClick={() => sync(a.id, 7)} disabled={busy === a.id}>آخر 7 أيام</Btn>
              <button type="button" className="btn ghost sm" onClick={() => remove(a.id)} style={{ color: '#c0392b' }} title="امسح الحساب"><Icon name="trash" size={13} /></button>
            </div>
          ))}
        </div>
      ) : (
        <p className="hint" style={{ marginTop: 0 }}>مفيش حساب مربوط. تقدر تستورد CSV من Ads Manager، أو تربط الحساب هنا ونسحب أمس كل يوم لوحده.</p>
      )}

      {open ? (
        <div style={{ borderTop: accounts.length ? '1px solid var(--line)' : '0', paddingTop: accounts.length ? 12 : 0 }}>
          <div className="fields">
            {projects && projects.length > 1 ? (
              <Field label="المشروع">
                <select className="inp" value={form.project_id} onChange={(e) => setForm((f) => ({ ...f, project_id: e.target.value }))}>
                  <option value="">اختار مشروع</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </Field>
            ) : null}
            <Field label="رقم الحساب الإعلاني" hint="من Ads Manager: act_1234567890">
              <input className="inp" value={form.ad_account_id} onChange={(e) => setForm((f) => ({ ...f, ad_account_id: e.target.value }))} placeholder="act_1234567890" dir="ltr" />
            </Field>
            <Field label="Access Token" hint="توكن فيه صلاحية ads_read. بيتخزن مشفّر ومبيظهرش تاني.">
              <input className="inp" type="password" value={form.token} onChange={(e) => setForm((f) => ({ ...f, token: e.target.value }))} placeholder="EAAG…" dir="ltr" autoComplete="off" />
            </Field>
            <Field label="اسم الحساب (اختياري)">
              <input className="inp" value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} placeholder="مثال: سيروم - حساب 1" />
            </Field>
          </div>
          <div className="row" style={{ marginTop: 10 }}>
            <Btn tone="primary" icon="check" onClick={add} disabled={busy === 'add' || !form.ad_account_id || !form.token}>
              {busy === 'add' ? 'بنختبر التوكن…' : 'اختبر واحفظ'}
            </Btn>
            <span className="hint" style={{ margin: 0 }}>بنعمل نداء حقيقي لـMeta قبل الحفظ — لو التوكن غلط أو ناقص ads_read مش هيتحفظ حاجة.</span>
          </div>
          {msg ? (
            <p className="hint" style={{ marginTop: 8, color: msg.ok ? '#1f8a4c' : '#c0392b' }}>{msg.text}</p>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

/* ------------------------------ استيراد CSV ------------------------------ */
function CsvImport({ projectId, onImport, p }) {
  const toast = useToast();
  const [step, setStep] = useState('idle');
  const [parsed, setParsed] = useState(null);
  const [map, setMap] = useState({});
  const [angle, setAngle] = useState('-1');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  const readFile = async (file) => {
    if (!file) return;
    setError('');
    try {
      const text = await file.text();
      const pr = parseDelimited(text);
      if (!pr.headers.length) { setError('الملف فاضي أو مش CSV مفهوم.'); return; }
      setParsed(pr);
      setMap(autoMap(pr.headers));
      setStep('map');
    } catch (e) {
      setError('مش قادرين نقرا الملف: ' + e.message);
    }
  };

  const built = useMemo(() => {
    if (!parsed || !map.day || !map.ad || !map.spend) return null;
    return buildRows(parsed, map, { angle });
  }, [parsed, map, angle]);

  const save = async () => {
    if (!built || !built.rows.length) return;
    setBusy(true);
    try {
      const d = await onImport(built.rows);
      toast(`اتحفظ ${d.saved} سطر${d.skipped ? ` · ${d.skipped} يوم اتساب لأن فيه تصحيح يدوي` : ''}`);
      setStep('done');
      setParsed(null);
    } catch (e) {
      toast(e.message);
    } finally { setBusy(false); }
  };

  const sample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'meta-ads-sample.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <Card>
      <CardHead
        title="استيراد من Meta Ads Manager" icon="upload"
        sub="صدّر تقرير يومي (CSV) من Ads Manager، وارفع الملف هنا. بنطابق الأعمدة بالاسم، وتشوف معاينة قبل الحفظ."
        right={<Btn size="sm" tone="ghost" onClick={sample}>ملف مثال</Btn>}
      />

      {step === 'idle' || step === 'done' ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); readFile(e.dataTransfer.files?.[0]); }}
          style={{ border: '1.5px dashed #cfe3d7', borderRadius: 12, background: '#f8fcfa', padding: '18px 14px', textAlign: 'center' }}
        >
          <Icon name="upload" size={22} style={{ color: '#2fa75b' }} />
          <p className="hint" style={{ margin: '6px 0 10px' }}>اسحب ملف CSV هنا، أو اختار ملف</p>
          <input ref={fileRef} type="file" accept=".csv,text/csv,text/plain" style={{ display: 'none' }} onChange={(e) => readFile(e.target.files?.[0])} />
          <Btn onClick={() => fileRef.current?.click()}>اختار ملف CSV</Btn>
          {step === 'done' ? <p className="hint" style={{ color: '#1f8a4c' }}>تم الحفظ. الأرقام في اللوحة اتحدّثت.</p> : null}
        </div>
      ) : null}

      {error ? <p className="hint" style={{ color: '#c0392b' }}>{error}</p> : null}

      {step === 'map' && parsed ? (
        <div style={{ marginTop: 12 }}>
          <p className="hint" style={{ marginTop: 0 }}>
            الملف فيه {parsed.rows.length} سطر و{parsed.headers.length} عمود. طابق الأعمدة، وأي عمود مش موجود سيبه فاضي.
          </p>
          <div className="fields">
            {TARGETS.map((t) => (
              <Field key={t.key} label={`${t.label}${t.need ? ' *' : ''}`}>
                <select className="inp" value={map[t.key] || ''} onChange={(e) => setMap((m) => ({ ...m, [t.key]: e.target.value }))}>
                  <option value="">— مش موجود —</option>
                  {parsed.headers.map((h) => <option key={h} value={h}>{h}</option>)}
                </select>
              </Field>
            ))}
            <Field label="الزاوية (اختياري)" hint="لو الملف كله لنفس الزاوية">
              <select className="inp" value={angle} onChange={(e) => setAngle(e.target.value)}>
                <option value="-1">بدون زاوية</option>
                {ANGLES.map((a, i) => <option key={i} value={i}>{a.name}</option>)}
              </select>
            </Field>
          </div>

          {!map.day || !map.ad || !map.spend ? (
            <p className="hint" style={{ color: '#c0392b' }}>لازم تحدد التاريخ واسم الإعلان والصرف عشان نكمل.</p>
          ) : (
            <>
              <div className="tbl-wrap" style={{ marginTop: 10 }}>
                <table className="tbl">
                  <thead><tr><th>التاريخ</th><th>الإعلان</th><th className="num">الصرف</th><th className="num">ظهور</th><th className="num">ضغطات</th><th className="num">طلبات</th><th className="num">CPA</th></tr></thead>
                  <tbody>
                    {(built?.rows || []).slice(0, 5).map((r, i) => (
                      <tr key={i}>
                        <td>{r.day}</td><td>{r.ad}</td>
                        <td className="num">{money(r.spend, p)}</td>
                        <td className="num">{fmt(r.impr)}</td>
                        <td className="num">{fmt(r.clicks)}</td>
                        <td className="num">{fmt(r.orders)}</td>
                        <td className="num">{r.orders ? money(r.spend / r.orders, p) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="hint">
                هيتحفظ {built?.rows.length || 0} سطر (نفس اليوم ونفس الإعلان بيتجمعوا). الأيام اللي فيها تصحيح يدوي مش هتتغيّر.
                {built?.skipped?.length ? ` · ${built.skipped.length} سطر اتساب (تاريخ غير مفهوم).` : ''}
              </p>
              <div className="row">
                <Btn tone="primary" icon="check" onClick={save} disabled={busy || !built?.rows.length}>{busy ? 'بيحفظ…' : `احفظ ${built?.rows.length || 0} سطر`}</Btn>
                <Btn tone="ghost" onClick={() => { setStep('idle'); setParsed(null); }}>إلغاء</Btn>
              </div>
            </>
          )}
        </div>
      ) : null}
    </Card>
  );
}

/* ------------------------------ متتبع الإعلانات ------------------------------ */
export function Ads({ p, s, ec, daily, range, setRange, onAddDaily, onDelDaily, onImport, accounts, onReloadAccounts, projects, onReload }) {
  const toast = useToast();
  const [f, setF] = useState({ date: today(), ad: '', angle: '-1' });
  const [vals, setVals] = useState({});
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState(null);

  const days = rangeDays(daily, range);
  const list = daily.filter((e) => e.day >= days[0] && e.day <= days[days.length - 1]);

  const submit = async () => {
    if (!f.date) { toast('اختار التاريخ'); return; }
    const row = { day: f.date, ad: f.ad || '', angle: Number(f.angle), source: 'manual' };
    ENTRY_KEYS.forEach((k) => { row[k] = num(vals[k]); });
    if (!row.spend && !row.orders) { toast('اكتب الصرف أو الطلبات على الأقل'); return; }
    setBusy(true);
    try {
      await onAddDaily(row);
      toast('اتسجل اليوم');
      setVals({});
      setF((x) => ({ ...x, ad: '' }));
    } catch (e) { toast(e.message); } finally { setBusy(false); }
  };

  return (
    <>
      <div className="toolbar">
        <Seg value={range} onChange={setRange} options={[{ value: '7', label: '7 أيام' }, { value: '30', label: '30 يوم' }, { value: 'all', label: 'الكل' }]} ariaLabel="الفترة" />
        <span className="hint" style={{ margin: 0 }}>{fmt(list.length)} سطر في الفترة · {fmt(daily.length)} إجمالي</span>
      </div>

      <div className="grid g2e" style={{ marginBottom: 14 }}>
        <Card i={0}>
          <CardHead title="سجّل يوم إعلان" icon="plus" sub="نفس اليوم ونفس الإعلان بيتحدّثوا مش بيتكرروا" />
          <div className="fields">
            <Field label="التاريخ"><input className="inp" type="date" value={f.date} onChange={(e) => setF((x) => ({ ...x, date: e.target.value }))} /></Field>
            <Field label="اسم الإعلان"><input className="inp" value={f.ad} onChange={(e) => setF((x) => ({ ...x, ad: e.target.value }))} placeholder="مثال: فيديو مشكلة وحل 1" /></Field>
            <Field label="الزاوية" wide>
              <select className="inp" value={f.angle} onChange={(e) => setF((x) => ({ ...x, angle: e.target.value }))}>
                <option value="-1">بدون زاوية</option>
                {ANGLES.map((a, i) => <option key={i} value={i}>{a.name}</option>)}
              </select>
            </Field>
            {ENTRY_FIELDS.map(([k, label]) => (
              <Field key={k} label={label}>
                <input className="inp" inputMode="decimal" value={vals[k] ?? ''} onChange={(e) => setVals((v) => ({ ...v, [k]: e.target.value }))} placeholder="0" />
              </Field>
            ))}
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <Btn tone="primary" icon="check" onClick={submit} disabled={busy}>{busy ? 'بيسجل…' : 'سجّل اليوم ده'}</Btn>
          </div>
          <p className="note">الطلبات والمتسلّم والمرتجع بتيجي من شغلك الفعلي. لو عندك API مربوط، الصرف والظهور بينزلوا لوحدهم.</p>
        </Card>

        <div className="stack">
          <CsvImport projectId={p.id} onImport={onImport} p={s} />
          <AccountsPanel accounts={accounts} projectId={p.id} projects={projects} onChanged={() => { onReloadAccounts?.(); onReload?.(); }} compact />
        </div>
      </div>

      <Card i={1} className="pad-0">
        <div className="card-h" style={{ padding: '14px 16px 0' }}>
          <div><h2><Icon name="list" size={15} />سجل الإعلانات</h2><p className="sub">كل سطر: صرف، طلبات، والربح الصافي والحكم</p></div>
        </div>
        <div className="tbl-wrap" style={{ marginTop: 10 }}>
          <table className="tbl">
            <thead>
              <tr><th>التاريخ</th><th>الإعلان</th><th>الزاوية</th><th className="num">الصرف</th><th className="num">طلبات</th><th className="num">متسلّم</th><th className="num">مرتجع</th><th className="num">CPA</th><th className="num">الربح</th><th>الحكم</th><th /></tr>
            </thead>
            <tbody>
              {list.slice(0, 120).map((e) => {
                const m = metrics(e, ec);
                const v = verdict(m, p, ec, s);
                const ang = +e.angle >= 0 && ANGLES[+e.angle] ? ANGLES[+e.angle].name : '—';
                return (
                  <tr key={e.id}>
                    <td className="num">{sd(e.day)}</td>
                    <td>{e.ad || 'بدون اسم'}{e.source === 'api' ? <Badge tone="teal" >API</Badge> : null}</td>
                    <td>{ang}</td>
                    <td className="num">{money(m.spend, s)}</td>
                    <td className="num">{fmt(m.orders)}</td>
                    <td className="num">{fmt(m.deliv)}</td>
                    <td className="num">{fmt(m.ret)}</td>
                    <td className="num">{Number.isFinite(m.cpa) ? money(m.cpa, s) : '—'}</td>
                    <td className={`num ${m.profit < 0 ? 'bad' : 'good'}`}>{money(m.profit, s)}</td>
                    <td><Badge tone={VCLS[v]}>{VLABEL[v]}</Badge></td>
                    <td><button type="button" className="btn ghost sm" onClick={() => setDel(e)} title="امسح السطر" style={{ color: '#c0392b' }}><Icon name="trash" size={13} /></button></td>
                  </tr>
                );
              })}
              {!list.length ? <tr><td colSpan="11" className="muted">مفيش أيام مسجّلة في الفترة دي. ابدأ من الفورم أو ارفع CSV.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </Card>

      <Confirm
        open={!!del} title="حذف السطر" text={del ? `${del.day} · ${del.ad || 'بدون اسم'} — هيتشال من الحسابات.` : ''}
        confirmLabel="امسح" onConfirm={async () => { await onDelDaily(del.id); setDel(null); toast('اتمسح'); }} onClose={() => setDel(null)}
      />
    </>
  );
}

/* ------------------------------ المقارنة ------------------------------ */
const COLS = [
  ['name', 'الإعلان', false],
  ['spend', 'الصرف', true],
  ['impr', 'الظهور', true],
  ['hook', 'Hook', true],
  ['ctr', 'CTR', true],
  ['orders', 'الطلبات', true],
  ['cpa', 'CPA', true],
  ['roasAfter', 'ROAS بعد المرتجع', true],
  ['profit', 'الربح', true],
];

export function Compare({ p, s, ec, daily, range, setRange }) {
  const [mode, setMode] = useState('ads');
  const [sort, setSort] = useState({ key: 'profit', dir: -1 });
  const days = rangeDays(daily, range);
  const list = daily.filter((e) => e.day >= days[0] && e.day <= days[days.length - 1]);
  const rows = groupRows(list, mode, ec, s, p);
  const win = rows.filter((r) => r.a.orders > 0).sort((a, b) => b.a.profit - a.a.profit)[0];
  const sorted = rows.slice().sort((x, y) => {
    const a = sort.key === 'name' ? x.name : x.a[sort.key];
    const b = sort.key === 'name' ? y.name : y.a[sort.key];
    if (typeof a === 'string' || typeof b === 'string') return sort.dir * String(a).localeCompare(String(b), 'ar');
    const fa = Number.isFinite(a);
    const fb = Number.isFinite(b);
    if (fa !== fb) return fa ? -1 : 1;
    if (!fa) return 0;
    return sort.dir * (a - b);
  });

  return (
    <>
      <div className="toolbar">
        <Seg value={mode} onChange={setMode} options={[{ value: 'ads', label: 'إعلانات' }, { value: 'angles', label: 'زوايا' }]} ariaLabel="عرض حسب" />
        <Seg value={range} onChange={setRange} options={[{ value: '7', label: '7 أيام' }, { value: '30', label: '30 يوم' }, { value: 'all', label: 'الكل' }]} ariaLabel="الفترة" />
      </div>
      <p className="hint" style={{ marginTop: 0 }}>اضغط اسم أي عمود ترتّب بيه. الصف المظلل هو الفايز (أعلى ربح ومعاه طلبات).</p>
      <Card className="pad-0">
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                {COLS.map(([k, label, numCol]) => (
                  <th key={k} className={numCol ? 'num' : ''}>
                    <button type="button" className="sortbtn" onClick={() => setSort((s2) => ({ key: k, dir: s2.key === k ? -s2.dir : (k === 'name' ? 1 : -1) }))}>
                      {label}{sort.key === k ? (sort.dir < 0 ? ' ↓' : ' ↑') : ''}
                    </button>
                  </th>
                ))}
                <th>الحكم</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => (
                <tr key={r.key} className={win && r.key === win.key ? 'win' : ''}>
                  <td>{r.name}{win && r.key === win.key ? ' · فايز' : ''}</td>
                  <td className="num">{money(r.a.spend, s)}</td>
                  <td className="num">{fmt(r.a.impr)}</td>
                  <td className="num">{pct(r.a.hook)}</td>
                  <td className="num">{pct(r.a.ctr)}</td>
                  <td className="num">{fmt(r.a.orders)}</td>
                  <td className={`num ${Number.isFinite(r.a.cpa) && Number.isFinite(ec.beCpa) ? (r.a.cpa <= ec.beCpa ? 'good' : 'bad') : ''}`}>{money(r.a.cpa, s)}</td>
                  <td className={`num ${Number.isFinite(r.a.roasAfter) && Number.isFinite(ec.beRoasAfter) ? (r.a.roasAfter >= ec.beRoasAfter ? 'good' : 'bad') : ''}`}>{xr(r.a.roasAfter)}</td>
                  <td className={`num ${r.a.profit < 0 ? 'bad' : 'good'}`}>{money(r.a.profit, s)}</td>
                  <td><Badge tone={VCLS[r.v]}>{VLABEL[r.v]}</Badge></td>
                </tr>
              ))}
              {!rows.length ? <tr><td colSpan="10" className="muted">مفيش بيانات في الفترة دي. سجّل إعلاناتك من تاب متتبع الإعلانات.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </Card>
      <p className="hint">التعادل: CPA {money(ec.beCpa, s)} · ROAS بعد المرتجع {xr(ec.beRoasAfter)}</p>
    </>
  );
}
