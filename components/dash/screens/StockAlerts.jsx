'use client';
import { useT } from '../../I18n';
import React from 'react';
import { useDash } from '../ui';
import { useWa, fday, downloadCsvFile } from '../shared';
import { Crud } from '../forms';
import { toCSV } from '../../../lib/storeKit';

/* طلبات «نبّهني لما يرجع»: عملاء سابوا رقمهم على منتج نفد. بلّغهم بواتساب وعلّم اللي اتبلّغ. */
export function StockAlertsScreen() {
  const tx = useT();
  const wa = useWa();
  const { store } = useDash();
  const tell = (r, t) => {
    const text = `أهلاً! المنتج «${r.product_title}» رجع متاح تاني في ${store?.store_name || tx('متجرنا')} 🎉\nاطلبه دلوقتي قبل ما يخلص: ${wa.vars().link}`;
    window.open(wa.url(r.phone, text), '_blank', 'noopener');
    wa.log(r.phone, 'back_in_stock');
    if (!r.notified) t.update(r.id, { notified: true });
  };
  return (
    <Crud
      table="stock_alerts" noun={tx('طلب تنبيه')}
      title={tx('طلبات التنبيه بالمخزون')}
      desc={tx('عملاء ضغطوا «نبّهني لما يرجع» على منتج نفد. لما المنتج يرجع، ابعتلهم واتساب بضغطة.')}
      search={(r) => `${r.product_title} ${r.phone}`}
      columns={[
        { l: tx('المنتج'), render: (r) => <b>{r.product_title || r.product_id}</b> },
        { l: tx('الموبايل'), render: (r) => <span className="num" dir="ltr">{r.phone}</span> },
        { l: tx('التاريخ'), render: (r) => fday(r.created_at) },
        { l: tx('الحالة'), render: (r) => (r.notified ? tx('✅ تم التبليغ') : tx('⏳ في الانتظار')) },
      ]}
      fields={[]}
      canAdd={false} canEdit={false}
      emptyText={tx('لسه مفيش حد طلب تنبيه.')}
      extraActions={(r, t) => <button type="button" className="btn sm wa" onClick={() => tell(r, t)}>{r.notified ? tx('بلّغه تاني') : tx('بلّغه واتساب')}</button>}
      toolbar={(t) => <button type="button" className="btn" onClick={() => downloadCsvFile('stock-alerts.csv', toCSV(t.rows, [{ label: tx('المنتج'), key: 'product_title' }, { label: tx('الموبايل'), key: 'phone' }]))}>{tx('تصدير CSV')}</button>}
    />
  );
}
export default StockAlertsScreen;
