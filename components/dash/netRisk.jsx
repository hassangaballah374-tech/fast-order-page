'use client';
import { useT } from '../I18n';
import React, { useEffect, useRef, useState } from 'react';
import { Badge } from './ui';
import { supabase } from '../../lib/supabase';
import { netLevel } from '../../lib/netRisk';

/* سمعة العميل عبر كل متاجر سبايك: يجيب أرقام مجمّعة فقط من دالة network_risk في Supabase.
   لو الدالة لسه ما اتشغلتش (sql/network_risk.sql) بيرجع فاضي من غير أخطاء. */
export function useNetRisk(phones) {
  const cache = useRef(new Map());
  const [, bump] = useState(0);
  const key = [...new Set(phones.filter(Boolean))].sort().join(',');
  useEffect(() => {
    const need = key ? key.split(',').filter((p) => !cache.current.has(p)) : [];
    if (!need.length) return undefined;
    let dead = false;
    (async () => {
      for (let i = 0; i < need.length; i += 300) {
        const part = need.slice(i, i + 300);
        const { data, error } = await supabase.rpc('network_risk', { p_phones: part });
        if (dead) return;
        if (error) { part.forEach((p) => cache.current.set(p, null)); continue; }
        part.forEach((p) => cache.current.set(p, null));
        (data || []).forEach((r) => cache.current.set(r.phone, r));
      }
      if (!dead) bump((n) => n + 1);
    })();
    return () => { dead = true; };
  }, [key]);
  return (phone) => cache.current.get(phone) || null;
}

export function NetBadge({ r }) {
  const tx = useT();
  const lv = netLevel(r);
  if (lv === 'none') return null;
  const high = lv === 'high';
  const t = tx('{1} مرتجع من {2} طلب', [r.returned, r.total]) + `${r.bad_stores > 1 ? tx(' في {1} متاجر', [r.bad_stores]) : ''}`;
  return <span title={t}><Badge c={high ? '#c53030' : '#b7791f'}>{high ? tx('🚨 خطر عالي عبر سبايك') : tx('⚠️ سبق له مرتجع')}</Badge></span>;
}
