/* قراءة تصدير Meta Ads Manager اليومي (CSV) وتحويله لسطور إعلانات.
   الملفات اللي بتطلع من Ads Manager بتختلف في أسماء الأعمدة واللغة والفاصل،
   فبنقرا العناوين ونطابقها بالاسم، وأي عمود مش متعرف عليه المستخدم بيظبطه بنفسه. */

/* ---------- قراءة الملف ---------- */

export function detectDelimiter(text) {
  const first = text.split(/\r?\n/).slice(0, 5).join('\n');
  const counts = { ',': 0, ';': 0, '\t': 0 };
  let inQ = false;
  for (let i = 0; i < first.length; i++) {
    const c = first[i];
    if (c === '"') inQ = !inQ;
    else if (!inQ && counts[c] !== undefined) counts[c]++;
  }
  const best = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  return counts[best] > 0 ? best : ',';
}

export function parseDelimited(text, delim) {
  const src = String(text || '').replace(/^\uFEFF/, '');
  const d = delim || detectDelimiter(src);
  const rows = [];
  let row = [];
  let cell = '';
  let inQ = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQ) {
      if (c === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; } else inQ = false;
      } else cell += c;
    } else if (c === '"') {
      inQ = true;
    } else if (c === d) {
      row.push(cell); cell = '';
    } else if (c === '\n') {
      row.push(cell); cell = '';
      if (row.some((x) => String(x).trim() !== '')) rows.push(row);
      row = [];
    } else if (c === '\r') {
      /* تجاهل */
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => String(x).trim() !== '')) rows.push(row);

  if (!rows.length) return { headers: [], rows: [], delimiter: d };
  const headers = rows[0].map((h) => String(h).trim());
  const body = rows.slice(1).map((r) => {
    const o = {};
    headers.forEach((h, i) => { o[h] = r[i] == null ? '' : String(r[i]).trim(); });
    return o;
  });
  return { headers, rows: body, delimiter: d };
}

/* ---------- أرقام وتواريخ ---------- */

export function toNumber(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  let s = String(v == null ? '' : v).trim();
  if (!s) return 0;
  s = s.replace(/[^\d.,\-]/g, '');
  if (!s) return 0;
  const hasC = s.includes(',');
  const hasD = s.includes('.');
  if (hasC && hasD) {
    /* آخر علامة هي العلامة العشرية */
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.');
    else s = s.replace(/,/g, '');
  } else if (hasC) {
    const parts = s.split(',');
    if (parts.length === 2 && parts[1].length !== 3) s = s.replace(',', '.');
    else s = s.replace(/,/g, '');
  }
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const pad2 = (n) => String(n).padStart(2, '0');

/* بيقبل 2026-01-05 و 05/01/2026 و 1/5/2026 و Jan 5, 2026 و 2026/01/05 */
export function toDay(v) {
  const s = String(v == null ? '' : v).trim();
  if (!s) return '';
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) return `${m[1]}-${pad2(+m[2])}-${pad2(+m[3])}`;
  m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (m) {
    let d = +m[1];
    let mo = +m[2];
    if (mo > 12 && d <= 12) { const t = d; d = mo; mo = t; }
    return `${m[3]}-${pad2(mo)}-${pad2(d)}`;
  }
  m = s.match(/^([A-Za-z]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})/);
  if (m) {
    const mo = MONTHS[m[1].slice(0, 3).toLowerCase()];
    if (mo) return `${m[3]}-${pad2(mo)}-${pad2(+m[2])}`;
  }
  m = s.match(/^(\d{1,2})\s+([A-Za-z]{3,})\.?\s+(\d{4})/);
  if (m) {
    const mo = MONTHS[m[2].slice(0, 3).toLowerCase()];
    if (mo) return `${m[3]}-${pad2(mo)}-${pad2(+m[1])}`;
  }
  return '';
}

/* ---------- مطابقة الأعمدة ---------- */

export const TARGETS = [
  { key: 'day', label: 'التاريخ', need: true, alts: ['day', 'date', 'reporting starts', 'reporting start', 'يوم', 'التاريخ', 'تاريخ البدء', 'بداية الإبلاغ'] },
  { key: 'ad', label: 'اسم الإعلان', need: true, alts: ['ad name', 'ad', 'اسم الإعلان', 'الإعلان', 'adset name', 'ad set name', 'اسم مجموعة الإعلانات', 'campaign name', 'اسم الحملة'] },
  { key: 'spend', label: 'الصرف', need: true, alts: ['amount spent', 'amount spent (egp)', 'spend', 'cost', 'المبلغ المنفق', 'المصروف', 'التكلفة', 'المبلغ الذي تم إنفاقه'] },
  { key: 'impr', label: 'الظهور (Impressions)', alts: ['impressions', 'الظهور', 'مرات الظهور', 'عدد مرات الظهور'] },
  { key: 'v3', label: 'مشاهدات 3 ثواني', alts: ['3-second video plays', '3 second video plays', 'video plays at 3 seconds', 'مشاهدات الفيديو لمدة 3 ثوانٍ', 'مشاهدات 3 ثواني'] },
  { key: 'v15', label: 'مشاهدات 15 ثانية', alts: ['15-second video plays', '15 second video plays', 'video plays at 15 seconds', 'مشاهدات الفيديو لمدة 15 ثانية', 'مشاهدات 15 ثانية'] },
  { key: 'clicks', label: 'ضغطات على الرابط', alts: ['link clicks', 'clicks (all)', 'outbound clicks', 'clicks', 'النقرات على الرابط', 'النقرات', 'نقرات الرابط'] },
  { key: 'atc', label: 'إضافة للسلة', alts: ['adds to cart', 'website adds to cart', 'add to cart', 'إضافات إلى السلة', 'إضافة إلى السلة', 'اضافات للسلة'] },
  { key: 'orders', label: 'الطلبات (Results)', alts: ['purchases', 'website purchases', 'results', 'orders', 'النتائج', 'المشتريات', 'الطلبات', 'عمليات الشراء'] },
];

const norm = (s) => String(s || '').toLowerCase().replace(/[\u200f\u200e]/g, '').replace(/\s+/g, ' ').trim();

export function autoMap(headers) {
  const map = {};
  const used = new Set();
  TARGETS.forEach((t) => {
    const found = headers.find((h) => {
      const n = norm(h);
      return !used.has(h) && t.alts.some((a) => n === a || n.startsWith(a + ' ') || n.startsWith(a + '(') || n === a + ')');
    });
    if (found) { map[t.key] = found; used.add(found); }
  });
  return map;
}

/* ---------- التحويل لسطور ---------- */

export function buildRows(parsed, map, opts = {}) {
  const out = [];
  const skipped = [];
  parsed.rows.forEach((r, i) => {
    const day = toDay(r[map.day]);
    const ad = String(r[map.ad] || '').trim();
    if (!day) { skipped.push({ line: i + 2, why: 'تاريخ غير مفهوم' }); return; }
    const row = {
      day,
      ad: ad.slice(0, 120),
      angle: Number.isFinite(+opts.angle) ? Math.trunc(+opts.angle) : -1,
      spend: toNumber(r[map.spend]),
      impr: Math.round(toNumber(r[map.impr])),
      v3: Math.round(toNumber(r[map.v3])),
      v15: Math.round(toNumber(r[map.v15])),
      clicks: Math.round(toNumber(r[map.clicks])),
      atc: Math.round(toNumber(r[map.atc])),
      orders: Math.round(toNumber(r[map.orders])),
      deliv: 0,
      ret: 0,
      comments: 0,
      likes: 0,
      shares: 0,
      source: 'csv',
    };
    if (!row.ad) row.ad = 'بدون اسم';
    out.push(row);
  });
  /* نفس اليوم ونفس الإعلان بيتجمعوا في سطر واحد قبل الحفظ */
  const merged = {};
  out.forEach((r) => {
    const k = `${r.day}|${r.ad}`;
    if (!merged[k]) merged[k] = { ...r };
    else {
      ['spend', 'impr', 'v3', 'v15', 'clicks', 'atc', 'orders'].forEach((f) => { merged[k][f] += r[f]; });
    }
  });
  return { rows: Object.values(merged), skipped };
}

export const SAMPLE_CSV = `Day,Campaign name,Ad name,Amount spent (EGP),Impressions,3-second video plays,15-second video plays,Link clicks,Adds to cart,Purchases
2026-01-05,Serum - Broad,فيديو مشكلة وحل 1,712.40,47200,12800,3500,570,96,14
2026-01-05,Serum - Broad,صورة قبل وبعد,388.10,19400,1180,190,58,4,0
2026-01-06,Serum - Broad,فيديو مشكلة وحل 1,690.00,45100,12100,3300,540,88,12
2026-01-06,Serum - Broad,فيديو بنت بتجرب,505.25,27300,7100,2800,455,62,11`;
