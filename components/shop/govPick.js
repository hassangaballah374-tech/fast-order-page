/* المحافظة اللي العميل اختارها: مصدر واحد يشاركه بلوك «هتدفع كام عند الباب» (CodTotal)
   ونموذج الطلب (Checkout). من غير كده العميل بيختار المحافظة فوق فيظهر الإجمالي بالشحن،
   ونموذج الطلب تحت يفضل من غير محافظة فالسعر يطلع من غير شحن.
   التخزين لكل متجر في localStorage + حدث فوري عشان الاتنين يتزامنوا وهما مفتوحين. */
export const govKey = (slug) => `spike_gov_${slug}`;

export const readGov = (slug) => {
  try { return localStorage.getItem(govKey(slug)) || ''; } catch { return ''; }
};

export const writeGov = (slug, gov) => {
  const v = gov ? String(gov) : '';
  try { if (v) localStorage.setItem(govKey(slug), v); else localStorage.removeItem(govKey(slug)); } catch { /* تجاهل */ }
  try { window.dispatchEvent(new CustomEvent('spike:gov', { detail: { slug, gov: v } })); } catch { /* تجاهل */ }
};

export const onGov = (slug, cb) => {
  if (typeof window === 'undefined') return () => {};
  const h = (e) => { if (e && e.detail && e.detail.slug === slug) cb(e.detail.gov || ''); };
  window.addEventListener('spike:gov', h);
  return () => window.removeEventListener('spike:gov', h);
};
