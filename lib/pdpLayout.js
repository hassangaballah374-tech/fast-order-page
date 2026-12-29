/* تخصيص صفحة المنتج: ترتيب وإخفاء عناصر عمود البيانات من شاشة التصميم.
   بنطلع CSS بس (مفيش تغيير في ProductView) عشان يشتغل في كل الثيمات ومن غير ما نلمس الـJSX. */

/* العناصر القابلة للترتيب/الإخفاء: [المفتاح، الاسم في الشاشة، المحدد جوه .info] */
export const PDP_BLOCKS = [
  ['store', 'اسم المتجر', '.kp-store'],
  ['title', 'اسم المنتج', '>h1'],
  ['badge', 'شارة «باقي كام»', '.kp-badge'],
  ['scar', 'سطر الندرة', '.scar'],
  ['price', 'السعر', '.price'],
  ['cod', 'هتدفع كام عند الباب', '.cod'],
  ['opts', 'الخيارات داخل البيانات', '.opts-inline'],
  ['qty', 'الكمية والإجمالي', 'div:has(> .qty)'],
  ['bump', 'عرض الإضافة (Order bump)', '.bump'],
  ['err', 'رسالة خطأ', '.err'],
  ['cta', 'أزرار الشراء', '.pdp-cta'],
  ['pills', 'حفظ / مشاركة', '.kp-pills'],
  ['shopcard', 'كارت المتجر', '.kp-shopcard'],
  ['look', 'بلوك الإطلالة', '.look-block'],
  ['tools', 'أدوات إضافية (واتساب/تجربة)', '.pdp-tools'],
  ['assure', 'الدفع عند الاستلام والتوصيل', '.assure'],
  ['acc', 'الوصف والدفع والشحن', '.acc'],
];

export const PDP_KEYS = PDP_BLOCKS.map((x) => x[0]);

/* المحدد الكامل لكل عنصر جوه عمود البيانات */
const sel = (s) => `.spk .pv > .info > ${s.startsWith('>') ? s.slice(1) : s}`;

/* عناصر بتترندر برّه عمود البيانات في ثيمات معينة (ثيم «أدوات مطبخ» بينزّل الوصف
   والدفع والشحن في .pdp-below تحت الصورة) — لازم نغطيها كمان وإلا الإخفاء/الترتيب مايشتغلش عليها. */
const EXTRA_SEL = { acc: '.spk .pv > .pdp-below > .acc' };

const sels = (row) => (EXTRA_SEL[row[0]] ? `${sel(row[2])},${EXTRA_SEL[row[0]]}` : sel(row[2]));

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
    if (row) out += `${sels(row)}{display:none!important}`;
  }
  if (order.length) {
    out += '@media(min-width:1000px){.spk .pv>.info{display:flex;flex-direction:column}';
    order.forEach((k, i) => {
      const row = PDP_BLOCKS.find((x) => x[0] === k);
      if (row) out += `${sels(row)}{order:${i * 10}}`;
    });
    out += '}';
  }
  return out;
}
