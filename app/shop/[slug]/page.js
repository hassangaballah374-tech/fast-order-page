import React from 'react';
import { notFound } from 'next/navigation';
import { loadStore, getProducts, getCategories, getReviews, getBlocks, getBestsellerIds, getBundles } from '../../../lib/storeData';
import HomeSections from '../../../components/shop/HomeSections';

export const dynamic = 'force-dynamic';

export default async function ShopHome({ params }) {
  const ctx = await loadStore(params.slug);
  if (!ctx) notFound();
  const { sb, sid, cfg, store } = ctx;
  const [products, categories, reviews, blocks, bestIds, bundles] = await Promise.all([
    getProducts(sb, sid, { limit: 120 }),
    getCategories(sb, sid),
    getReviews(sb, sid, { limit: 20 }),
    getBlocks(sb, sid),
    getBestsellerIds(sb, sid, 12),
    getBundles(sb, sid, { limit: 40 }),
  ]);
  return <HomeSections storeName={store.store_name || cfg.seo.title || ''} cfg={cfg} base={`/shop/${store.store_slug}`} products={products} categories={categories} reviews={reviews} blocks={blocks} bestIds={bestIds} bundles={bundles} />;
}
