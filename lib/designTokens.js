/* ===== رموز نظام التصميم (Design Tokens) =====
   مصدر واحد للحقيقة بيستخدمه الـ CSS المحقون (designSystem.js) والـ layout والواجهات.
   الألوان بتيجي من الثيم (متغيرات --c --bg --ink ...)، وهنا بس المقاييس: الخط، المسافات، الاستدارة، الظل.
   الهدف: كل الثيمات (108 + 15 مجموعة مجالات) تتطوّر بنفس الجودة من غير ما يتغيّر هوية أي ثيم. */

/* الثيم الافتراضي لأي متجر جديد: هوية سبايك نفسها (مع نسختها الليلية).
   المعرّف موجود من الأول في THEMES، فمفيش أي متجر قديم بيتأثر. */
export const DEFAULT_THEME_ID = 'spike';

/* خط واجهة ثابت للنصوص الصغيرة: الخطوط الزخرفية مش بتتقرا كويس في 12-15px */
export const UI_FONT = 'Cairo';

/* خطوط زخرفية/نسخية: تفضل للعناوين واللوجو فقط، والنص العادي ياخد خط الواجهة */
export const DISPLAY_ONLY_FONTS = new Set([
  'Amiri', 'Aref Ruqaa', 'Rakkas', 'Lalezar', 'Reem Kufi', 'Markazi Text', 'Harmattan', 'Noto Naskh Arabic',
]);

export const bodyFontFor = (font) => (DISPLAY_ONLY_FONTS.has(font) ? UI_FONT : font);
export const usesSplitFonts = (font) => DISPLAY_ONLY_FONTS.has(font);

/* أوزان موجودة فعلاً في Google Fonts (نفس جدول themes100) */
const WEIGHTS = {
  Cairo: '400;600;700;800;900', Tajawal: '400;700;900', Almarai: '400;700;800', Changa: '400;600;700;800', 'El Messiri': '400;600;700',
  'Readex Pro': '400;600;700', 'Noto Kufi Arabic': '400;600;700;800;900', Amiri: '400;700', Lalezar: '400', 'Reem Kufi': '400;600;700',
  'IBM Plex Sans Arabic': '400;600;700', 'Aref Ruqaa': '400;700', Rubik: '400;600;700;800;900', Mada: '400;600;700;900',
  'Markazi Text': '400;600;700', Lemonada: '400;600;700', 'Baloo Bhaijaan 2': '400;600;700;800', 'Noto Naskh Arabic': '400;600;700',
  Rakkas: '400', Harmattan: '400;700',
};

const family = (f) => `family=${String(f).replace(/ /g, '+')}:wght@${WEIGHTS[f] || WEIGHTS.Cairo}`;

/* رابط الخطوط: خط الثيم + خط الواجهة في طلب واحد لما يكونوا مختلفين (بلاش طلبين) */
export const fontPairHref = (font) => {
  const f = WEIGHTS[font] ? font : UI_FONT;
  const b = bodyFontFor(f);
  const fams = b && b !== f ? `${family(f)}&${family(b)}` : family(f);
  return `https://fonts.googleapis.com/css2?${fams}&display=swap`;
};

/* ===== المقاييس المشتركة (نفس القيم في CSS) ===== */
export const SPACE = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 7: 32, 8: 40, 9: 48, 10: 64 };
export const TYPE = { xs: 12, sm: 13.5, base: 15, lg: 17, xl: 20, h3: 22, h2: 34, h1: 44, display: 52 };
export const ICON = { sm: 16, md: 18, lg: 22, xl: 26 };

/* ===== لوحة ليلية مشتقة من ألوان الثيم =====
   قبل كده الوضع الليلي كان بيشتغل بس لثيمات «هوية سبايك» (لأن --n-* مكانت موجودة غير ليها)،
   فأي ثيم تاني كان بيقلب على نفس الكحلي الافتراضي. دلوقتي كل ثيم بياخد ليلته من لونه. */
const rgb = (h) => { const m = String(h || '#000000').replace('#', ''); const f = m.length === 3 ? m.split('').map((c) => c + c).join('') : m; return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0); };
const toHex = (a) => `#${a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, t) => { const x = rgb(a); const y = rgb(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
const lum = (h) => { const [r, g, b] = rgb(h).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

export function nightPalette(th) {
  const accent = th.color || '#2563eb';
  /* الغامق بيتولّد من لون الثيم نفسه مش أسود صريح: بياخد درجته ويغمق */
  const base = mix(accent, '#0a0e13', 0.86);
  const bg = lum(base) > 0.2 ? mix(base, '#000000', 0.45) : base;
  const card = mix(bg, '#ffffff', 0.065);
  const ink = mix(th.ink || '#0f172a', '#ffffff', 0.9);
  const c = lum(accent) < 0.42 ? mix(accent, '#ffffff', 0.42) : accent;
  return {
    bg, card,
    ink,
    mut: mix(ink, bg, 0.45),
    ln: mix(bg, '#ffffff', 0.16),
    c,
    onc: lum(c) > 0.42 ? '#0a0e13' : '#ffffff',
    tint: mix(bg, accent, 0.22),
    tint2: mix(bg, accent, 0.11),
    deep: mix(bg, '#000000', 0.45),
  };
}


/* ===== كل ثيم لازم يطلع كامل =====
   دالة واحدة بتكمل أي حقل ناقص: لوحة ليلية، tints، عمق، خط، استدارة، أيقونة.
   أي شاشة أو صفحة في المتجر بتقرا n أو deep أو tint لازم تلاقيه موجود. */
export function normalizeTheme(t) {
  const base = { p: 'clean', pat: 'none', font: 'Cairo', radius: 16, icon: '\u{1F3F7}\u{FE0F}', industry: false, ...t };
  const color = base.color || '#2563eb';
  const bg = base.bg || '#ffffff';
  const ink = base.ink || '#0f172a';
  const dark = lum(bg) < 0.25;
  return {
    ...base,
    color, bg, ink, dark,
    card: base.card || (dark ? mix(bg, '#ffffff', 0.07) : mix(bg, '#ffffff', 0.65)),
    ln: base.ln || mix(bg, ink, dark ? 0.22 : 0.13),
    mut: base.mut || mix(ink, bg, 0.42),
    deep: base.deep || mix(color, '#000000', 0.35),
    tint: base.tint || mix(bg, color, 0.12),
    tint2: base.tint2 || mix(bg, color, 0.06),
    n: base.n || nightPalette({ color, bg, ink }),
  };
}
