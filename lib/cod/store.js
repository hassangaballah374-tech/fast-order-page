/* طبقة التخزين: كل قراءة وكتابة بتمر من هنا، من السيرفر بس.
   - supabase: الجداول cod_* بمفتاح service role (lib/supabaseAdmin.js).
   - local: ملف JSON على السيرفر، للتطوير المحلي بس (COD_LOCAL_STORE=1 ومن localhost).
   الاتنين بيتكلموا بنفس الواجهة، فالمنطق اللي فوقهم مكتوب مرة واحدة. */

import fs from 'fs';
import path from 'path';
import { adminClient } from '../supabaseAdmin';
import { projectFromRow, rowFromProject, normProject, normSettings, DEF_SET } from './defaults';

const TABLES = ['cod_projects', 'cod_daily', 'cod_deliveries', 'cod_alert_dismissals', 'cod_settings'];

/* ------------------------------ Supabase ------------------------------ */
function sbBackend(sb) {
  const match = (row, eq) => Object.keys(eq || {}).every((k) => String(row[k]) === String(eq[k]));
  return {
    async select(table, eq = {}, opts = {}) {
      let q = sb.from(table).select(opts.columns || '*');
      Object.keys(eq).forEach((k) => { q = q.eq(k, eq[k]); });
      if (opts.order) q = q.order(opts.order, { ascending: opts.asc !== false });
      if (opts.limit) q = q.limit(opts.limit);
      const { data, error } = await q;
      if (error) throw new Error(error.message);
      return data || [];
    },
    async insert(table, row) {
      const { data, error } = await sb.from(table).insert(row).select('*');
      if (error) throw new Error(error.message);
      return (data || [])[0] || null;
    },
    async upsert(table, rows, onConflict) {
      if (!rows.length) return [];
      const { data, error } = await sb.from(table).upsert(rows, { onConflict, ignoreDuplicates: false }).select('*');
      if (error) throw new Error(error.message);
      return data || [];
    },
    async update(table, eq, patch) {
      let q = sb.from(table).update(patch);
      Object.keys(eq).forEach((k) => { q = q.eq(k, eq[k]); });
      const { data, error } = await q.select('*');
      if (error) throw new Error(error.message);
      return (data || [])[0] || null;
    },
    async remove(table, eq) {
      let q = sb.from(table).delete();
      Object.keys(eq).forEach((k) => { q = q.eq(k, eq[k]); });
      const { error } = await q;
      if (error) throw new Error(error.message);
      return true;
    },
    _match: match,
  };
}

/* --------------------------- محلي (تطوير) --------------------------- */
function localFile() {
  const dir = process.env.COD_LOCAL_STORE_PATH || '/tmp';
  return path.join(dir, 'cod-local-store.json');
}

function readLocal() {
  try {
    const raw = fs.readFileSync(localFile(), 'utf8');
    const o = JSON.parse(raw);
    TABLES.forEach((t) => { if (!o[t]) o[t] = []; });
    return o;
  } catch {
    const o = {};
    TABLES.forEach((t) => { o[t] = []; });
    return o;
  }
}

function writeLocal(o) {
  try {
    fs.mkdirSync(path.dirname(localFile()), { recursive: true });
    fs.writeFileSync(localFile(), JSON.stringify(o));
  } catch { /* التخزين المحلي للقراءة بس لو الملف مش قابل للكتابة */ }
}

const uid = () => 'loc-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

function localBackend() {
  const match = (row, eq) => Object.keys(eq || {}).every((k) => String(row[k]) === String(eq[k]));
  const run = async (fn) => {
    const db = readLocal();
    const out = fn(db);
    writeLocal(db);
    return out;
  };
  return {
    async select(table, eq = {}, opts = {}) {
      const db = readLocal();
      let rows = (db[table] || []).filter((r) => match(r, eq));
      if (opts.order) {
        const dir = opts.asc === false ? -1 : 1;
        rows = rows.slice().sort((a, b) => (String(a[opts.order]) < String(b[opts.order]) ? -dir : String(a[opts.order]) > String(b[opts.order]) ? dir : 0));
      }
      if (opts.limit) rows = rows.slice(0, opts.limit);
      return rows.map((r) => ({ ...r }));
    },
    async insert(table, row) {
      return run((db) => {
        const full = { id: row.id || uid(), created_at: new Date().toISOString(), ...row };
        db[table].push(full);
        return { ...full };
      });
    },
    async upsert(table, rows, onConflict) {
      const keys = String(onConflict || 'id').split(',');
      return run((db) => {
        const out = [];
        rows.forEach((row) => {
          const hit = db[table].find((r) => keys.every((k) => String(r[k]) === String(row[k])));
          if (hit) {
            Object.assign(hit, row);
            out.push({ ...hit });
          } else {
            const full = { id: row.id || uid(), created_at: new Date().toISOString(), ...row };
            db[table].push(full);
            out.push({ ...full });
          }
        });
        return out;
      });
    },
    async update(table, eq, patch) {
      return run((db) => {
        const hit = db[table].find((r) => match(r, eq));
        if (!hit) return null;
        Object.assign(hit, patch, { updated_at: new Date().toISOString() });
        return { ...hit };
      });
    },
    async remove(table, eq) {
      return run((db) => {
        const before = db[table].length;
        db[table] = db[table].filter((r) => !match(r, eq));
        /* حذف المشروع بيشيل كل حاجة تحته (زي on delete cascade) */
        if (table === 'cod_projects') {
          const pid = eq.id;
          if (pid) {
            ['cod_daily', 'cod_deliveries', 'cod_alert_dismissals'].forEach((t) => {
              db[t] = db[t].filter((r) => String(r.project_id) !== String(pid));
            });
          }
        }
        return db[table].length !== before;
      });
    },
    _match: match,
  };
}

/* ------------------------------- الواجهة ------------------------------- */
let cachedSb = null;

export function backend(mode) {
  if (mode === 'local') return localBackend();
  if (!cachedSb) cachedSb = sbBackend(adminClient());
  return cachedSb;
}

/* الإعدادات العامة */
export async function getSettings(ownerId, mode) {
  const db = backend(mode);
  const rows = await db.select('cod_settings', { owner_id: ownerId }, { limit: 1 });
  return normSettings(rows[0] ? rows[0].data : DEF_SET);
}

export async function saveSettings(ownerId, data, mode) {
  const db = backend(mode);
  const clean = normSettings(data);
  await db.upsert('cod_settings', [{ owner_id: ownerId, data: clean, updated_at: new Date().toISOString() }], 'owner_id');
  return clean;
}

/* المشاريع */
export async function listProjects(ownerId, mode) {
  const db = backend(mode);
  const rows = await db.select('cod_projects', { owner_id: ownerId }, { order: 'created_at', asc: false });
  return rows.map(projectFromRow);
}

export async function getProject(ownerId, id, mode) {
  const db = backend(mode);
  const rows = await db.select('cod_projects', { owner_id: ownerId, id }, { limit: 1 });
  return rows[0] ? projectFromRow(rows[0]) : null;
}

export async function createProject(ownerId, project, mode) {
  const db = backend(mode);
  const row = await db.insert('cod_projects', rowFromProject(normProject(project), ownerId));
  return projectFromRow(row);
}

export async function updateProject(ownerId, id, project, mode) {
  const db = backend(mode);
  const row = await db.update('cod_projects', { owner_id: ownerId, id }, rowFromProject(normProject(project), ownerId));
  return row ? projectFromRow(row) : null;
}

export async function deleteProject(ownerId, id, mode) {
  const db = backend(mode);
  return db.remove('cod_projects', { owner_id: ownerId, id });
}

/* سطور الإعلانات */
export async function listDaily(ownerId, projectId, mode, from) {
  const db = backend(mode);
  let rows = await db.select('cod_daily', { owner_id: ownerId, project_id: projectId }, { order: 'day', asc: false });
  if (from) rows = rows.filter((r) => String(r.day) >= String(from));
  return rows;
}

export async function upsertDaily(ownerId, projectId, rows, mode) {
  const db = backend(mode);
  const clean = rows.map((r) => ({
    owner_id: ownerId,
    project_id: projectId,
    day: r.day,
    ad: String(r.ad || '').slice(0, 120),
    angle: Number.isFinite(+r.angle) ? Math.trunc(+r.angle) : -1,
    spend: Math.max(0, +r.spend || 0),
    impr: Math.max(0, Math.trunc(+r.impr || 0)),
    v3: Math.max(0, Math.trunc(+r.v3 || 0)),
    v15: Math.max(0, Math.trunc(+r.v15 || 0)),
    clicks: Math.max(0, Math.trunc(+r.clicks || 0)),
    atc: Math.max(0, Math.trunc(+r.atc || 0)),
    orders: Math.max(0, Math.trunc(+r.orders || 0)),
    deliv: Math.max(0, Math.trunc(+r.deliv || 0)),
    ret: Math.max(0, Math.trunc(+r.ret || 0)),
    comments: Math.max(0, Math.trunc(+r.comments || 0)),
    likes: Math.max(0, Math.trunc(+r.likes || 0)),
    shares: Math.max(0, Math.trunc(+r.shares || 0)),
    purchase_value: Math.max(0, +r.purchase_value || 0),
    source: ['csv', 'api'].includes(r.source) ? r.source : 'manual',
  }));
  if (!clean.length) return [];
  return db.upsert('cod_daily', clean, 'project_id,day,ad');
}

export async function deleteDaily(ownerId, id, mode) {
  const db = backend(mode);
  return db.remove('cod_daily', { owner_id: ownerId, id });
}

/* سجل التوصيل */
export async function listDeliveries(ownerId, projectId, mode) {
  const db = backend(mode);
  return db.select('cod_deliveries', { owner_id: ownerId, project_id: projectId }, { order: 'day', asc: false });
}

export async function insertDeliveries(ownerId, projectId, rows, mode) {
  const db = backend(mode);
  const clean = rows.map((d) => ({
    owner_id: ownerId,
    project_id: projectId,
    day: d.day,
    status: ['delivered', 'returned', 'postponed', 'pending'].includes(d.status) ? d.status : 'pending',
    done_day: d.done_day && /^\d{4}-\d{2}-\d{2}$/.test(d.done_day) ? d.done_day : null,
    city: String(d.city || '').slice(0, 60),
    amount: Math.max(0, +d.amount || 0),
    courier: String(d.courier || '').slice(0, 60),
  }));
  const out = [];
  for (const row of clean) out.push(await db.insert('cod_deliveries', row));
  return out;
}

export async function deleteDelivery(ownerId, id, mode) {
  const db = backend(mode);
  return db.remove('cod_deliveries', { owner_id: ownerId, id });
}

/* إخفاء التنبيهات */
export async function listDismissals(ownerId, projectId, day, mode) {
  const db = backend(mode);
  const rows = await db.select('cod_alert_dismissals', { owner_id: ownerId, project_id: projectId, day });
  return rows.map((r) => r.alert_key);
}

export async function addDismissal(ownerId, projectId, day, key, mode) {
  const db = backend(mode);
  return db.upsert('cod_alert_dismissals', [{ owner_id: ownerId, project_id: projectId, day, alert_key: String(key).slice(0, 40) }], 'project_id,day,alert_key');
}

/* النسخة الاحتياطية */
export async function backup(ownerId, mode) {
  const db = backend(mode);
  const [projects, daily, deliveries, settings] = await Promise.all([
    db.select('cod_projects', { owner_id: ownerId }),
    db.select('cod_daily', { owner_id: ownerId }),
    db.select('cod_deliveries', { owner_id: ownerId }),
    db.select('cod_settings', { owner_id: ownerId }, { limit: 1 }),
  ]);
  return {
    app: 'cod-tracker',
    version: 1,
    exported_at: new Date().toISOString(),
    settings: settings[0] ? normSettings(settings[0].data) : normSettings(DEF_SET),
    projects: projects.map(projectFromRow),
    daily: daily.map((r) => ({
      project_id: r.project_id, day: r.day, ad: r.ad, angle: r.angle, spend: r.spend, impr: r.impr, v3: r.v3,
      v15: r.v15, clicks: r.clicks, atc: r.atc, orders: r.orders, deliv: r.deliv, ret: r.ret,
      comments: r.comments, likes: r.likes, shares: r.shares, source: r.source,
    })),
    deliveries: deliveries.map((r) => ({ project_id: r.project_id, day: r.day, status: r.status, done_day: r.done_day, city: r.city, amount: r.amount, courier: r.courier })),
  };
}

/* استرجاع: بيستبدل كل بيانات المستخدم بالنسخة اللي جاية (بعد تأكيد في الواجهة) */
export async function restore(ownerId, payload, mode) {
  if (!payload || payload.app !== 'cod-tracker' || !Array.isArray(payload.projects)) {
    throw new Error('الملف ده مش نسخة احتياطية من الأداة');
  }
  const db = backend(mode);
  const projects = payload.projects.slice(0, 200);
  const daily = Array.isArray(payload.daily) ? payload.daily.slice(0, 40000) : [];
  const deliveries = Array.isArray(payload.deliveries) ? payload.deliveries.slice(0, 40000) : [];

  /* بنمسح القديم الأول — عشان الاسترجاع يرجّع الحالة بالظبط */
  const old = await db.select('cod_projects', { owner_id: ownerId }, { columns: 'id' });
  for (const row of old) await db.remove('cod_projects', { owner_id: ownerId, id: row.id });

  if (payload.settings) await saveSettings(ownerId, payload.settings, mode);

  const idMap = {};
  for (const p of projects) {
    const created = await createProject(ownerId, { ...normProject(p), id: undefined }, mode);
    idMap[String(p.id)] = created.id;
  }
  /* كل صف بيتكتب تحت المشروع الجديد اللي اتعمل، والدفعات مقسومة بالمشروع */
  for (const [oldId, newId] of Object.entries(idMap)) {
    const rows = daily.filter((r) => String(r.project_id) === String(oldId));
    if (rows.length) await upsertDaily(ownerId, newId, rows, mode);
    const dels = deliveries.filter((r) => String(r.project_id) === String(oldId));
    if (dels.length) await insertDeliveries(ownerId, newId, dels, mode);
  }
  return { projects: Object.keys(idMap).length, daily: dailyRows.length, deliveries: deliveries.length };
}

/* ------------------------- حسابات Meta الإعلانية ------------------------- */

const publicAccount = (r) => ({
  id: r.id,
  project_id: r.project_id,
  label: r.label || '',
  ad_account_id: r.ad_account_id,
  token_hint: r.token_hint || '',
  status: r.status || 'active',
  last_sync_at: r.last_sync_at || null,
  last_sync_day: r.last_sync_day || null,
  last_sync_status: r.last_sync_status || null,
  last_sync_error: r.last_sync_error || '',
  last_sync_rows: r.last_sync_rows == null ? null : r.last_sync_rows,
});

export async function listAccounts(ownerId, mode, projectId) {
  const db = backend(mode);
  const eq = projectId ? { owner_id: ownerId, project_id: projectId } : { owner_id: ownerId };
  const rows = await db.select('cod_ad_accounts', eq, { order: 'created_at', asc: false });
  return rows.map(publicAccount);
}

/* للاستخدام الداخلي بس: بيرجّع التوكن المشفّر */
export async function getAccountRow(ownerId, id, mode) {
  const db = backend(mode);
  const rows = await db.select('cod_ad_accounts', { owner_id: ownerId, id }, { limit: 1 });
  return rows[0] || null;
}

export async function createAccount(ownerId, acc, mode) {
  const db = backend(mode);
  const row = await db.insert('cod_ad_accounts', {
    owner_id: ownerId,
    project_id: acc.project_id || null,
    label: String(acc.label || '').slice(0, 60),
    ad_account_id: acc.ad_account_id,
    token_enc: acc.token_enc,
    token_hint: acc.token_hint || '',
    status: 'active',
  });
  return publicAccount(row);
}

export async function updateAccount(ownerId, id, patch, mode) {
  const db = backend(mode);
  const clean = {};
  ['project_id', 'label', 'ad_account_id', 'token_enc', 'token_hint', 'status', 'last_sync_at', 'last_sync_day', 'last_sync_status', 'last_sync_error', 'last_sync_rows'].forEach((k) => {
    if (patch[k] !== undefined) clean[k] = patch[k];
  });
  const row = await db.update('cod_ad_accounts', { owner_id: ownerId, id }, clean);
  return row ? publicAccount(row) : null;
}

export async function deleteAccount(ownerId, id, mode) {
  const db = backend(mode);
  return db.remove('cod_ad_accounts', { owner_id: ownerId, id });
}

/* كل الحسابات لكل المستخدمين — للكرون اليومي بس */
export async function allAccounts(mode) {
  const db = backend(mode);
  return db.select('cod_ad_accounts', {}, { order: 'created_at', asc: true });
}

/* ---------- كتابة السطور بقواعد الأولوية ----------
   - سطر يدوي أو من CSV بيمسح سطر الـAPI اللي في نفس اليوم (عشان ميتحسبش مرتين،
     و«تصحيح المستخدم» بيكسب).
   - سطر من الـAPI مبيتكتبش على يوم فيه بيانات يدوية أو CSV. */
export async function saveDaily(ownerId, projectId, rows, mode) {
  if (!rows || !rows.length) return { saved: 0, skipped: 0 };
  const db = backend(mode);
  const existing = await db.select('cod_daily', { owner_id: ownerId, project_id: projectId });
  const manualDays = new Set(existing.filter((r) => r.source !== 'api').map((r) => String(r.day)));
  const apiDaysInBatch = new Set(rows.filter((r) => r.source === 'api').map((r) => String(r.day)));
  const manualDaysInBatch = new Set(rows.filter((r) => r.source !== 'api').map((r) => String(r.day)));

  const apiRows = rows.filter((r) => r.source === 'api' && !manualDays.has(String(r.day)) && !manualDaysInBatch.has(String(r.day)));
  const otherRows = rows.filter((r) => r.source !== 'api');

  /* الـAPI بيكتب على الأيام اللي مفيهاش تصحيح يدوي بس */
  const skipped = rows.length - apiRows.length - otherRows.length;

  /* تصحيح يدوي/CSV: بنشيل سطر الـAPI بتاع نفس اليوم */
  if (otherRows.length) {
    const kill = existing.filter((r) => r.source === 'api' && manualDaysInBatch.has(String(r.day)));
    for (const row of kill) await db.remove('cod_daily', { owner_id: ownerId, id: row.id });
  }

  const toWrite = apiRows.concat(otherRows);
  if (!toWrite.length) return { saved: 0, skipped };
  const saved = await upsertDaily(ownerId, projectId, toWrite, mode);
  return { saved: saved.length, skipped: skipped > 0 ? skipped : 0, apiDays: apiDaysInBatch.size };
}
