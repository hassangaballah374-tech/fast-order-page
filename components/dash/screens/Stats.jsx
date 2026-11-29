'use client';
import { useT } from '../../I18n';
import React, { useMemo } from 'react';
import { useDash, PageHead, Stat, Empty } from '../ui';
import TodayPanel from '../TodayPanel';
import { useTable } from '../hooks';
import { Spark, Area, Bars, HBars, Funnel, fmtN } from '../charts';
import { useOrders, useRange, RangeBar, inRange, rangeDays, dayLabel, bucketByDay, isLive, orderProfit } from '../shared';
import { money, dayKey } from '../../../lib/storeKit';
import PurgeStats from '../PurgeStats';

const sum = (a) => a.reduce((x, y) => x + y, 0);
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 1000) / 10 : 0);

/* نجيب طلبات الفترة المطلوبة (أو آخر 30 يوم على الأقل) بدل آخر 5000 طلب، فاللوحة تفتح أسرع */
const loadFromOf = (from) => {
  if (!from) return null;
  const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 29);
  return from > d ? d : from;
};

export function StatsScreen() {
  const tx = useT();
  const { cfg, go, cur, uid } = useDash();
  const r = useRange('30');
  const orders = useOrders(5000, loadFromOf(r.from));
  const daily = useTable('store_daily_stats', { order: 'day', asc: true, limit: 500 });
  const aband = useTable('abandoned_carts', { order: 'created_at', limit: 3000 });
  const spend = useTable('store_ad_spend', { order: 'spend_date', limit: 3000 });
  const products = useTable('products', { order: 'created_at', limit: 3000 });
  const zones = useTable('store_shipping_zones', { order: 'governorate', limit: 50 });
  const pixels = useTable('store_pixels', { order: 'created_at', asc: true, limit: 20 });

  const loading = orders.loading || daily.loading;
  const err = orders.err || daily.err;

  const d = useMemo(() => {
    const days = rangeDays(r);
    const labels = days.map(dayLabel);
    const fromKey = r.from ? dayKey(r.from) : '';
    const toKey = r.to ? dayKey(r.to) : '';
    const inOrders = orders.rows.filter((o) => inRange(o.created_at, r.from, r.to));
    const live = inOrders.filter(isLive);
    const dmap = {};
    daily.rows.forEach((x) => { if ((!fromKey || String(x.day) >= fromKey) && (!toKey || String(x.day).slice(0, 10) <= toKey)) dmap[String(x.day).slice(0, 10)] = x; });
    const ser = (k) => days.map((x) => Number(dmap[dayKey(x)]?.[k]) || 0);

    const salesS = bucketByDay(live, days, (o) => o.created_at, (o) => Number(o.total_price) || 0);
    const countS = bucketByDay(live, days, (o) => o.created_at, () => 1);
    const aovS = salesS.map((s, i) => (countS[i] ? Math.round(s / countS[i]) : 0));
    const visitsS = ser('visits');
    const cartsS = ser('carts');
    const checkoutsS = ser('checkouts');
    const crossS = ser('cross_adds');

    const sales = sum(salesS);
    const count = live.length;
    const buyers = new Set(live.map((o) => String(o.customer_phone || o.id))).size;
    const visits = sum(visitsS);
    const carts = sum(cartsS);
    const checkouts = sum(checkoutsS);
    const cross = sum(crossS);
    const lost = aband.rows.filter((a) => !a.recovered && inRange(a.created_at, r.from, r.to)).length;
    const adSpend = sum(spend.rows.filter((s) => !fromKey || String(s.spend_date) >= fromKey).map((s) => Number(s.amount) || 0));
    const courier = Number(cfg.shipping.courier_cost) || 0;
    const profit = sum(inOrders.map((o) => orderProfit(o, courier))) - adSpend;
    const pendingNow = orders.rows.filter((o) => (o.status || 'pending') === 'pending').length;

    const prodMap = {};
    live.forEach((o) => (Array.isArray(o.items) ? o.items : []).forEach((i) => {
      const k = i.title || tx('منتج');
      prodMap[k] = (prodMap[k] || 0) + (Number(i.qty) || 1);
    }));
    const top = Object.entries(prodMap).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 6);

    const govMap = {};
    live.forEach((o) => { if (o.governorate) govMap[o.governorate] = (govMap[o.governorate] || 0) + 1; });
    const topGov = Object.entries(govMap).sort((a, b) => b[1] - a[1])[0];
    const srcMap = {};
    live.forEach((o) => { const s = o.utm?.source; if (s) srcMap[s] = (srcMap[s] || 0) + 1; });
    const topSrc = Object.entries(srcMap).sort((a, b) => b[1] - a[1])[0];
    const risky = orders.rows.filter((o) => (o.status || 'pending') === 'pending' && Number(o.risk_score) >= 40).length;

    return { labels, salesS, countS, aovS, visitsS, cartsS, checkoutsS, crossS, sales, count, buyers, visits, carts, checkouts, cross, lost, profit, pendingNow, top, topGov, topSrc, risky, aov: count ? sales / count : 0 };
  }, [orders.rows, daily.rows, aband.rows, spend.rows, r.key, r.from, cfg.shipping.courier_cost]);

  const low = products.rows.filter((p) => p.track_stock !== false && (Number(p.stock_quantity) || 0) <= 5 && p.status !== 'archived').slice(0, 6);
  const steps = [
    [tx('أضف أول منتج'), products.rows.length > 0, 'products'],
    [tx('حدّد أسعار الشحن للمحافظات'), zones.rows.length > 0, 'shipping'],
    [tx('اربط بكسل الإعلانات'), pixels.rows.length > 0, 'pixels'],
    [tx('خصّص هوية المتجر (اللوجو واللون)'), !!cfg.brand.logo, 'themes'],
    [tx('استقبل أول طلب'), orders.rows.length > 0, 'orders'],
  ];
  const done = steps.filter((s) => s[1]).length;

  const K = ({ label, value, spark, color, hint }) => (
    <Stat label={label} value={loading ? '-' : value} color={color} hint={hint}>
      {spark && <div className="spark"><Spark data={spark} color={color || 'var(--b)'} /></div>}
    </Stat>
  );

  return (
    <>
      <PageHead title={tx('لوحة الإحصائيات')} sub={tx('أرقامك الحقيقية من متجرك')}><RangeBar r={r} custom /></PageHead>
      <PurgeStats uid={uid} table="store_daily_stats" label={tx('إحصائيات المتجر (زيارات / سلة / بدء شراء)')} onDone={daily.reload} />
      {!loading && <TodayPanel orders={orders.rows} aband={aband.rows} products={products.rows} go={go} cur={cur} />}
      {err && <div className="card errbox">⚠️ {err}<br /><small>{tx('شغّل ملف spike_store_all.sql في Supabase ثم أعد تحميل الصفحة.')}</small></div>}

      {done < steps.length && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h3>{tx('🚀 ابدأ من هنا')} <small>{tx('{1} من {2}', [done, steps.length])}</small></h3>
          <div className="bar" style={{ marginBottom: 12 }}><i style={{ width: `${(done / steps.length) * 100}%` }} /></div>
          <div className="chips">
            {steps.map(([t, ok, to]) => (
              <button key={t} type="button" className={'chip' + (ok ? '' : ' act')} onClick={() => go(to)}>{ok ? '✓ ' : ''}{t}</button>
            ))}
          </div>
        </div>
      )}

        <div className="grid3 kpis">
        <K label={tx('زيارات')} value={tx('{1} زيارة', [fmtN(d.visits)])} spark={d.visitsS} />
        <K label={tx('الطلبات')} value={tx('{1} طلب', [fmtN(d.count)])} spark={d.countS} />
        <K label={tx('متوسط سعر الطلب')} value={money(d.aov, cur)} spark={d.aovS} />
        <K label={tx('مرات إضافة للسلة')} value={fmtN(d.carts)} spark={d.cartsS} />
        <K label={tx('مرات بدء الشراء')} value={fmtN(d.checkouts)} spark={d.checkoutsS} />
        <K label={tx('شراء')} value={tx('{1} مشتري', [fmtN(d.buyers)])} color="#2f855a" hint={tx('عدد العملاء اللي اشتروا فعلاً')} />
        <K label={tx('إضافة كروس سيل')} value={fmtN(d.cross)} spark={d.crossS} />
        <K label={tx('معدل التحويل')} value={`${pct(d.count, d.visits)}%`} hint={tx('الطلبات ÷ الزيارات')} />
        <K label={tx('طلبات جديدة')} value={tx('{1} طلب', [fmtN(d.pendingNow)])} color="#b7791f" hint={tx('بانتظار التأكيد')} />
        <K label={tx('الطلبات المفقودة')} value={tx('{1} طلب', [fmtN(d.lost)])} color="#c53030" hint={tx('سلات لم تكتمل')} />
        <K label={tx('المعدل بالمفقودة')} value={`${pct(d.lost, d.count + d.lost)}%`} hint={tx('المفقودة ÷ (الطلبات + المفقودة)')} />
        <K label={tx('إجمالي المبيعات')} value={money(d.sales, cur)} color="var(--b)" spark={d.salesS} />
        <K label={tx('صافي الربح')} value={money(d.profit, cur)} color={d.profit >= 0 ? '#2f855a' : '#c53030'} hint={tx('بعد التكلفة والشحن والإعلانات')} />
      </div>

      <div className="grid3">
        <div className="card"><h3>{tx('إجمالي الطلبات')}</h3>{d.count ? <Bars labels={d.labels} values={d.countS} height={190} /> : <Empty icon="🗂️" t={tx('لا توجد بيانات لعرضها')} />}</div>
        <div className="card"><h3>{tx('متوسط سعر الطلب')}</h3>{d.count ? <Area labels={d.labels} values={d.aovS} height={190} unit={cur} /> : <Empty icon="🗂️" t={tx('لا توجد بيانات لعرضها')} />}</div>
        <div className="card"><h3>{tx('إجمالي المبيعات')}</h3>{d.count ? <Area labels={d.labels} values={d.salesS} height={190} unit={cur} /> : <Empty icon="🗂️" t={tx('لا توجد بيانات لعرضها')} />}</div>
      </div>

      <div className="grid3">
        <div className="card"><h3>{tx('إجمالي الزيارات')}</h3>{d.visits ? <Bars labels={d.labels} values={d.visitsS} height={190} /> : <Empty icon="🗂️" t={tx('لا توجد بيانات لعرضها')} />}</div>
        <div className="card"><h3>{tx('إجمالي بدء الشراء')}</h3>{d.checkouts ? <Bars labels={d.labels} values={d.checkoutsS} height={190} /> : <Empty icon="🗂️" t={tx('لا توجد بيانات لعرضها')} />}</div>
        <div className="card">
          <h3>{tx('أوشك على النفاذ')} <button type="button" className="btn sm" style={{ float: 'left' }} onClick={() => go('inventory')}>{tx('عرض الكل')}</button></h3>
          {low.length === 0 ? <Empty icon="✅" t={tx('مخزونك بخير')} /> : (
            <table className="tbl" style={{ minWidth: 0 }}>
              <thead><tr><th>{tx('المنتج')}</th><th>{tx('المتاح')}</th></tr></thead>
              <tbody>{low.map((p) => <tr key={p.id}><td>{p.title}</td><td className="num"><b className={Number(p.stock_quantity) <= 0 ? 'warn' : ''}>{Number(p.stock_quantity) || 0}</b></td></tr>)}</tbody>
            </table>
          )}
        </div>
      </div>

      <div className="grid2">
        <div className="card"><h3>{tx('المنتجات الأكثر مبيعاً')}</h3><HBars items={d.top} unit={tx('قطعة')} empty={tx('لا توجد مبيعات بعد')} /></div>
        <div className="card">
          <h3>{tx('معدلات التحويل')}</h3>
          <Funnel steps={[
            { label: tx('زيارات'), value: d.visits },
            { label: tx('إضافة للسلة'), value: d.carts },
            { label: tx('بدء الشراء'), value: d.checkouts, color: '#e08f4f' },
            { label: tx('شراء'), value: d.buyers, color: '#2f855a' },
          ]} />
          <div className="pls" style={{ marginTop: 10 }}><p>{tx('معدل التحويل')}</p><b className="num">{pct(d.count, d.visits)}%</b></div>
          <div className="pls"><p>{tx('معدل الضغط على الشراء')}</p><b className="num">{pct(d.checkouts, d.visits)}%</b></div>
          <div className="pls"><p>{tx('معدل إضافة كروس سيل')}</p><b className="num">{pct(d.cross, d.count)}%</b></div>
        </div>
      </div>

      <div className="card">
        <h3>{tx('✦ رؤى سريعة من سبايك')}</h3>
        <div className="grid4" style={{ marginBottom: 0 }}>
          <div><small className="mut">{tx('أفضل محافظة')}</small><br /><b>{d.topGov ? tx('{1} ({2} طلب)', [d.topGov[0], d.topGov[1]]) : '—'}</b></div>
          <div><small className="mut">{tx('أفضل مصدر زيارات')}</small><br /><b>{d.topSrc ? tx('{1} ({2} طلب)', [d.topSrc[0], d.topSrc[1]]) : '—'}</b></div>
          <div><small className="mut">{tx('طلبات جديدة مشبوهة')}</small><br /><b className={d.risky ? 'warn' : ''}>{d.risky}</b>{d.risky > 0 && <button type="button" className="btn sm" style={{ marginInlineStart: 8 }} onClick={() => go('verify')}>{tx('راجعها')}</button>}</div>
          <div><small className="mut">{tx('سلات يمكن استرجاعها')}</small><br /><b>{aband.rows.filter((a) => !a.recovered).length}</b><button type="button" className="btn sm" style={{ marginInlineStart: 8 }} onClick={() => go('abandoned')}>{tx('تواصل')}</button></div>
        </div>
      </div>
    </>
  );
}
