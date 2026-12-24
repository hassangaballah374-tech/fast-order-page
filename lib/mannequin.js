/* الموديل المدمج (مانيكان بدون وجه): جسم بيتغيّر حسب المقاس (طول، عرض أكتاف، صدر، وسط، أرداف، أرجل)،
   والقطع بتتركّب عليه بنفس مقاسه. كل الأرقام في مساحة رسم 400×900. */
export const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL'];
export const GROUND = 872;
export const TONES = [['#d9d4cc', 'مانيكان'], ['#f1cfb3', 'فاتح'], ['#cf9a68', 'قمحي'], ['#8a5a3b', 'أسمر']];

const lerp = (a, b, t) => a + (b - a) * t;

/* نص المقاس (S, XL, 2XL, XXL, 3XL, XXXL...) → رقم 0..7، أو -1 لو مش مقاس حروف */
export function parseSize(v) {
  const s = String(v || '').toUpperCase().replace(/[\s\-_.]/g, '');
  if (!s) return -1;
  const m = /^(X{1,4}|\d)?(S|M|L)$/.exec(s) || /^(\d)?XL$/.exec(s);
  if (!m && !/^(X+L|X+S|\dXL|\dXS)$/.test(s)) return -1;
  if (s === 'XS' || s === 'XXS') return 0;
  if (s === 'S') return 1;
  if (s === 'M') return 2;
  if (s === 'L') return 3;
  if (s === 'XL') return 4;
  const xl = /^(X+)L$/.exec(s);
  if (xl) return Math.min(7, 3 + xl[1].length);          /* XXL=5, XXXL=6, XXXXL=7 */
  const n = /^(\d)XL$/.exec(s);
  if (n) return Math.min(7, 3 + Number(n[1]));            /* 2XL=5, 3XL=6, 4XL=7 */
  return -1;
}

/* جسم نموذجي لكل مقاس (طول سم، وزن كجم) */
export const bodyFor = (idx) => { const i = Math.max(0, Math.min(7, idx)); return { h: Math.round(168 + i * 1.6), w: Math.round(58 + i * 9), chest: 0, stomach: 0, hips: 0 }; };

const cl = (n, a, b) => Math.min(b, Math.max(a, n));

/* أبعاد الجسم من القياسات: body = { h (سم), w (كجم), chest, stomach, hips (0..1 = قد إيه ممتلئ) }.
   Y(y) بيحوّل الارتفاعات حسب الطول. */
export function geometryBody(body) {
  const h = cl(Number(body?.h) || 170, 140, 210);
  const w = cl(Number(body?.w) || 70, 40, 160);
  const bmi = w / ((h / 100) * (h / 100));
  const t = cl((bmi - 17) / 21, 0, 1);
  const hs = lerp(0.84, 1, (h - 140) / 70);
  const Y = (y) => GROUND - (GROUND - y) * hs;
  const st = cl(Number(body?.stomach) || 0, 0, 1); const ch = cl(Number(body?.chest) || 0, 0, 1); const hp = cl(Number(body?.hips) || 0, 0, 1);
  return {
    t, hs, Y, stomach: st, chest0: ch, hips0: hp,
    sh: lerp(72, 106, t) + ch * 8, chest: lerp(56, 94, t) + ch * 12, waist: lerp(46, 98, t) + st * 22 * (0.6 + 0.4 * t), hip: lerp(58, 98, t) + hp * 18,
    neck: lerp(14, 21, t), arm: lerp(30, 50, t), thigh: lerp(27, 47, t) + hp * 5, knee: lerp(19, 30, t), ankle: lerp(11, 15, t),
    headRx: lerp(31, 37, t), headRy: 41,
    legGap: lerp(30, 50, t) + hp * 3,
  };
}

/* أبعاد الجسم لمقاس معين (idx 0..7) */
export function geometry(idx) { return { ...geometryBody(bodyFor(idx)), idx: Math.max(0, Math.min(7, idx)) }; }

/* مكان كل قطعة على الجسم: صندوق (x, y, w, h) حسب نسبة صورة القطعة aspect = عرض/ارتفاع */
export function layout(slot, g, aspect) {
  const a = aspect > 0.1 && aspect < 10 ? aspect : 1;
  const fit = (W, top, wantH, minK, maxK) => {
    let H = W / a;
    if (H < wantH) H = Math.min(wantH, H * maxK);
    if (H > wantH * 1.35) H = wantH * 1.35;
    return { x: 200 - W / 2, y: top, w: W, h: Math.max(H, wantH * minK) };
  };
  if (slot === 'outer') return fit(2 * (g.chest + g.arm * 1.1 + 34), g.Y(144), g.Y(540) - g.Y(144), 0.7, 1.3);
  if (slot === 'bottom') {            /* البنطلون بيتمدّ على طول الرجل، وعرضه حوالين مقاس الأرداف */
    const W0 = 2 * (g.hip + 10); const H = g.Y(850) - g.Y(346);
    const W = Math.min(Math.max(H * a, W0), W0 * 1.4);
    return { x: 200 - W / 2, y: g.Y(346), w: W, h: H };
  }
  if (slot === 'shoes') { const W = 2 * (g.legGap + g.thigh * 0.7) + 36; const H = W / a; return { x: 200 - W / 2, y: GROUND + 8 - H, w: W, h: H }; }
  if (slot === 'acc') { const W = g.headRx * 2 * 1.5; const H = W / a; return { x: 200 - W / 2, y: g.Y(20), w: W, h: H }; }
  return fit(2 * (g.chest + g.arm * 1.1 + 24), g.Y(146), g.Y(446) - g.Y(146), 0.7, 1.3);       /* top */
}


/* حدود القطعة على الجسم: مسارات بتقص الصورة على شكل الجسم بدل ما تسيبها مستطيل.
   كل مسار مغلق، والاتحاد بينهم هو الشكل النهائي للقطعة على الجسم. */
export function garmentClip(slot, g) {
  const cx = 200; const L = (n) => cx - n; const R = (n) => cx + n; const Y = g.Y;
  const n = (v) => Math.round(v * 10) / 10;
  const quad = (a, b, w) => {                       /* شريط بعرض w بين نقطتين */
    const dx = b[0] - a[0]; const dy = b[1] - a[1]; const len = Math.hypot(dx, dy) || 1;
    const px = (-dy / len) * w / 2; const py = (dx / len) * w / 2;
    return `M ${n(a[0] + px)} ${n(a[1] + py)} L ${n(b[0] + px)} ${n(b[1] + py)} L ${n(b[0] - px)} ${n(b[1] - py)} L ${n(a[0] - px)} ${n(a[1] - py)} Z`;
  };
  const shoulder = (s) => [cx + s * (g.sh - g.arm * 0.3), Y(196)];
  const elbow = (s) => [cx + s * (g.chest + g.arm * 0.55), Y(346)];
  const wrist = (s) => [cx + s * (g.hip + g.arm * 0.7 + 8), Y(480)];
  const taper = (a, b, w1, w2) => {
    const dx = b[0] - a[0]; const dy = b[1] - a[1]; const len = Math.hypot(dx, dy) || 1;
    const px = (-dy / len); const py = (dx / len);
    return `M ${n(a[0] + px * w1 / 2)} ${n(a[1] + py * w1 / 2)} L ${n(b[0] + px * w2 / 2)} ${n(b[1] + py * w2 / 2)} L ${n(b[0] - px * w2 / 2)} ${n(b[1] - py * w2 / 2)} L ${n(a[0] - px * w1 / 2)} ${n(a[1] - py * w1 / 2)} Z`;
  };
  const sleeve = (s) => {
    const a = shoulder(s); const b = elbow(s);
    const m = [a[0] + (b[0] - a[0]) * 0.46, a[1] + (b[1] - a[1]) * 0.46];
    return taper(a, m, g.arm * 1.12, g.arm * 1.0);
  };
  const sleeveLong = (s) => {
    const a = shoulder(s); const b = elbow(s); const c = wrist(s);
    return [taper(a, b, g.arm * 1.1, g.arm * 0.98), taper(b, c, g.arm * 0.98, g.arm * 0.8)].join(' ');
  };
  const collar = (y0) => `C ${n(R(g.neck * 2.2))} ${n(Y(y0 - 5))} ${n(R(g.neck * 1.1))} ${n(Y(y0 - 13))} ${n(R(g.neck * 0.8))} ${n(Y(y0 - 13))} L ${n(L(g.neck * 0.8))} ${n(Y(y0 - 13))} C ${n(L(g.neck * 1.1))} ${n(Y(y0 - 13))} ${n(L(g.neck * 2.2))} ${n(Y(y0 - 5))} ${n(L(g.sh))} ${n(Y(y0))}`;
  const BOX = (w, y0, y1) => ({ x: 200 - w / 2, y: Y(y0), w, h: Math.max(1, Y(y1) - Y(y0)) });
  const outW = Math.max(g.hip + 4, g.sh + g.arm * 0.7) * 2;
  const body = (topY, hemY, flare) => {
    const sy = Y(188); const shX = g.sh * 0.78;
    return `M ${n(L(g.neck * 0.85))} ${n(Y(topY - 13))} C ${n(L(g.neck * 1.15))} ${n(Y(topY - 13))} ${n(L(g.neck * 2.3))} ${n(Y(topY - 4))} ${n(L(shX))} ${n(sy)} C ${n(L(g.sh + 5))} ${n(sy + 12)} ${n(L(g.chest + 9))} ${n(Y(238))} ${n(L(g.chest + 5))} ${n(Y(276))} L ${n(L(g.waist + 3 + flare))} ${n(Y(400))} L ${n(L(g.hip - 2 + flare))} ${n(Y(hemY))} L ${n(R(g.hip - 2 + flare))} ${n(Y(hemY))} L ${n(R(g.waist + 3 + flare))} ${n(Y(400))} L ${n(R(g.chest + 5))} ${n(Y(276))} C ${n(R(g.chest + 9))} ${n(Y(238))} ${n(R(g.sh + 5))} ${n(sy + 12)} ${n(R(shX))} ${n(sy)} C ${n(R(g.neck * 2.3))} ${n(Y(topY - 4))} ${n(R(g.neck * 1.15))} ${n(Y(topY - 13))} ${n(R(g.neck * 0.85))} ${n(Y(topY - 13))} Z`;
  };
  if (slot === 'bottom') {
    const hip = `M ${n(L(g.hip + 6))} ${n(Y(348))} L ${n(R(g.hip + 6))} ${n(Y(348))} L ${n(R(g.hip + 6))} ${n(Y(440))} L ${n(L(g.hip + 6))} ${n(Y(440))} Z`;
    const leg = (s) => {
      const gap = Math.max(5, g.legGap - g.thigh * 0.52);
      const oT = cx + s * (g.legGap + g.thigh * 0.62); const iT = cx + s * gap;
      const oB = cx + s * (g.legGap + g.ankle * 0.95); const iB = cx + s * Math.max(3, g.legGap - g.ankle * 1.15);
      return `M ${n(oT)} ${n(Y(438))} L ${n(oB)} ${n(Y(848))} L ${n(iB)} ${n(Y(848))} L ${n(iT)} ${n(Y(438))} Z`;
    };
    return { paths: [hip, leg(-1), leg(1)], box: BOX(2 * (g.hip + 6), 348, 872) };
  }
  if (slot === 'shoes') {
    const shoe = (s) => `M ${n(cx + s * g.legGap - g.ankle * 1.5)} ${n(Y(846))} L ${n(cx + s * g.legGap + g.ankle * 1.5)} ${n(Y(846))} L ${n(cx + s * g.legGap + g.ankle * 1.7)} ${n(Y(872))} L ${n(cx + s * g.legGap - g.ankle * 1.9)} ${n(Y(872))} Z`;
    return { paths: [shoe(-1), shoe(1)], box: BOX(2 * (g.legGap + g.ankle * 1.9), 838, 872) };
  }
  if (slot === 'acc') return { paths: [`M ${n(L(g.headRx * 1.1))} ${n(Y(28))} L ${n(R(g.headRx * 1.1))} ${n(Y(28))} L ${n(R(g.headRx * 1.1))} ${n(Y(112))} L ${n(L(g.headRx * 1.1))} ${n(Y(112))} Z`], box: BOX(g.headRx * 2.2, 20, 112) };
  if (slot === 'outer') return { paths: [body(150, 556, 6), sleeveLong(-1), sleeveLong(1)], box: BOX(outW + 24, 137, 556) };
  return { paths: [body(158, 452, 0), sleeve(-1), sleeve(1)], box: BOX(outW + 12, 145, 452) };       /* top */
}

/* تغميق لون hex بنسبة k (0..1) */
export function shade(hex, k) {
  const h = String(hex).replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  const f = (v) => Math.max(0, Math.round(v * (1 - k)));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
