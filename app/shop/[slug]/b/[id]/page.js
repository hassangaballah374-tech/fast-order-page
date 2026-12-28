import React from 'react';
import { notFound } from 'next/navigation';
import { loadStore, getBundle } from '../../../../../lib/storeData';
import BundleView from '../../../../../components/shop/BundleView';
import { getT } from '../../../../../lib/i18n/server';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const ctx = await loadStore(params.slug);
  const { T } = getT();
  if (!ctx) return { title: T('المتجر غير موجود') };
  const b = await getBundle(ctx.sb, ctx.sid, params.id);
  if (!b) return { title: T('الباقة غير موجودة') };
  return { title: b.title, description: b.description || T('{1} قطع بسعر واحد', [b.pieces]) };
}

export default async function BundlePage({ params }) {
  const ctx = await loadStore(params.slug);
  if (!ctx) notFound();
  const b = await getBundle(ctx.sb, ctx.sid, params.id);
  if (!b) notFound();
  return <BundleView b={b} />;
}
