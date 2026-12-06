'use client';
import { useT } from '../I18n';
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useDash } from './ui';
import { trNow } from '../../lib/i18n';

/* قراءة وكتابة جدول مرتبط بالمتجر. كل التعديلات تتحفظ في Supabase فوراً ثم تتحدث الواجهة. */
export function useTable(table, { order = 'created_at', asc = false, limit = 1000, filter, gte } = {}) {
  const tx = useT();
  const { uid, say } = useDash();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const fkey = JSON.stringify(filter || {});
  const gkey = JSON.stringify(gte || {});

  const load = useCallback(async (silent) => {
    if (!uid) return;
    if (!silent) setLoading(true);
    let q = supabase.from(table).select('*').eq('store_id', uid);
    const f = JSON.parse(fkey);
    for (const [k, v] of Object.entries(f)) q = q.eq(k, v);
    for (const [k, v] of Object.entries(JSON.parse(gkey))) q = q.gte(k, v);
    if (order) q = q.order(order, { ascending: asc });
    const { data, error } = await q.limit(limit);
    if (error) { setErr(error.message); setRows([]); } else { setErr(''); setRows(data || []); }
    setLoading(false);
  }, [uid, table, order, asc, limit, fkey, gkey]);

  useEffect(() => { load(); }, [load]);

  /* الطلبات: تحديث تلقائي (realtime لو متاح + فحص كل 20 ثانية + عند الرجوع للتبويب) من غير ريفريش */
  useEffect(() => {
    if (table !== 'orders' || !uid) return undefined;
    const tick = () => { if (typeof document === 'undefined' || document.visibilityState === 'visible') load(true); };
    const t = setInterval(tick, 20000);
    document.addEventListener('visibilitychange', tick);
    let ch = null;
    try { ch = supabase.channel(`orders-live-${uid}-${Math.random().toString(36).slice(2, 7)}`).on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `store_id=eq.${uid}` }, () => load(true)).subscribe(); } catch { /* الفحص الدوري كفاية */ }
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick); if (ch) supabase.removeChannel(ch); };
  }, [table, uid, load]);

  const insert = async (row) => {
    const { data, error } = await supabase.from(table).insert([{ ...row, store_id: uid }]).select().single();
    if (error) { say(tx('تعذر الحفظ: {1}', [error.message])); return null; }
    setRows((r) => [data, ...r]);
    return data;
  };
  const update = async (id, patch) => {
    const { data, error } = await supabase.from(table).update(patch).eq('id', id).eq('store_id', uid).select().single();
    if (error) { say(tx('تعذر الحفظ: {1}', [error.message])); return null; }
    setRows((r) => r.map((x) => (x.id === id ? data : x)));
    return data;
  };
  const remove = async (id) => {
    const { error } = await supabase.from(table).delete().eq('id', id).eq('store_id', uid);
    if (error) { say(tx('تعذر الحذف: {1}', [error.message])); return false; }
    setRows((r) => r.filter((x) => x.id !== id));
    return true;
  };
  return { rows, setRows, loading, err, reload: () => load(false), refresh: () => load(true), insert, update, remove };
}

/* استدعاء API داخلي مع توكن المستخدم */
export async function api(path, body) {
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token || '';
  try {
    const res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body || {}) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok && !json.error) json.error = trNow('خطأ {1}', [res.status]);
    return json;
  } catch (e) {
    return { ok: false, error: trNow('تعذر الاتصال بالسيرفر') };
  }
}

/* ضغط الصورة قبل الرفع: أقصى عرض 1600px وصيغة WebP. يتخطى GIF وSVG والصور الصغيرة */
async function compressImage(file) {
  try {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 200 * 1024) return file;
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * scale));
    const h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    canvas.getContext('2d').drawImage(bmp, 0, 0, w, h);
    if (bmp.close) bmp.close();
    const blob = await new Promise((res) => canvas.toBlob(res, 'image/webp', 0.82));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' });
  } catch { return file; }
}

/* اختيار التاجر: ضغط الصور قبل الرفع (افتراضي: مفعّل). محفوظ في المتصفح */
export function getCompress() {
  try { return localStorage.getItem('spike_compress') !== '0'; } catch { return true; }
}
export function setCompress(on) {
  try { localStorage.setItem('spike_compress', on ? '1' : '0'); } catch { /* تجاهل */ }
}

/* رفع ملف إلى bucket اسمه store-assets داخل مجلد المتجر */
export async function uploadAsset(uid, original, folder = 'misc') {
  if (!original) throw new Error(trNow('لم يتم اختيار ملف'));
  if (original.size > 12 * 1024 * 1024) throw new Error(trNow('الحد الأقصى لحجم الملف 12MB'));
  const file = getCompress() ? await compressImage(original) : original;
  const ext = ((file.name.split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5)) || 'png';
  const path = `${uid}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from('store-assets').upload(path, file, { cacheControl: '31536000', upsert: false, contentType: file.type || undefined });
  if (error) throw new Error(error.message);
  const { data } = supabase.storage.from('store-assets').getPublicUrl(path);
  return { url: data.publicUrl, path, size: file.size, name: file.name, type: file.type };
}

export async function removeAsset(path) {
  if (!path) return;
  try { await supabase.storage.from('store-assets').remove([path]); } catch { /* تجاهل */ }
}

export function useInterval(fn, ms) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => { const t = setInterval(() => ref.current(), ms); return () => clearInterval(t); }, [ms]);
}

/* قراءة منتجات المتجر (تُستخدم في شاشات كثيرة) */
export function useProducts() {
  const t = useTable('products', { order: 'created_at', asc: false, limit: 2000 });
  const byId = {};
  t.rows.forEach((p) => { byId[String(p.id)] = p; });
  return { ...t, byId };
}

/* رفع فيديو الـ 360° (بدون ضغط). الحد 25MB، وكمان لازم يكون أقل من حد التخزين في Supabase على خطتك (الافتراضي 50MB). */
export async function uploadVideo(uid, file, folder = 'spin') {
  if (!file) throw new Error(trNow('لم يتم اختيار ملف'));
  if (!/^video\/(mp4|webm|quicktime)$/.test(file.type)) throw new Error(trNow('الفيديو لازم يكون MP4 أو WebM'));
  if (file.size > 25 * 1024 * 1024) throw new Error(trNow('الحد الأقصى لحجم الفيديو 25MB. قلّل المدة (3-6 ثواني) أو الدقة (720px).'));
  const ext = file.type === 'video/webm' ? 'webm' : file.type === 'video/quicktime' ? 'mov' : 'mp4';
  const path = `${uid}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from('store-assets').upload(path, file, { cacheControl: '31536000', upsert: false, contentType: file.type });
  if (error) throw new Error(/size|exceed|large/i.test(error.message) ? trNow('الفيديو أكبر من حد التخزين المسموح في Supabase. صغّره وجرب تاني.') : error.message);
  const { data } = supabase.storage.from('store-assets').getPublicUrl(path);
  return { url: data.publicUrl, path, size: file.size };
}
