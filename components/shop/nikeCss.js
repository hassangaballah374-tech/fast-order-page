/* ===== طبقة «المرجع» (Nike-style) =====
   بتتحقن بعد DS_CSS، فبتكسب بالتساوي وبالترتيب. الألوان والخط لسه من متغيرات الثيم،
   والشكل من هنا: أسطح محايدة، خطوط شعرية بدل الحدود، أسعار بخط المتن مش بلون الماركة،
   بلاطات مقاسات مربعة، أزرار كبسولة، مسافات أوسع، وشيل كل الزيادة (شارات ملوّنة، ظلال، كروت).
   القواعد كلها .spk[data-ob][data-ds] عشان تكسب على SYS_CSS و DS_CSS وعلى استثناءات الثيمات (pal). */
export const NK_CSS = `
.spk[data-ob][data-ds]{
  --nk-rd:2px;             /* بلاطة الصورة وبلاطة المقاس */
  --nk-in:8px;             /* الحقول */
  --nk-line:1px solid var(--ln3);
  --nk-line2:1px solid color-mix(in srgb,var(--ink) 18%,transparent);
  --nk-ink2:color-mix(in srgb,var(--ink) 64%,transparent);
  --nk-gap:clamp(24px,4vw,64px);
}

/* ---------- 1) الأسطح: مفيش كروت ملوّنة ولا ظلال ---------- */
.spk[data-ob][data-ds] :where(.pc,.ci,.sum,.frm,.card,.ti,.banner,.cat,.bl-cd,.nxt div,.lk-card,.rw-card){
  background:transparent;border:0;box-shadow:none;border-radius:0;
}
.spk[data-ob][data-ds] :where(.mdl-b,.pop,.sbx-dd){box-shadow:0 18px 40px -24px color-mix(in srgb,var(--ink) 55%,transparent)}

/* ---------- 2) الشريط العلوي ---------- */
.spk[data-ob][data-ds] .ann{background:var(--bg);color:var(--ink);border-bottom:1px solid var(--ln3);font-size:12px;font-weight:500;letter-spacing:0;padding:8px 14px}
.spk[data-ob][data-ds] .hd{background:color-mix(in srgb,var(--bg) 90%,transparent);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-bottom:1px solid var(--ln3);box-shadow:none}
.spk[data-ob][data-ds] .hd-in{height:64px;gap:14px;padding-top:0;padding-bottom:0}
.spk[data-ob][data-ds] .hd .logo span{font-size:15px;font-weight:600;letter-spacing:0}
.spk[data-ob][data-ds] .hd .logo img{max-height:32px;border-radius:0}
.spk[data-ob][data-ds] .nav{gap:22px;margin:0}
.spk[data-ob][data-ds] .nav a{font-size:13.5px;font-weight:500;color:var(--ink);padding:3px 0;border-bottom:1.5px solid transparent}
.spk[data-ob][data-ds] .nav a:hover{color:var(--ink);border-bottom-color:var(--ink)}
.spk[data-ob][data-ds] .sbx-in{background:color-mix(in srgb,var(--ink) 6%,var(--bg));border:1px solid transparent;border-radius:999px;height:40px;font-size:13.5px;padding:0 16px}
.spk[data-ob][data-ds] .sbx-in:focus{background:var(--bg);border-color:var(--ink)}
.spk[data-ob][data-ds] .cartb{border:0;background:transparent;padding:8px 4px;font-size:13px;font-weight:500;gap:6px}
.spk[data-ob][data-ds] .cartb:hover{border:0;opacity:.7}
.spk[data-ob][data-ds] .cnt{background:var(--ink);color:var(--bg);font-size:10.5px;min-width:18px;height:18px}
.spk[data-ob][data-ds] .icb{border:0;background:transparent}

/* ---------- 3) الأزرار: كبسولة، أساسي داكن، ثانوي محدد ---------- */
.spk[data-ob][data-ds] .b{min-height:52px;padding:0 28px;border-radius:999px;border:1px solid var(--ln2);background:transparent;color:var(--ink);font-size:14.5px;font-weight:600;letter-spacing:0;box-shadow:none;transition:background .16s,color .16s,border-color .16s,opacity .16s}
.spk[data-ob][data-ds] .b:hover{border-color:var(--ink);background:transparent;color:var(--ink)}
.spk[data-ob][data-ds] .b.p,.spk[data-ob][data-ds] .b.p:hover{background:var(--btn,var(--ink));border-color:var(--btn,var(--ink));color:var(--onbtn,var(--bg))}
.spk[data-ob][data-ds] .b.p:hover{opacity:.88}
.spk[data-ob][data-ds] .b.blk{width:100%}
.spk[data-ob][data-ds] .b.sm{min-height:44px;padding:0 20px;font-size:13.5px}
.spk[data-ob][data-ds] .b.wa{background:transparent;border-color:var(--ln2);color:var(--ink)}
.spk[data-ob][data-ds] .b:disabled,.spk[data-ob][data-ds] .b[disabled]{opacity:.4}

/* ---------- 4) الهيرو: صورة كاملة والنص عليها ---------- */
.spk[data-ob][data-ds] .hero{border-radius:0;overflow:hidden;display:flex;align-items:flex-end;min-height:clamp(360px,46vw,560px);margin-top:0;background:var(--ink)}
.spk[data-ob][data-ds] .hero.img{background-size:cover;background-position:center}
.spk[data-ob][data-ds] .hero.img::before{background:linear-gradient(180deg,rgba(0,0,0,0) 40%,rgba(0,0,0,.58))}
.spk[data-ob][data-ds] .hero-in{position:relative;padding:clamp(22px,3.6vw,52px);max-width:660px;color:#fff;background:none;box-shadow:none;border-radius:0}
.spk[data-ob][data-ds] .hero h1{font-size:clamp(28px,4.4vw,54px);font-weight:600;line-height:1.08;color:#fff}
.spk[data-ob][data-ds] .hero p{font-size:clamp(14px,1.4vw,17px);opacity:.95;margin:12px 0 22px;color:#fff}
.spk[data-ob][data-ds] .hero .b,.spk[data-ob][data-ds] .hero .b:hover{background:#fff;color:#111;border-color:#fff;min-height:48px;padding:0 26px;font-size:14px}
.spk[data-ob][data-pal="1"][data-ds] .hero{border-radius:0;min-height:clamp(360px,46vw,560px)}
.spk[data-ob][data-pal="1"][data-ds] .hero.img{display:flex;align-items:flex-end}
.spk[data-ob][data-pal="1"][data-ds] .hero.img .hero-in{background:none;box-shadow:none;border-radius:0;margin:0;color:#fff;max-width:660px}
.spk[data-ob][data-pal="1"][data-ds] .hero h1{color:#fff}
.spk[data-ob][data-pal="1"][data-ds] .hero p{color:#fff}
.spk[data-ob][data-pal="1"][data-ds] .hero.img::before{display:block;background:linear-gradient(180deg,rgba(0,0,0,0) 40%,rgba(0,0,0,.58))}

/* ---------- 5) العناوين: وزن هادي ومسافات واسعة ---------- */
.spk[data-ob][data-ds] :where(h1,h2,h3,h4){font-weight:600;letter-spacing:0}
.spk[data-ob][data-ds] .sh{margin-bottom:18px;display:block}
.spk[data-ob][data-ds] .sh h2{font-size:clamp(20px,2.5vw,28px);font-weight:600}
.spk[data-ob][data-ds] .sh p{font-size:12.5px;font-weight:500;color:var(--mut);letter-spacing:0}
.spk[data-ob][data-ds] .sec{padding-block:clamp(28px,4vw,48px)}

/* ---------- 6) كارت المنتج: صورة، اسم، سطر ثانوي، سعر ---------- */
.spk[data-ob][data-ds] .pc{background:transparent;border:0;border-radius:0;box-shadow:none!important;transform:none!important}
.spk[data-ob][data-ds] .pc:hover{transform:none;box-shadow:none}
.spk[data-ob][data-ds] .pc-img{border:0;border-radius:var(--nk-rd);background:var(--plate);aspect-ratio:1/1;overflow:hidden}
.spk[data-ob][data-ds] .pc-img img{object-fit:cover;padding:0;transform:none!important}
.spk[data-ob][data-ds] .pc:hover .pc-img img{transform:none}
.spk[data-ob][data-ds] .pc-b{padding:12px 0 0;gap:2px}
.spk[data-ob][data-ds] .pc-t{font-size:14px;font-weight:600;color:var(--ink);min-height:calc(2 * 1.5em);line-height:1.5}
.spk[data-ob][data-ds] .pc-r{font-size:11.5px;color:var(--mut);margin:2px 0}
.spk[data-ob][data-ds] .pc-p{margin-top:2px}
.spk[data-ob][data-ds] .pc-p b{font-size:14.5px;font-weight:600;color:var(--ink)}
.spk[data-ob][data-ds] .pc-p .old{font-size:12.5px;color:var(--mut)}
.spk[data-ob][data-ds] .pc-save{background:none;color:var(--danger);font-size:11.5px;font-weight:600;padding:0;border-radius:0}
.spk[data-ob][data-ds] .pc-sws{padding:10px 0 0;gap:6px}
.spk[data-ob][data-ds] .pc-sw{width:22px;height:22px;border:1px solid var(--ln2);border-radius:0}
.spk[data-ob][data-ds] .pc-sw.on{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}
.spk[data-ob][data-ds] .pc-fav,.spk[data-ob][data-ds] .pc-hg{width:32px;height:32px;border:0;background:transparent;box-shadow:none;color:var(--ink)}
.spk[data-ob][data-ds] .pc-fav{top:6px;inset-inline-end:6px}
.spk[data-ob][data-ds] .pc-hg{top:42px;inset-inline-end:6px}
.spk[data-ob][data-ds] .pc-fav.on{color:var(--ink)}
.spk[data-ob][data-ds] .pc .b,.spk[data-ob][data-ds] .pc .b.p,.spk[data-ob][data-ds] .pc .b.blk{
  width:auto;align-self:flex-start;min-height:0;margin-top:auto;padding:8px 0 2px;border:0;border-bottom:1px solid var(--ink);border-radius:0;
  background:none;color:var(--ink);font-size:12.5px;font-weight:600;justify-content:flex-start;
}
.spk[data-ob][data-ds] .pc .b:hover{background:none;color:var(--ink);opacity:.65}
.spk[data-ob][data-ds] .pc .b.p::after{display:none}

/* ---------- 7) شبكة المتجر ---------- */
.spk[data-ob][data-ds] .sg-g{gap:clamp(6px,1.4vw,22px) clamp(6px,1.2vw,18px);padding-inline:var(--s4)}
.spk[data-ob][data-ds] .sg-i{aspect-ratio:1/1;border:0;border-radius:var(--nk-rd);background:var(--plate)}
.spk[data-ob][data-ds] .sg-b{padding:12px 0 20px;gap:2px}
.spk[data-ob][data-ds] .sg-b .sg-n{font-size:13.5px;font-weight:600;color:var(--ink);min-height:0;line-height:1.5}
.spk[data-ob][data-ds] .sg-c{font-size:12px;color:var(--mut)}
.spk[data-ob][data-ds] .sg-p{font-size:13.5px;font-weight:600;color:var(--ink)}
.spk[data-ob][data-ds] .sg-p s{font-size:12.5px;color:var(--mut)}
.spk[data-ob][data-ds] .sg-bd{top:12px;inset-inline-start:12px}
.spk[data-ob][data-ds] .sg-bd span{background:none;color:var(--ink);font-size:11.5px;font-weight:600;padding:0;border-radius:0;letter-spacing:0}
.spk[data-ob][data-ds] .sg-bd .sale{background:none;color:var(--danger)}
.spk[data-ob][data-ds] .sg-bd .so{background:none;color:var(--mut)}
.spk[data-ob][data-ds] .sg-fav,.spk[data-ob][data-ds] .sg-plus{width:34px;height:34px;border:0;background:transparent;box-shadow:none;color:var(--ink)}
.spk[data-ob][data-ds] .sg-plus{border:1px solid var(--ln2);border-radius:999px;background:color-mix(in srgb,var(--bg) 88%,transparent)}
.spk[data-ob][data-ds] .sg-sz button{border:1px solid var(--ln2);border-radius:var(--nk-rd);background:transparent;font-weight:500;min-height:40px}
.spk[data-ob][data-ds] .sg-q{background:var(--bg);border-top:1px solid var(--ln3)}
.spk[data-ob][data-ds] .sg-bar{padding-block:14px;border-bottom:1px solid var(--ln3);margin-bottom:clamp(12px,2vw,24px)}
.spk[data-ob][data-ds] .sg-d{border:0;background:transparent;color:var(--mut)}
.spk[data-ob][data-ds] .sg-d.on{background:transparent;color:var(--ink);border-bottom:1.5px solid var(--ink)}

/* ---------- 8) صفحة المنتج ---------- */
.spk[data-ob][data-ds] .pv{gap:clamp(20px,3.4vw,56px);padding-block:clamp(16px,2.4vw,36px)}
.spk[data-ob][data-ds] .gal-main{border-radius:0;background:var(--plate)}
.spk[data-ob][data-ds] .gal-th button{border-radius:0;border:1px solid transparent}
.spk[data-ob][data-ds] .gal-th button.act{border-color:var(--ink)}
.spk[data-ob][data-ds] .info h1{font-size:clamp(19px,2.2vw,25px);font-weight:600;line-height:1.35;letter-spacing:0}
.spk[data-ob][data-ds] .info h1 .pc-fav.big{width:30px;height:30px;background:transparent}
.spk[data-ob][data-ds] .price{margin:12px 0 4px;gap:10px}
.spk[data-ob][data-ds] .price b{font-size:clamp(18px,2vw,21px);font-weight:600;color:var(--ink);letter-spacing:0}
.spk[data-ob][data-ds] .price .old{font-size:13.5px;color:var(--mut)}
.spk[data-ob][data-ds] .save{background:none;color:var(--danger);font-size:12px;font-weight:600;padding:0;border-radius:0}
.spk[data-ob][data-ds] .scar{background:none;border:0;padding:8px 0 0;font-size:12.5px;color:var(--danger);font-weight:600}
.spk[data-ob][data-ds] .opt{margin:22px 0 0}
.spk[data-ob][data-ds] .opt>b{font-size:12.5px;font-weight:600;color:var(--ink);letter-spacing:0;margin-bottom:10px}
.spk[data-ob][data-ds] .chips{grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:8px}
.spk[data-ob][data-ds] .chip{border:1px solid var(--ln2);border-radius:var(--nk-rd);background:transparent;color:var(--ink);min-height:48px;font-size:13.5px;font-weight:500;padding:10px 8px}
.spk[data-ob][data-ds] .chip:hover{border-color:var(--ink);background:transparent}
.spk[data-ob][data-ds] .chip.act,.spk[data-ob][data-ds] .chip.act:hover{background:transparent;color:var(--ink);border:1.5px solid var(--ink);font-weight:600}
.spk[data-ob][data-ds] .chip.sw img{border-radius:0;width:30px;height:30px}
.spk[data-ob][data-ds] .opt-fig{border-radius:0;border:1px solid var(--ln3);background:transparent}
.spk[data-ob][data-ds] .opt.has-fig{grid-template-columns:minmax(0,1fr) 92px;column-gap:12px}
.spk[data-ob][data-ds] .opt.has-fig>.chips{grid-column:1}
.spk[data-ob][data-ds] .opt.has-fig>.opt-fig{grid-column:2;grid-row:2/span 2}
.spk[data-ob][data-ds] .opt.has-fig>.sf-link{grid-column:1;grid-row:3}
.spk[data-ob][data-ds] .offers{gap:8px}
.spk[data-ob][data-ds] .offer{border:1px solid var(--ln2);border-radius:var(--nk-rd);background:transparent;padding:12px 14px}
.spk[data-ob][data-ds] .offer.act{border:1.5px solid var(--ink);background:transparent}
.spk[data-ob][data-ds] .qty{border:1px solid var(--ln2);border-radius:999px;background:transparent;min-height:48px}
.spk[data-ob][data-ds] .qty button{width:42px;height:48px;font-size:17px;font-weight:400}
.spk[data-ob][data-ds] .qty span{font-weight:600;font-size:14px}
.spk[data-ob][data-ds] .bump{border:1px solid var(--ln3);border-radius:0;background:transparent;padding:14px}
.spk[data-ob][data-ds] .assure{display:grid;grid-template-columns:1fr;gap:0;margin-top:20px;border-top:1px solid var(--ln3)}
.spk[data-ob][data-ds] .assure>div{display:flex;align-items:center;gap:10px;padding:13px 0;border-bottom:1px solid var(--ln3);font-size:13px;font-weight:500;color:var(--ink);background:none;border-radius:0}
.spk[data-ob][data-ds] .assure>div .ic{color:var(--ink)}
.spk[data-ob][data-ds] .acc{margin-top:6px;border-top:0}
.spk[data-ob][data-ds] .acc details{border-bottom:1px solid var(--ln3)}
.spk[data-ob][data-ds] .acc summary{padding:16px 0;font-size:14px;font-weight:600}
.spk[data-ob][data-ds] .acc summary::after{content:'+';font-size:18px;font-weight:300;color:var(--ink)}
.spk[data-ob][data-ds] .acc details[open] summary::after{content:'–'}
.spk[data-ob][data-ds] .acc ul{font-size:13.5px;color:var(--mut)}
.spk[data-ob][data-ds] .desc{font-size:14px;line-height:1.8;color:var(--mut)}
.spk[data-ob][data-ds] .rev{border-bottom:1px solid var(--ln3);padding:16px 0}
.spk[data-ob][data-ds] .stk{border-top:1px solid var(--ln3);padding:10px 16px;background:color-mix(in srgb,var(--bg) 92%,transparent)}
.spk[data-ob][data-ds] .stk b{font-size:16px;font-weight:600;color:var(--ink)}
.spk[data-ob][data-ds] .stk .b{min-height:48px;padding:0 24px}

/* ---------- 9) السلة ---------- */
.spk[data-ob][data-ds] .cl{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:var(--nk-gap)}
.spk[data-ob][data-ds] .ci{display:grid;grid-template-columns:96px minmax(0,1fr) auto;gap:16px;align-items:start;padding:20px 0;margin:0;border-bottom:1px solid var(--ln3);background:transparent;border-radius:0}
.spk[data-ob][data-ds] .ci img{width:96px;height:120px;border-radius:var(--nk-rd);object-fit:cover;background:var(--plate)}
.spk[data-ob][data-ds] .ci .ci-b b{font-size:14px;font-weight:600;line-height:1.5}
.spk[data-ob][data-ds] .ci>.num{font-size:14px;font-weight:600}
.spk[data-ob][data-ds] .ci .b.sm{min-height:36px;padding:0 14px;font-size:12.5px;border-color:transparent;text-decoration:underline;text-underline-offset:3px}
.spk[data-ob][data-ds] .sum{border:0;border-top:1px solid var(--ln3);border-bottom:1px solid var(--ln3);border-radius:0;background:transparent;padding:16px 0;gap:11px;font-size:14px}
.spk[data-ob][data-ds] .sum div span{color:var(--mut);font-weight:400}
.spk[data-ob][data-ds] .sum div b{color:var(--ink);font-weight:500}
.spk[data-ob][data-ds] .sum .tot{border-top:1px solid var(--ln2);padding-top:14px;margin-top:6px;font-size:16px;font-weight:600}
.spk[data-ob][data-ds] .sum .tot span{color:var(--ink);font-weight:600}
.spk[data-ob][data-ds] .sum .tot b{font-weight:600}
.spk[data-ob][data-ds] .prog{background:color-mix(in srgb,var(--ink) 10%,transparent);border-radius:999px;height:4px}
.spk[data-ob][data-ds] .prog i{background:var(--ink);border-radius:999px}

/* ---------- 10) الطلب والدفع: أقسام، حقول هادية، ملخص جانبي ---------- */
.spk[data-ob][data-ds] .frm{background:transparent;border:0;border-radius:0;padding:0;display:block}
.spk[data-ob][data-ds] .frm.co{display:grid;grid-template-columns:minmax(0,1fr);gap:0}
@media(min-width:940px){
  .spk[data-ob][data-ds] .frm.co.wide{grid-template-columns:minmax(0,1fr) 340px;column-gap:56px;align-items:start}
  .spk[data-ob][data-ds] .frm.co.wide .co-side{position:sticky;top:84px;border-inline-start:1px solid var(--ln3);padding-inline-start:32px}
}
.spk[data-ob][data-ds] .co-h{font-size:19px;font-weight:600;margin:0 0 4px;color:var(--ink)}
.spk[data-ob][data-ds] .co-note{font-size:12.5px;color:var(--mut);margin:0 0 18px}
.spk[data-ob][data-ds] .co-sec{padding:24px 0;border-top:1px solid var(--ln3)}
.spk[data-ob][data-ds] .co-sec:first-child{border-top:0;padding-top:0}
.spk[data-ob][data-ds] .co-sec>.co-h{margin-bottom:16px}
.spk[data-ob][data-ds] .co-side .co-sec{padding:20px 0}
.spk[data-ob][data-ds] .fld{margin-bottom:14px}
.spk[data-ob][data-ds] .fld label{font-size:12.5px;font-weight:500;color:var(--mut);margin-bottom:6px;letter-spacing:0}
.spk[data-ob][data-ds] .r2{gap:14px}
.spk[data-ob][data-ds] .in{border:1px solid var(--ln2);border-radius:var(--nk-in);min-height:50px;background:transparent;font-size:15px;padding:12px 14px}
.spk[data-ob][data-ds] .in:hover{border-color:color-mix(in srgb,var(--ink) 35%,transparent)}
.spk[data-ob][data-ds] .in:focus{border-color:var(--ink);box-shadow:0 0 0 1px var(--ink)}
.spk[data-ob][data-ds] .cpn{gap:8px}
.spk[data-ob][data-ds] .cpn .b{min-height:50px;padding:0 20px;border-radius:var(--nk-in);font-size:13.5px}
.spk[data-ob][data-ds] .paym{display:grid;gap:8px}
.spk[data-ob][data-ds] .paym label{display:flex;align-items:center;gap:12px;padding:15px 16px;border:1px solid var(--ln2);border-radius:var(--nk-in);margin:0;font-size:14px;font-weight:500;cursor:pointer;background:transparent}
.spk[data-ob][data-ds] .paym label.on{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink);font-weight:600}
.spk[data-ob][data-ds] .paym input{accent-color:var(--ink);width:17px;height:17px}
.spk[data-ob][data-ds] .co-side .b.blk{min-height:56px;font-size:15px;font-weight:600;margin-top:16px}
.spk[data-ob][data-ds] .co-fine{font-size:11.5px;line-height:1.7;color:var(--mut);margin-top:14px;text-align:center}
.spk[data-ob][data-ds] .co-fine a,.spk[data-ob][data-ds] .lnk-u{color:var(--ink);text-decoration:underline;text-underline-offset:3px;font-weight:500}
.spk[data-ob][data-ds] .okm{font-size:12.5px;color:var(--ok);font-weight:500}
.spk[data-ob][data-ds] .err{background:transparent;border:0;border-inline-start:2px solid var(--danger);border-radius:0;padding:6px 10px;font-size:12.5px;color:var(--danger);font-weight:500}

/* ---------- 11) السلة الجانبية ---------- */
.spk[data-ob][data-ds] .mc{background:var(--bg);box-shadow:-20px 0 60px -40px rgba(0,0,0,.5)}
.spk[data-ob][data-ds] .mc-hd{border-bottom:1px solid var(--ln3);padding:18px 20px}
.spk[data-ob][data-ds] .mc-hd b{font-size:14px;font-weight:600;letter-spacing:0}
.spk[data-ob][data-ds] .mc-it{border-bottom:1px solid var(--ln3);padding:16px 0;gap:14px}
.spk[data-ob][data-ds] .mc-it img{width:76px;height:96px;border-radius:var(--nk-rd);object-fit:cover;background:var(--plate)}
.spk[data-ob][data-ds] .mc-b b{font-size:13px;font-weight:600}
.spk[data-ob][data-ds] .mc-ft{border-top:1px solid var(--ln3);padding-top:16px;gap:10px}
.spk[data-ob][data-ds] .mc-sub{font-size:14px}
.spk[data-ob][data-ds] .mc-sub b{font-weight:600}
.spk[data-ob][data-ds] .mc-bar{height:4px;border-radius:999px;background:color-mix(in srgb,var(--ink) 10%,transparent)}
.spk[data-ob][data-ds] .mc-bar i{background:var(--ink);border-radius:999px}

/* ---------- 12) الفوتر والتنقل السفلي ---------- */
.spk[data-ob][data-ds] .ft h4{font-size:12px;font-weight:600;letter-spacing:.04em;margin-bottom:12px}
.spk[data-ob][data-ds] .ft a{font-size:13px;font-weight:400;padding:5px 0}
.spk[data-ob][data-ds] .ft-bot{margin-top:28px;padding-top:18px;border-top:1px solid color-mix(in srgb,currentColor 18%,transparent)}
.spk[data-ob][data-ds] .bn,.spk[data-ob][data-ds] .bottom-nav{border-top:1px solid var(--ln3);box-shadow:none}

/* ---------- 13) الموبايل ---------- */
@media(max-width:899px){
  .spk[data-ob][data-ds] .hd-in{height:56px}
  .spk[data-ob][data-ds] .cb-t{display:none}
  .spk[data-ob][data-ds] .nav{gap:16px}
  .spk[data-ob][data-ds] .cl{grid-template-columns:minmax(0,1fr)}
  .spk[data-ob][data-ds] .ci{grid-template-columns:80px minmax(0,1fr);row-gap:10px}
  .spk[data-ob][data-ds] .ci img{width:80px;height:100px}
  .spk[data-ob][data-ds] .ci>.num{grid-column:2}
  .spk[data-ob][data-ds] .hero{min-height:clamp(320px,72vw,460px)}
  .spk[data-ob][data-ds] .pv{gap:18px}
  .spk[data-ob][data-ds] .frm.co.wide .co-side{border-inline-start:0;padding-inline-start:0}
}

/* ---------- 14) رأس صفحة السلة ---------- */
.spk[data-ob][data-ds] .cart-hd{padding:clamp(18px,2.6vw,34px) 0 14px;border-bottom:1px solid var(--ln3);margin-bottom:8px}
.spk[data-ob][data-ds] .cart-hd h2{font-size:clamp(20px,2.4vw,26px);font-weight:600;margin:0}
.spk[data-ob][data-ds] .cart-hd p{font-size:13px;color:var(--mut);margin:4px 0 0}
/* ---------- 15) صفوف المنتجات جوه نموذج الطلب ---------- */
.spk[data-ob][data-ds] .co-items{margin-bottom:8px}
.spk[data-ob][data-ds] .co-items .ci:last-child{border-bottom:0}
.spk[data-ob][data-ds] .ci-ph{width:96px;height:120px;background:var(--plate);border-radius:var(--nk-rd)}
.spk[data-ob][data-ds] .co-wrap{border-top:1px solid var(--ln3);padding-top:clamp(20px,3vw,40px);margin-top:clamp(20px,3vw,40px)!important}

/* ---------- 16) إصلاحات: الشريط العلوي، شريط الثقة، أدوات المنتج ---------- */
/* غطاء الهيدر الممتد لفوق كان بيطمس شريط الإعلان: نرفع الشريط فوقه */
.spk[data-ob][data-ds] .ann{position:relative;z-index:41}
/* شريط الثقة: صف شعري واحد بدل بلاطة ملوّنة */
.spk[data-ob][data-ds] .trust{background:none;border:0;border-top:1px solid var(--ln3);border-bottom:1px solid var(--ln3);border-radius:0;padding:0;gap:0;grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}
.spk[data-ob][data-ds] .trust .ti{background:none;border:0;border-radius:0;padding:18px 16px;border-inline-end:1px solid var(--ln3);display:flex;gap:12px;align-items:center}
.spk[data-ob][data-ds] .trust .ti:last-child{border-inline-end:0}
.spk[data-ob][data-ds] .trust .ti b{font-size:13px;font-weight:600}
.spk[data-ob][data-ds] .trust .ti small{font-size:12px;color:var(--mut);line-height:1.5}
.spk[data-ob][data-ds] .ti-ic{background:none;color:var(--ink);display:grid;place-items:center}
/* المانيكان: شريط أفقي تحت المقاسات مش بلاطة جنبها */
.spk[data-ob][data-ds] .opt.has-fig{display:block}
.spk[data-ob][data-ds] .opt.has-fig>.opt-fig{display:flex;align-items:center;gap:12px;width:100%;margin-top:10px;padding:10px 12px;border:1px solid var(--ln3);border-radius:0;background:transparent;grid-column:auto;grid-row:auto;justify-items:start}
.spk[data-ob][data-ds] .opt.has-fig>.opt-fig .opt-fig-b{width:34px;height:52px;flex:none}
.spk[data-ob][data-ds] .opt.has-fig>.opt-fig .opt-fig-c{display:flex;gap:6px;align-items:baseline;font-size:12px;color:var(--mut)}
.spk[data-ob][data-ds] .opt.has-fig>.opt-fig .opt-fig-c b{font-size:13px;font-weight:600;color:var(--ink)}
.spk[data-ob][data-ds] .opt.has-fig>.opt-fig .opt-fig-l{margin-inline-start:auto;font-size:12px;font-weight:500;color:var(--ink);text-decoration:underline;text-underline-offset:3px}
.spk[data-ob][data-ds] .opt.has-fig>.sf-link{grid-column:auto;grid-row:auto}
/* أزرار المنتج: أساسي ثم ثانوي، والأدوات صف روابط هادي تحتها */
.spk[data-ob][data-ds] .pdp-cta{display:grid;grid-template-columns:1fr;gap:8px;margin-top:4px}
.spk[data-ob][data-ds] .pdp-cta .b{width:100%;min-height:56px;font-size:15px}
.spk[data-ob][data-ds] .pdp-tools{display:flex;flex-wrap:wrap;align-items:center;gap:6px 22px;padding:14px 0 4px}
.spk[data-ob][data-ds] .pdp-tool{display:inline-flex;align-items:center;gap:7px;border:0;background:none;padding:2px 0;font:inherit;font-size:12.5px;font-weight:500;color:var(--ink);text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.spk[data-ob][data-ds] .pdp-tool:hover{opacity:.65}
.spk[data-ob][data-ds] .pdp-tool .ic{color:var(--ink)}

/* ---------- 17) ضبط نهائي ---------- */
/* خلايا شريط الثقة: الأيقونة تبدأ من جهة البداية والنص تحتها محاذاة بداية */
.spk[data-ob][data-ds] .trust .ti{justify-content:flex-start;text-align:start}
.spk[data-ob][data-ds] .trust .ti>span:last-child{text-align:start;flex:1}
/* المقاسات: ٤ في السطر زي مرجع المتاجر الرياضية */
.spk[data-ob][data-ds] .opt .chips{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}
@media(max-width:420px){.spk[data-ob][data-ds] .opt .chips{grid-template-columns:repeat(3,minmax(0,1fr))}}
.spk[data-ob][data-ds] .chips .chip{min-width:0}
.spk[data-ob][data-ds] .chip.sw{justify-content:flex-start}
/* ملخص الطلب على الموبايل: يبدأ بخط شعري فوقه وبمسافة مضبوطة */
@media(max-width:939px){
  .spk[data-ob][data-ds] .frm.co .co-side{border-top:1px solid var(--ln3);margin-top:8px}
  .spk[data-ob][data-ds] .frm.co .co-side>.co-sec:first-child{padding-top:22px}
}

/* ---------- 18) صورة المنتج: تملأ الإطار (زي صفحات المرجع) ---------- */
.spk[data-ob][data-ds] .gal-main{background:var(--plate)}
.spk[data-ob][data-ds] .gal-main img{object-fit:contain;padding:0;width:100%;height:100%}
.spk[data-ob][data-ds] .gal-stack .gs-i{aspect-ratio:1/1;overflow:hidden;background:var(--plate)}
.spk[data-ob][data-ds] .gal-stack{max-width:360px;margin-inline:auto}
.spk[data-ob][data-ds] .gal-stack .gs-i{max-height:360px}
.spk[data-ob][data-ds] .gal-stack .gs-i img{object-fit:contain}
.spk[data-ob][data-ds] .gal-th button{background:var(--plate)}
.spk[data-ob][data-ds] .gal-th button img{object-fit:cover;padding:0}
.spk[data-ob][data-ds] .gal-main{aspect-ratio:1/1;overflow:hidden}
@media(min-width:940px){.spk[data-ob][data-ds] .gal-main{aspect-ratio:1/1;height:auto;max-width:360px;margin-inline:auto}}

/* ---------- 19) صف المقاسات: صف واحد بترتيب تصاعدي من الشمال ---------- */
.spk[data-ob][data-ds] .opt.has-fig>.chips{direction:ltr;grid-template-columns:repeat(5,minmax(0,1fr))}
@media(max-width:939px){.spk[data-ob][data-ds] .opt.has-fig>.chips{grid-template-columns:repeat(5,minmax(0,1fr))}}
@media(max-width:360px){.spk[data-ob][data-ds] .opt.has-fig>.chips{grid-template-columns:repeat(4,minmax(0,1fr))}}
.spk[data-ob][data-ds] .opt.has-fig>.chips .chip{justify-content:center}

/* ---------- 20) شريط الإعلان: من غير خط تحته (الخط على الهيدر بس) ---------- */
.spk[data-ob][data-ds] .ann{border-bottom:0}

/* ---------- 21) خلوص الشاشة الصغيرة: مفيش حاجة تغطي ملخص الطلب ---------- */
vercel-live-feedback{display:none!important}
@media(max-width:939px){
  .spk[data-ob][data-ds] .co-side{padding-bottom:84px}
  .spk[data-ob][data-ds] .co-side .sum{padding-bottom:6px}
  .spk[data-ob][data-ds] .frm.co{padding-bottom:8px}
  /* على صفحة المنتج فيه لينك واتساب جوه ملخص الطلب، فالأيقونة العائمة بتغطي الزر */
  .spk[data-ob][data-ds]:has(.co-wrap) .waf{display:none}
  /* الفوتر ما يختفيش تحت شريط الطلب الثابت */
  .spk[data-ob][data-ds]:has(.stk) .ft{padding-bottom:96px}
}

/* ================= 22) الطباعة: مقياس Nike الحقيقي =================
   المقاسات دي مقروءة من nike.com نفسه (computed styles) على الديسكتوب والموبايل:
   12/18 · 14/21 · 16/24 · 20/24 · 24/28.8 · 32/38.4، والوزن 400 و500 بس،
   وletter-spacing صفر في كل حاجة. Nike مبتحطّش 600 ولا 700 في واجهة المتجر.
   الخط: IBM Plex Sans Arabic — عربي ولاتيني من عائلة واحدة، رخصة SIL OFL 1.1 (مجاني تجاريًا).
   اتقرا على 12 و13 و14 و16px على شاشة 390px قبل ما يتقرر: أضيق وأثبت من Cairo في الأحجام الصغيرة. */
.spk[data-ob][data-ds]{
  --nk-font:'IBM Plex Sans','IBM Plex Sans Arabic','Helvetica Neue',Helvetica,Arial,sans-serif;
  font-family:var(--nk-font);
  font-size:16px;
  font-weight:400;
  line-height:1.5;
  -webkit-font-smoothing:antialiased;
  -moz-osx-font-smoothing:grayscale;
  font-synthesis-weight:none;
}
.spk[data-ob][data-ds] :where(h1,h2,h3,h4,h5,h6,p,span,a,b,strong,em,i,small,label,button,input,select,textarea,li,dt,dd,summary,td,th,div,figcaption){font-family:inherit;letter-spacing:0}

/* الشريط العلوي والقائمة */
.spk[data-ob][data-ds] .ann{font-size:12px;line-height:1.5;font-weight:500}
.spk[data-ob][data-ds] .hd-in{height:60px}
.spk[data-ob][data-ds] .hd .logo span{font-size:16px;font-weight:500}
.spk[data-ob][data-ds] .nav a{font-size:16px;font-weight:500;line-height:1.75;border-bottom-width:1px}
.spk[data-ob][data-ds] .sbx-in{height:36px;border-radius:24px;font-size:16px;padding:0 14px}
.spk[data-ob][data-ds] .cartb{font-size:14px;font-weight:500}
.spk[data-ob][data-ds] .cnt{font-size:11px;font-weight:500}

/* الأزرار: 16/500، كبسولة 30px، الأساسي بيتغيّر فورًا زي Nike */
.spk[data-ob][data-ds] .b{min-height:56px;font-size:16px;font-weight:500;border-radius:30px}
.spk[data-ob][data-ds] .b.sm{min-height:44px;font-size:14px;padding:0 20px}
.spk[data-ob][data-ds] .pdp-cta .b{min-height:60px;font-size:16px}
.spk[data-ob][data-ds] .co-side .b.blk{min-height:60px;font-size:16px;font-weight:500}
.spk[data-ob][data-ds] .hero .b,.spk[data-ob][data-ds] .hero .b:hover{font-size:16px;font-weight:500;min-height:56px}

/* العناوين */
.spk[data-ob][data-ds] :where(h1,h2,h3,h4){font-weight:500}
.spk[data-ob][data-ds] .sh h2{font-size:24px;font-weight:500;line-height:1.2}
.spk[data-ob][data-ds] .sh p{font-size:14px;font-weight:400;line-height:1.5}
.spk[data-ob][data-ds] .hero h1{font-weight:500;line-height:1.05}
.spk[data-ob][data-ds] .hero p{font-size:16px;font-weight:400;line-height:1.5}
.spk[data-ob][data-ds] .cart-hd h2{font-size:24px;font-weight:500}
.spk[data-ob][data-ds] .cart-hd p{font-size:14px}

/* كارت المنتج: عنوان 16/500، سطر ثانوي 16/400، سعر 16/400 — زي Nike بالحرف */
.spk[data-ob][data-ds] .pc-t{font-size:16px;font-weight:500;line-height:1.5}
.spk[data-ob][data-ds] .pc-r{font-size:16px;font-weight:400;line-height:1.5;margin:0}
.spk[data-ob][data-ds] .pc-p b{font-size:16px;font-weight:400}
.spk[data-ob][data-ds] .pc-p .old{font-size:14px}
.spk[data-ob][data-ds] .pc-save{font-size:14px;font-weight:500}
.spk[data-ob][data-ds] .pc .b,.spk[data-ob][data-ds] .pc .b.p,.spk[data-ob][data-ds] .pc .b.blk{font-size:14px;font-weight:500}

/* الشبكة */
.spk[data-ob][data-ds] .sg-b .sg-n{font-size:16px;font-weight:500;line-height:1.5}
.spk[data-ob][data-ds] .sg-c{font-size:14px;font-weight:400}
.spk[data-ob][data-ds] .sg-p{font-size:16px;font-weight:400}
.spk[data-ob][data-ds] .sg-p s{font-size:14px}
.spk[data-ob][data-ds] .sg-bd span{font-size:14px;font-weight:500}

/* صفحة المنتج */
.spk[data-ob][data-ds] .info h1{font-size:20px;font-weight:500;line-height:1.2}
.spk[data-ob][data-ds] .price b{font-size:16px;font-weight:500}
.spk[data-ob][data-ds] .price .old{font-size:14px}
.spk[data-ob][data-ds] .save{font-size:14px;font-weight:500}
.spk[data-ob][data-ds] .opt>b{font-size:16px;font-weight:500;line-height:1.5;margin-bottom:12px}
.spk[data-ob][data-ds] .chip{font-size:16px;font-weight:400;min-height:46px;border-radius:0}
.spk[data-ob][data-ds] .chip.act,.spk[data-ob][data-ds] .chip.act:hover{border:1px solid var(--ink);font-weight:500}
.spk[data-ob][data-ds] .qty{min-height:46px;border-radius:0}
.spk[data-ob][data-ds] .qty button{height:46px;font-size:18px;font-weight:400}
.spk[data-ob][data-ds] .qty span{font-size:16px;font-weight:500}
.spk[data-ob][data-ds] .assure>div{font-size:16px;font-weight:500;padding:15px 0}
.spk[data-ob][data-ds] .assure>div small{font-size:14px;font-weight:400;color:var(--mut)}
.spk[data-ob][data-ds] .acc summary{font-size:20px;font-weight:500;padding:26px 0}
.spk[data-ob][data-ds] .acc summary::after{font-size:20px;font-weight:400}
.spk[data-ob][data-ds] .acc ul{font-size:16px;font-weight:400;line-height:1.5}
.spk[data-ob][data-ds] .desc{font-size:16px;font-weight:400;line-height:1.5}
.spk[data-ob][data-ds] .pdp-tool{font-size:14px;font-weight:500}
.spk[data-ob][data-ds] .stk b{font-size:16px;font-weight:500}
.spk[data-ob][data-ds] .opt.has-fig>.opt-fig .opt-fig-c{font-size:14px}
.spk[data-ob][data-ds] .opt.has-fig>.opt-fig .opt-fig-c b{font-size:14px;font-weight:500}
.spk[data-ob][data-ds] .opt.has-fig>.opt-fig .opt-fig-l{font-size:14px;font-weight:500}

/* السلة */
.spk[data-ob][data-ds] .ci .ci-b b{font-size:16px;font-weight:500}
.spk[data-ob][data-ds] .ci>.num{font-size:16px;font-weight:500}
.spk[data-ob][data-ds] .ci .b.sm{font-size:14px;font-weight:500}
.spk[data-ob][data-ds] .sum{font-size:16px;line-height:1.5;gap:12px}
.spk[data-ob][data-ds] .sum div b{font-weight:500}
.spk[data-ob][data-ds] .sum .tot{font-size:16px;font-weight:500}
.spk[data-ob][data-ds] .sum .tot span,.spk[data-ob][data-ds] .sum .tot b{font-weight:500}
.spk[data-ob][data-ds] .mc-hd b{font-size:16px;font-weight:500}
.spk[data-ob][data-ds] .mc-b b{font-size:16px;font-weight:500}
.spk[data-ob][data-ds] .mc-sub{font-size:16px}
.spk[data-ob][data-ds] .mc-sub b{font-weight:500}

/* الطلب والدفع */
.spk[data-ob][data-ds] .co-h{font-size:20px;font-weight:500;line-height:1.2}
.spk[data-ob][data-ds] .co-note{font-size:14px;line-height:1.5}
.spk[data-ob][data-ds] .fld label{font-size:14px;font-weight:500}
.spk[data-ob][data-ds] .in{font-size:16px;min-height:52px}
.spk[data-ob][data-ds] .cpn .b{font-size:14px;font-weight:500}
.spk[data-ob][data-ds] .paym label{font-size:16px;font-weight:400}
.spk[data-ob][data-ds] .paym label.on{font-weight:500}
.spk[data-ob][data-ds] .co-fine{font-size:12px;line-height:1.5}
.spk[data-ob][data-ds] .okm{font-size:14px;font-weight:400}
.spk[data-ob][data-ds] .err{font-size:14px;font-weight:400}

/* الفوتر وشريط الثقة */
.spk[data-ob][data-ds] .ft h4{font-size:16px;font-weight:500;letter-spacing:0;margin-bottom:10px}
.spk[data-ob][data-ds] .ft a{font-size:14px;font-weight:400;line-height:1.5}
.spk[data-ob][data-ds] .trust .ti b{font-size:16px;font-weight:500}
.spk[data-ob][data-ds] .trust .ti small{font-size:14px;font-weight:400}

/* ================= 23) الحركة: Nike بتحرك حاجات قليلة، وببطء =================
   المقروء من nike.com: صورة الكارت opacity .28s ease · قوائم التنقل transform+opacity .1s ease ·
   الأكورديون max-height .25s ease · أزرار الأيقونات background .25s cubic-bezier(.25,.1,.25,1) ·
   زر «Add to Bag» الأساسي 0s (بيتغيّر فورًا) · مفيش أي scale أو lift أو parallax في الصفحة كلها. */
.spk[data-ob][data-ds] :where(.pc,.sg-i,.sg-b,.card,.ti,.cat,.hero,.sec,.sum,.ci,.co-sec,.ft,.pv,.cl){animation:none!important}
.spk[data-ob][data-ds] :where(.pc,.sg-i,.card,.cat,.ti,.ci){transition:none}
.spk[data-ob][data-ds] .pc-img img{transition:opacity .28s ease;transform:none!important}
.spk[data-ob][data-ds] .pc:hover .pc-img img{transform:none;opacity:1}
.spk[data-ob][data-ds] .gal-th button{transition:border-color .1s ease}
.spk[data-ob][data-ds] .nav a{transition:border-color .1s ease}
.spk[data-ob][data-ds] .sbx-in{transition:background-color .2s ease,border-color .2s ease}
.spk[data-ob][data-ds] .in{transition:border-color .15s ease,box-shadow .15s ease}
.spk[data-ob][data-ds] .b{transition:background-color .25s cubic-bezier(.25,.1,.25,1),border-color .25s cubic-bezier(.25,.1,.25,1),color .25s cubic-bezier(.25,.1,.25,1),opacity .25s cubic-bezier(.25,.1,.25,1)}
/* الأساسي: تغيير فوري للرمادي، زي Nike بالظبط */
.spk[data-ob][data-ds] .b.p,.spk[data-ob][data-ds] .b.p:hover{transition:none}
.spk[data-ob][data-ds] .b.p:hover{background:color-mix(in srgb,var(--btn,var(--ink)) 62%,var(--bg));border-color:color-mix(in srgb,var(--btn,var(--ink)) 62%,var(--bg));color:var(--onbtn,var(--bg));opacity:1}
.spk[data-ob][data-ds] .b:not(.p):hover{background:color-mix(in srgb,var(--ink) 6%,transparent)}
.spk[data-ob][data-ds] .cartb,.spk[data-ob][data-ds] .pc-fav,.spk[data-ob][data-ds] .pc-hg,.spk[data-ob][data-ds] .sg-fav,.spk[data-ob][data-ds] .icb{transition:background-color .25s cubic-bezier(.25,.1,.25,1),opacity .25s cubic-bezier(.25,.1,.25,1)}
.spk[data-ob][data-ds] .cartb:hover{background:color-mix(in srgb,var(--ink) 6%,transparent);opacity:1}
.spk[data-ob][data-ds] .acc details{transition:none}
.spk[data-ob][data-ds] .acc ul{transition:max-height .25s ease}
.spk[data-ob][data-ds] :where(.mdl-b,.pop,.sbx-dd,.mc,.mm){animation-duration:.2s!important;animation-timing-function:ease!important}
.spk[data-ob][data-ds] .pdp-tool:hover,.spk[data-ob][data-ds] .lnk-u:hover{opacity:1;text-decoration-thickness:2px;transition:opacity .1s ease}

/* ================= 24) احترام تقليل الحركة ================= */
@media(prefers-reduced-motion:reduce){
  .spk[data-ob][data-ds] :where(*){animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}
}

/* ================= 25) الحسم: سطر هادي بلون النص الخافت، من غير أحمر =================
   في صفحة المنتج المرجعية مفيش أحمر خالص: التوفير يا إما مش موجود يا إما سطر صغير
   بلون النص الثانوي جنب السعر. الأحمر هنا بيصرخ وبيشدّ العين عن السعر نفسه. */
.spk[data-ob][data-ds] .save,
.spk[data-ob][data-ds] .pc-save,
.spk[data-ob][data-ds] .sg-bd .sale{background:none;color:var(--mut);font-size:14px;font-weight:400;padding:0;border-radius:0;border:0}

/* ================= 26) الشريط السفلي الثابت: يظهر بعد ما زر الطلب يطلع من الشاشة =================
   كان ظاهر من أول بكسل وبيغطي صف المقاسات وغرفة القياس. دلوقتي مخفي لحد ما الزر الأساسي
   يعدّي فوق، ووقتها مفيش أي عنصر محتاج يضغطه تحته. */
@media(max-width:939px){
  .spk[data-ob][data-ds] .stk{transform:translateY(115%);opacity:0;pointer-events:none;transition:transform .2s ease,opacity .2s ease}
  .spk[data-ob][data-ds] .stk.on{transform:none;opacity:1;pointer-events:auto}
  /* الشريط ثابت، فأي حقل بيتحط في آخره بيتغطى. خلّي المتصفح يسحب الحقل لفوق
     الشريط وقت التركيز، والفاصل اللي تحت الصفحة يضمن إن آخر عنصر يوصل. */
  .spk[data-ob][data-ds] :is(input,select,textarea){scroll-margin-bottom:84px}
}
.spk[data-ob][data-ds] .stk-sp{display:none}
@media(max-width:939px){.spk[data-ob][data-ds] .stk-sp{display:block}}

/* ================= 27) زر الطلب على الموبايل: من الحرف للحرف =================
   زر «Add to Bag» في المرجع على الموبايل شريط أسود بعرض الشاشة ومن غير استدارة،
   فبنلغي حشو الصفحة (16px) للزر ده لوحده. الزر الثانوي بيفضل جوه الحشو. */
@media(max-width:939px){
  .spk[data-ob][data-ds] .pdp-cta .b.p{width:100vw;margin-inline:calc(50% - 50vw);border-radius:0;padding-inline:20px}
}

/* ================= 28) التسلسل الهرمي: عنوان تقيل وكحلي، وبيانات خفيفة =================
   كان كل حاجة 400/500 عشان نهدى الصفحة، فالعنوان بقى زي النص. العنوان بيرجع 700
   بلون كحلي غامق، والبيانات اللي تحته (الوصف، عدد المنتجات، تفاصيل السعر) 500
   بلون أفتح. الجسم وأسماء المنتجات والأسعار زي ما هي. */
.spk[data-ob][data-ds]{--navy:#082A3B}
.spk[data-ob][data-ds] .sh{margin-bottom:18px;display:block}
.spk[data-ob][data-ds] .sh h1,
.spk[data-ob][data-ds] .sh h2{font-size:clamp(21px,2.1vw,29px);font-weight:700;color:var(--navy);letter-spacing:-.012em;line-height:1.28;margin:0}
.spk[data-ob][data-ds] .sh p{font-size:14px;font-weight:500;color:var(--mut);margin-top:6px}
.spk[data-ob][data-ds] .sh .ob-lnk{font-size:13px;font-weight:600;color:var(--ink)}

/* ================= 29) الأقسام: صورة المنتج بدل الأيقونة، وعدد المنتجات ================= */
/* عدد الأعمدة = عدد الأقسام المعروضة (بحد أقصى 4)، فالصف مليان من غير خرم في الآخر */
.spk[data-ob][data-ds] .cats{grid-template-columns:repeat(var(--cn,4),minmax(0,1fr));gap:14px}
.spk[data-ob][data-ds] .cat{padding:0;border:1px solid var(--ln2);border-radius:16px;overflow:hidden;background:var(--card);box-shadow:0 1px 2px rgba(16,24,40,.05);text-align:start;display:block;font-weight:500}
.spk[data-ob][data-ds] .cat-im{aspect-ratio:3/4;overflow:hidden;background:var(--s2);display:block}
.spk[data-ob][data-ds] .cat-im img,
.spk[data-ob][data-ds] .cat-im .ph{width:100%;height:100%;object-fit:cover;object-position:center 30%;border-radius:0;margin:0;display:block;background:var(--s2);color:var(--mut)}
.spk[data-ob][data-ds] .cat-im .ph{display:grid;place-items:center}
.spk[data-ob][data-ds] .cat-nm{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:11px 13px 13px}
.spk[data-ob][data-ds] .cat-nm b{font-size:14px;font-weight:600;color:var(--navy)}
.spk[data-ob][data-ds] .cat-nm small{font-size:12px;font-weight:500;color:var(--mut);white-space:nowrap}

/* ================= 30) الهيرو: صورة واحدة وتكوين واحد ================= */
.spk[data-ob][data-ds] .hero2{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:clamp(20px,3vw,44px);align-items:center;background:var(--s2,var(--tint2,#F4F7FA));border-radius:22px;overflow:hidden;padding:clamp(18px,2.4vw,34px)}
.spk[data-ob][data-ds] .hero2-media{border-radius:16px;overflow:hidden;background:var(--card);aspect-ratio:1/1;width:100%;max-height:560px}
.spk[data-ob][data-ds] .hero2-media img{width:100%;height:100%;object-fit:cover;display:block}
.spk[data-ob][data-ds] .hero2-copy{display:grid;gap:12px;align-content:center;justify-items:start;text-align:start}
.spk[data-ob][data-ds] .hero2-copy h1,
.spk[data-ob][data-ds] .hero2-sub,
.spk[data-ob][data-ds] .hero2-price{width:100%}
.spk[data-ob][data-ds] .hero2-eyebrow{font-size:12px;font-weight:600;color:var(--ink);background:color-mix(in srgb,var(--ink) 8%,transparent);padding:6px 12px;border-radius:999px}
.spk[data-ob][data-ds] .hero2-copy h1{font-size:clamp(30px,4.2vw,56px);font-weight:700;line-height:1.1;color:var(--navy);letter-spacing:-.02em;margin:0;text-align:start!important}
.spk[data-ob][data-ds] .hero2-sub{font-size:clamp(14px,1.2vw,17px);font-weight:400;color:var(--mut);line-height:1.7;margin:0;max-width:44ch}
.spk[data-ob][data-ds] .hero2-price{display:flex;align-items:baseline;gap:10px}
.spk[data-ob][data-ds] .hero2-price b{font-size:22px;font-weight:600;color:var(--navy)}
.spk[data-ob][data-ds] .hero2-price .old{font-size:15px;font-weight:400;color:var(--mut);text-decoration:line-through}
.spk[data-ob][data-ds] .hero2-acts{display:flex;gap:10px;flex-wrap:wrap;margin-top:6px}
.spk[data-ob][data-ds] .hero2-acts .b{min-height:52px;padding:0 30px;border-radius:999px;font-size:15px;font-weight:600;display:inline-flex;align-items:center;justify-content:center}
.spk[data-ob][data-ds] .hero2-acts .b.p{background:var(--navy);border-color:var(--navy);color:#fff}
@media(max-width:939px){
  .spk[data-ob][data-ds] .hero2{grid-template-columns:1fr;gap:16px;padding:14px;border-radius:16px}
  .spk[data-ob][data-ds] .hero2-media{aspect-ratio:1/1;max-height:none}
  .spk[data-ob][data-ds] .hero2-copy{gap:10px}
  .spk[data-ob][data-ds] .hero2-copy h1{font-size:clamp(26px,7vw,34px)}
  .spk[data-ob][data-ds] .cats{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  .spk[data-ob][data-ds] .cat-nm{flex-direction:column;align-items:flex-start;gap:1px;padding:9px 11px 11px}
  .spk[data-ob][data-ds] .cat-nm b{font-size:13.5px;white-space:normal;line-height:1.25;overflow:visible}
  .spk[data-ob][data-ds] .cat-nm small{font-size:11px}
  .spk[data-ob][data-ds] .hero2-acts{width:100%}
  .spk[data-ob][data-ds] .hero2-acts .b{flex:1;min-height:50px;padding:0 16px}
}

/* ================= 31) الهيدر: مساحة تنفس، لوجو أكبر، ومنطقة للأدوات ================= */
.spk[data-ob][data-ds] .hd-in{height:80px;gap:18px}
.spk[data-ob][data-ds] .hd .logo img{max-height:52px;max-width:190px}
.spk[data-ob][data-ds] .hd .logo span{font-size:19px;font-weight:700;color:var(--navy)}
.spk[data-ob][data-ds] .hd-acts{display:flex;align-items:center;gap:2px;padding:4px;border:1px solid var(--ln2);border-radius:999px;background:var(--card)}
.spk[data-ob][data-ds] .hd-acts>*{width:38px;height:38px;border:0;border-radius:999px;padding:0;display:inline-flex;align-items:center;justify-content:center;background:none;flex:none}
@media(max-width:939px){
  .spk[data-ob][data-ds] .hd-in{height:64px;gap:10px}
  .spk[data-ob][data-ds] .hd .logo img{max-height:40px;max-width:120px}
  .spk[data-ob][data-ds] .hd-acts{padding:3px;gap:0}
  .spk[data-ob][data-ds] .hd-acts>*{width:34px;height:34px}
}

/* ================= 32) بطاقة المنتج: تبديل الصورة عند المرور، شارة هادية، وإضافة سريعة ================= */
.spk[data-ob][data-ds] .pc-media{position:relative}
.spk[data-ob][data-ds] .pc-bdg{position:absolute;top:10px;inset-inline-end:auto;inset-inline-start:10px;z-index:3;background:color-mix(in srgb,var(--navy) 92%,transparent);color:#fff;font-size:10.5px;font-weight:600;letter-spacing:.02em;padding:4px 9px;border-radius:999px}
.spk[data-ob][data-ds] .pc-add{position:absolute;bottom:10px;inset-inline-end:10px;z-index:3;width:38px;height:38px;border-radius:999px;border:0;background:var(--card);color:var(--navy);display:grid;place-items:center;cursor:pointer;box-shadow:0 2px 10px rgba(16,24,40,.16);transition:background .18s,color .18s}
.spk[data-ob][data-ds] .pc-add:hover,
.spk[data-ob][data-ds] .pc-add.ok{background:var(--navy);color:#fff}
/* القلب بالدوس/التاتش بس (كلاس .on). المرور بالماوس ما بيقلبش الصورة،
   عشان الصورة ما تتحركش تحت الإيد وهي بتدور على حاجة. */

/* ================= 33) الأقسام: مستطيل 3:4 واسم تقيل وسهم ================= */
.spk[data-ob][data-ds] .cat-nm{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.spk[data-ob][data-ds] .cat-nm b{font-size:15px;font-weight:700;line-height:1.3;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.spk[data-ob][data-ds] .cat-nm small{flex:none}

/* ================= 34) شريط الإعلان: أرفع وأغمق ================= */
.spk[data-ob][data-ds] .ann{background:var(--navy);color:#fff;font-size:11.5px;font-weight:500;letter-spacing:.01em;padding:6px 12px}

/* ================= 35) غرفة القياس: شارة في القائمة ================= */
.spk[data-ob][data-ds] .nav-bdg{margin-inline-start:6px;font-style:normal;font-size:10px;font-weight:600;background:color-mix(in srgb,var(--ink) 12%,transparent);color:var(--ink);padding:3px 7px;border-radius:999px}

/* ================= 36) شبكة المقاسات على كارت المنتج =================
   زي جيم شارك: هوفر على الكارت يطلع جريد المقاسات فوق آخر الصورة.
   الأهم: الحاوية pointer-events:none والخلايا بس pointer-events:auto،
   عشان لينك الكارت يفضل شغال في كل حتة ما عدا الخلايا نفسها. */
.spk[data-ob][data-ds] .pc{position:relative}
.spk[data-ob][data-ds] .pc-size{position:absolute;inset-inline:0;bottom:0;z-index:4;padding:7px;background:color-mix(in srgb,var(--bg) 97%,transparent);border-top:1px solid var(--ln);opacity:0;pointer-events:none;transition:opacity .15s ease}
/* مفيش visibility:hidden هنا: الخلية المخفية بالكامل مش بتاخد فوكس، فالكيبورد ما كانش هيفتح الجريد.
   الإخفاء بالشفافية، والقفل بالمؤشر: الخلايا نفسها pointer-events:none لحد ما الجريد يبان. */
.spk[data-ob][data-ds] .pc-size.on{opacity:1}
.spk[data-ob][data-ds] .pc-size.on .pc-sz{pointer-events:auto}
.spk[data-ob][data-ds] .pc.esc-hide .pc-size{opacity:0!important;pointer-events:none!important}
/* الحالة بيديرها جافاسكريبت (.hot من ماوس إنتر/فوكس) مش @media(hover) —
   أجهزة كتير بتبلّغ hover:none وهي فيها ماوس، وكانت هتفضل من غير جريد. */
.spk[data-ob][data-ds] .pc.hot .pc-size{opacity:1}
.spk[data-ob][data-ds] .pc.hot .pc-sz{pointer-events:auto}
.spk[data-ob][data-ds] .pc.hot .pc-add{opacity:0;pointer-events:none}
.spk[data-ob][data-ds] .pc-szs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:1px;background:var(--ln);border:1px solid var(--ln)}
.spk[data-ob][data-ds] .pc-sz{pointer-events:none;min-height:34px;padding:0 2px;background:var(--bg);border:0;border-radius:0;color:var(--ink);font-family:inherit;font-size:12.5px;font-weight:500;line-height:1;display:grid;place-items:center;cursor:pointer}
.spk[data-ob][data-ds] .pc-sz:hover{background:var(--s2,var(--tint2,#F4F7FA))}
.spk[data-ob][data-ds] .pc-sz.on,.spk[data-ob][data-ds] .pc-sz.on:hover{background:var(--navy);color:#fff}
.spk[data-ob][data-ds] .pc-sz.so{color:var(--mut);opacity:.45;text-decoration:line-through;background:var(--bg);cursor:not-allowed}
.spk[data-ob][data-ds] .pc-sz:focus-visible{outline:2px solid var(--navy);outline-offset:-3px}
.spk[data-ob][data-ds] .pc-ok{display:flex;align-items:center;gap:5px;padding:0 2px 6px;font-size:11.5px;font-weight:600;color:var(--navy)}
/* سهم بدل السلة لما الدائرة بتفتح صفحة المنتج — بيلف مع اتجاه الصفحة */
.spk[data-ob][data-ds] .pc-add .pc-go-arw{transform:none}
.spk[data-ob][data-ds][dir="rtl"] .pc-add .pc-go-arw{transform:scaleX(-1)}
@media(max-width:640px){
  .spk[data-ob][data-ds] .pc-size{padding:6px}
  .spk[data-ob][data-ds] .pc-szs{grid-template-columns:repeat(4,minmax(38px,1fr))}
  .spk[data-ob][data-ds] .pc-sz{min-height:40px;font-size:12px}
}

/* ================= 37) الطبقة الإنجليزية: النافيجيشن والسعر =================
   لازم البادئة الكاملة .spk[data-ob][data-ds] — فيه ريسِت في DS بيفرض font-family:inherit
   وletter-spacing:0 على كل عنصر بوزن (0,3,0)، وأي قاعدة أخف بتتغلب. */
.spk[data-ob][data-ds][lang="en"] .nav,
.spk[data-ob][data-ds][lang="en"] .nav a,
.spk[data-ob][data-ds][lang="en"] .ann{text-transform:uppercase;letter-spacing:.12em;font-weight:500}
.spk[data-ob][data-ds][lang="en"] .nav,
.spk[data-ob][data-ds][lang="en"] .nav a{font-size:11.5px}
.spk[data-ob][data-ds][lang="en"] .ann{font-size:10.5px;letter-spacing:.14em}
.spk[data-ob][data-ds][lang="en"] .nav .mg-b{font-family:inherit;font-size:11.5px;font-weight:500;letter-spacing:.12em;text-transform:uppercase}
.spk[data-ob][data-ds][lang="en"] .price b{font-weight:600}
.spk[data-ob][data-ds][lang="en"] .price .old{color:var(--mut);font-weight:400;text-decoration:line-through}
.spk[data-ob][data-ds][lang="en"] .price .save{color:var(--acc,var(--c));font-weight:500;font-size:14px;letter-spacing:0}
.spk[data-ob][data-ds][lang="en"] .pc-save{font-weight:500}
.spk[data-ob][data-ds][lang="en"] .opt-lbl span{text-transform:uppercase;letter-spacing:.12em;font-size:10.5px;font-weight:600}

/* ================= 38) صفحة المنتج: كتلة اللون وشبكة المقاسات ================= */
.spk[data-ob][data-ds] .opt-lbl{display:flex;align-items:baseline;gap:8px;margin-bottom:10px;font-size:13px;color:var(--mut)}
.spk[data-ob][data-ds] .opt-lbl b{color:var(--ink);font-weight:600;font-size:14px}
.spk[data-ob][data-ds] .sw-row{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
.spk[data-ob][data-ds] .sw-dot{position:relative;width:38px;height:38px;padding:0;border:0;border-radius:999px;overflow:hidden;background:var(--s2,var(--card));cursor:pointer}
.spk[data-ob][data-ds] .sw-dot img{width:100%;height:100%;object-fit:cover;display:block}
.spk[data-ob][data-ds] .sw-dot.on{box-shadow:0 0 0 2px var(--bg),0 0 0 3.5px var(--ink)}
.spk[data-ob][data-ds] .sw-dot.so{opacity:.4;cursor:not-allowed}
.spk[data-ob][data-ds] .sw-dot:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
.spk[data-ob][data-ds] .sz-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:8px}
.spk[data-ob][data-ds] .sz-box{min-height:48px;padding:0 6px;background:var(--bg);border:1px solid var(--ln);border-radius:0;color:var(--ink);font-family:inherit;font-size:14px;font-weight:500;display:grid;place-items:center;cursor:pointer}
.spk[data-ob][data-ds] .sz-box:hover{border-color:var(--ink)}
.spk[data-ob][data-ds] .sz-box.on{background:var(--navy,var(--ink));border-color:var(--navy,var(--ink));color:#fff;font-weight:600}
.spk[data-ob][data-ds] .sz-box.so{color:var(--mut);background:var(--s2,#F4F7FA);border-color:var(--ln);text-decoration:line-through;cursor:not-allowed}
.spk[data-ob][data-ds] .sz-box:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
@media(max-width:640px){
  .spk[data-ob][data-ds] .sz-grid{grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
  .spk[data-ob][data-ds] .sz-box{min-height:46px}
  .spk[data-ob][data-ds] .sw-dot{width:36px;height:36px}
}

/* ================= 39) وجه العرض: متغير واحد بس للتبديل =================
   --spk-disp بيتغيّر في مكان واحد. عربي: Cairo 900 (بيتحمّل 900 بس ووقت ما اللغة عربي).
   إنجليزي: Fraunces. أي حاجة تانية (نصوص، أسماء منتجات، أسعار، أزرار، فورم، نافيجيشن) IBM Plex. */
.spk[data-ob][data-ds]{--spk-disp:'IBM Plex Sans Arabic'}
.spk[data-ob][data-ds][lang="en"]{--spk-disp:'Fraunces'}
.spk[data-ob][data-ds] .hero2-copy h1,
.spk[data-ob][data-ds] .pv h1,
.spk[data-ob][data-ds] .sh h2,
.spk[data-ob][data-ds] .sec>h2{font-family:var(--spk-disp),'IBM Plex Sans','IBM Plex Sans Arabic',sans-serif;font-weight:900;letter-spacing:0}
.spk[data-ob][data-ds][lang="en"] .hero2-copy h1,
.spk[data-ob][data-ds][lang="en"] .pv h1,
.spk[data-ob][data-ds][lang="en"] .sh h2,
.spk[data-ob][data-ds][lang="en"] .sec>h2{font-weight:500;letter-spacing:-.005em}
.spk[data-ob][data-ds][lang="en"] .hero2-copy h1{line-height:1.04}

/* ================= 40) الهيدر: شعار ← نافيجيشن ← أدوات، مفيش تراكب =================
   المشكلة اللي كانت: اللوجو كان position:absolute في النص، والنافيجيشن بيمشي تحته.
   دلوقتي flex عادي: اللوجو flex:0 0 auto، والنافيجيشن flex:1 مع min-width:0 وoverflow:hidden،
   فمستحيل يتعدى حدوده مهما ضاقت الشاشة. العناصر الزيادة بتتشال عند عروض معينة. */
.spk[data-ob][data-ds] .hd{background:var(--bg);border-bottom:1px solid var(--ln);box-shadow:none}
.spk[data-ob][data-ds] .hd::before{display:none}
.spk[data-ob][data-ds] .hd-in{position:static;display:flex;align-items:center;flex-wrap:nowrap;gap:clamp(12px,1.8vw,28px);height:76px;padding-block:0}
.spk[data-ob][data-ds] .hd .logo{position:static;inset:auto;transform:none;flex:0 0 auto;max-width:none;margin:0}
.spk[data-ob][data-ds] .hd .logo img{max-height:42px;max-width:170px}
.spk[data-ob][data-ds] .hd .logo span{font-size:17px;font-weight:700;letter-spacing:0}
.spk[data-ob][data-ds] .hd .nav{flex:1 1 auto;min-width:0;overflow:hidden;margin:0;gap:clamp(10px,1.4vw,24px);font-size:13px;font-weight:500;white-space:nowrap}
.spk[data-ob][data-ds] .hd .nav a{color:var(--ink);opacity:.86}
.spk[data-ob][data-ds] .hd .nav a:hover{opacity:1}
.spk[data-ob][data-ds] .hd .mg-b{background:none;border:0;padding:0;margin:0;font:inherit;font-weight:500;color:var(--ink);opacity:.86;display:inline-flex;align-items:center;gap:4px;cursor:pointer}
.spk[data-ob][data-ds] .hd .mg-b:hover{opacity:1}
.spk[data-ob][data-ds] .hd-acts{flex:0 0 auto;margin-inline-start:auto;gap:14px;padding:0;border:0;border-radius:0;background:none}
.spk[data-ob][data-ds] .hd .sbx{flex:0 1 240px;min-width:0}
.spk[data-ob][data-ds] .hd-acts .cartb{background:none;border:0;padding:0}
.spk[data-ob][data-ds] .hd-acts .lang-t{background:none;border:0;padding:0;margin:0;white-space:nowrap;font-size:12px;font-weight:500;letter-spacing:.06em;color:var(--ink);opacity:.86;cursor:pointer}
.spk[data-ob][data-ds] .hd-acts .lang-t:hover{opacity:1}
.spk[data-ob][data-ds] .hd-acts>*{width:auto;height:auto;min-width:0;padding:0;border:0;border-radius:0;background:none;flex:0 0 auto;overflow:visible}
.spk[data-ob][data-ds] .hd-acts>.mode{width:32px;height:32px;min-width:32px}
.spk[data-ob][data-ds] .hd-acts .lang-t{padding-inline-end:14px;border-inline-end:1px solid var(--ln2)}
.spk[data-ob][data-ds] .hd-acts .cartb{white-space:nowrap;gap:6px}
@media(max-width:1279px){
  .spk[data-ob][data-ds] .nav>:nth-child(n+6){display:none}
}
@media(max-width:1099px){
  .spk[data-ob][data-ds] .nav>:nth-child(n+4){display:none}
}
@media(max-width:899px){
  .spk[data-ob][data-ds] .nav{display:none}
}
/* الإنجليزي أعرض (كابيتال + تتبيع)، فبيقصّ أبدر */
@media(max-width:1439px){
  .spk[data-ob][data-ds][lang="en"] .nav>:nth-child(n+6){display:none}
}
@media(max-width:1199px){
  .spk[data-ob][data-ds][lang="en"] .nav>:nth-child(n+4){display:none}
}
@media(max-width:959px){
  .spk[data-ob][data-ds][lang="en"] .nav{display:none}
}

/* ================= 41) هيرو تايبوجرافي: عنوان واحد كبير في النص ================= */
.spk[data-ob][data-ds] .hero3{padding:clamp(44px,7vw,104px) 0 clamp(40px,6vw,88px);text-align:center}
.spk[data-ob][data-ds] .hero3 h1{font-family:var(--spk-disp),'IBM Plex Sans','IBM Plex Sans Arabic',sans-serif;font-weight:900;font-size:clamp(28px,5.2vw,62px);line-height:1.08;letter-spacing:0;color:#0B0B0B;max-width:24ch;margin:0 auto;text-wrap:balance}
.spk[data-ob][data-ds] .hero3 p{margin:16px auto 0;max-width:44ch;font-size:15px;color:var(--mut)}
.spk[data-ob][data-ds] .hero3 .lnk{display:inline-block;margin-top:20px;font-size:13px;font-weight:600;color:var(--ink);text-decoration:none;border-bottom:1px solid currentColor;padding-bottom:2px}
@media(max-width:640px){
  .spk[data-ob][data-ds] .hero3{padding:34px 0 30px}
  .spk[data-ob][data-ds] .hero3 h1{font-size:clamp(25px,8.2vw,36px)}
  .spk[data-ob][data-ds] .hd-in{height:64px;gap:10px}
}


.spk[data-ob][data-ds] .ann.promo{background:var(--c);color:#fff}
.spk[data-ob][data-ds] .ann.promo b{font-weight:700;letter-spacing:.06em}

/* ================= 44) هتدفع كام عند الباب + كمّل اللوك ================= */
.spk[data-ob][data-ds] .cod{margin:14px 0 0;padding:12px 14px;border:1px solid var(--ln);border-radius:12px;background:var(--card)}
.spk[data-ob][data-ds] .cod-t{display:block;margin-bottom:8px;font-size:13px;font-weight:600}
.spk[data-ob][data-ds] .cod-r{display:grid;grid-template-columns:1fr auto;gap:12px;align-items:end}
.spk[data-ob][data-ds] .cod-g{display:grid;gap:4px;font-size:11.5px;color:var(--mut)}
.spk[data-ob][data-ds] .cod-g .in{min-height:38px;font-size:13px}
.spk[data-ob][data-ds] .cod-s{display:grid;gap:2px;font-size:12px;color:var(--mut);text-align:end}
.spk[data-ob][data-ds] .cod-s b{color:var(--ink);font-weight:600}
.spk[data-ob][data-ds] .cod-tot{margin-top:2px;font-size:14px;font-weight:600;color:var(--ink)}
.spk[data-ob][data-ds] .cod-hint{margin:0;font-size:12.5px;line-height:1.5;color:var(--mut)}
.spk[data-ob][data-ds] .cod-est{color:var(--mut);font-weight:500}
.spk[data-ob][data-ds] .look{margin:14px 0 0;padding:10px 12px;border:1px solid var(--ln);border-radius:12px}
.spk[data-ob][data-ds] .look-t{display:block;margin-bottom:8px;font-size:11.5px;font-weight:600;letter-spacing:.02em;color:var(--mut)}
.spk[data-ob][data-ds] .look-r{display:flex;align-items:center;gap:10px}
.spk[data-ob][data-ds] .look-im{flex:none;width:52px;height:64px;border-radius:8px;overflow:hidden;background:var(--card)}
.spk[data-ob][data-ds] .look-im img{display:block;width:100%;height:100%;object-fit:cover}
.spk[data-ob][data-ds] .look-b{flex:1;min-width:0;display:grid;gap:2px}
.spk[data-ob][data-ds] .look-n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:500;color:var(--ink);text-decoration:none}
.spk[data-ob][data-ds] .look-p{font-size:12.5px;color:var(--mut)}
.spk[data-ob][data-ds] .look-a{flex:none;white-space:nowrap;text-decoration:none}
.spk[data-ob][data-ds] .look-so{flex:none;font-size:11.5px;color:var(--mut)}
@media(max-width:640px){
  .spk[data-ob][data-ds] .cod-r{grid-template-columns:1fr}
  .spk[data-ob][data-ds] .cod-s{text-align:start}
}

/* ================= 43) المقاس النافد: «بلّغني» + دليل المقاسات ================= */
.spk[data-ob][data-ds] .sz-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:6px}
.spk[data-ob][data-ds] .sz-head b{font-weight:600}
.spk[data-ob][data-ds] .sz-guide{background:none;border:0;padding:0;font-family:inherit;font-size:12px;font-weight:500;color:var(--ink);opacity:.8;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.spk[data-ob][data-ds] .sz-guide:hover{opacity:1}
.spk[data-ob][data-ds] .sz-cell{display:flex;flex-direction:column;gap:3px;min-width:0}
.spk[data-ob][data-ds] .sz-cell .sz-box{width:100%}
.spk[data-ob][data-ds] .sz-notify{background:none;border:0;padding:0;font-family:inherit;font-size:10.5px;font-weight:600;color:var(--ink);text-decoration:underline;text-underline-offset:2px;cursor:pointer;opacity:.9}
.spk[data-ob][data-ds] .sz-notify:hover{opacity:1}
.spk[data-ob][data-ds] .sa.sa-sz{position:relative;margin:10px 0 0;padding:12px;border-style:solid}
.spk[data-ob][data-ds] .sa.sa-sz form{display:grid;gap:8px}
.spk[data-ob][data-ds] .sa .sa-x{position:absolute;top:6px;inset-inline-end:8px;background:none;border:0;font-size:14px;line-height:1;color:var(--mut);cursor:pointer}
.spk[data-ob][data-ds] .szg-ov{position:fixed;inset:0;z-index:1200;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(8,20,30,.42)}
.spk[data-ob][data-ds] .szg-mod{width:min(440px,100%);max-height:80vh;overflow:auto;background:var(--bg);border:1px solid var(--ln);border-radius:16px;padding:16px}
.spk[data-ob][data-ds] .szg-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.spk[data-ob][data-ds] .szg-h b{font-size:15px}
.spk[data-ob][data-ds] .szg-x{background:none;border:0;font-size:16px;line-height:1;color:var(--mut);cursor:pointer;padding:4px}
.spk[data-ob][data-ds] .szg-t{width:100%;border-collapse:collapse;font-size:13px}
.spk[data-ob][data-ds] .szg-t th,.spk[data-ob][data-ds] .szg-t td{padding:8px 6px;border-bottom:1px solid var(--ln);text-align:start}
.spk[data-ob][data-ds] .szg-t th{font-size:11px;font-weight:600;color:var(--mut);letter-spacing:.02em}
.spk[data-ob][data-ds] .szg-t tr:last-child td{border-bottom:0}
.spk[data-ob][data-ds] .szg-t .szg-v{display:inline-block;direction:ltr;unicode-bidi:isolate}
.spk[data-ob][data-ds] .sz-low{margin:6px 0 0;font-size:12px;font-weight:600;color:var(--ink)}
.spk[data-ob][data-ds] .szg-u{display:inline-flex;gap:2px;margin:0 0 10px;padding:2px;border:1px solid var(--ln);border-radius:999px}
.spk[data-ob][data-ds] .szg-u button{background:none;border:0;border-radius:999px;padding:4px 10px;font-family:inherit;font-size:11.5px;font-weight:500;color:var(--mut);cursor:pointer}
.spk[data-ob][data-ds] .szg-u button.on{background:var(--ink);color:var(--bg)}

/* ================= 42) المقاس والقصّة: القياسات جوه شبكة المقاسات نفسها ================= */
.spk[data-ob][data-ds] .sz-legend{margin:0 0 6px;font-size:11px;color:var(--mut);letter-spacing:.02em}
.spk[data-ob][data-ds] .sz-box.has-m{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:58px;padding:6px 4px}
.spk[data-ob][data-ds] .sz-box .sz-m{font-size:10px;font-weight:500;letter-spacing:0;line-height:1.15;color:var(--mut);white-space:nowrap;direction:ltr;unicode-bidi:isolate}
.spk[data-ob][data-ds] .sz-box.on .sz-m{color:rgba(255,255,255,.85)}
.spk[data-ob][data-ds] .fit-line{margin-top:10px;font-size:13px;line-height:1.5}
.spk[data-ob][data-ds] .fit-line p{margin:0}
.spk[data-ob][data-ds] .fit-line b{font-weight:600;color:var(--ink)}
.spk[data-ob][data-ds] .fit-line .mut{margin-top:2px;font-size:12.5px;color:var(--mut)}

/* ================= 40) صفحة المنتج: المعرض على قد الشاشة =================
   الصورة الكبيرة كانت بتاخد الصفحة كلها، فالسعر وزر الطلب بيقعوا تحت الشاشة.
   على الكمبيوتر المعرض المرصوص محدود بارتفاع الشاشة بعد الهيدر وشريط الإعلان،
   وعلى الموبايل الصورة كاملة العرض بارتفاع ثابت تقريبًا. object-fit: contain عشان المنتج ما يتقصش. */
@media(min-width:1000px){
  .spk .gal-stack{max-height:none;overflow:visible}
  .spk .gs-i{aspect-ratio:1/1;overflow:hidden;background:var(--plate)}
  .spk .gs-i img{object-fit:contain}
}
@media(max-width:999px){
  .spk .gal-main{aspect-ratio:1/1;height:auto;max-height:46vh}
  .spk .gal-main img,.spk .gal-main .pc-face img{object-fit:contain}
}

/* ================= 41) شاشة عرض المنتجات بالكاروسيل =================
   القوس كان 94vh والكارت اللي تحته بيقع تحت الشاشة. الارتفاع بقى من ArcView نفسه
   (الباقي من الشاشة بعد اللي فوقه)، والكارت والقوس اتظبطوا يحلوا في المساحة دي. */
.spk .arc-card{top:var(--arc-top,24%)}
.spk .arc-ghost{display:none}
.spk .arc-buy{padding:8px 12px;gap:3px}
.spk .arc-buy h3{font-size:13.5px;margin:0;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.spk .arc-buy .ob-cnt{font-size:10px}
.spk .arc-buy .ob-price{font-size:16px}
.spk .arc-buy .rl-act{gap:8px}
.spk .arc-buy .rl-act button,.spk .arc-buy .ob-lnk{font-size:12px;padding:6px 10px}
.spk .arc-buy .ob-pick{margin:0;padding:0}
.spk .arc-buy .ob-lbl{display:none}
.spk .arc-buy .ob-sz button{padding:7px 6px;font-size:12.5px;min-width:44px;border-radius:9px}
.spk .arc-buy .ob-add{padding:9px 16px;font-size:13px}
.spk .arc-g{left:5%;right:5%;top:3%;height:82%}
.spk .wrap.sec.slim{padding:12px 0}
.spk .wrap.sec.slim .sh{margin-bottom:8px}
.spk .wrap.sec.slim .tabs{margin-bottom:8px}
.spk .wrap.sec.slim~.wrap.fb-bar{margin-bottom:6px}

/* ================= 42) عمود الخيارات في صفحة المنتج (ديسكتوب) =================
   المساحة بين بيانات المنتج وصورته كانت فاضية. الخيارات بقت هناك على شكل مربعات تحت بعض،
   والشكل القديم اللي جوّه عمود البيانات مخفي على الديسكتوب بس. الموبايل زي ما هو. */
.spk .optrail{display:none}
.spk .fit-desk{display:none}
@media(min-width:1000px){
  /* العمود بيتحسب من نفسه: فيه خيارات = عمود ضيق في النص، مفيش = الصورة تاخد المكان كله */
  .spk .pv:has(> .optrail){grid-template-columns:minmax(0,1.55fr) auto minmax(0,1fr)}
  .spk .pv:not(:has(> .optrail)){grid-template-columns:minmax(0,1.55fr) minmax(0,1fr)}
  .spk .optrail{display:flex;flex-direction:column;gap:14px;align-items:center;padding-top:4px;align-self:start;position:sticky;top:86px}
  .spk .ot-g{display:flex;flex-direction:column;align-items:center;gap:6px;max-width:76px}
  .spk .ot-n{font-size:10.5px;font-weight:700;color:var(--mut);max-width:76px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .spk .ot-list{display:flex;flex-direction:column;gap:8px}
  .spk .ot-sq{width:46px;height:46px;border-radius:12px;border:1px solid var(--ln);background:var(--card);color:var(--ink);display:grid;place-items:center;font:inherit;font-size:12px;font-weight:700;overflow:hidden;cursor:pointer;padding:0;transition:border-color .15s,box-shadow .15s,transform .15s}
  .spk .ot-sq img{width:100%;height:100%;object-fit:cover;display:block}
  .spk .ot-sq:hover:not(:disabled){transform:translateY(-1px)}
  .spk .ot-sq.on{border-color:var(--c);box-shadow:0 0 0 2px var(--c)}
  .spk .ot-sq.so{opacity:.35;cursor:not-allowed}
  .spk .ot-sq.so span{text-decoration:line-through}
  .spk .ot-guide{border:0;background:none;color:var(--c);font:inherit;font-size:10px;font-weight:700;cursor:pointer;padding:0;text-decoration:underline}
  .spk .opts-inline{display:none}
  .spk .fit-desk{display:block;margin-top:10px;font-size:13px;line-height:1.5}
  .spk .fit-desk p{margin:0}
  .spk .fit-desk b{font-weight:600;color:var(--ink)}
  .spk .fit-desk .mut{margin-top:2px;font-size:12.5px;color:var(--mut)}
}

/* ================= 43) ثيم «أدوات مطبخ»: ترتيب صفحة المنتج زي shop.com =================
   كله مشروط بـ data-p="shopcom" فمفيش أي ثيم تاني بيتأثر.
   الشمال: ثامبنيلز رأسية ← صورة مربعة كبيرة ← عمود الخيارات ← البيانات على اليمين. */
.spk[data-p="shopcom"] .kp-store{display:flex;align-items:center;gap:10px;margin-bottom:10px;font-size:13px;color:var(--mut)}
.spk[data-p="shopcom"] .kp-store img,.spk[data-p="shopcom"] .kp-logo{width:34px;height:34px;border-radius:999px;object-fit:cover;display:grid;place-items:center;background:var(--c);color:var(--onc);font-weight:800}
.spk[data-p="shopcom"] .kp-store b{color:var(--ink);font-size:14px}
.spk[data-p="shopcom"] .kp-rate{display:inline-flex;align-items:center;gap:4px;margin-inline-start:auto;font-size:12px}
.spk[data-p="shopcom"] .kp-badge{display:inline-block;margin:6px 0 2px;padding:4px 12px;border-radius:999px;background:color-mix(in srgb,#ef4444 14%,var(--bg));color:#b91c1c;font-size:12px;font-weight:800}
.spk[data-p="shopcom"] .kp-pills{display:flex;gap:10px;margin-top:10px}
.spk[data-p="shopcom"] .kp-pill{flex:1 1 0;border:1px solid var(--ln);background:var(--card);color:var(--ink);border-radius:999px;padding:9px 12px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}
.spk[data-p="shopcom"] .kp-pill.on{color:#b91c1c;border-color:color-mix(in srgb,#ef4444 40%,var(--ln))}
@media(min-width:1000px){
  /* الأعمدة من اليمين للشمال: بيانات (1) ← خيارات (2) ← صورة (3) ← ثامبنيلز (4) */
  /* صورة المنتج صغيرة كفاية إن الصورة + الاسم + السعر + زر الطلب يبانوا من غير سكرول على لابتوب */
  .spk[data-p="shopcom"] .pv{grid-template-columns:minmax(0,420px) 84px minmax(0,min(70vh,600px)) 66px;column-gap:18px;align-items:start;justify-content:center}
  .spk[data-p="shopcom"] .pv:not(:has(> .optrail)){grid-template-columns:420px minmax(0,1fr) 66px}
  .spk[data-p="shopcom"] .pv:not(:has(> .optrail)) .gal{grid-column:2/4}
  .spk[data-p="shopcom"] .info{grid-column:1;grid-row:1/span 2;position:static;max-height:none;overflow:visible;padding-inline-end:0}
  .spk[data-p="shopcom"] .optrail{grid-column:2;grid-row:1;position:static;padding-top:2px}
  .spk[data-p="shopcom"] .gal-main img{object-fit:contain;width:100%;height:100%}
  .spk[data-p="shopcom"] .gal{grid-column:3/5;grid-row:1;display:grid;grid-template-columns:minmax(0,1fr) 66px;gap:12px;align-items:start}
  .spk[data-p="shopcom"] .gal-mw{display:block;grid-column:1}
  .spk[data-p="shopcom"] .gal-stack{display:none}
  .spk[data-p="shopcom"] .gal-th{grid-column:2;grid-row:1;display:flex;flex-direction:column;gap:8px;margin-top:0;overflow:visible;max-height:none}
  .spk[data-p="shopcom"] .gal-th button{flex:0 0 auto;width:64px;height:64px}
  .spk[data-p="shopcom"] .gal-nav{grid-column:1;justify-content:center}
  .spk[data-p="shopcom"] .gal-main{max-width:100%!important;max-height:min(70vh,600px);aspect-ratio:1/1;height:auto;margin-inline:auto}
  /* أكورديون «الوصف» و«الدفع والشحن» بينزل تحت صورة المنتج في العمود الشمال، بدل آخر عمود البيانات.
     «الدفع عند الاستلام/توصيل لباب البيت» رجع آخر عمود البيانات تحت كارت المتجر. الموبايل زي ما هو. */
  .spk[data-ob][data-ds][data-p="shopcom"] .pv{row-gap:0}
  .spk[data-p="shopcom"] .pdp-below{grid-column:3/5;grid-row:2;display:grid;grid-template-columns:minmax(0,1fr) 66px;gap:12px;align-items:start}
  .spk[data-p="shopcom"] .pdp-below>*{grid-column:1;min-width:0;width:100%;max-width:min(70vh,600px);justify-self:center}
  .spk[data-p="shopcom"] .pv:not(:has(> .optrail)) .pdp-below{grid-column:2/4}
  /* عمود البيانات أضيق عموديًا (ديسكتوب بس): مسافات أقل بين الاسم/السعر/صندوق الدفع/الكمية/الأزرار
     عشان «اطلب الآن» و«أضف للسلة» يبانوا كاملين مع صورة كبيرة، من غير ما الشكل يبقى مضغوط. */
  .spk[data-p="shopcom"] .info .kp-store{margin-bottom:6px}
  .spk[data-p="shopcom"] .info>h1{margin-top:6px}
  .spk[data-p="shopcom"] .info .price{margin-top:6px;margin-bottom:2px}
  .spk[data-p="shopcom"] .info .cod{margin-top:8px;padding:10px 12px}
  .spk[data-p="shopcom"] .info .cod-t{margin-bottom:6px}
  .spk[data-p="shopcom"] .info>div:has(>.qty){margin:8px 0!important}
  .spk[data-p="shopcom"] .info .pdp-cta{gap:6px;margin-top:6px}
  .spk[data-p="shopcom"] .info .pdp-cta .b{min-height:46px;font-size:14.5px}
  .spk[data-p="shopcom"] .info .kp-pills{margin-top:8px}
  .spk[data-p="shopcom"] .info .kp-pill{padding:7px 10px;font-size:12.5px}
  .spk[data-p="shopcom"] .info .kp-shopcard{margin-top:8px;padding:8px 10px}
}
.spk[data-p="shopcom"] .kp-shopcard{display:flex;align-items:center;gap:10px;margin-top:12px;padding:10px 12px;border:1px solid var(--ln);border-radius:16px;background:var(--card);text-decoration:none;color:var(--ink)}
.spk[data-p="shopcom"] .kp-shopcard img,.spk[data-p="shopcom"] .kp-shopcard .kp-logo{width:36px;height:36px;border-radius:999px;object-fit:cover;display:grid;place-items:center;background:var(--c);color:var(--onc);font-weight:800;flex:none}
.spk[data-p="shopcom"] .kp-shopname{display:flex;flex-direction:column;gap:2px;min-width:0}
.spk[data-p="shopcom"] .kp-shopname b{font-size:13.5px;font-weight:800}
.spk[data-p="shopcom"] .kp-shopname small{font-size:11.5px;color:var(--mut)}
.spk[data-p="shopcom"] .kp-shopcard i{margin-inline-start:auto;font-style:normal;font-size:18px;color:var(--mut)}
.spk[data-p="shopcom"] .stk.kp-stk{gap:8px;padding:10px 12px;background:#fff;border-top:1px solid var(--ln);align-items:center}
.spk[data-p="shopcom"] .stk.kp-stk .num{font-size:15px;font-weight:800;flex:none;color:var(--ink)}
.spk[data-p="shopcom"] .stk.kp-stk .kp-ask{flex:none;display:grid;place-items:center;width:48px;height:44px;border-radius:12px;background:#141414;color:#fff;text-decoration:none;font-size:12px;font-weight:800}
.spk[data-p="shopcom"] .stk.kp-stk .b.p{flex:1;height:44px;border-radius:999px;background:var(--c);color:var(--onc);font-weight:800;font-size:14px}
@media(min-width:1000px){.spk[data-p="shopcom"] .stk.kp-stk{display:none}}

/* ================= 44) كارت المنتج: زر «عرض التفاصيل» على نفس الخط في كل صف =================
   الكارت عمود بارتفاع كامل، اسم المنتج محجوز له سطرين، والزر ملزوق في الآخر بـ margin-top:auto.
   بيشتغل في كل الثيمات وفي كل الشبكات (الرئيسية، صفحة المنتجات، المقترحة، المفضلة). */
.spk .pc{height:100%;flex:1 1 auto}
.spk .pc-b{flex:1 1 auto}
.spk .pc-t{min-height:calc(2 * 1.5em)}
.spk .pc .b,.spk .pc .b.p,.spk .pc .b.blk{margin-top:auto}
.spk .grid>div:has(>.pc){display:flex;flex-direction:column;min-width:0}
.spk .grid>a:has(>.pc){display:flex;flex-direction:column;min-width:0;text-decoration:none;color:inherit}
.spk .grid>div:has(>.pc)>.pc,.spk .grid>a:has(>.pc)>.pc{flex:1 1 auto}

/* ================= 45) لون شريط الإعلان من إعدادات المتجر =================
   بيتفعّل بس لما التاجر يختار لون (كلاس ann-custom)، وإلا كل ثيم بيلبس الشريط زي ما هو.
   الشريط الترويجي (كود أول طلب) مش داخل معاه. */
.spk.ann-custom .ann:not(.promo){background:var(--ann-bg);color:var(--ann-ink)}
.spk.ann-custom .ann:not(.promo) a{color:inherit}

/* ================= 47) نصوص الهوية بلون المتجر + الهيرو المخفي =================
   ١) اسم المتجر في الهيدر وعناوين الأقسام بلون المتجر الأساسي بدل الأسود.
   ٢) لما الهيرو يتخفي، أول قسم في الصفحة ياخد مكانه على طول من غير فراغ فوقه. */
.spk .hd .logo,.spk .hd .logo span{color:color-mix(in srgb,var(--c) 60%,var(--ink))!important}
.spk .sh h2{color:color-mix(in srgb,var(--c) 60%,var(--ink))!important}
.spk.hero-off main>.sec:first-child{padding-top:0}
@media (min-width:900px){.spk[data-ob][data-ds] .cat-im{aspect-ratio:4/3;max-height:240px}}
.spk[data-ob][data-ds] .co-fold{border:1px solid var(--ln);border-radius:10px;padding:0 10px;margin-bottom:10px}
.spk[data-ob][data-ds] .co-fold-h{cursor:pointer;padding:9px 0;font-weight:700;font-size:13px;list-style:none}
.spk[data-ob][data-ds] .co-fold[open] .co-fold-h{border-bottom:1px solid var(--ln);margin-bottom:6px}
`;
