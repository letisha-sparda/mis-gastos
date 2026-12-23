import * as store from './store.js';
import * as V from './views.js';
import * as C from './calc.js';

import { toast, openSheet, closeSheet, download } from './ui.js';

const ROUTES = {
  panel: { view: V.panel, label: 'Panel', icon: 'ti-layout-dashboard' },
  presupuesto: { view: V.presupuesto, label: 'Presupuesto', icon: 'ti-calculator' },
  movs: { view: V.movs, label: 'Movimientos', icon: 'ti-receipt' },
  anual: { view: V.anual, label: 'Mi año', icon: 'ti-calendar-stats' },
  tarjetas: { view: V.tarjetas, label: 'Tarjetas', icon: 'ti-credit-card' },
  metas: { view: V.metas, label: 'Metas', icon: 'ti-target-arrow' },
  aprende: { view: V.aprende, label: 'Aprende', icon: 'ti-book' },
  ajustes: { view: V.ajustes, label: 'Ajustes', icon: 'ti-settings' },
  mas: { view: V.mas, label: 'Más', icon: 'ti-dots', hidden: true },
};

const saved = JSON.parse(sessionStorage.getItem('mg:view') || '{}');
const st = {
  route: 'panel',
  year: null,
  month: saved.month ?? null,
  annualTab: saved.annualTab || 'meses',
  filter: { month: 'all', tipo: 'all', q: '' },
  authMode: 'in',
  authMsg: '',
  draftTipo: null,
  narrow: false,
};
const app = document.getElementById('app');
const sheetBody = document.getElementById('sheet-body');

function defaults() {
  const s = store.settings();
  if (st.year == null) st.year = Number(saved.year) || Number(s.year) || new Date().getFullYear();
  if (st.month == null) {
    const now = new Date();
    st.month = now.getFullYear() === st.year ? now.getMonth() : 0;
  }
  if (!st.filterInit) { st.filter.month = String(st.month); st.filterInit = true; }
}

function persistView() {
  sessionStorage.setItem('mg:view', JSON.stringify({ year: st.year, month: st.month, annualTab: st.annualTab }));
}

function shell(content) {
  const u = store.currentUser();
  const s = store.status;
  const nav = Object.entries(ROUTES).filter(([, r]) => !r.hidden)
    .map(([k, r]) => `<a class="nav-item ${st.route === k ? 'on' : ''}" href="#/${k}"><i class="ti ${r.icon}"></i>${r.label}</a>`).join('');
  const moreOn = ['presupuesto', 'tarjetas', 'metas', 'aprende', 'ajustes', 'mas'].includes(st.route);
  const syncTxt = u ? (s.syncing ? 'Sincronizando…' : s.error ? 'Error al sincronizar' : s.online ? 'Sincronizado' : 'Sin señal · se sube después') : 'Modo local';
  return `<div class="shell">
    <aside class="side">
      <div class="brand"><div class="brand-mark"><i class="ti ti-flower"></i></div><div class="brand-name">Mis gastos</div></div>
      ${nav}
      <div class="side-foot"><span class="sync"><i class="dot ${s.error ? 'err' : s.syncing ? 'busy' : u && s.online ? 'ok' : ''}"></i>${syncTxt}</span></div>
    </aside>
    <main class="main">${content}</main>
    <nav class="tabbar">
      <a href="#/panel" class="${st.route === 'panel' ? 'on' : ''}"><i class="ti ti-layout-dashboard"></i>Panel</a>
      <a href="#/movs" class="${st.route === 'movs' ? 'on' : ''}"><i class="ti ti-receipt"></i>Movimientos</a>
      <button class="plus" data-act="new-mov" aria-label="Registrar movimiento"><i class="ti ti-plus"></i></button>
      <a href="#/anual" class="${st.route === 'anual' ? 'on' : ''}"><i class="ti ti-calendar-stats"></i>Mi año</a>
      <a href="#/mas" class="${moreOn ? 'on' : ''}"><i class="ti ti-dots"></i>Más</a>
    </nav>
  </div>`;
}

function render() {
  if (store.cloudConfigured() && !store.currentUser()) {
    app.innerHTML = V.auth(st.authMode, st.authMsg);
    return;
  }
  defaults();
  st.narrow = window.matchMedia('(max-width: 860px)').matches;
  const r = ROUTES[st.route] || ROUTES.panel;
  // Conservar el foco del buscador al volver a pintar.
  const active = document.activeElement;
  const keepSearch = active?.dataset?.act === 'search' ? active.selectionStart : null;
  // Y el del campo de presupuesto o ajuste al que se acaba de pasar.
  const keepId = active?.id && app.contains(active) ? active.id : null;
  const scroll = window.scrollY;
  app.innerHTML = shell(r.view(st));
  window.scrollTo(0, scroll);
  if (keepSearch != null) {
    const el = app.querySelector('[data-act="search"]');
    el.focus(); el.setSelectionRange(keepSearch, keepSearch);
  } else if (keepId) document.getElementById(keepId)?.focus({ preventScroll: true });
}

function route() {
  const r = (location.hash.replace(/^#\/?/, '') || 'panel').split('?')[0];
  const prev = st.route;
  st.route = ROUTES[r] ? r : 'panel';
  if (prev !== st.route) window.scrollTo(0, 0);
  render();
}

// ---------- Formularios ----------
const num = (v) => (v === '' || v == null ? null : Number(v));

function showErrors(form, errs) {
  form.querySelectorAll('[data-err]').forEach((el) => { el.textContent = errs[el.dataset.err] || ''; });
  return Object.keys(errs).length === 0;
}

function submitForm(form) {
  const fd = Object.fromEntries(new FormData(form).entries());
  const id = form.dataset.id || undefined;
  switch (form.dataset.form) {
    case 'mov': {
      const monto = num(fd.monto);
      const errs = {};
      if (!monto || monto <= 0) errs.monto = 'Escribe un monto mayor a cero.';
      if (!fd.fecha) errs.fecha = 'Elige la fecha.';
      if (fd.tipo === 'gasto' && !fd.categoria) errs.categoria = 'Elige una categoría.';
      if (['pago_tarjeta', 'pago_prestamo', 'ahorro'].includes(fd.tipo) && !fd.cuenta) errs.cuenta = 'Elige a qué cuenta va.';
      if (!showErrors(form, errs)) return;
      const prev = id ? store.get(id)?.data : null;
      store.put('movement', {
        tipo: fd.tipo, monto: Math.round(monto * 100) / 100, fecha: fd.fecha,
        categoria: fd.tipo === 'gasto' ? fd.categoria : null,
        cuenta: fd.cuenta || null, desc: fd.desc.trim(), nota: fd.nota.trim(),
        creado: prev?.creado || Date.now(),
      }, id);
      const y = Number(fd.fecha.slice(0, 4));
      if (y !== st.year) toast(`Guardado en ${y}. Estás viendo ${st.year}.`);
      else toast(id ? 'Movimiento actualizado' : 'Movimiento guardado');
      break;
    }
    case 'cat': {
      if (!showErrors(form, fd.name.trim() ? {} : { name: 'Escribe un nombre.' })) return;
      const prev = id ? store.get(id)?.data : null;
      store.put('category', { name: fd.name.trim(), meta: num(fd.meta) || 0, hoy: num(fd.hoy) || 0, tipo: fd.tipo, icon: fd.icon || 'ti-tag', nota: fd.nota.trim(), sort: prev?.sort ?? C.categories().length + 1 }, id);
      toast('Categoría guardada');
      break;
    }
    case 'account': {
      if (!showErrors(form, fd.name.trim() ? {} : { name: 'Escribe un nombre.' })) return;
      const prev = id ? store.get(id)?.data : null;
      store.put('account', { name: fd.name.trim(), tipo: fd.tipo, limite: num(fd.limite), saldo_inicial: num(fd.saldo_inicial) || 0, cuota: num(fd.cuota), corte: num(fd.corte), pago: num(fd.pago), nota: fd.nota.trim(), sort: prev?.sort ?? C.accounts().length + 1 }, id);
      toast('Cuenta guardada');
      break;
    }
    case 'msi': {
      const errs = {};
      if (!fd.nombre.trim()) errs.nombre = 'Escribe qué compraste.';
      if (!num(fd.mensual)) errs.mensual = 'Escribe el pago mensual.';
      if (!num(fd.meses)) errs.meses = 'Escribe los meses.';
      if (!showErrors(form, errs)) return;
      store.put('msi', { nombre: fd.nombre.trim(), cuenta: fd.cuenta, precio: num(fd.precio), mensual: num(fd.mensual), meses: num(fd.meses), inicio: fd.inicio }, id);
      toast('Compra a MSI guardada');
      break;
    }
    case 'goal':
      store.patch('settings', { colchon_objetivo: num(fd.colchon_objetivo) || 0, meta_ahorro_extra: num(fd.meta_ahorro_extra) || 0 });
      toast('Meta actualizada');
      break;
  }
  closeSheet();
}

async function submitAuth(form) {
  const fd = Object.fromEntries(new FormData(form).entries());
  const err = form.querySelector('#auth-err');
  if (!/^\S+@\S+\.\S+$/.test(fd.email)) { err.textContent = 'Escribe un correo válido.'; return; }
  if ((fd.password || '').length < 6) { err.textContent = 'La contraseña debe tener al menos 6 caracteres.'; return; }
  const btn = form.querySelector('[type=submit]');
  btn.disabled = true; btn.textContent = 'Un momento…';
  try {
    if (form.dataset.mode === 'up') {
      const res = await store.signUp(fd.email, fd.password);
      if (!res.session) {
        st.authMode = 'in';
        st.authMsg = 'Listo. Revisa tu correo para confirmar tu acceso y después entra aquí.';
        render();
      }
    } else {
      await store.signIn(fd.email, fd.password);
    }
  } catch (e) {
    const m = e.message || '';
    err.textContent = /Invalid login/i.test(m) ? 'Correo o contraseña incorrectos.' : /not confirmed/i.test(m) ? 'Aún no confirmas tu correo. Revisa tu bandeja.' : /registered/i.test(m) ? 'Ese correo ya tiene acceso. Entra con tu contraseña.' : 'No se pudo conectar. Intenta de nuevo.';
    btn.disabled = false; btn.textContent = form.dataset.mode === 'up' ? 'Crear acceso' : 'Entrar';
  }
}

// ---------- Acciones ----------
function setCheck(key, value) {
  const id = `chk-${st.year}-${st.month}`;
  const prev = store.get(id)?.data || {};
  store.put('checkin', { ...prev, [key]: value }, id);
}

// Guarda un monto del presupuesto del mes; null lo regresa al cálculo automático.
function setBudget(group, id, value) {
  const bid = C.budgetId(st.year, st.month);
  const data = { ...(store.get(bid)?.data || {}) };
  if (id) {
    data[group] = { ...(data[group] || {}) };
    if (value == null) delete data[group][id]; else data[group][id] = value;
  } else if (value == null) delete data[group];
  else data[group] = value;
  store.put('budget', data, bid);
}

function csv() {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['Fecha', 'Tipo', 'Categoría', '¿En qué fue?', 'Medio / destino', 'Monto', 'Nota']];
  C.movements(st.year).slice().reverse().forEach((m) => {
    const d = m.data;
    rows.push([d.fecha, { gasto: 'Gasto', ingreso: 'Ingreso', pago_tarjeta: 'Pago tarjeta', pago_prestamo: 'Pago préstamo', ahorro: 'Ahorro extra' }[d.tipo], store.get(d.categoria)?.data.name || '', d.desc, store.get(d.cuenta)?.data.name || '', d.monto, d.nota]);
  });
  return '\ufeff' + rows.map((r) => r.map(q).join(',')).join('\r\n');
}

function handleAct(el, ev) {
  const a = el.dataset.act;
  switch (a) {
    case 'close-sheet': closeSheet(); break;
    case 'month': {
      st.month += Number(el.dataset.d);
      if (st.month < 0) { st.month = 11; st.year--; }
      if (st.month > 11) { st.month = 0; st.year++; }
      persistView(); render(); break;
    }
    case 'year': st.year += Number(el.dataset.d); persistView(); render(); break;
    case 'go-month': st.month = Number(el.dataset.m); persistView(); location.hash = '#/panel'; break;
    case 'cap-month': st.month = Number(el.dataset.m); persistView(); render(); window.scrollTo(0, 0); break;
    case 'budget-reset': setBudget(el.dataset.group, el.dataset.id, null); toast('Monto calculado de nuevo'); break;
    case 'budget-reset-all':
      if (confirm('Se borran los montos que escribiste en este mes. ¿Volver a calcular?')) { store.put('budget', {}, C.budgetId(st.year, st.month)); toast('Presupuesto calculado de nuevo'); }
      break;
    case 'annual-tab': st.annualTab = el.dataset.v; persistView(); render(); break;
    case 'filter': if (el.tagName === 'BUTTON') { st.filter[el.dataset.k] = el.dataset.v; render(); } break;
    case 'new-mov': st.draftTipo = null; openSheet(V.movSheet(st)); break;
    case 'edit-mov': st.draftTipo = null; openSheet(V.movSheet(st, store.get(el.dataset.id))); break;
    case 'mov-tipo': {
      // Conservar lo escrito al cambiar de tipo.
      const form = el.closest('form');
      const fd = Object.fromEntries(new FormData(form).entries());
      const base = form.dataset.id ? store.get(form.dataset.id) : null;
      st.draftTipo = el.dataset.v;
      openSheet(V.movSheet(st, base, { ...(base?.data || {}), monto: fd.monto, desc: fd.desc, fecha: fd.fecha, nota: fd.nota, cuenta: null, categoria: fd.categoria || base?.data.categoria }));
      break;
    }
    case 'pick': {
      const form = el.closest('form');
      form.querySelector(`input[name="${el.dataset.name}"]`).value = el.dataset.v;
      el.parentElement.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === el));
      const e = form.querySelector(`[data-err="${el.dataset.name}"]`); if (e) e.textContent = '';
      break;
    }
    case 'del-mov':
      if (confirm('¿Eliminar este movimiento?')) { store.remove(el.dataset.id); closeSheet(); toast('Movimiento eliminado'); }
      break;
    case 'new-cat': openSheet(V.catSheet()); break;
    case 'edit-cat': openSheet(V.catSheet(store.get(el.dataset.id))); break;
    case 'del-cat': {
      const used = C.movements().some((m) => m.data.categoria === el.dataset.id);
      if (confirm(used ? 'Esta categoría tiene movimientos; quedarán como “Sin categoría”. ¿Eliminarla?' : '¿Eliminar esta categoría?')) { store.remove(el.dataset.id); closeSheet(); toast('Categoría eliminada'); }
      break;
    }
    case 'new-account': openSheet(V.accountSheet()); break;
    case 'edit-account': openSheet(V.accountSheet(store.get(el.dataset.id))); break;
    case 'del-account':
      if (confirm('¿Eliminar esta cuenta? Sus movimientos se conservan.')) { store.remove(el.dataset.id); closeSheet(); toast('Cuenta eliminada'); }
      break;
    case 'new-msi': openSheet(V.msiSheet(st)); break;
    case 'edit-msi': openSheet(V.msiSheet(st, store.get(el.dataset.id))); break;
    case 'del-msi':
      if (confirm('¿Eliminar esta compra a MSI?')) { store.remove(el.dataset.id); closeSheet(); toast('Compra eliminada'); }
      break;
    case 'edit-goal': openSheet(V.goalSheet()); break;
    case 'check': if (ev.type === 'change') setCheck(el.dataset.k, el.checked); break;
    case 'sync-now': store.sync().then(() => toast(store.status.error ? 'No se pudo sincronizar' : 'Sincronizado')); break;
    case 'sign-out': if (confirm('¿Cerrar sesión en este dispositivo?')) store.signOut(); break;
    case 'export-json': download(`mis-gastos-respaldo-${new Date().toISOString().slice(0, 10)}.json`, store.exportJSON()); break;
    case 'export-csv': download(`movimientos-${st.year}.csv`, csv(), 'text/csv;charset=utf-8'); break;
    case 'auth-mode': st.authMode = el.dataset.v; st.authMsg = ''; render(); break;
  }
}

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el || el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') return;
  ev.preventDefault();
  handleAct(el, ev);
});

document.addEventListener('change', (ev) => {
  const el = ev.target;
  const a = el.dataset?.act;
  if (a === 'check') handleAct(el, ev);
  else if (a === 'filter') { st.filter[el.dataset.k] = el.value; render(); }
  else if (a === 'budget') {
    const v = el.value === '' ? null : Number(el.value);
    if (!el.validity.valid && (v == null || v < 0)) { el.value = el.defaultValue; toast('Escribe un monto de cero o más'); return; }
    el.defaultValue = el.value;
    setBudget(el.dataset.group, el.dataset.id, v);
    toast(v == null ? 'Monto calculado de nuevo' : 'Guardado');
  } else if (a === 'setting') {
    el.defaultValue = el.value;
    const v = el.value === '' ? null : Number(el.value);
    store.patch('settings', { [el.dataset.k]: v });
    if (el.dataset.k === 'year' && v) { st.year = v; persistView(); }
    toast('Guardado');
  } else if (a === 'check-text') { el.defaultValue = el.value; setCheck(el.dataset.k, el.value.trim()); }
  else if (a === 'import-json' && el.files?.[0]) {
    el.files[0].text().then((t) => {
      if (!confirm('Esto agrega o reemplaza datos con los del respaldo. ¿Continuar?')) return;
      try { store.importJSON(t); toast('Respaldo restaurado'); } catch (e) { alert(e.message); }
    });
  }
});

let searchTimer;
document.addEventListener('input', (ev) => {
  if (ev.target.dataset?.act === 'search') {
    clearTimeout(searchTimer);
    const v = ev.target.value;
    searchTimer = setTimeout(() => { st.filter.q = v; render(); }, 200);
  }
});

document.addEventListener('submit', (ev) => {
  const form = ev.target.closest('form[data-form]');
  if (!form) return;
  ev.preventDefault();
  if (form.dataset.form === 'auth') submitAuth(form); else submitForm(form);
});

document.getElementById('sheet').addEventListener('click', (ev) => { if (ev.target.id === 'sheet') closeSheet(); });
window.addEventListener('hashchange', route);
window.matchMedia('(max-width: 860px)').addEventListener('change', render);

let pendingRender = false;
let pressing = false;
// No repintar a medio escribir (se perdería el texto) ni a medio toque (se perdería el clic).
const typing = () => {
  const el = document.activeElement;
  return Boolean(el && app.contains(el) && el.matches('input.input:not([type=search]), textarea') && el.value !== el.defaultValue);
};
function flush() {
  if (!pendingRender || pressing || typing()) return;
  pendingRender = false;
  render();
}
store.onChange(() => { pendingRender = true; requestAnimationFrame(flush); });
document.addEventListener('pointerdown', () => { pressing = true; }, true);
['pointerup', 'pointercancel'].forEach((t) => document.addEventListener(t, () => { pressing = false; setTimeout(flush, 0); }, true));
document.addEventListener('focusout', () => setTimeout(flush, 0));

(async function start() {
  app.innerHTML = '<div class="auth"><div class="auth-logo"><i class="ti ti-flower"></i></div></div>';
  await store.init();
  route();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('Sin modo offline', e));
  }
  document.title = 'Mis gastos';
})();
