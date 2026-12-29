/* تخصيص صفحة المنتج: ترتيب وإخفاء عناصر عمود البيانات من شاشة التصميم.
   بنطلع CSS بس (مفيش تغيير في ProductView) عشان يشتغل في كل الثيمات ومن غير ما نلمس الـJSX. */

/* العناصر القابلة للترتيب/الإخفاء: [المفتاح، الاسم في الشاشة، المحدد جوه .info] */
export const PDP_BLOCKS = [
  ['store', 'اسم المتجر', '.kp-store'],
  ['title', 'اسم المنتج', '>h1'],
  ['price', 'السعر', '.price'],
  ['cod', 'هتدفع كام عند الباب', '.cod'],
  ['opts', 'الخيارات داخل البيانات', '.opts-inline'],
  ['qty', 'الكمية والإجمالي', ':has(> .qty)'],
  ['cta', 'أزرار الشراء', '.pdp-cta'],
  ['pills', 'حفظ / مشاركة', '.kp-pills'],
  ['shopcard', 'كارت المتجر', '.kp-shopcard'],
  ['tools', 'أدوات إضافية (واتساب/تجربة)', '.pdp-tools'],
  ['assure', 'الدفع عند الاستلام والتوصيل', '.assure'],
  ['acc', 'الوصف والدفع والشحن', '.acc'],
];

export const PDP_KEYS = PDP_BLOCKS.map((x) => x[0]);

/* المحدد الكامل لكل عنصر جوه عمود البيانات */
const sel = (s) => `.spk .pv > .info${s.startsWith(':') ? s : '>' + s}`;

/* ترتيب التاجر + المخفي، مع تنظيف أي قيمة غريبة */
export function cleanPdpOrder(list) {
  const seen = new Set();
  const out = [];
  for (const k of Array.isArray(list) ? list : []) {
    const key = String(k);
    if (PDP_KEYS.includes(key) && !seen.has(key)) { seen.add(key); out.push(key); }
  }
  /* أي عنصر التاجر ما حطّوش في القائمة يفضل في آخره بترتيبه الأصلي */
  for (const k of PDP_KEYS) if (!seen.has(k)) out.push(k);
  return out;
}

export function cleanPdpHide(list) {
  return [...new Set((Array.isArray(list) ? list : []).map(String).filter((k) => PDP_KEYS.includes(k)))];
}

/* الـCSS الناتج: الإخفاء دايمًا، والترتيب بس لو التاجر ظبطه فعلاً */
export function pdpCss(brand) {
  const b = brand || {};
  const hide = cleanPdpHide(b.pdp_hide);
  const order = Array.isArray(b.pdp_order) && b.pdp_order.length ? cleanPdpOrder(b.pdp_order) : [];
  let out = '';
  for (const k of hide) {
    const row = PDP_BLOCKS.find((x) => x[0] === k);
    if (row) out += `${sel(row[2])}{display:none!important}`;
  }
  if (order.length) {
    out += '@media(min-width:1000px){.spk .pv>.info{display:flex;flex-direction:column}';
    order.forEach((k, i) => {
      const row = PDP_BLOCKS.find((x) => x[0] === k);
      if (row) out += `${sel(row[2])}{order:${i * 10}}`;
    });
    out += '}';
  }
  return out;
}
