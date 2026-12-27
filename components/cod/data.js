'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

/* توكن المستخدم من جلسة Supabase. في وضع التطوير المحلي مفيش توكن، والسيرفر
   بيشتغل بمالك محلي — عشان كده مش بنفشل لو Supabase مش متظبط. */
async function authToken() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return '';
  try {
    const mod = await import('../../lib/supabase');
    const { data } = await mod.supabase.auth.getSession();
    return data?.session?.access_token || '';
  } catch {
    return '';
  }
}

export async function api(path, { method = 'GET', body, raw } = {}) {
  const token = await authToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store' });
  if (raw) return res;
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  if (!res.ok || !data || data.ok === false) {
    const msg = (data && data.error) || `خطأ ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return data;
}

/* حالة عامة: مين داخل، ووضع التشغيل */
export function useSession() {
  const [state, setState] = useState({ loading: true, mode: '', user: null, error: '' });
  useEffect(() => {
    let alive = true;
    api('/api/cod/whoami')
      .then((d) => { if (alive) setState({ loading: false, mode: d.mode, user: d.user, error: '' }); })
      .catch((e) => { if (alive) setState({ loading: false, mode: '', user: null, error: e.message, status: e.status }); });
    return () => { alive = false; };
  }, []);
  return state;
}

export function useProjects() {
  const [state, setState] = useState({ loading: true, projects: [], settings: null, error: '' });
  const load = useCallback(async () => {
    try {
      const d = await api('/api/cod/projects');
      setState({ loading: false, projects: d.projects || [], settings: d.settings, error: '' });
      return d;
    } catch (e) {
      setState({ loading: false, projects: [], settings: null, error: e.message });
      return null;
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}

/* بيانات مشروع واحد + كل العمليات اللي بتحفظ */
export function useProject(id) {
  const [state, setState] = useState({ loading: true, error: '', project: null, settings: null, daily: [], deliveries: [], dismissed: [], accounts: [] });

  const load = useCallback(async () => {
    try {
      const [d, acc] = await Promise.all([
        api(`/api/cod/projects/${id}`),
        api(`/api/cod/accounts?project_id=${encodeURIComponent(id)}`).catch(() => ({ accounts: [] })),
      ]);
      setState({
        loading: false, error: '',
        project: d.project, settings: d.settings, daily: d.daily || [], deliveries: d.deliveries || [],
        dismissed: d.dismissed || [], accounts: acc.accounts || [],
      });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e.message }));
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const saveProject = useCallback(async (patch) => {
    const next = { ...(state.project || {}), ...patch };
    setState((s) => ({ ...s, project: next }));
    const d = await api(`/api/cod/projects/${id}`, { method: 'PATCH', body: { project: next } });
    setState((s) => ({ ...s, project: d.project }));
    return d.project;
  }, [id, state.project]);

  const addDaily = useCallback(async (row) => {
    const d = await api(`/api/cod/projects/${id}/daily`, { method: 'POST', body: { row } });
    await load();
    return d;
  }, [id, load]);

  const delDaily = useCallback(async (rowId) => {
    await api(`/api/cod/projects/${id}/daily?id=${encodeURIComponent(rowId)}`, { method: 'DELETE' });
    setState((s) => ({ ...s, daily: s.daily.filter((r) => r.id !== rowId) }));
  }, [id]);

  const importRows = useCallback(async (rows) => {
    const d = await api('/api/cod/import', { method: 'POST', body: { project_id: id, rows } });
    await load();
    return d;
  }, [id, load]);

  const addDeliveries = useCallback(async (payload) => {
    const d = await api(`/api/cod/projects/${id}/deliveries`, { method: 'POST', body: payload });
    await load();
    return d;
  }, [id, load]);

  const delDelivery = useCallback(async (rowId) => {
    await api(`/api/cod/projects/${id}/deliveries?id=${encodeURIComponent(rowId)}`, { method: 'DELETE' });
    setState((s) => ({ ...s, deliveries: s.deliveries.filter((r) => r.id !== rowId) }));
  }, [id]);

  const dismissAlert = useCallback(async (key) => {
    const d = await api(`/api/cod/projects/${id}/alerts`, { method: 'POST', body: { key } });
    setState((s) => ({ ...s, dismissed: d.dismissed || [] }));
  }, [id]);

  const generatePlan = useCallback(async () => {
    const d = await api(`/api/cod/projects/${id}/plan`, { method: 'POST' });
    setState((s) => ({ ...s, project: d.project }));
    return d;
  }, [id]);

  const saveSettings = useCallback(async (patch) => {
    const d = await api('/api/cod/settings', { method: 'PATCH', body: { settings: patch } });
    setState((s) => ({ ...s, settings: d.settings }));
    return d.settings;
  }, []);

  const reloadAccounts = useCallback(async () => {
    const acc = await api(`/api/cod/accounts?project_id=${encodeURIComponent(id)}`).catch(() => ({ accounts: [] }));
    setState((s) => ({ ...s, accounts: acc.accounts || [] }));
  }, [id]);

  return useMemo(
    () => ({ ...state, reload: load, saveProject, addDaily, delDaily, importRows, addDeliveries, delDelivery, dismissAlert, generatePlan, saveSettings, reloadAccounts }),
    [state, load, saveProject, addDaily, delDaily, importRows, addDeliveries, delDelivery, dismissAlert, generatePlan, saveSettings, reloadAccounts],
  );
}

export function useDebounced(value, ms = 400) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}
