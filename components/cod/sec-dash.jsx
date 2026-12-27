'use client';

import React, { useMemo, useState } from 'react';
import { Card, CardHead, Kpi, Seg, Badge, Btn, Kv } from './ui';
import { Spark, BarPairs, Donut, DonutLegend, ProgressRows, StageBars, AreaLine, Legend } from './charts';
import Icon from './icons';
import { aggFull, dayStr, econ, fmt, groupRows, money, pct, rangeDays, shortNum, verdict, warnings, xr, action } from '../../lib/cod/metrics';
import { VCLS, VLABEL } from '../../lib/cod/angles';
import Alerts from './alerts';

const sd = (d) => `${String(d).slice(8, 10)}/${String(d).slice(5, 7)}`;

function change(cur, prev) {
  if (!Number.isFinite(prev) || !prev) return null;
  const d = ((cur - prev) / Math.abs(prev)) * 100;
  return d;
}

function prevDays(days) {
  if (!days.length) return [];
  const n = days.length;
  const start = new Date(days[0]);
  const out = [];
  for (let i = n; i >= 1; i--) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() - i);
    out.push(dayStr(d));
  }
  return out;
}

export default function Dash({ p, s, ec, daily, range, setRange, onGo, alerts = [], onDismiss }) {
  const [mode, setMode] = useState('ads');
  const days = useMemo(() => rangeDays(daily, range), [daily, range]);
  const list = useMemo(() => daily.filter((e) => e.day >= days[0] && e.day <= days[days.length - 1]), [daily, days]);
  const prev = useMemo(() => {
    if (range === 'all') return [];
    const pd = prevDays(days);
    return daily.filter((e) => e.day >= pd[0] && e.day <= pd[pd.length - 1]);
  }, [daily, days, range]);

  const a = aggFull(list, ec);
  const pv = aggFull(prev, ec);
  const series = days.map((d) => aggFull(daily.filter((e) => e.day === d), ec));
  const has = list.length > 0;
  const cur = s.currency;

  const rows = groupRows(list, 'ads', ec, s, p);
  const scaleRows = rows.filter((r) => r.v === 'scale').slice(0, 2);
  const stopRows = rows.filter((r) => r.v === 'stop').slice(0, 2);
  const warns = warnings(a, s);

  const todos = [];
  if (!has) todos.push('لسه مفيش بيانات في الفترة دي. سجّل أول يوم من «متتبع الإعلانات»، أو استورد تصدير Meta.');
  else {
    scaleRows.forEach((r) => todos.push(`<b>كبّر:</b> ${r.name}. ${action('scale', r.a, s)}`));
    stopRows.forEach((r) => todos.push(`<b>وقّف:</b> ${r.name}. ${action('stop', r.a, s)}`));
    warns.forEach((w) => todos.push(w));
    if (Number.isFinite(ec.profitDeliv) && ec.profitDeliv < 0) todos.push('الربح لكل طلب لسه سالب بالـCPA ده. اخفض الـCPA، أو ارفع السعر، أو قلل المرتجع.');
    if (!todos.length) todos.push('الأرقام ماشية. راقب تاني يوم، وما تغيّرش حاجة كبيرة قبل ما تتأكد.');
  }

  const cpaChange = change(a.cpa, pv.cpa);
  const roasOk = Number.isFinite(a.roasAfter) && Number.isFinite(ec.beRoasAfter) && a.roasAfter >= ec.beRoasAfter;
  const delivRatio = a.orders > 0 ? a.deliv / a.orders : NaN;

  return (
    <>
      <div className="toolbar">
        <Seg
          value={range} onChange={setRange}
          options={[{ value: '7', label: '7 أيام' }, { value: '30', label: '30 يوم' }, { value: 'all', label: 'الكل' }]}
          ariaLabel="الفترة"
        />
        <span className="hint" style={{ margin: 0 }}>
          {days.length ? `من ${sd(days[0])} إلى ${sd(days[days.length - 1])}` : 'مفيش فترة'}
        </span>
        <div className="spacer" />
        {a.orders > 0 ? <Badge tone={VCLS[verdict(a, p, ec, s)]}>{VLABEL[verdict(a, p, ec, s)]}</Badge> : null}
      </div>

      <div className="kpis" style={{ marginBottom: 14 }}>
        <Kpi
          label="الصرف" value={a.spend} format={(v) => fmt(v)} sub={`${cur} · الصرف الفعلي`}
          pill={change(a.spend, pv.spend) === null ? null : `${Math.abs(change(a.spend, pv.spend)).toFixed(0)}%`}
          pillDown={(change(a.spend, pv.spend) || 0) > 0}
          icon="coin" accent="green" i={0}
          spark={<Spark values={series.map((x) => x.spend)} color="#2fa75b" />}
        />
        <Kpi
          label="الطلبات" value={a.orders} format={(v) => fmt(Math.round(v))}
          sub={`متسلّم ${fmt(a.deliv)} · مرتجع ${fmt(a.ret)} · معلّق ${fmt(a.pending)}`}
          pill={change(a.orders, pv.orders) === null ? null : `${Math.abs(change(a.orders, pv.orders)).toFixed(0)}%`}
          pillDown={(change(a.orders, pv.orders) || 0) < 0}
          icon="box" accent="purple" i={1}
          spark={<Spark values={series.map((x) => x.orders)} color="#7c5ce6" />}
        />
        <Kpi
          label="الربح الصافي" value={a.profit} format={(v) => fmt(v)}
          sub={`${cur} · بعد المنتج والشحن والإعلان`}
          pill={change(a.profit, pv.profit) === null ? null : `${Math.abs(change(a.profit, pv.profit)).toFixed(0)}%`}
          pillDown={(change(a.profit, pv.profit) || 0) < 0}
          icon="chart" accent="orange" i={2}
          spark={<Spark values={series.map((x) => x.profit)} color="#ef8f2e" />}
        />
        <Kpi
          label="CPA مقابل التعادل" value={a.cpa} format={(v) => fmt(v)}
          sub={`التعادل ${money(ec.beCpa, s)}${s.vatOn ? ' · أساس Meta' : ''}`}
          pill={cpaChange === null ? null : `${Math.abs(cpaChange).toFixed(0)}%`}
          pillDown={cpaChange !== null && cpaChange > 0}
          icon="target" accent="teal" i={3}
          spark={<Spark values={series.map((x) => (Number.isFinite(x.cpa) ? x.cpa : 0))} color="#14a39a" />}
        />
      </div>

      {alerts.length ? <div style={{ marginTop: 14 }}><Alerts alerts={alerts} onDismiss={onDismiss} /></div> : null}

      <div className="grid g2" style={{ marginBottom: 14 }}>
        <Card i={0}>
          <CardHead
            title="الصرف والإيراد كل يوم" icon="chart" sub={`${cur} · ${days.length} يوم`}
            right={<Legend items={[{ label: 'الإيراد', color: '#2fa75b' }, { label: 'الصرف', color: '#16324f' }]} />}
          />
          <BarPairs
            labels={days.map(sd)}
            series={[
              { name: 'الإيراد', color: '#2fa75b', values: series.map((x) => x.rev) },
              { name: 'الصرف', color: '#16324f', values: series.map((x) => x.spend) },
            ]}
            fmt={(v) => shortNum(v)}
          />
        </Card>

        <Card i={1}>
          <CardHead title="حالة الأوردرات" icon="box" sub="من إجمالي الطلبات في الفترة" />
          <div className="donut-wrap">
            <Donut
              segments={[
                { label: 'اتسلّم', value: a.deliv, color: '#2fa75b' },
                { label: 'مرتجع', value: a.ret, color: '#ef8f2e' },
                { label: 'معلّق', value: a.pending, color: '#16324f' },
              ]}
              center={a.orders ? `${Math.round((delivRatio || 0) * 100)}%` : '—'}
              sub="نسبة التسليم"
            />
            <DonutLegend
              items={[
                { label: 'اتسلّم', value: a.deliv, color: '#2fa75b' },
                { label: 'مرتجع', value: a.ret, color: '#ef8f2e' },
                { label: 'معلّق', value: a.pending, color: '#16324f' },
              ]}
              fmt={(v) => fmt(v)}
            />
          </div>
        </Card>
      </div>

      <div className="grid g2" style={{ marginBottom: 14 }}>
        <Card i={2}>
          <CardHead title="أعلى الإعلانات ربحاً" icon="list" sub="الربح الصافي لكل إعلان في الفترة" right={<span className="hint" style={{ margin: 0 }}>{cur}</span>} />
          <ProgressRows
            rows={rows.slice(0, 5).map((r) => ({ label: r.name, value: Math.abs(r.a.profit), text: money(r.a.profit, s) }))}
            empty="سجّل يوم إعلان عشان تشوف الإعلانات"
          />
        </Card>

        <Card i={3}>
          <CardHead title="القمع: من الظهور للطلب" icon="target" sub="كل مرحلة والأرقام اللي بعدها" />
          <StageBars
            rows={[
              { label: 'الظهور', value: a.impr, color: '#16324f' },
              { label: 'مشاهدة 3 ثواني', value: a.v3, color: '#2fa75b' },
              { label: 'ضغطة', value: a.clicks, color: '#7c5ce6' },
              { label: 'طلب', value: a.orders, color: '#ef8f2e' },
            ]}
          />
        </Card>
      </div>

      <div className="grid g2" style={{ marginBottom: 14 }}>
        <Card i={4}>
          <CardHead title="CPA مقابل نقطة التعادل" icon="sliders" sub="كل يوم، والخط المتقطع هو التعادل" />
          <AreaLine
            labels={days.map(sd)}
            values={series.map((x) => (Number.isFinite(x.cpa) ? x.cpa : null))}
            target={Number.isFinite(ec.beCpa) && ec.beCpa > 0 ? ec.beCpa : undefined}
            color="#2fa75b"
            fmt={(v) => shortNum(v)}
            labelTarget="التعادل"
          />
        </Card>

        <Card i={5}>
          <CardHead title="الربح لكل طلب متسلّم" icon="coin" sub="الرقم اللي بيحدد تكبر ولا تقف" />
          <p className={`big ${Number.isFinite(ec.profitDeliv) && ec.profitDeliv < 0 ? 'neg' : ''}`}>
            {Number.isFinite(ec.profitDeliv) ? money(ec.profitDeliv, s) : '—'}
          </p>
          {Number.isFinite(ec.beUnits) ? (
            <>
              <div className="ptrack thick" style={{ marginTop: 12 }}>
                <span className="pfill" style={{ width: `${Math.min(100, Math.max(0, (a.deliv / ec.beUnits) * 100))}%` }} />
              </div>
              <p className="hint">اتسلّم {fmt(a.deliv)} من {fmt(Math.ceil(ec.beUnits))} طلب لتغطية التكاليف الثابتة ({Math.round(Math.min(1, a.deliv / ec.beUnits) * 100)}%).</p>
            </>
          ) : (
            <p className="hint">الربح لسه مش موجب بالـCPA ده، فمفيش نقطة تعادل للتكاليف الثابتة تتحسب. راجع «المنتج والتكلفة».</p>
          )}
          <div className="row" style={{ marginTop: 12, gap: 6 }}>
            <Badge tone={roasOk ? 'v-good' : 'v-stop'}>ROAS بعد المرتجع {xr(a.roasAfter)}</Badge>
            <Badge tone="navy">التعادل {xr(ec.beRoasAfter)}</Badge>
          </div>
        </Card>
      </div>

      <div className="grid g2" style={{ marginBottom: 14 }}>
        <Card i={6} className="pad-0">
          <div className="card-h" style={{ padding: '14px 16px 0' }}>
            <div><h2><Icon name="list" size={15} />أحسن وأسوأ الإعلانات</h2></div>
            <div className="right">
              <Seg value={mode} onChange={setMode} options={[{ value: 'ads', label: 'إعلانات' }, { value: 'angles', label: 'زوايا' }]} ariaLabel="عرض حسب" />
            </div>
          </div>
          <div className="tbl-wrap" style={{ marginTop: 10 }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>{mode === 'ads' ? 'الإعلان' : 'الزاوية'}</th>
                  <th className="num">الصرف</th>
                  <th className="num">طلبات</th>
                  <th className="num">ROAS</th>
                  <th className="num">الربح</th>
                  <th>الحكم</th>
                </tr>
              </thead>
              <tbody>
                {groupRows(list, mode, ec, s, p).slice(0, 8).map((r, i) => (
                  <tr key={r.key} className={i === 0 && rows.length > 1 ? 'win' : ''}>
                    <td>{r.name}</td>
                    <td className="num">{money(r.a.spend, s)}</td>
                    <td className="num">{fmt(r.a.orders)}</td>
                    <td className="num">{xr(r.a.roasAfter)}</td>
                    <td className={`num ${r.a.profit < 0 ? 'bad' : 'good'}`}>{money(r.a.profit, s)}</td>
                    <td><Badge tone={VCLS[r.v]}>{VLABEL[r.v]}</Badge></td>
                  </tr>
                ))}
                {!list.length ? <tr><td colSpan="6" className="muted">مفيش بيانات في الفترة دي.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </Card>

        <Card i={7}>
          <CardHead title="ماذا تفعل النهارده" icon="target" />
          <ul className="list">
            {todos.map((t, i) => <li key={i} dangerouslySetInnerHTML={{ __html: t }} />)}
          </ul>
        </Card>
      </div>

      <Card i={8}>
        <CardHead title="أرقام تفصيلية" icon="sliders" sub="كل المعدلات اللي بتتغير مع بعض" />
        <div className="kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 10 }}>
          {[
            ['ROAS قبل المرتجع', xr(a.roasBefore), 'لو مفيش مرتجع'],
            ['ROAS بعد المرتجع', xr(a.roasAfter), `التعادل ${xr(ec.beRoasAfter)}`],
            ['Hook rate', pct(a.hook), `Hold ${pct(a.hold)}`],
            ['CTR', pct(a.ctr), `CPM ${money(a.cpm, s)}`],
            ['CPA أساس Meta', money(a.cpa, s), 'نفس رقم Ads Manager'],
            ['التكلفة النقدية للطلب', money(a.cpaCash, s), s.vatOn ? `مع ضريبة ${Math.round(s.vatRate)}%` : 'من غير ضريبة'],
            ['الإيراد (المتسلّم)', money(a.rev, s), 'سعر البيع × المتسلّم'],
            ['نسبة التسليم', pct(delivRatio), `مرتجع ${pct(a.orders ? a.ret / a.orders : NaN)}`],
            ['إضافة للسلة', pct(a.atcRate), `من ${fmt(a.clicks)} ضغطة`],
          ].map(([label, value, sub], i) => (
            <div className="mini" key={i} style={{ padding: '10px 11px' }}>
              <span>{label}</span>
              <b>{value}</b>
              <span style={{ marginTop: 2 }}>{sub}</span>
            </div>
          ))}
        </div>
        <p className="hint">
          ملخص الفترة: صرفت {money(a.spend, s)} وجات {fmt(a.orders)} طلب، اتسلّم {fmt(a.deliv)} ورجع {fmt(a.ret)} ومعلّق {fmt(a.pending)}. الربح الصافي {money(a.profit, s)}
          {Number.isFinite(a.roasAfter) && Number.isFinite(ec.beRoasAfter)
            ? ` · ROAS بعد المرتجع ${xr(a.roasAfter)} مقابل تعادل ${xr(ec.beRoasAfter)}، يعني المشروع ${a.roasAfter >= ec.beRoasAfter ? 'فوق التعادل' : 'تحت التعادل'}.`
            : '.'}
        </p>
        {!has ? <p className="hint">مفيش بيانات في الفترة دي — كل الأرقام فوق صفر.</p> : null}
      </Card>
    </>
  );
}
