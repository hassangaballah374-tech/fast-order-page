import React from 'react';
import { notFound } from 'next/navigation';
import { loadStore, getBundles } from '../../../../lib/storeData';
import BundlesView from '../../../../components/shop/BundlesView';
import { getT } from '../../../../lib/i18n/server';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const ctx = await loadStore(params.slug);
  const { T } = getT();
  if (!ctx) return { title: T('المتجر غير موجود') };
  return { title: T('الباقات'), description: T('أكتر من منتج مع بعض بسعر واحد.') };
}

export default async function BundlesPage({ params }) {
  const ctx = await loadStore(params.slug);
  if (!ctx) notFound();
  const { sb, sid, cfg } = ctx;
  const bundles = await getBundles(sb, sid, { limit: 40 });
  const title = (cfg.bundles && cfg.bundles.title) || 'الباقات';
  return <BundlesView bundles={bundles} title={title} />;
}
