// Capa de datos: todo vive primero en este dispositivo (funciona sin señal)
// y, si Supabase está configurado y hay sesión, se sincroniza con la nube.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { seedItems } from './seed.js';

const LOCAL_NS = 'mg:local';
let ns = LOCAL_NS;
let items = new Map();      // id -> { id, kind, data, deleted }
let pending = new Set();    // ids con cambios sin subir
let lastPull = null;        // ISO del último item recibido
let sb = null;              // cliente de Supabase
let user = null;
let syncing = false;
const listeners = new Set();
export const status = { mode: 'local', online: navigator.onLine, syncing: false, error: null, lastSync: null };

export const cloudConfigured = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const currentUser = () => user;
export const onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = () => listeners.forEach((fn) => fn());

function load() {
  items = new Map();
  pending = new Set();
  lastPull = null;
  try {
    const raw = JSON.parse(localStorage.getItem(ns) || 'null');
    if (raw) {
      raw.items.forEach((it) => items.set(it.id, it));
      pending = new Set(raw.pending || []);
      lastPull = raw.lastPull || null;
      status.lastSync = raw.lastSync || null;
    }
  } catch (e) { console.error('No se pudo leer el almacenamiento local', e); }
}

function save() {
  localStorage.setItem(ns, JSON.stringify({ items: [...items.values()], pending: [...pending], lastPull, lastSync: status.lastSync }));
}

function ensureSeed() {
  if (items.size) return;
  seedItems().forEach((it) => { items.set(it.id, { ...it, deleted: false }); pending.add(it.id); });
  save();
}

// ---------- Lectura ----------
export const all = (kind) => [...items.values()].filter((it) => it.kind === kind && !it.deleted);
export const get = (id) => { const it = items.get(id); return it && !it.deleted ? it : null; };
export const settings = () => get('settings')?.data || {};

// ---------- Escritura ----------
export function uid() {
  return (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
}

export function put(kind, data, id = uid()) {
  items.set(id, { id, kind, data, deleted: false });
  pending.add(id);
  save(); emit(); scheduleSync();
  return id;
}

export function patch(id, partial) {
  const it = items.get(id);
  if (!it) return;
  put(it.kind, { ...it.data, ...partial }, id);
}

export function remove(id) {
  const it = items.get(id);
  if (!it) return;
  items.set(id, { ...it, deleted: true });
  pending.add(id);
  save(); emit(); scheduleSync();
}

export function exportJSON() {
  return JSON.stringify({ app: 'mis-gastos', version: 1, exported: new Date().toISOString(), items: [...items.values()].filter((i) => !i.deleted) }, null, 2);
}

export function importJSON(text) {
  const parsed = JSON.parse(text);
  if (parsed.app !== 'mis-gastos' || !Array.isArray(parsed.items)) throw new Error('El archivo no es un respaldo de Mis gastos.');
  parsed.items.forEach((it) => {
    if (!it.id || !it.kind || typeof it.data !== 'object') return;
    items.set(it.id, { id: String(it.id), kind: String(it.kind), data: it.data, deleted: false });
    pending.add(String(it.id));
  });
  save(); emit(); scheduleSync();
}

// ---------- Nube ----------
let syncTimer = null;
function scheduleSync(delay = 800) {
  if (!user) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(sync, delay);
}

export async function sync() {
  if (!sb || !user || syncing || !navigator.onLine) return;
  syncing = true; status.syncing = true; status.error = null; emit();
  try {
    // 1) Subir cambios locales
    const ids = [...pending];
    if (ids.length) {
      const rows = ids.map((id) => items.get(id)).filter(Boolean)
        .map((it) => ({ id: it.id, kind: it.kind, data: it.data, deleted: !!it.deleted }));
      for (let i = 0; i < rows.length; i += 200) {
        const { error } = await sb.from('items').upsert(rows.slice(i, i + 200), { onConflict: 'user_id,id' });
        if (error) throw error;
      }
      ids.forEach((id) => pending.delete(id));
    }
    // 2) Bajar cambios de otros dispositivos
    let q = sb.from('items').select('id,kind,data,deleted,updated_at').order('updated_at', { ascending: true }).limit(5000);
    if (lastPull) q = q.gt('updated_at', lastPull);
    const { data, error } = await q;
    if (error) throw error;
    data.forEach((row) => {
      if (pending.has(row.id)) return; // hay una edición local más nueva esperando subir
      items.set(row.id, { id: row.id, kind: row.kind, data: row.data, deleted: row.deleted });
      lastPull = row.updated_at;
    });
    status.lastSync = new Date().toISOString();
    save();
  } catch (e) {
    console.error(e);
    status.error = e.message || String(e);
  } finally {
    syncing = false; status.syncing = false; emit();
  }
}

async function attachUser(u) {
  user = u;
  if (u) {
    const localSnapshot = { items: new Map(items), pending: new Set(pending) };
    const fromLocalMode = ns === LOCAL_NS;
    ns = 'mg:' + u.id;
    load();
    status.mode = 'cloud';
    // Primer inicio de sesión en este dispositivo: bajar lo que haya en la nube.
    await sync();
    if (!items.size) {
      // Nube vacía: subir lo capturado en modo local (o los datos de arranque).
      if (fromLocalMode && localSnapshot.items.size) {
        localSnapshot.items.forEach((it, id) => { items.set(id, it); pending.add(id); });
      } else {
        ensureSeed();
      }
      save();
      await sync();
    }
  } else {
    ns = LOCAL_NS;
    status.mode = 'local';
    load();
    ensureSeed();
  }
  emit();
}

export async function init() {
  window.addEventListener('online', () => { status.online = true; emit(); scheduleSync(0); });
  window.addEventListener('offline', () => { status.online = false; emit(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') scheduleSync(0); });

  if (!cloudConfigured()) { load(); ensureSeed(); return; }
  try {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
    const { data } = await sb.auth.getSession();
    await attachUser(data.session?.user || null);
    sb.auth.onAuthStateChange((_evt, session) => {
      const next = session?.user || null;
      if ((next?.id || null) !== (user?.id || null)) attachUser(next);
    });
    setInterval(() => scheduleSync(0), 60000);
  } catch (e) {
    console.error('No se pudo cargar Supabase; sigo en modo local.', e);
    status.error = 'Sin conexión con la nube';
    load(); ensureSeed();
  }
}

export async function signIn(email, password) {
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
}
export async function signUp(email, password) {
  const { data, error } = await sb.auth.signUp({ email, password });
  if (error) throw error;
  return data;
}
export async function signOut() {
  await sync();
  await sb.auth.signOut();
}
