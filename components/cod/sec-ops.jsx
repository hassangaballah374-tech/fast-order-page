'use client';

import React, { useMemo, useState } from 'react';
import { Card, CardHead, Btn, Badge, Field, Seg, Confirm, useToast } from './ui';
import { BarPairs } from './charts';
import Icon from './icons';
import { ANGLES, DSTATUS, PSTATUS, VCLS, VLABEL } from '../../lib/cod/angles';
import {
  aggFull, courierStats, dayStr, daysBetween, fmt, groupRows, money, num, pct, plan, verdict, weeklyPlan, winnerAngles, xr,
} from '../../lib/cod/metrics';

const today = () => dayStr(new Date());
const sd = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;

/* ------------------------------ التوصيل والمرتجعات ------------------------------ */
export function Courier({ p, s, deliveries, onAddDeliveries, onDelDelivery, onSave }) {
  const toast = useToast();
  const cs = courierStats(deliveries, p.ret);
  const [bulk, setBulk] = useState({ day: today(), delivered: '', returned: '', postponed: '', pending: '' });
  const [one, setOne] = useState({ day: today(), status: 'delivered', done_day: '', city: '', amount: '', courier: '' });
  const [busy, setBusy] = useState('');
  const [askUse, setAskUse] = useState(false);
  const [del, setDel] = useState(null);

  const addBulk = async () => {
    const counts = { delivered: num(bulk.delivered), returned: num(bulk.returned), postponed: num(bulk.postponed), pending: num(bulk.pending) };
    if (!Object.values(counts).some((v) => v > 0)) { toast('اكتب عدد في حالة واحدة على الأقل'); return; }
    setBusy('bulk');
    try {
      await onAddDeliveries({ day: bulk.day, counts });
      toast('اتسجل العدد');
      setBulk((b) => ({ ...b, delivered: '', returned: '', postponed: '', pending: '' }));
    } catch (e) { toast(e.message); } finally { setBusy(''); }
  };

  const addOne = async () => {
    setBusy('one');
    try {
      await onAddDeliveries({ row: { ...one, amount: num(one.amount), done_day: one.done_day || null } });
      toast('اتضاف الطلب');
      setOne((o) => ({ ...o, city: '', amount: '', done_day: '' }));
    } catch (e) { toast(e.message); } finally { setBusy(''); }
  };

  return (
    <>
      <Card style={{ marginBottom: 14 }}>
        <CardHead
          title="أرقام التوصيل" icon="truck" sub="المرتجع الحقيقي = اللي ترجّع ÷ (اللي اتسلّم + اللي ترجّع). المعلّق والمتأجّل مش داخلين فيه."
          right={Number.isFinite(cs.realRet) ? <Btn size="sm" onClick={() => setAskUse(true)}>استخدم المرتجع الحقيقي ({pct(cs.realRet)})</Btn> : null}
        />
        <div className="kpis" style={{ gridTemplateColumns: 'repeat(5, minmax(0,1fr))', gap: 10 }}>
          {[
            ['طلبات مسجّلة', fmt(cs.total), `متسلّم ${fmt(cs.delivered)} · مرتجع ${fmt(cs.returned)}`],
            ['نسبة التسليم', pct(cs.deliveryRate), 'من اللي خلص'],
            ['المرتجع الحقيقي', pct(cs.realRet), `المتوقع ${pct(cs.expRet)}`, Number.isFinite(cs.gap) && cs.gap > 0.05],
            ['معلّق / متأجّل', fmt(cs.pending + cs.postponed), `معلّق ${fmt(cs.pending)} · متأجّل ${fmt(cs.postponed)}`],
            ['متوسط أيام التسليم', Number.isFinite(cs.avgDays) ? `${cs.avgDays.toFixed(1)} يوم` : '—', 'من الطلب للتسليم'],
          ].map(([l, v, sub, bad], i) => (
            <div className="mini" key={i} style={{ padding: '10px 11px' }}><span>{l}</span><b className={bad ? 'neg' : ''}>{v}</b><span style={{ marginTop: 2 }}>{sub}</span></div>
          ))}
        </div>
      </Card>

      <div className="grid g2e" style={{ marginBottom: 14 }}>
        <Card i={0}>
          <CardHead title="سجّل عدد الطلبات في يوم" icon="plus" sub="اكتب العدد في كل حالة، وهيتسجّل طلبات من غير تفاصيل." />
          <div className="fields">
            <Field label="اليوم" wide><input className="inp" type="date" value={bulk.day} onChange={(e) => setBulk((b) => ({ ...b, day: e.target.value }))} /></Field>
            {Object.keys(DSTATUS).map((k) => (
              <Field key={k} label={DSTATUS[k]}>
                <input className="inp" inputMode="numeric" value={bulk[k]} onChange={(e) => setBulk((b) => ({ ...b, [k]: e.target.value }))} placeholder="0" />
              </Field>
            ))}
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <Btn tone="primary" onClick={addBulk} disabled={busy === 'bulk'}>{busy === 'bulk' ? 'بيسجل…' : 'سجّل العدد'}</Btn>
          </div>
        </Card>

        <Card i={1}>
          <CardHead title="ضيف طلب بتفاصيله" icon="truck" sub="التفاصيل بتفيد في معرفة المناطق اللي بترجّع أكتر." />
          <div className="fields">
            <Field label="تاريخ الطلب"><input className="inp" type="date" value={one.day} onChange={(e) => setOne((o) => ({ ...o, day: e.target.value }))} /></Field>
            <Field label="الحالة">
              <select className="inp" value={one.status} onChange={(e) => setOne((o) => ({ ...o, status: e.target.value }))}>
                {Object.keys(DSTATUS).map((k) => <option key={k} value={k}>{DSTATUS[k]}</option>)}
              </select>
            </Field>
            <Field label="تاريخ التسليم"><input className="inp" type="date" value={one.done_day} onChange={(e) => setOne((o) => ({ ...o, done_day: e.target.value }))} /></Field>
            <Field label="المدينة"><input className="inp" value={one.city} onChange={(e) => setOne((o) => ({ ...o, city: e.target.value }))} /></Field>
            <Field label={`المبلغ (${s.currency})`}><input className="inp" inputMode="decimal" value={one.amount} onChange={(e) => setOne((o) => ({ ...o, amount: e.target.value }))} placeholder="0" /></Field>
            <Field label="شركة الشحن"><input className="inp" value={one.courier} onChange={(e) => setOne((o) => ({ ...o, courier: e.target.value }))} /></Field>
          </div>
          <div className="row" style={{ marginTop: 12 }}>
            <Btn tone="primary" icon="plus" onClick={addOne} disabled={busy === 'one'}>{busy === 'one' ? 'بيضيف…' : 'ضيف الطلب'}</Btn>
          </div>
        </Card>
      </div>

      <Card className="pad-0">
        <div className="card-h" style={{ padding: '14px 16px 0' }}><div><h2>آخر الطلبات</h2><p className="sub">{fmt(deliveries.length)} طلب مسجّل</p></div></div>
        <div className="tbl-wrap" style={{ marginTop: 10 }}>
          <table className="tbl">
            <thead><tr><th>التاريخ</th><th>المدينة</th><th className="num">المبلغ</th><th>الحالة</th><th>الشحن</th><th>التسليم</th><th /></tr></thead>
            <tbody>
              {deliveries.slice(0, 150).map((d) => (
                <tr key={d.id}>
                  <td className="num">{sd(d.day)}</td>
                  <td>{d.city || '—'}</td>
                  <td className="num">{num(d.amount) > 0 ? money(num(d.amount), s) : '—'}</td>
                  <td><Badge tone={d.status === 'delivered' ? 'v-good' : d.status === 'returned' ? 'v-stop' : d.status === 'postponed' ? 'v-watch' : 'v-none'}>{DSTATUS[d.status]}</Badge></td>
                  <td>{d.courier || '—'}</td>
                  <td>{d.done_day ? sd(d.done_day) : '—'}</td>
                  <td><button type="button" className="btn ghost sm" onClick={() => setDel(d)} style={{ color: '#c0392b' }}><Icon name="trash" size={13} /></button></td>
                </tr>
              ))}
              {!deliveries.length ? <tr><td colSpan="7" className="muted">لسه مفيش طلبات متسجّلة. ضيف طلب أو سجّل العدد لليوم.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </Card>

      <Confirm
        open={askUse} title="استخدام المرتجع الحقيقي"
        text={`هيتحط ${pct(cs.realRet)} مكان المتوقع ${pct(cs.expRet)} في المشروع، وكل الحسابات هتتغير.`}
        confirmLabel="استخدمه" danger={false}
        onConfirm={async () => { await onSave({ ret: Math.round(cs.realRet * 1000) / 10 }); setAskUse(false); toast('اتحدّثت نسبة المرتجع'); }}
        onClose={() => setAskUse(false)}
      />
      <Confirm
        open={!!del} title="حذف الطلب" text={del ? `${del.day} · ${DSTATUS[del.status]}` : ''} confirmLabel="امسح"
        onConfirm={async () => { await onDelDelivery(del.id); setDel(null); toast('اتمسح'); }} onClose={() => setDel(null)}
      />
    </>
  );
}

/* ------------------------------ خطة الاختبار ------------------------------ */
export function TestPlan({ p, s, ec, onSave }) {
  const pl = plan(p);
  const cpaRef = p.basis === 'be' ? (ec.beCpa > 0 ? ec.beCpa : 0) : num(p.cpaTarget);
  const ordersDay = num(p.ordersDay);
  const days = Math.max(1, num(p.testDays));
  const dailyBase = cpaRef * ordersDay;
  const monthBase = dailyBase * 30;
  const testPer = num(p.testMult) * cpaRef;
  const testTot = testPer * pl.total;

  const sc = [
    { n: 'متفائل', c: cpaRef * (1 + num(p.scenOpt) / 100) },
    { n: 'المتوقع', c: cpaRef },
    { n: 'متشائم', c: cpaRef * (1 + num(p.scenPess) / 100) },
  ];

  const msg = pl.count < 5 ? `اخترت ${pl.count} زوايا. الاختبار أوضح من 5 لـ8 زوايا.`
    : pl.count > 8 ? `اخترت ${pl.count} زوايا. أكتر من 8 بيشتت الميزانية.`
      : `اخترت ${pl.count} زوايا. ده عدد مناسب للاختبار.`;

  return (
    <>
      <div className="grid g2e" style={{ marginBottom: 14 }}>
        <Card i={0}>
          <CardHead title="الميزانية والاختبار" icon="chart" sub="الرقم اللي نبني عليه الميزانية اليومية" />
          <div className="fields">
            <Field label="أساس الحساب" hint="الرقم اللي نبني عليه الميزانية">
              <select className="inp" value={p.basis} onChange={(e) => onSave({ basis: e.target.value })}>
                <option value="target">CPA المستهدف</option>
                <option value="be">نقطة التعادل</option>
              </select>
            </Field>
            {[
              ['ordersDay', 'طلبات متوقعة في اليوم'],
              ['testMult', 'ميزانية الاختبار = × CPA'],
              ['testDays', 'عدد أيام الاختبار'],
              ['creativesPerAngle', 'كرييتف لكل زاوية'],
              ['scenOpt', 'سيناريو متفائل %'],
              ['scenPess', 'سيناريو متشائم %'],
            ].map(([k, label]) => (
              <Field key={k} label={label}>
                <input className="inp" inputMode="decimal" defaultValue={p[k]} onBlur={(e) => onSave({ [k]: num(e.target.value) })} />
              </Field>
            ))}
          </div>
          <dl className="kv" style={{ marginTop: 14 }}>
            {[
              ['CPA المستخدم', cpaRef > 0 ? money(cpaRef, s) : '—'],
              ['ميزانية اليوم (مع الضريبة)', money(dailyBase * ec.pf, s)],
              ['ميزانية الشهر (مع الضريبة)', money(monthBase * ec.pf, s)],
              ['ميزانية الكرييتف في الاختبار', money(testPer, s)],
              ['إجمالي ميزانية الاختبار', money(testTot, s)],
              ['عدد الكرييتف في الاختبار', `${pl.total} كرييتف`],
              ['متوسط الصرف اليومي للاختبار', money(testTot / days, s)],
            ].map(([k, v], i) => <div key={i}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
        </Card>

        <Card i={1} className="pad-0">
          <div className="card-h" style={{ padding: '14px 16px 0' }}><div><h2>السيناريوهات الشهرية</h2><p className="sub">لو الـCPA طلع أعلى أو أقل من المستهدف</p></div></div>
          <div className="tbl-wrap" style={{ marginTop: 10 }}>
            <table className="tbl">
              <thead><tr><th>السيناريو</th><th className="num">CPA</th><th className="num">الصرف</th><th className="num">طلبات</th><th className="num">متسلّم</th><th className="num">الإيراد</th><th className="num">الربح</th></tr></thead>
              <tbody>
                {sc.map((x) => {
                  if (!(x.c > 0)) return <tr key={x.n}><td>{x.n}</td><td className="num" colSpan="6">—</td></tr>;
                  const orders = monthBase / x.c;
                  const deliv = orders * ec.d;
                  const rev = deliv * ec.price;
                  const spend = monthBase * ec.pf;
                  const profit = orders * ec.contrib - spend;
                  return (
                    <tr key={x.n}>
                      <td>{x.n}</td>
                      <td className="num">{money(x.c, s)}</td>
                      <td className="num">{money(spend, s)}</td>
                      <td className="num">{fmt(Math.round(orders))}</td>
                      <td className="num">{fmt(Math.round(deliv))}</td>
                      <td className="num">{money(rev, s)}</td>
                      <td className={`num ${profit < 0 ? 'bad' : 'good'}`}>{money(profit, s)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card i={2} style={{ marginBottom: 14 }}>
        <CardHead title="الزوايا اللي هتختبرها" icon="list" sub={msg} />
        <div className="checks" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px,1fr))', gap: 4 }}>
          {ANGLES.map((a, i) => (
            <label className="chk" key={i}>
              <input
                type="checkbox" checked={(p.angles || []).indexOf(i) >= 0}
                onChange={(e) => {
                  const cur = new Set(p.angles || []);
                  if (e.target.checked) cur.add(i); else cur.delete(i);
                  onSave({ angles: Array.from(cur).sort((x, y) => x - y) });
                }}
              />
              <span>{a.name}</span>
            </label>
          ))}
        </div>
        <div className="grid g3" style={{ marginTop: 12, gap: 10 }}>
          {pl.angs.map((i) => {
            const a = ANGLES[i];
            if (!a) return null;
            return (
              <div key={i} style={{ border: '1px solid var(--line)', borderRadius: 11, padding: '11px 12px' }}>
                <div className="row"><b style={{ fontSize: 12.5 }}>{a.name}</b><Badge tone="v-none">{a.fmt}</Badge></div>
                <ul className="list" style={{ marginTop: 8 }}>
                  {a.hooks.map((h, k) => <li key={k}>{h.replace(/\{p\}/g, p.product || 'المنتج')}</li>)}
                </ul>
                <p className="hint" style={{ margin: '8px 0 0' }}>عدد الكرييتف: {pl.per} · ميزانية الزاوية: {money(testPer * pl.per, s)}</p>
              </div>
            );
          })}
        </div>
      </Card>

      <Card i={3} className="pad-0">
        <div className="card-h" style={{ padding: '14px 16px 0' }}><div><h2>مكتبة الزوايا</h2><p className="sub">كل زاوية ونوع الفيديو والفكرة</p></div></div>
        <div className="tbl-wrap" style={{ marginTop: 10 }}>
          <table className="tbl">
            <thead><tr><th>الزاوية</th><th>نوع الفيديو</th><th>الفكرة</th></tr></thead>
            <tbody>{ANGLES.map((a, i) => <tr key={i}><td>{a.name}</td><td>{a.fmt}</td><td>{a.desc}</td></tr>)}</tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

/* ------------------------------ خطة الأسبوع ------------------------------ */
export function WeekPlan({ p, s, ec, daily, onSave, onGenerate }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const items = (p.weekPlan && p.weekPlan.items) || [];
  const cnt = Object.fromEntries(Object.keys(PSTATUS).map((k) => [k, 0]));
  items.forEach((it) => { if (cnt[it.status] != null) cnt[it.status]++; });

  const gen = async () => {
    setBusy(true);
    try {
      const d = await onGenerate();
      toast(`اتولدت خطة ${d.items} كرييتف`);
    } catch (e) { toast(e.message); } finally { setBusy(false); }
  };

  return (
    <Card>
      <CardHead
        title="خطة كرييتف الأسبوع" icon="calendar"
        sub={`${Math.max(1, Math.floor(num(s.creativesWeek)) || 6)} كرييتف في الأسبوع. الزوايا الفايزة بتيجي الأول، ولكل كرييتف جملة أول 3 ثواني وشكل.`}
        right={<Btn tone="primary" icon="spark" onClick={gen} disabled={busy}>{busy ? 'بيولد…' : items.length ? 'ولّد خطة جديدة' : 'ولّد الخطة'}</Btn>}
      />
      {items.length ? (
        <>
          <p className="hint" style={{ marginTop: 0 }}>{Object.keys(PSTATUS).map((k) => `${PSTATUS[k]}: ${fmt(cnt[k])}`).join(' · ')}</p>
          <ol className="list" style={{ padding: 0, gap: 8 }}>
            {items.map((it, i) => (
              <li key={i} style={{ paddingInlineStart: 0, border: '1px solid var(--line)', borderRadius: 11, padding: '10px 12px', listStyle: 'none' }}>
                <div className="row">
                  <span style={{ width: 22, height: 22, borderRadius: 7, background: '#f1f6f3', display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 700, color: '#2fa75b' }}>{i + 1}</span>
                  <div style={{ minWidth: 0 }}>
                    <b style={{ fontSize: 12.5 }}>{ANGLES[it.angle]?.name || 'زاوية'}</b>
                    <div className="hint" style={{ margin: 0 }}>{it.hook}</div>
                    <small style={{ fontSize: 10.5, color: '#9aa8a3' }}>الشكل: {it.format}</small>
                  </div>
                  <div className="spacer" />
                  <select
                    className="inp" style={{ width: 110, height: 30 }} value={it.status}
                    onChange={(e) => {
                      const next = items.map((x, k) => (k === i ? { ...x, status: e.target.value } : x));
                      onSave({ weekPlan: { ...p.weekPlan, items: next } });
                    }}
                  >
                    {Object.keys(PSTATUS).map((k) => <option key={k} value={k}>{PSTATUS[k]}</option>)}
                  </select>
                </div>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p className="hint">لسه مفيش خطة. اضغط «ولّد الخطة» وهنوزّع الكرييتف على الزوايا اللي جابت نتيجة، ونكتب لكل واحد جملة البداية.</p>
      )}
    </Card>
  );
}

/* ------------------------------ القواعد والقرارات ------------------------------ */
export function Rules({ p, s, ec, daily, onSave }) {
  const cpa = num(p.cpaTarget);
  const sc = Number.isFinite(ec.beRoasAfter) ? ec.beRoasAfter * (1 + s.scaleMargin / 100) : NaN;
  const rows = groupRows(daily, 'ads', ec, s, p);
  const cnt = { scale: 0, good: 0, watch: 0, stop: 0 };
  rows.forEach((r) => { cnt[r.v]++; });
  const [notes, setNotes] = useState(p.notes || '');

  return (
    <>
      <Card style={{ marginBottom: 14 }}>
        <CardHead title="القواعد اللي بتتحسب بيها القرارات" icon="rule" sub="نفس القواعد اللي بتطلع الأحكام والتنبيهات" />
        <ol className="list" style={{ gap: 10, paddingInlineStart: 0 }}>
          <li style={{ listStyle: 'none', paddingInlineStart: 0 }}>لو صرفت أكتر من {s.killX} × CPA المستهدف ({money(s.killX * cpa, s)}) ومفيش ولا طلب، وقّف الإعلان.</li>
          <li style={{ listStyle: 'none', paddingInlineStart: 0 }}>زوّد الميزانية {s.scaleStep}% كل {s.scaleHours} ساعة لو ROAS بعد المرتجع أعلى من {xr(sc)} (نقطة التعادل + {s.scaleMargin}%)، ومعاك على الأقل {s.minDelivScale} طلبات متسلّمة، والربح موجب.</li>
          <li style={{ listStyle: 'none', paddingInlineStart: 0 }}>راقب لو الـCPA فوق المستهدف بحد أقصى 25%، أو لو أغلب الطلبات لسه معلقة عند شركة الشحن.</li>
        </ol>
      </Card>

      <div className="grid g2e">
        <Card i={0}>
          <CardHead title="توزيع الأحكام الحالي" icon="sliders" sub="الحكم بيتحسب على كل إعلان في الفترة المختارة" />
          <div className="row" style={{ gap: 8 }}>
            {['scale', 'good', 'watch', 'stop'].map((k) => (
              <Badge key={k} tone={VCLS[k]}>{VLABEL[k]}: {cnt[k]}</Badge>
            ))}
          </div>
          {!rows.length ? <p className="hint">مفيش إعلانات في الفترة دي.</p> : null}
        </Card>

        <Card i={1}>
          <CardHead title="سجل القرارات" icon="doc" sub="بيتحفظ مع المشروع وبيظهر في التقرير" />
          <textarea
            className="inp" rows={6} value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => onSave({ notes })}
            placeholder="مثال: وقفت إعلان الفيديو الأول يوم 12، وكبّرت الزاوية الثانية..."
            style={{ height: 'auto', padding: '9px 11px', lineHeight: 1.7 }}
          />
        </Card>
      </div>
    </>
  );
}

/* ------------------------------ التقرير ------------------------------ */
export function Report({ p, s, ec, daily, onSave }) {
  const toast = useToast();
  const [from, setFrom] = useState(() => dayStr(new Date(Date.now() - 6 * 86400000)));
  const [to, setTo] = useState(today());
  const [steps, setSteps] = useState(p.nextSteps || '');
  const list = useMemo(() => daily.filter((e) => e.day >= from && e.day <= to), [daily, from, to]);
  const days = daysBetween(from, to);
  const a = aggFull(list, ec);
  const best = groupRows(list, 'angles', ec, s, p).filter((x) => x.a.orders > 0)[0] || null;
  const series = days.map((d) => aggFull(list.filter((e) => e.day === d), ec));

  const items = [
    ['الفترة', `${from} إلى ${to}`],
    ['الصرف', money(a.spend, s)],
    ['الطلبات', fmt(a.orders)],
    ['المتسلّم / المرتجع', `${fmt(a.deliv)} / ${fmt(a.ret)}`],
    ['الإيراد', money(a.rev, s)],
    ['الربح الصافي', money(a.profit, s)],
    ['CPA الفعلي / التعادل', `${money(a.cpa, s)} / ${money(ec.beCpa, s)}`],
    ['ROAS بعد المرتجع / التعادل', `${xr(a.roasAfter)} / ${xr(ec.beRoasAfter)}`],
    ['أحسن زاوية', best ? best.name : '—'],
  ];

  const copy = async () => {
    const lines = [`تقرير: ${p.name} (${p.product || ''})`, ...items.map(([k, v]) => `${k}: ${v}`)];
    if (steps) lines.push('', 'الخطوات الجاية:', steps);
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      toast('اتنسخ. تقدر تلصقه في واتساب');
    } catch {
      toast('مش قادرين ننسخ — انسخ النص يدوي');
    }
  };

  return (
    <>
      <div className="toolbar">
        <Field label="من"><input className="inp" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
        <Field label="إلى"><input className="inp" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></Field>
        <Btn tone="ghost" onClick={() => { setFrom(dayStr(new Date(Date.now() - 6 * 86400000))); setTo(today()); }}>آخر 7 أيام</Btn>
        <Btn tone="ghost" onClick={() => { setFrom(dayStr(new Date(Date.now() - 29 * 86400000))); setTo(today()); }}>آخر 30 يوم</Btn>
        <div className="spacer" />
        <Btn icon="copy" onClick={copy}>انسخ التقرير كنص</Btn>
        <Btn icon="doc" onClick={() => window.print()}>طباعة / PDF</Btn>
      </div>

      <Card>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <div>
            <p className="eyebrow">تقرير أداء الإعلانات</p>
            <h2 style={{ margin: '2px 0 0', fontSize: 18 }}>{p.name}</h2>
            <p className="hint" style={{ margin: '2px 0 0' }}>{p.product || 'بدون اسم منتج'}</p>
          </div>
          <div className="spacer" />
          <div className="hint" style={{ textAlign: 'end', margin: 0 }}>
            <div>الفترة: {from} إلى {to}</div>
            {s.buyerName ? <div>إعداد: {s.buyerName}</div> : null}
          </div>
        </div>

        <div className="kpis" style={{ gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 10, marginTop: 14 }}>
          {[
            ['الصرف', money(a.spend, s)],
            ['الطلبات', fmt(a.orders)],
            ['الإيراد', money(a.rev, s)],
            ['الربح الصافي', money(a.profit, s)],
            ['CPA', `${money(a.cpa, s)} · التعادل ${money(ec.beCpa, s)}`],
            ['ROAS بعد المرتجع', `${xr(a.roasAfter)} · التعادل ${xr(ec.beRoasAfter)}`],
          ].map(([l, v], i) => <div className="mini" key={i} style={{ padding: '10px 11px' }}><span>{l}</span><b>{v}</b></div>)}
        </div>

        <div style={{ marginTop: 14 }}>
          {list.length ? (
            <BarPairs
              labels={days.map(sd)}
              series={[
                { name: 'الإيراد', color: '#2fa75b', values: series.map((x) => x.rev) },
                { name: 'الصرف', color: '#16324f', values: series.map((x) => x.spend) },
              ]}
              fmt={(v) => fmt(v)}
              height={180}
            />
          ) : <p className="hint">مفيش بيانات في الفترة دي.</p>}
        </div>

        <dl className="kv" style={{ marginTop: 12 }}>
          {items.map(([k, v], i) => <div key={i}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>

        <Field label="الخطوات الجاية (بتظهر في التقرير)" wide>
          <textarea
            className="inp" rows={3} value={steps} onChange={(e) => setSteps(e.target.value)} onBlur={() => onSave({ nextSteps: steps })}
            placeholder="مثال: نكبّر الإعلان الأول ونجرب زاوية الخصم"
            style={{ height: 'auto', padding: '9px 11px', lineHeight: 1.7 }}
          />
        </Field>
      </Card>
    </>
  );
}
