'use client';
import { useRouter } from 'next/navigation';
import { useShop, hit } from './StoreContext';
import { track } from './tracker';
import { bundleCartLine } from '../../lib/bundles';

/* إضافة باقة للسلة: سطر واحد بسعر الباقة. بيفتح السلة الجانبية (أو صفحة السلة لو المتجر مقفّل الدرج) */
export function useAddBundle() {
  const { add, cfg, base, slug } = useShop();
  const router = useRouter();
  return (v, qty = 1) => {
    const line = bundleCartLine(v, qty);
    add(line);
    track('AddToCart', { value: line.price * line.qty, items: (line.bundle || []).map((i) => ({ id: i.product_id, title: i.title, price: i.unit_price, qty: i.qty })) });
    hit(slug, 'cart');
    if (cfg.cart?.drawer === false) router.push(`${base}/cart`);
    else window.dispatchEvent(new Event('spike:cart-open'));
  };
}

export default useAddBundle;
