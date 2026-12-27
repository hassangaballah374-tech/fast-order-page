'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardHead, Btn, Badge, Field, Kv, Seg, Confirm, useToast } from './ui';
import Icon from './icons';
import { CATS, CAT_KEYS, FEE_MODELS } from '../../lib/cod/angles';
import {
  bundleCompare, dayStr, feeFor, feeRate, fmt, money, num, pct, priceStats, priceVerdict, psychPrice, quoteFee, xr, aggFull,
} from '../../lib/cod/metrics';

/* حقل رقمي بيحفظ لما تخرج منه، عشان ميحصلش حفظ مع كل حرف */
function NumInput({ value, onCommit, placeholder = '0', label, hint, wide, suffix }) {
  const [v, setV] = useState(value === 0 ? '0' : String(value ?? ''));
  useEffect(() => { setV(value === 0 ? '0' : String(value ?? '')); }, [value]);
  return (
    <Field label={label} hint={hint} wide={wide}>
      <div style={{ position: 'relative' }}>
        <input
          className="inp" inputMode="decimal" value={v} placeholder={placeholder}
          onChange={(e) => setV(e.target.value)}
          onBlur={() => onCommit(num(v))}
          onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        />
        {suffix ? <span style={{ position: 'absolute', insetInlineEnd: 10, top: 9, fontSize: 11, color: '#9aa8a3' }}>{suffix}</span> : null}
      </div>
    </Field>
  );
}

function TextInput({ value, onCommit, label, hint, wide, placeholder, maxLength = 120 }) {
  const [v, setV] = useState(value || '');
  useEffect(() => { setV(value || ''); }, [value]);
  return (
    <Field label={label} hint={hint} wide={wide}>
      <input
        className="inp" value={v} placeholder={placeholder} maxLength={maxLength}
        onChange={(e) => setV(e.target.value)} onBlur={() => onCommit(v)}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      />
    </Field>
  );
}

/* ------------------------------ المنتج والتكلفة ------------------------------ */
export function Cost({ p, s, ec, onSave }) {
  const cur = s.currency;
  const big = Number.isFinite(ec.profitDeliv) ? money(ec.profitDeliv, s) : '—';
  const rows = [
    ['الإيراد بعد المرتجع', money(ec.revD, s)],
    ['تكلفة المنتج', money(-ec.prodCost, s)],
    ['شحن الطلب', money(-ec.ship, s)],
    ['شحن المرتجع', money(-ec.shipRet, s)],
    ['التعامل مع المرتجع', money(-ec.handCost, s)],
    ['تكاليف تانية', money(-ec.other, s)],
    ['هامش المنتج بعد التكاليف', money(ec.contrib, s)],
    ['الإعلان (مع الضريبة)', money(-ec.adPaid, s)],
    ['الربح على الطلبات المدفوعة', money(ec.profitPlaced, s)],
  ];
  const setKeys = [
    ['vatOn', 'chk', 'احسب ضريبة القيمة المضافة على الإعلان'],
    ['vatRate', 'num', 'نسبة الضريبة %'],
    ['targetMargin', 'num', 'هامش الربح المستهدف %'],
    ['killX', 'num', 'وقف الإعلان لو صرف أكتر من × CPA المستهدف'],
    ['scaleStep', 'num', 'نسبة زيادة الميزانية %'],
    ['scaleHours', 'num', 'كل كام ساعة نراجع'],
    ['scaleMargin', 'num', 'هامش فوق التعادل قبل التكبير %'],
    ['minDelivScale', 'num', 'أقل طلبات متسلّمة قبل التكبير'],
    ['ctrMin', 'num', 'الحد الأدنى لـCTR %'],
    ['hookMin', 'num', 'الحد الأدنى لـHook rate %'],
    ['holdMin', 'num', 'الحد الأدنى لـHold rate %'],
    ['retShipFollow', 'chk', 'شحن المرتجع زي شحن الطلب'],
  ];
  const setVal = (k) => (Object.prototype.hasOwnProperty.call(p.set || {}, k) ? p.set[k] : s[k]);
  const patchSet = (k, v) => onSave({ set: { ...(p.set || {}), [k]: v } });

  return (
    <>
      <div className="grid g2e" style={{ marginBottom: 14 }}>
        <Card i={0}>
          <CardHead title="المنتج" icon="box" sub="الأرقام اللي كل الحسابات بتتبني عليها" />
          <div className="fields">
            <TextInput label="اسم المشروع" value={p.name} onCommit={(v) => onSave({ name: v })} />
            <TextInput label="اسم المنتج" value={p.product} onCommit={(v) => onSave({ product: v })} hint="اللي هيظهر في الإعلانات" />
            <Field label="فئة المنتج" hint="بتحدد الجمهور والزوايا المقترحة">
              <select className="inp" value={p.category} onChange={(e) => onSave({ category: e.target.value })}>
                {CAT_KEYS.map((k) => <option key={k} value={k}>{CATS[k].name}</option>)}
              </select>
            </Field>
            <NumInput label="سعر البيع" value={p.price} onCommit={(v) => onSave({ price: v })} suffix={cur} />
            <NumInput label="تكلفة المنتج" value={p.cost} onCommit={(v) => onSave({ cost: v })} hint="تكلفة الوحدة" suffix={cur} />
            <NumInput label="شحن الطلب" value={p.ship} onCommit={(v) => onSave({ ship: v })} suffix={cur} />
            <NumInput label="تكاليف تانية للطلب" value={p.other} onCommit={(v) => onSave({ other: v })} hint="تغليف، عمولة، إلخ" suffix={cur} />
          </div>
        </Card>

        <Card i={1}>
          <CardHead title="المرتجعات والتكاليف" icon="rule" sub="المرتجع بيفرق كتير في الربح الحقيقي" />
          <div className="fields">
            <NumInput label="نسبة المرتجع %" value={p.ret} onCommit={(v) => onSave({ ret: v })} />
            <NumInput label="شحن المرتجع" value={p.retShip} onCommit={(v) => onSave({ retShip: v })} hint="لو مختلف عن شحن الطلب" suffix={cur} />
            <NumInput label="تكلفة التعامل مع المرتجع" value={p.handling} onCommit={(v) => onSave({ handling: v })} suffix={cur} />
            <NumInput label="نسبة اللي بيرجع من تكلفة المنتج %" value={p.recovery} onCommit={(v) => onSave({ recovery: v })} hint="لو المنتج بيرجع للمخزن" />
            <NumInput label="تكاليف ثابتة في الشهر" value={p.fixed} onCommit={(v) => onSave({ fixed: v })} hint="موظفين، إيجار، أدوات" suffix={cur} />
            <NumInput label="CPA المستهدف" value={p.cpaTarget} onCommit={(v) => onSave({ cpaTarget: v })} hint="أقصى تكلفة طلب عايزها" suffix={cur} />
          </div>
          <p className="hint">
            {s.retShipFollow ? `شحن المرتجع محسوب بنفس شحن الطلب: ${money(ec.rs, s)}.` : `شحن المرتجع المستخدم: ${money(ec.rs, s)}.`}
          </p>
        </Card>
      </div>

      <Card i={2} style={{ marginBottom: 14 }}>
        <CardHead title="اقتصاد الطلب" icon="chart" sub="كل رقم هنا بيتحسب من الأرقام اللي فوق" />
        <div className="row" style={{ alignItems: 'flex-end', gap: 18, flexWrap: 'wrap' }}>
          <div>
            <p className="eyebrow">الربح لكل طلب متسلّم</p>
            <p className={`big ${Number.isFinite(ec.profitDeliv) && ec.profitDeliv < 0 ? 'neg' : ''}`}>{big}</p>
            <p className="hint" style={{ marginTop: 4 }}>
              {!Number.isFinite(ec.profitDeliv) ? 'أدخل سعر البيع وتكلفة المنتج عشان نحسب الربح.'
                : ec.profitDeliv >= 0 ? 'الربح موجود بعد تكلفة الإعلان بالـCPA المستهدف.'
                  : 'بالـCPA ده فيه خسارة. اخفض الـCPA أو ارفع السعر أو قلل المرتجع.'}
            </p>
          </div>
          <div className="spacer" />
          <div className="row" style={{ gap: 8 }}>
            <Badge tone={ec.beCpa > 0 ? 'v-good' : 'v-stop'}>أقصى CPA قبل الخسارة {ec.beCpa > 0 ? money(ec.beCpa, s) : 'غير مربح'}{s.vatOn ? ' (أساس Meta)' : ''}</Badge>
            <Badge tone="purple">CPA آمن بهامش {Math.round(ec.margin * 100)}%: {ec.safeCpa > 0 ? money(ec.safeCpa, s) : 'غير مربح'}</Badge>
          </div>
        </div>
        <div className="kpis" style={{ gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 10, marginTop: 14 }}>
          {[
            ['الربح قبل المرتجع لكل طلب', Number.isFinite(ec.unitBefore) ? money(ec.unitBefore, s) : '—', 'لو مفيش مرتجع'],
            ['الربح على الطلبات المدفوعة', money(ec.profitPlaced, s), 'قبل المرتجع'],
            ['ROAS التعادل بعد المرتجع', Number.isFinite(ec.beRoasAfter) ? xr(ec.beRoasAfter) : 'غير ممكن', 'الرقم اللي تحته الخسارة'],
            ['ROAS التعادل على السعر', Number.isFinite(ec.beRoasPlat) ? xr(ec.beRoasPlat) : 'غير ممكن', 'قبل المرتجع'],
            ['أقل سعر يغطي الإعلان', Number.isFinite(ec.floor) ? money(ec.floor, s) : '—', 'بالـCPA والهامش'],
            ['طلبات تغطي التكاليف الثابتة', Number.isFinite(ec.beUnits) ? `${fmt(Math.ceil(ec.beUnits))} طلب` : 'غير مربح', 'متسلّمة'],
            ['الإيراد بعد المرتجع لكل طلب', money(ec.revD, s), `مرتجع ${pct(ec.r)}`],
            ['تكلفة الإعلان النقدية لكل طلب', money(ec.adPaid, s), ec.vat ? `مع ضريبة ${Math.round(ec.vat * 100)}%` : 'من غير ضريبة'],
          ].map(([l, v, sub], i) => (
            <div className="mini" key={i} style={{ padding: '10px 11px' }}><span>{l}</span><b>{v}</b><span style={{ marginTop: 2 }}>{sub}</span></div>
          ))}
        </div>
      </Card>

      <div className="grid g2e">
        <Card i={3}>
          <CardHead title="تفاصيل الحساب لكل طلب" icon="doc" />
          <Kv rows={rows} />
        </Card>
        <Card i={4}>
          <CardHead
            title="إعدادات المشروع" icon="sliders" sub="القيم اللي بين قوسين من الإعدادات العامة، وأي تعديل هنا بيخص المشروع ده."
            right={<Btn size="sm" tone="ghost" onClick={() => onSave({ set: {} })}>رجّع للعام</Btn>}
          />
          <div className="fields">
            {setKeys.map(([k, type, label]) => {
              const over = Object.prototype.hasOwnProperty.call(p.set || {}, k);
              if (type === 'chk') {
                return (
                  <label className="chk" key={k} style={{ gridColumn: '1 / -1' }}>
                    <input type="checkbox" checked={!!setVal(k)} onChange={(e) => patchSet(k, e.target.checked)} />
                    <span>{label}</span>
                    <small style={{ color: over ? '#2fa75b' : '#9aa8a3', marginInlineStart: 6 }}>{over ? 'معدّلة للمشروع' : 'من العام'}</small>
                  </label>
                );
              }
              return <NumInput key={k} label={label} value={setVal(k)} onCommit={(v) => patchSet(k, v)} hint={over ? 'معدّلة للمشروع' : 'من الإعدادات العامة'} />;
            })}
          </div>
        </Card>
      </div>
    </>
  );
}

/* ------------------------------ السوق والسعر ------------------------------ */
export function Market({ p, s, ec, onSave }) {
  const list = (p.comps || []).map(num).filter((x) => x > 0);
  const st = priceStats(list);
  const my = num(p.price);
  const v = priceVerdict(my, st);
  const txt = { high: 'عالي', fair: 'مناسب', low: 'منخفض' };
  const expl = {
    high: 'سعرك فوق أغلب المنافسين. ممكن تكمل لو العرض أو الجودة واضحة، ولو لأ قلل السعر أو زوّد قيمة مع المنتج.',
    fair: 'سعرك جوه نطاق المنافسين اللي دخلتهم.',
    low: 'سعرك تحت أغلب المنافسين. ممكن تكسب هامش أكبر بسعر أعلى، أو تستخدم السعر ده لو عايز تزود الطلب.',
  };
  let low = st ? st.p25 : NaN;
  let high = st ? st.med : NaN;
  if (st && Number.isFinite(ec.floor)) low = Math.max(low, ec.floor);
  if (st) high = Math.max(high, low);
  const warns = [];
  if (Number.isFinite(ec.floor) && my > 0 && my < ec.floor) warns.push('سعرك الحالي تحت أقل سعر يغطي الإعلان بالـCPA والهامش المستهدفين.');
  if (st && Number.isFinite(ec.floor) && ec.floor > st.p75) warns.push('أقل سعر يغطي الإعلان أعلى من أغلب المنافسين. فكّر في تقليل التكلفة أو الشحن قبل ما تنزل بالسعر.');
  if (!st && list.length) warns.push('أدخل سعرين على الأقل عشان التحليل يبقى مفهوم.');

  return (
    <>
      <div className="grid g2e" style={{ marginBottom: 14 }}>
        <Card i={0}>
          <CardHead title="أسعار المنافسين" icon="tag" sub="دخّل لحد 5 أسعار. سعرك بتاعك من تاب المنتج والتكلفة." />
          <div className="fields">
            {[0, 1, 2, 3, 4].map((i) => (
              <NumInput
                key={i} label={`منافس ${i + 1}`} value={num((p.comps || [])[i])}
                hint={i === 0 ? 'مثال: 299' : ''} suffix={s.currency}
                onCommit={(v2) => {
                  const next = (p.comps || ['', '', '', '', '']).slice();
                  next[i] = v2 ? String(v2) : '';
                  onSave({ comps: next });
                }}
              />
            ))}
          </div>
        </Card>

        <Card i={1}>
          <CardHead title="مقارنة السعر" icon="chart" right={v ? <Badge tone={v === 'fair' ? 'v-good' : v === 'high' ? 'v-stop' : 'v-watch'}>{txt[v]}</Badge> : null} />
          <p className="hint" style={{ marginTop: 0 }}>{!st ? 'أدخل سعرين على الأقل من المنافسين عشان نقارن.' : expl[v]}</p>
          <Kv rows={[
            ['سعرك الحالي', my > 0 ? money(my, s) : 'لم يُدخل بعد'],
            ['عدد المنافسين', st ? String(st.n) : '—'],
            ['أقل سعر', st ? money(st.min, s) : '—'],
            ['متوسط الأسعار', st ? money(st.avg, s) : '—'],
            ['الوسيط', st ? money(st.med, s) : '—'],
            ['الربع الأدنى', st ? money(st.p25, s) : '—'],
            ['الربع الأعلى', st ? money(st.p75, s) : '—'],
            ['نطاق السعر المقترح', st ? `${money(low, s)} إلى ${money(high, s)}` : '—'],
            ['سعر نفسي مقترح', st ? money(psychPrice(low), s) : '—'],
            ['أقل سعر يغطي الإعلان', Number.isFinite(ec.floor) ? money(ec.floor, s) : '—'],
          ]} />
          {warns.length ? <ul className="list warn" style={{ marginTop: 12 }}>{warns.map((w, i) => <li key={i}>{w}</li>)}</ul> : null}
        </Card>
      </div>

      <Card i={2} className="pad-0">
        <div className="card-h" style={{ padding: '14px 16px 0' }}>
          <div><h2><Icon name="users" size={15} />الجمهور المقترح حسب الفئة</h2><p className="sub">الفئة بتحدد الجمهور وأماكن الظهور ونوع الاستهداف</p></div>
        </div>
        <div className="tbl-wrap" style={{ marginTop: 10 }}>
          <table className="tbl">
            <thead><tr><th>الفئة</th><th>العمر</th><th>الجنس</th><th>الاهتمامات</th><th>أماكن الظهور</th><th>نوع الاستهداف</th></tr></thead>
            <tbody>
              {CAT_KEYS.map((k) => {
                const a = CATS[k].aud;
                const cur = k === p.category;
                return (
                  <tr key={k} className={cur ? 'win' : ''}>
                    <td>{CATS[k].name}{cur ? ' (منتجك)' : ''}</td>
                    <td>{a[0]}</td><td>{a[1]}</td><td>{a[2]}</td><td>{a[3]}</td><td>{a[4]}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

/* ------------------------------ العروض والخصومات ------------------------------ */
export function Bundle({ p, s, ec, onSave }) {
  const res = bundleCompare(p, ec);
  const toast = useToast();
  const add = () => {
    const id = `b${Date.now().toString(36)}`;
    onSave({ bundles: [...(p.bundles || []), { id, name: '', qty: 2, total: 0, disc: 0, cpa: 0 }] });
  };
  const patch = (id, k, v) => {
    onSave({ bundles: (p.bundles || []).map((b) => (b.id === id ? { ...b, [k]: k === 'name' ? String(v).slice(0, 60) : num(v) } : b)) });
  };
  const remove = (id) => onSave({ bundles: (p.bundles || []).filter((b) => b.id !== id) });

  return (
    <>
      <Card i={0} style={{ marginBottom: 14 }}>
        <CardHead title="الشحن والتخفيض" icon="truck" sub="الشحن اللي بتاخده من العميل بيدخل في إيراد الطلب" />
        <div className="fields">
          <NumInput label="حد الشحن المجاني" value={p.freeShipMin} onCommit={(v) => onSave({ freeShipMin: v })} hint="0 يعني مفيش شحن مجاني" suffix={s.currency} />
          <NumInput label="الشحن اللي بتاخده من العميل" value={p.custShip} onCommit={(v) => onSave({ custShip: v })} hint="بيتضاف لو الشحن مش مجاني" suffix={s.currency} />
        </div>
      </Card>

      <Card i={1} className="pad-0" style={{ marginBottom: 14 }}>
        <div className="card-h" style={{ padding: '14px 16px 0' }}>
          <div><h2><Icon name="tag" size={15} />العروض اللي بتجرّبها</h2><p className="sub">اكتب السعر الإجمالي أو الخصم %، واحد بس. سيب الـCPA فاضي يستخدم CPA المشروع.</p></div>
          <div className="right"><Btn size="sm" icon="plus" onClick={add}>ضيف عرض</Btn></div>
        </div>
        <div className="tbl-wrap" style={{ marginTop: 10 }}>
          <table className="tbl">
            <thead><tr><th>اسم العرض</th><th className="num">القطع</th><th className="num">السعر الإجمالي</th><th className="num">الخصم %</th><th className="num">CPA للعرض</th><th /></tr></thead>
            <tbody>
              {(p.bundles || []).map((b) => (
                <tr key={b.id}>
                  <td><input className="inp" style={{ height: 30, minWidth: 120 }} defaultValue={b.name} onBlur={(e) => patch(b.id, 'name', e.target.value)} placeholder="عرض 2 قطع" /></td>
                  <td className="num"><input className="inp" style={{ height: 30, width: 62, textAlign: 'center' }} inputMode="numeric" defaultValue={b.qty} onBlur={(e) => patch(b.id, 'qty', e.target.value)} /></td>
                  <td className="num"><input className="inp" style={{ height: 30, width: 84, textAlign: 'center' }} inputMode="decimal" defaultValue={b.total} onBlur={(e) => patch(b.id, 'total', e.target.value)} /></td>
                  <td className="num"><input className="inp" style={{ height: 30, width: 66, textAlign: 'center' }} inputMode="decimal" defaultValue={b.disc} onBlur={(e) => patch(b.id, 'disc', e.target.value)} /></td>
                  <td className="num"><input className="inp" style={{ height: 30, width: 76, textAlign: 'center' }} inputMode="decimal" defaultValue={b.cpa} onBlur={(e) => patch(b.id, 'cpa', e.target.value)} /></td>
                  <td><button type="button" className="btn ghost sm" onClick={() => remove(b.id)} style={{ color: '#c0392b' }}><Icon name="trash" size={13} /></button></td>
                </tr>
              ))}
              {!(p.bundles || []).length ? <tr><td colSpan="6" className="muted">لسه مفيش عروض. ضيف عرض عشان تقارن.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </Card>

      <Card i={2}>
        <CardHead title="مقارنة العروض" icon="sliders" sub="مساهمة الطلب = الإيراد بعد المرتجع ناقص تكلفة المنتج والشحن والتعامل مع المرتجع" />
        {res.best ? (
          <div className="row" style={{ background: '#f4fbf6', border: '1px solid #d9f0e2', borderRadius: 12, padding: '10px 12px', marginBottom: 12 }}>
            <Icon name="spark" size={16} style={{ color: '#1f8a4c' }} />
            <div>
              <p className="eyebrow" style={{ margin: 0 }}>أحسن عرض للطلب المتوقع</p>
              <b style={{ fontSize: 13 }}>{res.best.name}</b>
              <span className="hint" style={{ margin: 0, marginInlineStart: 8 }}>بيكسب {money(res.best.profitPlaced, s)} على كل طلب، بعد المرتجع المتوقع والإعلان.</span>
            </div>
          </div>
        ) : null}
        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr><th>العرض</th><th className="num">القطع</th><th className="num">إجمالي العرض</th><th className="num">مساهمة الطلب</th><th className="num">CPA</th><th className="num">ربح الطلب</th><th className="num">CPA للتعادل</th><th className="num">ROAS للتعادل</th></tr>
            </thead>
            <tbody>
              {res.all.map((r, i) => (
                <tr key={i} className={res.best === r ? 'win' : ''}>
                  <td>{r.name}{res.best === r ? ' · أحسن عرض' : ''}</td>
                  <td className="num">{fmt(r.qty)}</td>
                  <td className="num">{money(r.total, s)}</td>
                  <td className="num">{money(r.contrib, s)}</td>
                  <td className="num">{money(r.cpa, s)}</td>
                  <td className={`num ${r.profitPlaced < 0 ? 'bad' : 'good'}`}>{money(r.profitPlaced, s)}</td>
                  <td className="num">{money(r.beCpa, s)}</td>
                  <td className="num">{xr(r.beRoasAfter)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {res.best && res.base.orderRev > 0 && res.best !== res.base ? (
          <p className="hint">قيمة الطلب بتتحرك من {money(res.base.orderRev, s)} لـ{money(res.best.orderRev, s)} ({pct(res.best.orderRev / res.base.orderRev - 1)})، وده بيرفع الـCPA اللي تقدر تدفعه قبل ما تخسر.</p>
        ) : null}
      </Card>
    </>
  );
}

/* ------------------------------ الأتعاب ------------------------------ */
export function Fees({ p, s, ec, daily, settings, onSave, onSaveSettings }) {
  const cfg = p.fee || settings.fee;
  const last30 = daily.filter((e) => e.day >= dayStr(new Date(Date.now() - 29 * 86400000)));
  const a = aggFull(last30, ec);
  const fee = feeFor(cfg, a.spend, a.deliv);
  const [qSpend, setQSpend] = useState('20000');
  const [qDeliv, setQDeliv] = useState('0');
  const q = quoteFee(cfg, settings.fee?.packages, num(qSpend), num(qDeliv));
  const patch = (k, v) => {
    const base = p.fee ? { ...p.fee } : { ...settings.fee };
    onSave({ fee: { ...base, [k]: v } });
  };
  return (
    <>
      <Card i={0} style={{ marginBottom: 14 }}>
        <CardHead
          title="أتعاب المشروع ده" icon="coin" sub="لو مش محدّد، بياخد الأتعاب العامة"
          right={p.fee ? <Btn size="sm" tone="ghost" onClick={() => onSave({ fee: null })}>رجّعه للعام</Btn> : <Badge tone="v-none">بيستخدم الأتعاب العامة</Badge>}
        />
        <div className="fields">
          <Field label="طريقة الحساب">
            <select className="inp" value={cfg.model} onChange={(e) => patch('model', e.target.value)}>
              {Object.keys(FEE_MODELS).map((k) => <option key={k} value={k}>{FEE_MODELS[k]}</option>)}
            </select>
          </Field>
          <NumInput label="ثابت في الشهر" value={num(cfg.fixed)} onCommit={(v) => patch('fixed', v)} suffix={s.currency} />
          <NumInput label="نسبة من الصرف %" value={num(cfg.pct)} onCommit={(v) => patch('pct', v)} />
          <NumInput label="أقل مبلغ في الشهر" value={num(cfg.minFee)} onCommit={(v) => patch('minFee', v)} hint="للنسبة من الصرف" suffix={s.currency} />
          <NumInput label="لكل طلب متسلّم" value={num(cfg.perOrder)} onCommit={(v) => patch('perOrder', v)} suffix={s.currency} />
        </div>
        <div className="kpis" style={{ gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 10, marginTop: 14 }}>
          <div className="mini"><span>أتعابك على المشروع (آخر 30 يوم)</span><b>{money(fee, s)}</b></div>
          <div className="mini"><span>الصرف (آخر 30 يوم)</span><b>{money(a.spend, s)}</b></div>
          <div className="mini"><span>نسبة الأتعاب</span><b>{pct(feeRate(fee, a.spend))}</b></div>
        </div>
      </Card>

      <Card i={1}>
        <CardHead title="سعر سريع للعميل" icon="doc" sub="اكتب الصرف المتوقع، ونحسب الأتعاب والباقة" />
        <div className="fields">
          <NumInput label="الصرف الشهري المتوقع" value={num(qSpend)} onCommit={(v) => setQSpend(String(v))} suffix={s.currency} />
          <NumInput label="طلبات متسلّمة في الشهر" value={num(qDeliv)} onCommit={(v) => setQDeliv(String(v))} />
        </div>
        <Kv rows={[
          ['الأتعاب بالمعادلة الحالية', money(q.fee, s)],
          ['نسبتها من الصرف', pct(q.rate)],
          ['الباقة اللي تغطي المبلغ', q.pick ? `${q.pick.name} (صرف ${money(q.pick.spend, s)} بأتعاب ${money(q.pick.fee, s)})` : q.over ? 'أعلى من كل الباقات — سعر خاص' : '—'],
        ]} />
      </Card>
    </>
  );
}
