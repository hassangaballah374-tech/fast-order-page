import nodemailer from 'nodemailer';

/* إرسال إيميلات المنصة (ترحيب، تفعيل...) عبر SMTP. السيرفر فقط.
   المتغيرات في Vercel: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM
   لو ناقصة: الدالة ترجع { ok:false, skipped:true } من غير ما توقف أي شيء. */
let tr = null;
export function mailReady() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.MAIL_FROM);
} 
export async function sendMail({ to, subject, html, text }) {
  if (!mailReady()) return { ok: false, skipped: true };
  if (!to) return { ok: false, error: 'no recipient' };
  try {
    if (!tr) {
      const port = Number(process.env.SMTP_PORT || 587);
      tr = nodemailer.createTransport({ host: process.env.SMTP_HOST, port, secure: port === 465, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
    }
    await tr.sendMail({ from: process.env.MAIL_FROM, to, subject, html, text });
    return { ok: true };
  } catch (e) {
    return { ok: false, error: String(e?.message || e).slice(0, 200) };
  }
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* قالب بسيط متجاوب. rtl للعربي */
export function layout({ rtl, title, lines, btn, foot }) {
  const dir = rtl ? 'rtl' : 'ltr';
  const body = lines.map((l) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.8;color:#1e293b">${l}</p>`).join('');
  const b = btn ? `<p style="margin:22px 0"><a href="${esc(btn.url)}" style="background:#0E8FC0;color:#fff;text-decoration:none;font-weight:700;padding:12px 26px;border-radius:12px;display:inline-block">${esc(btn.label)}</a></p>` : '';
  return `<!doctype html><html dir="${dir}"><body style="margin:0;background:#f1f5f9;padding:24px"><div dir="${dir}" style="max-width:520px;margin:auto;background:#fff;border-radius:18px;padding:28px;font-family:Tahoma,Arial,sans-serif;text-align:${rtl ? 'right' : 'left'}"><h2 style="margin:0 0 16px;font-size:20px;color:#0f172a">${esc(title)}</h2>${body}${b}<p style="margin:18px 0 0;font-size:12px;color:#94a3b8">${esc(foot || '')}</p></div></body></html>`;
}
export { esc };
