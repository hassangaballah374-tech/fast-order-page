/* تشفير توكنات Meta. المفتاح من متغير بيئة COD_TOKEN_KEY (64 حرف hex أو base64 لـ32 بايت).
   AES-256-GCM: كل توكن بيتشفر بـIV عشوائي، والنتيجة بتتخزن في عمود واحد بالشكل:
   v1:<iv b64>:<tag b64>:<ciphertext b64>
   التوكن الخام مبيتخزنش في أي مكان، ومبيترجعش للعميل. */

import crypto from 'crypto';

function key() {
  const raw = String(process.env.COD_TOKEN_KEY || '').trim();
  if (!raw) throw new Error('COD_TOKEN_KEY مش متظبط على السيرفر');
  let buf;
  if (/^[0-9a-fA-F]{64}$/.test(raw)) buf = Buffer.from(raw, 'hex');
  else {
    buf = Buffer.from(raw, 'base64');
    if (buf.length !== 32) buf = crypto.createHash('sha256').update(raw).digest();
  }
  if (buf.length !== 32) throw new Error('COD_TOKEN_KEY لازم يكون 32 بايت');
  return buf;
}

export function tokenCryptoReady() {
  try { key(); return true; } catch { return false; }
}

export function encryptToken(plain) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([c.update(String(plain), 'utf8'), c.final()]);
  return ['v1', iv.toString('base64'), c.getAuthTag().toString('base64'), enc.toString('base64')].join(':');
}

export function decryptToken(blob) {
  const parts = String(blob || '').split(':');
  if (parts.length !== 4 || parts[0] !== 'v1') throw new Error('التوكن المشفّر تالف');
  const iv = Buffer.from(parts[1], 'base64');
  const tag = Buffer.from(parts[2], 'base64');
  const data = Buffer.from(parts[3], 'base64');
  const d = crypto.createDecipheriv('aes-256-gcm', key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(data), d.final()]).toString('utf8');
}

/* آخر 4 حروف للعرض بس، عشان المستخدم يعرف أنهي توكن */
export function tokenHint(plain) {
  const s = String(plain || '');
  return s.length >= 4 ? '••••' + s.slice(-4) : '••••';
}
