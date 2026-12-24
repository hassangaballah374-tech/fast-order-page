/* ===== طبقة نظام التصميم (Design System v2) =====
   بتتحقن بعد SHOP_CSS + SHOP_BASE + SYS_CSS + شخصية الثيم (themeCss)، فهي بتضبط التفاصيل
   من غير ما تلمس هوية أي ثيم: الألوان والخط والاستدارة لسه من متغيرات الثيم،
   وهنا بنوحّد المقاييس (الخط/المسافة/الاستدارة/الظل) والأيقونات وكارت المنتج والهيدر والفوتر والوضع الليلي.
   كل القواعد تحت .spk[data-ds] عشان تكسب على SYS_CSS بنفس الخصوصية وبترتيب أحدث، وتسيب !important للشخصيات. */

export const DS_CSS = `
/* ---------- 1) الرموز ---------- */
.spk[data-ds]{
  --s1:4px;--s2:8px;--s3:12px;--s4:16px;--s5:20px;--s6:24px;--s7:32px;--s8:40px;--s9:48px;--s10:64px;
  --t-xs:12px;--t-sm:13.5px;--t-base:15px;--t-lg:17px;--t-h4:18px;--t-h3:clamp(18px,2.1vw,22px);
  --t-h2:clamp(23px,3.1vw,32px);--t-h1:clamp(26px,4.4vw,44px);--t-display:clamp(30px,5.4vw,52px);
  --t-price:clamp(20px,2.4vw,26px);
  --lh-tight:1.22;--lh-body:1.75;--lh-ui:1.45;
  --rd-sm:calc(var(--r) * .55);--rd:var(--r);--rd-lg:calc(var(--r) * 1.35);--rd-pill:999px;
  --el-1:0 1px 2px color-mix(in srgb,var(--ink) 7%,transparent);
  --el-2:0 10px 24px -14px color-mix(in srgb,var(--ink) 42%,transparent);
  --el-3:0 24px 48px -28px color-mix(in srgb,var(--ink) 50%,transparent);
  --dur:.22s;--ease:cubic-bezier(.2,.7,.2,1);--tap:44px;
  --ln3:color-mix(in srgb,var(--ink) 9%,transparent);
  --plate:color-mix(in srgb,var(--ink) 4.5%,var(--card));
  --ok:#0f7b3f;--ok-bg:color-mix(in srgb,#16a34a 13%,var(--card));
  --danger:#b3261e;--danger-bg:color-mix(in srgb,#dc2626 11%,var(--card));
  --warn:#8a5a00;--warn-bg:color-mix(in srgb,#f59e0b 15%,var(--card));
  --font-display:var(--font);--font-body:var(--font);
}

/* ---------- 2) الخط: مقياس واحد + سطور عربية سليمة ---------- */
.spk[data-ds]{font-family:var(--font-body),'Cairo','Noto Sans Arabic','Segoe UI',Tahoma,system-ui,sans-serif;font-size:var(--t-base);line-height:var(--lh-body);font-synthesis-weight:none;text-rendering:optimizeLegibility;-webkit-font-smoothing:antialiased}
.spk[data-ds] :where(h1,h2,h3,h4,h5){font-family:var(--font-display),'Cairo',system-ui,sans-serif;line-height:var(--lh-tight);font-weight:800;text-wrap:balance}
.spk[data-ds] h1{font-size:var(--t-h1)}
.spk[data-ds] h2{font-size:var(--t-h2)}
.spk[data-ds] h3{font-size:var(--t-h3)}
.spk[data-ds] .sh h2{font-size:var(--t-h2)}
.spk[data-ds] .sh p{font-size:var(--t-xs);line-height:1.6;letter-spacing:0}
.spk[data-ds] .mut,.spk[data-ds] small{line-height:1.65}
.spk[data-ds] .pc-t,.spk[data-ds] .lk-nm,.spk[data-ds] .rw-nm{line-height:1.5}
/* العربي مش بيتحمل تباعد حروف ولا مائل صناعي: نلغي الاتنين في RTL بس (الإنجليزي ياخد هوية الثيم زي ما هي) */
.spk[dir="rtl"][data-ds] :where(h1,h2,h3,h4,.sh h2,.logo,.b,.chip,.nav a){letter-spacing:0;font-style:normal}
.spk[dir="rtl"][data-ds] .num,.spk[dir="rtl"][data-ds] .price b,.spk[dir="rtl"][data-ds] .pc-p b{font-variant-numeric:tabular-nums}
.spk[data-ds] .desc{font-size:var(--t-base);line-height:var(--lh-body)}

/* ---------- 3) المسافات: مقياس واحد لكل الصفحات ---------- */
.spk[data-ds] .wrap{padding-inline:var(--s4)}
@media(min-width:700px){.spk[data-ds] .wrap{padding-inline:var(--s5)}}
.spk[data-ds] .sec{padding-block:var(--s7)}
@media(min-width:900px){.spk[data-ds] .sec{padding-block:var(--s8)}}
.spk[data-ds] .sh{margin-bottom:var(--s4);gap:var(--s1) var(--s3)}
.spk[data-ds] .grid{gap:var(--s3)}
@media(min-width:700px){.spk[data-ds] .grid{gap:var(--s4)}}
.spk[data-ds] .trust{gap:var(--s2)}
.spk[data-ds] .cats{gap:var(--s3)}
.spk[data-ds] .pv{padding-block:var(--s6);gap:var(--s6)}
.spk[data-ds] .cl{padding-block:var(--s5);gap:var(--s6)}
.spk[data-ds] .info>*+*{margin-top:var(--s3)}

/* ---------- 4) الاستدارة والظل ---------- */
.spk[data-ds] :where(.card,.frm,.ti,.banner,.bl-cd,.pop,.nxt div,.mdl-b,.sum){border-radius:var(--rd)}
.spk[data-ds] :where(.ci,.sbx-dd){border-radius:var(--rd-lg)}
.spk[data-ds] :where(.in,textarea.in,select.in){border-radius:var(--rd-sm)}
.spk[data-ds] :where(.hero,.gal-main,.lk-main,.cat img,.cat .ph){border-radius:var(--rd-lg)}
.spk[data-ds] :where(.chip,.gal-th button,.td-t,.td-t img,.mc-it img,.ci img){border-radius:var(--rd-sm)}
.spk[data-ds] .b,.spk[data-ds] .b.sm{border-radius:var(--rd-pill)}
.spk[data-ds] :where(.card,.frm,.ti,.cat img,.banner,.bl-cd){box-shadow:var(--el-1)}
.spk[data-ds] :where(.mdl-b,.mc,.td,.pop){box-shadow:var(--el-3)}

/* ---------- 5) الأزرار ---------- */
.spk[data-ds] .b{min-height:var(--tap);font-size:var(--t-sm);font-weight:800;padding:0 var(--s5);transition:background var(--dur),color var(--dur),border-color var(--dur),transform .12s var(--ease),box-shadow var(--dur)}
.spk[data-ds] .b:active{transform:scale(.985)}
.spk[data-ds] .b.sm{min-height:38px;padding:0 var(--s4);font-size:var(--t-xs)}
.spk[data-ds] .b.p{box-shadow:0 10px 22px -16px color-mix(in srgb,var(--btn,var(--ink)) 90%,transparent)}
.spk[data-ds] .b.p:hover{background:color-mix(in srgb,var(--btn,var(--ink)) 88%,var(--bg))}
.spk[data-ds] .b.blk{width:100%}
.spk[data-ds] .more{font-size:var(--t-sm);font-weight:800;letter-spacing:0}
.spk[data-ds] :where(.b,.chip,.icb,.mode,.cartb,.pc-fav,.pc-hg,a,button):focus-visible{outline:2px solid var(--ink);outline-offset:2px;border-radius:var(--rd-sm)}

/* ---------- 6) الأيقونات ---------- */
.spk[data-ds] .ic{flex:none;display:inline-block;vertical-align:-.18em}
.spk[data-ds] .em{font-style:normal;line-height:1}
.spk[dir="rtl"][data-ds] .ic-rtl{transform:scaleX(-1)}
.spk[data-ds] .nav a{display:inline-flex;align-items:center;gap:6px}
.spk[data-ds] .b .ic{margin-inline-start:2px}
.spk[data-ds] .stars{display:inline-flex;align-items:center;gap:1px;color:#f59e0b;letter-spacing:0;line-height:1}
.spk[data-ds] .stars .st-on{fill:currentColor}
.spk[data-ds] .stars .st-off{opacity:.32}
/* شارات الثقة: أيقونة في قرص ملون بدل الإيموجي */
.spk[data-ds] .ti{gap:var(--s3);padding:var(--s3) var(--s4);align-items:center}
.spk[data-ds] .ti-ic{width:40px;height:40px;flex:none;display:grid;place-items:center;border-radius:calc(var(--rd) - 2px);background:color-mix(in srgb,var(--c) 13%,var(--card));color:var(--c)}
.spk[data-ds] .ti b{font-size:var(--t-sm);font-weight:800;line-height:1.45;display:block}
.spk[data-ds] .ti small{font-size:var(--t-xs);color:var(--mut);line-height:1.6}
.spk[data-ds] .cat .ph .ic{color:var(--mut);opacity:.8}
.spk[data-ds] .icb{width:40px;height:40px;flex:none;display:inline-flex;align-items:center;justify-content:center;border:1.5px solid var(--ln2,var(--ln));border-radius:50%;background:transparent;color:var(--ink);cursor:pointer;transition:border-color var(--dur),background var(--dur)}
.spk[data-ds] .icb:hover{border-color:var(--ink);background:color-mix(in srgb,var(--ink) 5%,transparent)}
.spk[data-ds] .mode{width:40px;height:40px;border-radius:50%}

/* ---------- 7) الهيدر ---------- */
.spk[data-ds] .hd{background:color-mix(in srgb,var(--bg) 84%,transparent);-webkit-backdrop-filter:blur(16px) saturate(1.4);backdrop-filter:blur(16px) saturate(1.4);border-bottom:1px solid var(--ln3)}
.spk[data-ds] .hd-in{height:64px;gap:var(--s3)}
.spk[data-ds] .logo{font-size:var(--t-lg);font-weight:900;gap:var(--s2);letter-spacing:0;max-width:min(52vw,320px)}
.spk[data-ds] .logo span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.spk[data-ds] .logo img{width:36px;height:36px;border-radius:calc(var(--rd-sm));object-fit:cover;border:1px solid var(--ln3)}
.spk[data-ds] .nav{gap:var(--s5);margin-inline-start:var(--s5)}
.spk[data-ds] .nav a{font-size:var(--t-sm);font-weight:700;border-bottom-width:1.5px;padding-block:var(--s1)}
.spk[data-ds] .cartb{min-height:40px;padding:0 var(--s4);gap:var(--s1);font-size:var(--t-sm);font-weight:800}
.spk[data-ds] .cartb:hover{background:color-mix(in srgb,var(--ink) 5%,transparent)}
.spk[data-ds] .cnt{min-width:18px;height:18px;font-size:11px;font-weight:800}
.spk[data-ds] .ann{font-size:var(--t-xs);letter-spacing:0;padding:var(--s1) var(--s4);font-weight:700}
.spk[data-ds] .sbx-in{min-height:38px;font-size:var(--t-sm)}
@media(max-width:699px){
  .spk[data-ds] .hd-in{height:auto;padding-block:var(--s2) var(--s1);gap:var(--s2)}
  .spk[data-ds] .nav{gap:var(--s4);padding-bottom:var(--s1)}
  .spk[data-ds] .logo img{width:32px;height:32px}
}

/* ---------- 8) كارت المنتج ---------- */
.spk[data-ds] .pc{height:100%;background:transparent;border:0;border-radius:0;box-shadow:none;overflow:visible;display:flex;flex-direction:column}
.spk[data-ds] .pc-img{aspect-ratio:1/1;border-radius:var(--rd);background:var(--plate);border:1px solid var(--ln3);overflow:hidden;position:relative;display:block}
.spk[data-ds] .pc-img img{width:100%;height:100%;object-fit:contain;padding:6%;display:block;transition:transform .55s var(--ease)}
@media(hover:hover){.spk[data-ds] .pc:hover .pc-img img{transform:scale(1.045)}}
.spk[data-ds] .pc-b{padding:var(--s3) 0 0;gap:var(--s1);flex:1;display:flex;flex-direction:column}
.spk[data-ds] .pc-t{font-size:var(--t-sm);font-weight:700;color:var(--ink);min-height:calc(2 * 1.5em);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.5}
.spk[data-ds] .pc-r{font-size:var(--t-xs);gap:var(--s1);margin:0;line-height:1.5}
/* صف السعر: شبكة 3 خلايا ثابتة (السعر | السعر القديم | نسبة التوفير) عشان مايتكسرش سطر أبداً */
.spk[data-ds] .pc-p{display:grid;grid-template-columns:auto auto minmax(0,1fr);align-items:baseline;column-gap:var(--s1);row-gap:0;margin:0;min-height:24px}
.spk[data-ds] .pc-p b{font-size:var(--t-lg);font-weight:800;color:var(--ink);letter-spacing:0;line-height:1.3;white-space:nowrap}
.spk[data-ds] .pc-p .old{white-space:nowrap;flex:none}
.spk[data-ds] .pc-p .old{font-size:var(--t-xs);line-height:1.4;opacity:.9}
.spk[data-ds] .pc-save{grid-column:3;justify-self:end;align-self:center;margin:0;font-size:11px;font-weight:800;line-height:1.8;padding:0 var(--s2);border-radius:var(--rd-pill);background:var(--ok-bg);color:var(--ok);white-space:nowrap}
.spk[data-ds] .pc .b,.spk[data-ds] .pc .b.p,.spk[data-ds] .pc .b.blk{width:100%;min-height:38px;margin-top:auto;padding:0 var(--s3);border:0;border-radius:var(--rd-sm);background:color-mix(in srgb,var(--ink) 7%,var(--card));color:var(--ink);font-size:var(--t-xs);font-weight:800;letter-spacing:0;align-self:stretch;gap:var(--s1);box-shadow:none}
.spk[data-ds] .pc .b:hover{background:var(--btn,var(--ink));color:var(--onbtn,var(--bg))}
.spk[data-ds] .pc .b.p::after{display:none}
.spk[data-ds] .pc-fav,.spk[data-ds] .pc-hg{width:34px;height:34px;display:grid;place-items:center;border:1px solid var(--ln3);background:color-mix(in srgb,var(--card) 92%,transparent);color:var(--ink);box-shadow:none;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.spk[data-ds] .pc-fav.on{color:#e11d48}
.spk[data-ds] .pc-hg{top:50px}
.spk[data-ds] .bdg{font-size:10.5px;font-weight:800;padding:2px var(--s2);letter-spacing:0}

/* ---------- 9) صفحة المنتج ---------- */
.spk[data-ds] .gal-main{border-radius:var(--rd-lg);border:1px solid var(--ln3);background:var(--plate)}
.spk[data-ds] .gal-main img{object-fit:contain;padding:4%}
.spk[data-ds] .gal-th{gap:var(--s2);margin-top:var(--s2)}
.spk[data-ds] .gal-th button{flex:0 0 60px;height:60px;background:var(--plate);border:1.5px solid transparent}
.spk[data-ds] .info h1{font-size:var(--t-h1);line-height:1.12;letter-spacing:0}
.spk[data-ds] .price{margin:var(--s3) 0;gap:var(--s2)}
.spk[data-ds] .price b{font-size:var(--t-price);font-weight:800;letter-spacing:0;color:var(--ink)}
.spk[data-ds] .price .old{font-size:var(--t-sm)}
.spk[data-ds] .save{background:var(--ok-bg);color:var(--ok);font-size:11.5px;font-weight:800;padding:2px var(--s2)}
.spk[data-ds] .scar{background:transparent;color:var(--danger);border:1.5px solid color-mix(in srgb,var(--danger) 45%,transparent);font-size:var(--t-xs);padding:2px var(--s3)}
.spk[data-ds] .opt{margin:var(--s4) 0}
.spk[data-ds] .chip{min-height:var(--tap);font-size:var(--t-sm);font-weight:800}
.spk[data-ds] .qty{min-height:var(--tap)}
.spk[data-ds] .assure{gap:var(--s2) var(--s5);margin-top:var(--s4)}
.spk[data-ds] .assure div{gap:var(--s2);font-size:var(--t-xs);color:var(--mut)}
.spk[data-ds] .assure .ic{color:var(--c)}
.spk[data-ds] .stk{padding:var(--s2) var(--s4);gap:var(--s3)}
.spk[data-ds] .stk b{font-size:var(--t-lg)}

/* ---------- 10) النماذج والدفع ---------- */
.spk[data-ds] .frm{padding:var(--s5);gap:var(--s3)}
.spk[data-ds] .frm h3{font-size:var(--t-h4)}
.spk[data-ds] .fld label{font-size:var(--t-xs);font-weight:800;margin-bottom:var(--s1);letter-spacing:0}
.spk[data-ds] .in{min-height:var(--tap);font-size:var(--t-base);padding:var(--s3) var(--s4);border-radius:var(--rd-sm)}
.spk[data-ds] .sum{border-radius:var(--rd);padding:var(--s3) var(--s4);gap:var(--s1);font-size:var(--t-sm)}
.spk[data-ds] .sum .tot{font-size:var(--t-lg)}
.spk[data-ds] .err{background:var(--danger-bg);color:var(--danger);border:1px solid color-mix(in srgb,var(--danger) 28%,transparent);font-size:var(--t-xs);border-radius:var(--rd-sm);padding:var(--s2) var(--s3)}
.spk[data-ds] .okm{color:var(--ok);font-size:var(--t-xs)}
.spk[data-ds] .bump{background:var(--warn-bg);color:var(--ink);border:1.5px dashed color-mix(in srgb,var(--warn) 55%,transparent);border-radius:var(--rd);padding:var(--s3);gap:var(--s3)}
.spk[data-ds] .offer{border-radius:var(--rd-sm);padding:var(--s3) var(--s4)}

/* ---------- 11) الفوتر ---------- */
.spk[data-ds] .ft{margin-top:var(--s9);padding-block:var(--s8) var(--s7);font-size:var(--t-sm);background:var(--card);border-top:1px solid var(--ln3)}
.spk[data-ds] .ft-in{display:grid;gap:var(--s7) var(--s6);grid-template-columns:1fr}
@media(min-width:700px){.spk[data-ds] .ft-in{grid-template-columns:1.6fr 1fr 1fr}}
@media(min-width:1000px){.spk[data-ds] .ft-in{grid-template-columns:1.7fr 1fr 1fr 1fr}}
.spk[data-ds] .ft h4{font-size:var(--t-xs);letter-spacing:.06em;font-weight:900;margin:0 0 var(--s3);color:var(--ink)}
.spk[data-ds] .ft-brand .logo{margin-bottom:var(--s3);font-size:var(--t-lg)}
.spk[data-ds] .ft-brand p{color:var(--mut);font-size:var(--t-xs);line-height:1.7;margin:0 0 var(--s1);max-width:42ch}
.spk[data-ds] .ft-c{display:flex;align-items:flex-start;gap:var(--s2);color:var(--mut);font-size:var(--t-xs);line-height:1.7}
.spk[data-ds] .ft-c .ic{color:var(--c);margin-top:2px}
.spk[data-ds] .ft a{color:var(--mut);padding:var(--s1) 0;font-size:var(--t-xs);transition:color var(--dur)}
.spk[data-ds] .ft a:hover{color:var(--ink)}
.spk[data-ds] .soc{gap:var(--s2)}
.spk[data-ds] .soc a{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;padding:0;border:1.5px solid var(--ln2,var(--ln));border-radius:50%}
.spk[data-ds] .soc a:hover{border-color:var(--ink);background:color-mix(in srgb,var(--ink) 5%,transparent)}
.spk[data-ds] .ft-bot{margin-top:var(--s6);padding-top:var(--s4);border-top:1px solid var(--ln3);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:var(--s2)}
.spk[data-ds] .ft-bot p{margin:0;color:var(--mut);font-size:11.5px;line-height:1.7}
.spk[data-ds] .ft-bot a{font-size:11.5px;display:inline}
.spk[data-ds] .ft-links{display:flex;flex-wrap:wrap;gap:var(--s4)}
.spk[data-ds] .pwl{margin-top:var(--s4)}
.spk[data-ds] .pwl img{height:78px}
.spk[data-ds] .pw{margin-top:var(--s2);font-size:11.5px}
.spk[data-ds] .ft .b.wa{min-height:38px;padding:0 var(--s4);font-size:var(--t-xs);display:inline-flex;gap:var(--s1)}

/* ---------- 12) الوضع الليلي: كل الحالات اللي كانت بتفضل فاتحة ---------- */
.spk[data-mode="night"]{--plate:#fff;--ok:#6ee7a8;--ok-bg:color-mix(in srgb,#16a34a 26%,transparent);--danger:#fca5a5;--danger-bg:color-mix(in srgb,#dc2626 24%,transparent);--warn:#fcd34d;--warn-bg:color-mix(in srgb,#f59e0b 20%,transparent);color-scheme:dark}
.spk[data-mode="night"][data-ds] :where(.card,.frm,.ti,.cat img,.banner,.bl-cd,.sum,.mdl-b){box-shadow:0 1px 0 color-mix(in srgb,#fff 5%,transparent)}
.spk[data-mode="night"][data-ds] .hd{background:color-mix(in srgb,var(--bg) 80%,transparent);border-bottom-color:color-mix(in srgb,#fff 10%,transparent)}
.spk[data-mode="night"][data-ds] .pc-img,.spk[data-mode="night"][data-ds] .gal-main,.spk[data-mode="night"][data-ds] .gal-th button{background:#fff;border-color:transparent}
.spk[data-mode="night"][data-ds] .pc-img img,.spk[data-mode="night"][data-ds] .gal-main img,.spk[data-mode="night"][data-ds] .gal-th img{filter:none}
.spk[data-mode="night"][data-ds] .ft{background:color-mix(in srgb,var(--card) 70%,var(--bg));border-top-color:color-mix(in srgb,#fff 10%,transparent)}
.spk[data-mode="night"][data-ds] .bump{color:var(--ink)}
.spk[data-mode="night"][data-ds] .err,.spk[data-mode="night"][data-ds] .scar{color:var(--danger)}
.spk[data-mode="night"][data-ds] .okm{color:var(--ok)}
.spk[data-mode="night"][data-ds] .save{color:var(--ok);background:var(--ok-bg)}
.spk[data-mode="night"][data-ds] .pc-save{color:var(--ok);background:var(--ok-bg)}
.spk[data-mode="night"][data-ds] .pc .b{background:color-mix(in srgb,#fff 9%,var(--card));color:var(--ink)}
.spk[data-mode="night"][data-ds] .b.p{box-shadow:none}
.spk[data-mode="night"][data-ds] .in{background:color-mix(in srgb,#fff 5%,var(--card));color:var(--ink)}
.spk[data-mode="night"][data-ds] .sum{background:transparent}
.spk[data-mode="night"][data-ds] .qty,.spk[data-mode="night"][data-ds] .chip,.spk[data-mode="night"][data-ds] .offer{background:transparent}


/* ---------- 14) طرق عرض المنتجات البديلة (مدار / قوس / ممشى / استوديو / رف / خلط / شبكة المتجر) ----------
   كل طريقة عرض ليها شخصيتها في الحركة، بس الأشرطة والتسميات والأزرار والبلاطات بتتكلم نفس لغة النظام:
   نفس مقياس الخط، نفس المسافات، نفس الاستدارة، ونفس الأزرار الكبسولة. */
.spk[data-ds] :where(.ob-bar,.sg-bar,.sh2-bar){padding-block:var(--s2);gap:var(--s2)}
.spk[data-ds] :where(.ob-cnt,.ob-lbl,.ob-ends,.rl-tag,.st-act,.ob-gh){font-size:var(--t-xs);letter-spacing:0;color:var(--mut);font-weight:700;line-height:1.6}
.spk[data-ds] .ob-lbl{margin-bottom:var(--s2)}
.spk[data-ds] :where(.ob-lnk,.rl-more,.sg-more){font-size:var(--t-sm);font-weight:800;letter-spacing:0;color:var(--ink)}
.spk[data-ds] :where(.ob-add,.sh2-btn,.lk-all,.rw-all){min-height:var(--tap);border-radius:var(--rd-pill);font-size:var(--t-sm);font-weight:800;letter-spacing:0}
.spk[data-ds] :where(.ob-x,.ob-cartp,.rl-more,.st-x){display:inline-flex;align-items:center;justify-content:center;gap:var(--s1);min-height:36px;border-radius:var(--rd-pill);font-size:var(--t-xs);font-weight:800;padding:0 var(--s4);letter-spacing:0}
.spk[data-ds] .ob-x,.spk[data-ds] .ob-cartp{background:color-mix(in srgb,var(--card) 88%,transparent);border:1px solid var(--ln3);color:var(--ink);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
.spk[data-ds] :where(.ob-ph,.sh2-pic,.sg-i,.lk-main,.rl-pic){background:var(--plate);border-radius:var(--rd)}
.spk[data-ds] .ob-ph{border-radius:var(--rd-lg)}
.spk[data-ds] .sh2-pic{padding:5%;animation:none}
.spk[data-ds] .sg-i{border:1px solid var(--ln3)}
.spk[data-ds] :where(.sg-fav,.sg-plus){width:34px;height:34px;background:color-mix(in srgb,var(--card) 92%,transparent);border:1px solid var(--ln3);box-shadow:none;color:var(--ink);font-size:16px}
.spk[data-ds] .sg-bd :where(.sale,.so){font-size:10.5px;font-weight:800;padding:2px var(--s2);border-radius:var(--rd-pill)}
.spk[data-ds] .sg-b{padding:var(--s2) var(--s2) var(--s4);gap:var(--s1)}
.spk[data-ds] .sg-b :where(b,.sg-nm,.sg-t){font-size:var(--t-xs);font-weight:700;line-height:1.5}
.spk[data-ds] .sh2-nm{font-size:var(--t-sm);font-weight:700;line-height:1.5;min-height:calc(2 * 1.5em)}
.spk[data-ds] .sh2-grid{gap:clamp(10px,2.2vw,18px)}
.spk[data-ds] .ob-stage{border-radius:var(--rd-lg)}
.spk[data-ds] .ob-txt h2{font-size:var(--t-h1);letter-spacing:0}
.spk[data-ds] .ob-price{font-size:var(--t-lg);letter-spacing:0}
.spk[data-ds] :where(.rl-info,.ob-pick){padding-inline:var(--s4)}
.spk[data-ds] .rl-info h3{font-size:var(--t-h3);letter-spacing:0}

/* قوس: العلامة المائية الضخمة كانت بتغطي الكروت وبتتقص على الموبايل */
.spk[data-ds] .arc-ghost{font-size:min(22vw,150px);opacity:.7}
/* قوس: شريط الشراء كان زجاج داكن ثابت (rgba + نص أبيض) فبيبان لوح رمادي على أي ثيم فاتح.
   بقى سطح كارت من ألوان الثيم نفسه، فبيشتغل فاتح وداكن. */
.spk[data-ds] .arc-buy{background:color-mix(in srgb,var(--card) 95%,transparent);color:var(--ink);border:1px solid var(--ln3);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);box-shadow:var(--el-3)}
.spk[data-ds] .arc-buy h3{color:var(--ink)}
.spk[data-ds] .arc-buy :where(.ob-cnt,.ob-lbl){color:var(--mut)}
.spk[data-ds] .arc-buy :where(.b,.ob-add){border-radius:var(--rd-pill);min-height:var(--tap)}

/* قوس: اسم المنتج على الكارت كان سطر واحد مقصوص من حافة المسرح، فبقى سطرين جوّه الكارت */
.spk[data-ds] .arc-n{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.35;text-align:center;inset-inline:8%;bottom:5%;font-size:calc(var(--arc-cw,150px) * .082);font-weight:700}
.spk[data-ds] .arc-card{overflow:hidden}

/* الفوتر: الأيقونات والنصوص الفرعية كانت بتاخد --c و--mut، فبتختفي على الفوتر الغامق في ثيمات سبايك.
   دلوقتي بتورث لون الفوتر نفسه. */
.spk[data-ds] .ft .ic{color:currentColor}
.spk[data-ds] .ft-c{color:inherit;opacity:.92}
.spk[data-pal="1"][data-ds] .ft-brand p,.spk[data-pal="1"][data-ds] .ft-c{color:rgba(255,255,255,.8)}
.spk[data-pal="1"][data-ds] .ft-bot{border-top-color:rgba(255,255,255,.18)}
.spk[data-mode="night"][data-ds] .ft-brand p,.spk[data-mode="night"][data-ds] .ft-c{color:var(--mut)}

/* شبكة المتجر: الاسم كان سطر واحد مقصوص بنقط، بقى سطرين زي كارت المنتج */
.spk[data-ds] .sg-n{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.45;min-height:calc(2 * 1.45em)}
.spk[data-ds] .sg-p{display:flex;align-items:baseline;gap:var(--s1);flex-wrap:wrap;row-gap:0}

/* ---------- 13) التفاصيل الصغيرة ---------- */
.spk[data-ds] .empty{padding:var(--s9) var(--s4);gap:var(--s3);display:flex;flex-direction:column;align-items:center}
.spk[data-ds] .empty .ic{color:var(--mut);opacity:.7}
.spk[data-ds] .bl-faq details{padding:var(--s3) var(--s4);border-radius:var(--rd-sm)}
.spk[data-ds] .bl-faq summary{font-size:var(--t-sm);font-weight:800}
.spk[data-ds] .rev{padding:var(--s3) 0}
.spk[data-ds] .tl div{padding:var(--s2) 0;font-size:var(--t-sm)}
.spk[data-ds] .nxt{gap:var(--s2)}
.spk[data-ds] .nxt div{padding:var(--s3) var(--s4);font-size:var(--t-xs);border-radius:var(--rd)}
.spk[data-ds] .mc-hd{padding:var(--s4);font-size:var(--t-lg)}
.spk[data-ds] .mc-list{padding-inline:var(--s4)}
.spk[data-ds] .mc-ft{padding:var(--s4) var(--s4) calc(var(--s4) + env(safe-area-inset-bottom))}
.spk[data-ds] .pop{font-size:var(--t-xs);padding:var(--s3) var(--s9) var(--s3) var(--s4)}
.spk[data-ds] .welc{font-size:var(--t-xs);border-radius:var(--rd)}
.spk[data-ds] .mdl-b{padding:var(--s6);gap:var(--s3)}
.spk[data-ds] .code{font-size:var(--t-h3);border-radius:var(--rd-sm)}
.spk[data-ds] ::selection{background:color-mix(in srgb,var(--c) 26%,transparent)}
@media(prefers-reduced-motion:reduce){.spk[data-ds] *{animation-duration:.001ms!important;transition-duration:.001ms!important}}
`;
