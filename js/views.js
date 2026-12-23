// Pantallas de la app. Cada función regresa HTML; app.js las pinta y atiende los clics (data-act).
import * as store from './store.js';
import * as C from './calc.js';
import { MESES, MESES_CORTO, TIPOS, CHECKS, CAPSULAS } from './seed.js';
import { esc, sheetHeader, todayISO, ICONOS } from './ui.js';

const { money, pct } = C;
const n = (v) => Number(v) || 0;
const COLORS = ['#72243E', '#993556', '#D4537E', '#ED93B1', '#F4C0D1'];

const catIcon = (id) => store.get(id)?.data.icon || 'ti-tag';
const catName = (id) => store.get(id)?.data.name || 'Sin categoría';
const accName = (id) => store.get(id)?.data.name || '—';

function monthSwitcher(st) {
  return `<div class="switcher">
    <button data-act="month" data-d="-1" aria-label="Mes anterior"><i class="ti ti-chevron-left"></i></button>
    <span>${MESES[st.month]} ${st.year}</span>
    <button data-act="month" data-d="1" aria-label="Mes siguiente"><i class="ti ti-chevron-right"></i></button></div>`;
}
const yearSwitcher = (st) => `<div class="switcher">
    <button data-act="year" data-d="-1" aria-label="Año anterior"><i class="ti ti-chevron-left"></i></button>
    <span>${st.year}</span>
    <button data-act="year" data-d="1" aria-label="Año siguiente"><i class="ti ti-chevron-right"></i></button></div>`;

const regBtn = `<button class="btn primary btn-reg" data-act="new-mov"><i class="ti ti-plus"></i> Registrar</button>`;

function kpi(label, value, sub = '', extra = '', cls = '') {
  return `<div class="card kpi ${cls}"><div class="lbl">${label}</div><div class="val">${value}</div>${extra}<div class="sub">${sub}</div></div>`;
}

function bar(real, meta) {
  const s = meta ? (real > meta ? 'over' : real >= meta ? 'full' : real >= meta * 0.8 ? 'near' : '') : (real > 0 ? 'over' : '');
  const w = meta ? Math.min(100, (real / meta) * 100) : (real > 0 ? 100 : 0);
  return `<div class="bar ${s}"><span style="width:${w.toFixed(1)}%"></span></div>`;
}

function movRow(m) {
  const d = m.data;
  const isIn = d.tipo === 'ingreso';
  const icon = d.tipo === 'gasto' ? catIcon(d.categoria) : TIPOS[d.tipo]?.icon;
  const title = d.desc || (d.tipo === 'gasto' ? catName(d.categoria) : TIPOS[d.tipo]?.label);
  const sub = d.tipo === 'gasto' ? `${catName(d.categoria)} · ${accName(d.cuenta)}` : `${TIPOS[d.tipo]?.label}${d.cuenta ? ' · ' + accName(d.cuenta) : ''}`;
  return `<button class="mov" data-act="edit-mov" data-id="${esc(m.id)}">
    <span class="cat-ico"><i class="ti ${esc(icon)}"></i></span>
    <span style="min-width:0"><div class="mov-t">${esc(title)}</div><div class="mov-s">${esc(sub)}</div></span>
    <span class="mov-a ${isIn ? 'in' : ''}">${isIn ? '+' : '−'}${money(d.monto, n(d.monto) % 1 ? 2 : 0)}</span></button>`;
}

function movList(movs) {
  if (!movs.length) return `<div class="empty"><i class="ti ti-receipt"></i>Aquí aparecerán tus movimientos.<br><button class="btn primary" style="margin-top:12px" data-act="new-mov"><i class="ti ti-plus"></i> Registrar el primero</button></div>`;
  let html = '', last = '';
  movs.forEach((m) => {
    if (m.data.fecha !== last) {
      last = m.data.fecha;
      const dt = new Date(last + 'T12:00:00');
      html += `<div class="day-h">${dt.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}</div>`;
    }
    html += movRow(m);
  });
  return html;
}

// ---------------- Panel del mes ----------------
export function panel(st) {
  const p = C.plan();
  const b = C.month(st.year, st.month);
  const debt = C.debts(st.year);
  const restante = p.metaGasto - b.gastos;
  const cats = C.categories();
  const shown = cats.filter((c) => n(c.data.meta) > 0 || (b.byCat[c.id] || 0) > 0);
  const hiddenCount = cats.length - shown.length;
  const sig = C.signals(st.year, st.month);
  const recent = C.movements(st.year).filter((m) => C.monthOf(m) === st.month).slice(0, 5);

  const parts = Object.entries(b.byCat).sort((a, c) => c[1] - a[1]);
  const top = parts.slice(0, 4);
  const rest = parts.slice(4).reduce((t, [, v]) => t + v, 0);
  if (rest > 0) top.push(['otros', rest]);
  let acc = 0;
  const stops = top.map(([, v], i) => { const a = acc; acc += v / (b.gastos || 1) * 100; return `${COLORS[i]} ${a}% ${acc}%`; });
  const donutBg = b.gastos ? `conic-gradient(${stops.join(',')})` : 'var(--soft)';

  return `
  <div class="topbar">
    <div><div class="eyebrow">Así va tu mes</div><h1 class="title">${MESES[st.month]} ${st.year}</h1></div>
    <div class="actions">${monthSwitcher(st)}${regBtn}</div>
  </div>
  <a class="card avail-link" href="#/presupuesto">${availability(C.budget(st.year, st.month))}<span class="small avail-go">Ver y editar mi presupuesto <i class="ti ti-chevron-right"></i></span></a>
  <div class="grid g4 section">
    ${kpi('<i class="ti ti-cash"></i> Depositado', money(b.ingresos), `Plan ${money(p.ingreso)}`)}
    ${kpi('<i class="ti ti-shopping-bag"></i> Gastado', money(b.gastos), `de ${money(p.metaGasto)} de tope`)}
    ${kpi('<i class="ti ti-wallet"></i> Te queda del tope', money(restante), restante < 0 ? 'Te pasaste del tope' : `${pct(p.metaGasto ? b.gastos / p.metaGasto : 0)} usado`, bar(b.gastos, p.metaGasto), 'accent')}
    ${kpi('<i class="ti ti-credit-card"></i> Deuda total', money(debt.total), debt.total < debt.inicial ? `<span class="ok">−${money(debt.inicial - debt.total)} desde enero</span>` : `Inicio ${money(debt.inicial)}`)}
  </div>
  <div class="grid split section">
    <div class="card">
      <div class="card-h"><h2 class="card-t">Topes por categoría</h2><span class="tiny muted">real / meta</span></div>
      ${shown.map((c) => {
        const real = b.byCat[c.id] || 0, meta = n(c.data.meta);
        return `<div class="cat-row"><span class="cat-ico"><i class="ti ${esc(c.data.icon)}"></i></span><div>
          <div class="cat-top"><b>${esc(c.data.name)}</b><span class="${real > meta ? 'danger' : ''}">${money(real)} / ${money(meta)}</span></div>${bar(real, meta)}</div></div>`;
      }).join('')}
      ${hiddenCount ? `<div class="tiny muted" style="margin-top:8px">${hiddenCount} categorías sin tope ni gastos este mes · <a href="#/ajustes">definir topes</a></div>` : ''}
    </div>
    <div class="stack">
      <div class="card">
        <div class="card-h"><h2 class="card-t">Distribución</h2></div>
        <div class="donut-wrap">
          <div class="donut" style="background:${donutBg}"><div class="donut-hole"><div><div style="font-weight:600;color:var(--p800);font-size:16px">${money(b.gastos)}</div><div class="tiny muted">gastado</div></div></div></div>
          <div class="legend">${top.length ? top.map(([id, v], i) => `<div><i class="sw" style="background:${COLORS[i]}"></i><span>${id === 'otros' ? 'Otras' : esc(catName(id))}</span><b style="margin-left:auto;font-weight:500">${pct(v / b.gastos)}</b></div>`).join('') : '<span class="muted">Sin gastos este mes</span>'}</div>
        </div>
      </div>
      <div class="card">
        <div class="card-h"><h2 class="card-t">Señales</h2></div>
        <div class="stack" style="gap:8px">${sig.length ? sig.map((s) => `<div class="signal ${s.level}"><i class="ti ${s.icon}"></i><span>${esc(s.text)}</span></div>`).join('') : '<div class="signal"><i class="ti ti-heart"></i><span>Todo en orden. Sigue así.</span></div>'}</div>
      </div>
    </div>
  </div>
  <div class="grid split section">
    <div class="card">
      <div class="card-h"><h2 class="card-t">Últimos movimientos</h2><a href="#/movs" class="small">Ver todos</a></div>
      ${movList(recent)}
    </div>
    <div class="card">
      <div class="card-h"><h2 class="card-t">Tu dinero del mes</h2></div>
      <table class="t">
        <tr><td>Ingresos registrados</td><td>${money(b.ingresos)}</td></tr>
        <tr><td>Gastos pagados con débito</td><td>${money(b.gastoDebito)}</td></tr>
        <tr><td>Compras con tarjeta</td><td>${money(b.comprasTC)}</td></tr>
        <tr><td>Pagos tarjeta y préstamo</td><td>${money(b.pagos)}</td></tr>
        <tr><td>Ahorro extra</td><td>${money(b.ahorro)}</td></tr>
        <tr class="tot"><td>Flujo de efectivo</td><td class="${b.flujo < 0 ? 'danger' : ''}">${money(b.flujo)}</td></tr>
      </table>
    </div>
  </div>`;
}

// ---------------- Movimientos ----------------
export function movs(st) {
  const f = st.filter;
  let list = C.movements(st.year);
  if (f.month !== 'all') list = list.filter((m) => C.monthOf(m) === Number(f.month));
  if (f.tipo !== 'all') list = list.filter((m) => m.data.tipo === f.tipo);
  if (f.q) {
    const q = f.q.toLowerCase();
    list = list.filter((m) => [m.data.desc, m.data.nota, catName(m.data.categoria), accName(m.data.cuenta)].join(' ').toLowerCase().includes(q));
  }
  const tot = (t) => list.filter((m) => m.data.tipo === t).reduce((s, m) => s + n(m.data.monto), 0);
  return `
  <div class="topbar">
    <div><div class="eyebrow">Tu diario de ${st.year}</div><h1 class="title">Movimientos</h1></div>
    <div class="actions">${yearSwitcher(st)}${regBtn}</div>
  </div>
  <div class="card" style="margin-bottom:12px">
    <div class="row2" style="margin-bottom:10px">
      <select class="input" data-act="filter" data-k="month" aria-label="Mes">
        <option value="all">Todo el año</option>
        ${MESES.map((m, i) => `<option value="${i}" ${String(f.month) === String(i) ? 'selected' : ''}>${m}</option>`).join('')}
      </select>
      <input class="input" type="search" placeholder="Buscar" value="${esc(f.q)}" data-act="search" aria-label="Buscar">
    </div>
    <div class="seg" role="tablist">
      ${[['all', 'Todos'], ['gasto', 'Gastos'], ['ingreso', 'Ingresos'], ['pago_tarjeta', 'Pagos TC'], ['pago_prestamo', 'Préstamo'], ['ahorro', 'Ahorro']].map(([k, l]) => `<button class="${f.tipo === k ? 'on' : ''}" data-act="filter" data-k="tipo" data-v="${k}">${l}</button>`).join('')}
    </div>
  </div>
  <div class="grid g3 m2" style="margin-bottom:6px">
    ${kpi('Gastos', money(tot('gasto')), `${list.filter((m) => m.data.tipo === 'gasto').length} movimientos`)}
    ${kpi('Ingresos', money(tot('ingreso')))}
    ${kpi('Pagos y ahorro', money(tot('pago_tarjeta') + tot('pago_prestamo') + tot('ahorro')), '', '', 'hide-m')}
  </div>
  ${movList(list)}`;
}

// ---------------- Año ----------------
export function anual(st) {
  const y = C.year(st.year);
  const p = C.plan();
  const tab = st.annualTab;
  const max = Math.max(p.metaGasto, ...y.months.map((b) => b.gastos), ...y.projected) || 1;
  const diff = y.gastoProyectado - y.gastoPlan;

  const chart = `<div class="chart">${y.months.map((b, i) => {
    const future = i > y.ref || (i === y.ref && !b.count);
    const real = b.gastos, proj = y.projected[i];
    const realBar = future ? `<span class="proj" style="height:${(proj / max) * 100}%" title="Proyección ${money(proj)}"></span>`
      : `<span class="real ${real > p.metaGasto ? 'over' : ''}" style="height:${(real / max) * 100}%" title="Real ${money(real)}"></span>`;
    return `<div class="chart-col ${i === y.cur ? 'cur' : ''}" data-act="go-month" data-m="${i}"><div class="chart-bars"><span class="plan" style="height:${(p.metaGasto / max) * 100}%" title="Plan ${money(p.metaGasto)}"></span>${realBar}</div><span class="m">${MESES_CORTO[i].slice(0, st.narrow ? 1 : 3)}</span></div>`;
  }).join('')}</div>`;

  let table = '';
  if (tab === 'meses') {
    table = `<table class="t"><tr><th>Mes</th><th>Ingreso</th><th>Gasto plan</th><th>Gasto real</th><th class="hide-m">Pagos deuda</th><th class="hide-m">Ahorro</th><th class="hide-m">Flujo</th><th>Estado</th></tr>
      ${y.months.map((b, i) => {
        const fut = !b.count && i > y.cur;
        const s = C.status(b.gastos, p.metaGasto);
        const pill = fut ? '<span class="pill future">Por venir</span>' : i === y.cur && st.year === new Date().getFullYear() ? '<span class="pill">En curso</span>' : `<span class="pill ${s}">${s === 'over' ? 'Excedido' : s === 'near' ? 'Al límite' : 'En rango'}</span>`;
        return `<tr class="click ${fut ? 'fut' : ''}" data-act="go-month" data-m="${i}"><td>${MESES[i]}</td><td>${money(b.ingresos || (fut ? p.ingreso : 0))}</td><td>${money(p.metaGasto)}</td><td>${fut ? money(y.projected[i]) : money(b.gastos)}</td><td class="hide-m">${money(b.pagos)}</td><td class="hide-m">${money(b.ahorro)}</td><td class="hide-m">${money(b.flujo)}</td><td>${pill}</td></tr>`;
      }).join('')}
      <tr class="tot"><td>Total</td><td>${money(y.ingresoReal)}</td><td>${money(y.gastoPlan)}</td><td>${money(y.gastoReal)}</td><td class="hide-m">${money(y.pagos)}</td><td class="hide-m">${money(y.ahorro)}</td><td class="hide-m">${money(y.flujo)}</td><td></td></tr></table>`;
  } else if (tab === 'quincenas') {
    const qs = C.quincenas(st.year);
    table = `<table class="t"><tr><th>Quincena</th><th>Ingreso plan</th><th>Ingreso real</th><th>Gasto plan</th><th>Gasto real</th><th class="hide-m">Margen plan</th><th class="hide-m">Flujo real</th></tr>
      ${qs.map((q) => `<tr class="${q.b.count ? '' : 'fut'}"><td>${MESES_CORTO[q.mi]} · ${q.q === 1 ? '1ª' : '2ª'}</td><td>${money(q.ingresoPlan)}</td><td>${money(q.b.ingresos)}</td><td>${money(q.gastoPlan)}</td><td class="${q.b.gastos > q.gastoPlan ? 'danger' : ''}">${money(q.b.gastos)}</td><td class="hide-m">${money(q.margen)}</td><td class="hide-m">${money(q.b.flujo)}</td></tr>`).join('')}</table>`;
  } else {
    const elapsed = Math.max(1, y.ref + 1);
    table = `<table class="t"><tr><th>Categoría</th><th>Meta / mes</th><th class="hide-m">Promedio real</th><th>Real ${st.year}</th><th>Meta anual</th><th>Diferencia</th></tr>
      ${C.categories().map((c) => {
        const real = y.months.reduce((t, b) => t + (b.byCat[c.id] || 0), 0);
        const metaA = n(c.data.meta) * 12;
        return `<tr><td>${esc(c.data.name)}</td><td>${money(c.data.meta)}</td><td class="hide-m">${money(real / elapsed)}</td><td>${money(real)}</td><td>${money(metaA)}</td><td class="${metaA - real < 0 ? 'danger' : ''}">${money(metaA - real)}</td></tr>`;
      }).join('')}
      <tr class="tot"><td>Total</td><td>${money(p.metaGasto)}</td><td class="hide-m">${money(y.gastoReal / elapsed)}</td><td>${money(y.gastoReal)}</td><td>${money(y.gastoPlan)}</td><td>${money(y.gastoPlan - y.gastoReal)}</td></tr></table>`;
  }

  return `
  <div class="topbar">
    <div><div class="eyebrow">Proyección anual</div><h1 class="title">Mi año ${st.year}</h1></div>
    <div class="actions">${yearSwitcher(st)}${regBtn}</div>
  </div>
  <div class="grid g4">
    ${kpi('Ingreso del año', money(y.ingresoPlan), `plan · ${money(y.ingresoReal)} registrado`)}
    ${kpi('Gasto del año', money(y.gastoReal), `de ${money(y.gastoPlan)} plan`)}
    ${kpi('Gasto proyectado a dic.', money(y.gastoProyectado), y.hasData ? `<span class="${diff > 0 ? 'danger' : 'ok'}">${diff > 0 ? '+' : '−'}${money(Math.abs(diff))} ${diff > 0 ? 'sobre' : 'bajo'} la meta</span>` : 'Según tu plan', '', 'accent')}
    ${kpi('Deuda a diciembre', money(y.deudaProyectada), 'al ritmo de pagos actual')}
  </div>
  <div class="card section">
    <div class="card-h"><h2 class="card-t">Gasto plan vs real</h2>
      <div class="key"><span><i style="background:var(--p100)"></i>Plan</span><span><i style="background:var(--p400)"></i>Real</span><span><i style="border:1.5px dashed var(--p200)"></i>Proyección</span></div></div>
    ${chart}
  </div>
  <div class="card section">
    <div class="seg" style="margin-bottom:12px">${[['meses', 'Meses'], ['quincenas', 'Quincenas'], ['categorias', 'Categorías']].map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-act="annual-tab" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="table-wrap">${table}</div>
    ${tab === 'meses' ? `<p class="tiny muted" style="margin:10px 0 0">Los meses por venir muestran la proyección: el promedio de tus meses completos, o tu plan si aún no hay datos. Toca un mes para abrir su panel.</p>` : ''}
  </div>`;
}

// ---------------- Tarjetas ----------------
export function tarjetas(st) {
  const d = C.debts(st.year);
  const p = C.plan();
  const msi = C.msiList();
  const cards = d.rows.filter((r) => r.a.data.tipo === 'tarjeta');
  const loans = d.rows.filter((r) => r.a.data.tipo === 'prestamo');
  const dispTC = cards.reduce((t, r) => t + Math.max(0, n(r.disponible)), 0);
  const cuotasMSI = msi.filter((m) => m.activo).reduce((t, m) => t + n(m.it.data.mensual), 0);
  const day = (v) => (v ? `día ${v}` : '—');

  return `
  <div class="topbar">
    <div><div class="eyebrow">Saldos estimados ${st.year}</div><h1 class="title">Tarjetas y préstamo</h1></div>
    <div class="actions"><button class="btn" data-act="new-account"><i class="ti ti-plus"></i> Cuenta</button>${regBtn}</div>
  </div>
  <div class="grid g4">
    ${kpi('Deuda total', money(d.total), `Inicio ${money(d.inicial)}`, '', 'accent')}
    ${kpi('Disponible en tarjetas', money(dispTC), 'No es dinero tuyo')}
    ${kpi('Cuotas al mes', money(p.cuotas), p.faltanCuotas ? '<span class="warn">Faltan cuotas por escribir</span>' : 'tarjetas + préstamo')}
    ${kpi('MSI activos', money(cuotasMSI), `${msi.filter((m) => m.activo).length} compra${msi.filter((m) => m.activo).length === 1 ? '' : 's'}`)}
  </div>
  <div class="grid g3 section cc-row">
    ${cards.map((r, i) => `<button class="cc c${i % 4}" data-act="edit-account" data-id="${esc(r.a.id)}">
      <div class="n"><span>${esc(r.a.data.name)}</span><i class="ti ti-pencil"></i></div>
      <div class="v">${money(r.saldo)}</div>
      <div class="bar"><span style="width:${Math.min(100, n(r.uso) * 100)}%"></span></div>
      <div class="f"><span>${r.uso != null ? pct(r.uso) + ' de ' + money(r.limite) : 'Sin límite'}</span><span>Corte ${day(r.a.data.corte)} · Pago ${day(r.a.data.pago)}</span></div>
    </button>`).join('')}
  </div>
  <div class="grid g2 section">
    <div class="card">
      <div class="card-h"><h2 class="card-t">Detalle</h2></div>
      <div class="table-wrap"><table class="t"><tr><th>Cuenta</th><th>Inicial</th><th>Compras</th><th>Abonos</th><th>Saldo</th><th>Cuota</th></tr>
      ${d.rows.map((r) => `<tr class="click" data-act="edit-account" data-id="${esc(r.a.id)}"><td>${esc(r.a.data.name)}</td><td>${money(r.a.data.saldo_inicial)}</td><td>${money(r.compras)}</td><td>${money(r.abonos)}</td><td><b>${money(r.saldo)}</b></td><td>${r.a.data.cuota == null || r.a.data.cuota === '' ? '<span class="pill near">Falta</span>' : money(r.a.data.cuota)}</td></tr>`).join('')}
      <tr class="tot"><td>Total</td><td>${money(d.inicial)}</td><td>${money(d.rows.reduce((t, r) => t + r.compras, 0))}</td><td>${money(d.rows.reduce((t, r) => t + r.abonos, 0))}</td><td>${money(d.total)}</td><td>${money(p.cuotas)}</td></tr></table></div>
      ${loans.map((r) => `<div class="note" style="margin-top:10px"><i class="ti ti-building-bank"></i><span>${esc(r.a.data.name)}: ${esc(r.a.data.nota || '')}</span></div>`).join('')}
      <p class="tiny muted" style="margin:10px 0 0">Estimación: saldo inicial + compras − abonos. No incluye intereses ni comisiones; siempre manda tu estado de cuenta.</p>
    </div>
    <div class="card">
      <div class="card-h"><h2 class="card-t">Compras a meses sin intereses</h2><button class="btn ghost" data-act="new-msi"><i class="ti ti-plus"></i> Agregar</button></div>
      ${msi.length ? msi.map((m) => `<button class="mov" data-act="edit-msi" data-id="${esc(m.it.id)}">
        <span class="cat-ico"><i class="ti ti-calendar-repeat"></i></span>
        <span style="min-width:0"><div class="mov-t">${esc(m.it.data.nombre)}</div><div class="mov-s">${esc(accName(m.it.data.cuenta))} · ${m.pagados} de ${n(m.it.data.meses)} pagados</div></span>
        <span class="right"><div class="mov-a">${money(m.it.data.mensual)}/mes</div><div class="tiny muted">${m.activo ? `faltan ${money(m.pendiente)}` : 'Terminado'}</div></span></button>`).join('')
        : '<div class="empty"><i class="ti ti-calendar-repeat"></i>Anota aquí cada compra a MSI para saber cuánto te comprometen al mes.</div>'}
      <p class="tiny muted" style="margin:6px 0 0">Informativo: las compras a MSI ya están dentro del saldo de tu tarjeta, no se suman dos veces.</p>
    </div>
  </div>`;
}

// ---------------- Presupuesto del mes ----------------
function availability(g) {
  const base = Math.max(g.ingreso.valor, g.noDisponible) || 1;
  const w = (v) => `width:${(Math.max(0, v) / base * 100).toFixed(1)}%`;
  const neg = g.disponible < 0;
  const label = g.cerrado ? (neg ? 'Te faltó en el mes' : 'Te sobró en el mes') : (neg ? 'Te falta para cubrir tu mes' : 'Disponible este mes');
  return `<div class="avail">
    <div class="avail-l">${label}</div>
    <div class="avail-v ${neg ? 'danger' : ''}">${money(Math.abs(g.disponible))}</div>
    <div class="avail-bar"><span class="u" style="${w(g.usado)}"></span><span class="a" style="${w(g.apartado)}"></span><span class="d" style="${w(g.disponible)}"></span></div>
    <div class="avail-k">
      <div><span><i class="u"></i>Ya usado</span><b>${money(g.usado)}</b></div>
      <div><span><i class="a"></i>Apartado</span><b>${money(g.apartado)}</b></div>
      <div><span><i class="d"></i>Disponible</span><b>${money(Math.max(0, g.disponible))}</b></div>
    </div></div>`;
}

export function presupuesto(st) {
  const g = C.budget(st.year, st.month);
  const mes = MESES[st.month].toLowerCase();
  const input = (group, id, r, label) => `<span class="bud-in">
      ${r.editado ? `<button class="icon-btn mini" data-act="budget-reset" data-group="${group}" data-id="${esc(id)}" aria-label="Volver a ${money(r.auto)} en ${esc(label)}" title="Volver a ${money(r.auto)}"><i class="ti ti-arrow-back-up"></i></button>` : ''}
      <input id="bud-${group}-${esc(id)}" class="input" type="number" inputmode="decimal" min="0" step="1" data-act="budget" data-group="${group}" data-id="${esc(id)}" value="${r.valor}" aria-label="Presupuesto de ${esc(label)}"></span>`;
  const row = (group, r, detail) => `<div class="bud-row">
      <span class="cat-ico"><i class="ti ${esc(r.icon)}"></i></span>
      <div class="bud-n"><b>${esc(r.name)}</b><div class="tiny muted">${esc(r.fuente)}</div></div>
      ${input(group, r.id, r, r.name)}
      <div class="bud-d">${bar(r.real, r.valor)}<div class="tiny ${r.real > r.valor ? 'danger' : 'muted'}">${detail}</div></div></div>`;
  const catDetail = (r) => (r.real > r.valor ? `Llevas ${money(r.real)}. Te pasaste por ${money(r.real - r.valor)}`
    : `Llevas ${money(r.real)}. ${g.cerrado ? 'Sobraron' : 'Te quedan'} ${money(r.valor - r.real)}`);
  const payDetail = (r) => `Pagaste ${money(r.real)}${r.cubierto ? `. ${money(r.cubierto)} ya contaban como gasto` : ''}${r.apartado ? `. Apartado ${money(r.apartado)}` : ''}`;

  return `
  <div class="topbar">
    <div><div class="eyebrow">Tu dinero, antes de gastarlo</div><h1 class="title">Presupuesto</h1></div>
    <div class="actions">${monthSwitcher(st)}${regBtn}</div>
  </div>
  <div class="grid split">
    <div class="card">
      <div class="card-h"><h2 class="card-t">Gastos de ${mes}</h2><button class="btn ghost" data-act="new-cat"><i class="ti ti-plus"></i> Categoría</button></div>
      ${g.cats.map((r) => row('cats', r, catDetail(r))).join('')}
      ${g.sinCategoria ? `<div class="bud-tot"><span>Sin categoría</span><span>${money(g.sinCategoria)} gastados</span></div>` : ''}
      <div class="bud-tot"><b>Total</b><b>${money(g.gastado)} de ${money(g.totalCats)}</b></div>
    </div>
    <div class="stack bud-side">
      <div class="card">${availability(g)}</div>
      <div class="card">
        <div class="card-h"><h2 class="card-t">Lo que entra</h2></div>
        <div class="bud-row"><span class="cat-ico"><i class="ti ti-cash"></i></span><div class="bud-n"><b>Ingreso del mes</b><div class="tiny muted">${esc(g.ingreso.fuente)}</div></div>${input('ingreso', '', g.ingreso, 'ingreso del mes')}</div>
      </div>
      <div class="card">
        <div class="card-h"><h2 class="card-t">Pagos y ahorro</h2></div>
        ${g.pagos.map((r) => row('pagos', r, payDetail(r))).join('')}
        ${row('ahorro', { ...g.ahorro, id: '', name: 'Ahorro extra', icon: 'ti-pig-money' }, `Llevas ${money(g.ahorro.real)}`).replace('tiny danger', 'tiny muted').replace('bar over', 'bar full')}
      </div>
      <div class="note"><i class="ti ti-info-circle"></i><span>Los montos se calculan con el promedio de lo que has registrado en meses anteriores. Si una categoría aún no tiene historial, usa tu tope. Cambia cualquiera: solo afecta a ${mes}. “Apartado” es lo que presupuestaste y todavía no gastas.</span></div>
      ${g.editado ? `<button class="btn" data-act="budget-reset-all"><i class="ti ti-arrow-back-up"></i> Volver a calcular ${mes}</button>` : ''}
    </div>
  </div>`;
}

// ---------------- Aprende ----------------
export function aprende(st) {
  const c = CAPSULAS[st.month];
  const chk = store.get(`chk-${st.year}-${st.month}`)?.data || {};
  const pr = C.capsuleProgress(st.year);
  const done = pr.porMes[st.month];
  return `
  <div class="topbar">
    <div><div class="eyebrow">Educación financiera</div><h1 class="title">Aprende</h1></div>
    <div class="actions">${monthSwitcher(st)}</div>
  </div>
  <div class="grid split">
    <div class="stack">
      <div class="lesson capsule">
        <div class="small muted">Cápsula de ${MESES[st.month].toLowerCase()}</div>
        <h2 class="q">${esc(c.titulo)}</h2>
        <p>${esc(c.texto)}</p>
      </div>
      <div class="card">
        <div class="card-h"><h2 class="card-t">Mi checklist</h2><span class="pill ${done === c.checks.length ? 'ok' : ''}">${done} de ${c.checks.length}</span></div>
        ${c.checks.map((t, k) => `<label class="check"><input type="checkbox" data-act="check" data-k="c${k}" ${chk[`c${k}`] ? 'checked' : ''}> ${esc(t)}</label>`).join('')}
      </div>
    </div>
    <div class="card">
      <div class="card-h"><h2 class="card-t">Mi avance ${st.year}</h2><b class="cap-pct">${pct(pr.progreso)}</b></div>
      <div class="bar"><span style="width:${(pr.progreso * 100).toFixed(1)}%"></span></div>
      <div class="tiny muted" style="margin:6px 0 10px">${pr.hechas} de ${pr.total} actividades hechas</div>
      ${CAPSULAS.map((x, i) => `<button class="cap-row ${i === st.month ? 'on' : ''}" data-act="cap-month" data-m="${i}"><span class="tiny muted">${MESES_CORTO[i]}</span><span>${esc(x.titulo)}</span><span class="tiny ${pr.porMes[i] === x.checks.length ? 'ok' : 'muted'}">${pr.porMes[i]}/${x.checks.length}</span></button>`).join('')}
    </div>
  </div>`;
}

// ---------------- Metas ----------------
export function metas(st) {
  const s = C.savings(st.year);
  const chk = store.get(`chk-${st.year}-${st.month}`)?.data || {};
  const capHechas = C.capsuleProgress(st.year).porMes[st.month];
  const dots = MESES_CORTO.map((m, i) => {
    const c = store.get(`chk-${st.year}-${i}`)?.data || {};
    const k = CHECKS.filter(([key]) => c[key]).length;
    return `<span class="l${k}" title="${MESES[i]}: ${k} de 4">${m[0]}</span>`;
  }).join('');

  return `
  <div class="topbar">
    <div><div class="eyebrow">Metas y pequeños hábitos</div><h1 class="title">Mis metas</h1></div>
    <div class="actions">${monthSwitcher(st)}</div>
  </div>
  <div class="grid g3">
    <div class="card">
      <div class="card-h"><h2 class="card-t">Colchón de tranquilidad</h2><button class="icon-btn" data-act="edit-goal" aria-label="Editar meta"><i class="ti ti-pencil"></i></button></div>
      <div class="ring" style="background:conic-gradient(var(--p400) ${s.progreso * 100}%, var(--soft) 0)"><div class="ring-in"><div><div style="font-size:22px;font-weight:600;color:var(--p800)">${pct(s.progreso)}</div><div class="tiny muted">de ${money(s.objetivo)}</div></div></div></div>
      <table class="t" style="margin-top:12px"><tr><td>Ahorro extra real</td><td><b>${money(s.extra)}</b></td></tr><tr><td>Falta</td><td>${money(s.falta)}</td></tr></table>
      <p class="tiny muted" style="margin:8px 0 0">Para un fondo de emergencia completo apunta a 3 a 6 meses de gastos esenciales reales.</p>
    </div>
    <div class="stack">
      <div class="card kpi accent"><div class="lbl"><i class="ti ti-building"></i> Fondo de nómina</div><div class="val">${money(s.nominaAnual)}</div><div class="sub">Proyección: ${money(s.nomina)} al mes × 12. No se suma a tu efectivo.</div></div>
      <a class="lesson lesson-link" href="#/aprende">
        <div class="small muted">Cápsula de ${MESES[st.month].toLowerCase()}</div>
        <div class="q">${esc(CAPSULAS[st.month].titulo)}</div>
        <div class="small">${capHechas} de ${CAPSULAS[st.month].checks.length} actividades hechas <i class="ti ti-chevron-right"></i></div>
      </a>
    </div>
    <div class="card">
      <div class="card-h"><h2 class="card-t">Check-in de ${MESES[st.month].toLowerCase()}</h2></div>
      ${CHECKS.map(([k, l]) => `<label class="check"><input type="checkbox" data-act="check" data-k="${k}" ${chk[k] ? 'checked' : ''}> ${l}</label>`).join('')}
      <div class="field" style="margin-top:10px"><label for="chk-nota">Mi nota del mes</label><textarea id="chk-nota" class="input" rows="2" data-act="check-text" data-k="nota" placeholder="Qué aprendí este mes">${esc(chk.nota || '')}</textarea></div>
      <div class="field"><label for="chk-premio">Recompensa gratis</label><input id="chk-premio" class="input" data-act="check-text" data-k="premio" placeholder="Una tarde de película en casa" value="${esc(chk.premio || '')}"></div>
      <div class="tiny muted" style="margin-bottom:6px">Tu año en hábitos</div>
      <div class="months-dots">${dots}</div>
    </div>
  </div>`;
}

// ---------------- Ajustes ----------------
export function ajustes(st) {
  const s = store.settings();
  const p = C.plan();
  const u = store.currentUser();
  const stt = store.status;
  const f = (k, label, step = '1') => `<div class="field"><label for="s-${k}">${label}</label><input id="s-${k}" class="input" type="number" inputmode="decimal" step="${step}" data-act="setting" data-k="${k}" value="${esc(s[k] ?? '')}"></div>`;

  return `
  <div class="topbar"><div><div class="eyebrow">Tu punto de partida y tu plan</div><h1 class="title">Ajustes</h1></div></div>
  <div class="grid g2">
    <div class="card">
      <div class="card-h"><h2 class="card-t">Lo que recibes</h2></div>
      <div class="row2">${f('quincena1', 'Depósito 1ª quincena')}${f('quincena2', 'Depósito 2ª quincena')}</div>
      <div class="row2">${f('ingreso_bruto', 'Ingreso antes del fondo')}${f('fondo_nomina', 'Fondo de ahorro / mes')}</div>
      <div class="row2">${f('meta_ahorro_extra', 'Ahorro extra / mes')}${f('colchon_objetivo', 'Objetivo del colchón')}</div>
      <div class="row2">${f('year', 'Año que controlas')}<div class="field"><label>Revisión</label><div class="input" style="background:var(--soft);border-color:var(--soft)">${n(s.ingreso_bruto) - n(s.fondo_nomina) - n(s.quincena1) - n(s.quincena2) === 0 ? '<span class="ok">Cuadra</span>' : '<span class="warn">No cuadra: ' + money(n(s.ingreso_bruto) - n(s.fondo_nomina) - n(s.quincena1) - n(s.quincena2)) + '</span>'}</div></div></div>
      <div class="note"><i class="ti ti-calculator"></i><span>Al mes: ${money(p.ingreso)} disponibles − ${money(p.metaGasto)} de topes − ${money(p.cuotas)} de cuotas − ${money(p.ahorroExtra)} de ahorro = <b>${money(p.sinAsignar)} sin asignar</b>.</span></div>
    </div>
    <div class="card">
      <div class="card-h"><h2 class="card-t">Mi plan · topes por categoría</h2><button class="btn ghost" data-act="new-cat"><i class="ti ti-plus"></i> Categoría</button></div>
      ${C.categories().map((c) => `<button class="mov" data-act="edit-cat" data-id="${esc(c.id)}">
        <span class="cat-ico"><i class="ti ${esc(c.data.icon)}"></i></span>
        <span style="min-width:0"><div class="mov-t">${esc(c.data.name)}</div><div class="mov-s">${esc(c.data.tipo || '')} · hoy ${money(c.data.hoy)}</div></span>
        <span class="mov-a">${n(c.data.meta) ? money(c.data.meta) : '<span class="pill near">Por definir</span>'}</span></button>`).join('')}
      <div class="note"><i class="ti ti-arrow-down-right"></i><span>Hoy gastas ${money(p.hoyGasto)}/mes; tu meta es ${money(p.metaGasto)}. Son ${money((p.hoyGasto - p.metaGasto) * 12)} al año que puedes redirigir.</span></div>
    </div>
  </div>
  <div class="grid g2 section">
    <div class="card">
      <div class="card-h"><h2 class="card-t">Cuentas y medios de pago</h2><button class="btn ghost" data-act="new-account"><i class="ti ti-plus"></i> Cuenta</button></div>
      ${C.accounts().map((a) => `<button class="mov" data-act="edit-account" data-id="${esc(a.id)}"><span class="cat-ico"><i class="ti ${{ tarjeta: 'ti-credit-card', prestamo: 'ti-building-bank', ahorro: 'ti-pig-money' }[a.data.tipo] || 'ti-wallet'}"></i></span><span style="min-width:0"><div class="mov-t">${esc(a.data.name)}</div><div class="mov-s">${{ tarjeta: 'Tarjeta de crédito', prestamo: 'Préstamo', ahorro: 'Ahorro', debito: 'Débito / efectivo' }[a.data.tipo] || ''}</div></span><i class="ti ti-chevron-right muted"></i></button>`).join('')}
    </div>
    <div class="stack">
      <div class="card">
        <div class="card-h"><h2 class="card-t">Sincronización</h2><span class="sync"><i class="dot ${stt.error ? 'err' : stt.syncing ? 'busy' : u ? 'ok' : ''}"></i>${u ? (stt.syncing ? 'Sincronizando' : stt.error ? 'Con error' : 'Al día') : 'Solo en este dispositivo'}</span></div>
        ${store.cloudConfigured()
          ? (u ? `<p class="small" style="margin-top:0">Sesión: <b>${esc(u.email)}</b>${stt.lastSync ? `<br><span class="muted">Última sincronización: ${new Date(stt.lastSync).toLocaleString('es-MX')}</span>` : ''}</p>
              ${stt.error ? `<div class="signal danger" style="margin-bottom:10px"><i class="ti ti-alert-circle"></i><span>${esc(stt.error)}</span></div>` : ''}
              <div class="actions"><button class="btn" data-act="sync-now"><i class="ti ti-refresh"></i> Sincronizar</button><button class="btn danger" data-act="sign-out"><i class="ti ti-logout"></i> Cerrar sesión</button></div>` : '')
          : `<p class="small muted" style="margin-top:0">Modo local: tus datos se guardan solo en este dispositivo. Cuando conectemos Supabase, todo lo que captures aquí se subirá a tu cuenta al iniciar sesión.</p>`}
      </div>
      <div class="card">
        <div class="card-h"><h2 class="card-t">Respaldo</h2></div>
        <div class="actions">
          <button class="btn" data-act="export-json"><i class="ti ti-download"></i> Respaldo</button>
          <button class="btn" data-act="export-csv"><i class="ti ti-table-export"></i> Movimientos a Excel (CSV)</button>
          <label class="btn"><i class="ti ti-upload"></i> Restaurar<input type="file" accept="application/json,.json" data-act="import-json" hidden></label>
        </div>
      </div>
      <div class="card">
        <div class="card-h"><h2 class="card-t">Instalar en tu celular</h2></div>
        <p class="small" style="margin:0;line-height:1.6"><b>iPhone:</b> abre la app en Safari → botón Compartir → “Agregar a pantalla de inicio”.<br><b>Android:</b> abre en Chrome → menú ⋮ → “Instalar app”.<br><b>Computadora:</b> en Chrome o Edge, ícono de instalar en la barra de direcciones.</p>
      </div>
    </div>
  </div>`;
}

export function mas() {
  return `<div class="topbar"><h1 class="title">Más</h1></div>
  <div class="card more-list">
    <a href="#/presupuesto"><span class="cat-ico"><i class="ti ti-calculator"></i></span>Presupuesto del mes<i class="ti ti-chevron-right"></i></a>
    <a href="#/aprende"><span class="cat-ico"><i class="ti ti-book"></i></span>Aprende: cápsulas y checklist<i class="ti ti-chevron-right"></i></a>
    <a href="#/tarjetas"><span class="cat-ico"><i class="ti ti-credit-card"></i></span>Tarjetas y préstamo<i class="ti ti-chevron-right"></i></a>
    <a href="#/metas"><span class="cat-ico"><i class="ti ti-target-arrow"></i></span>Metas y hábitos<i class="ti ti-chevron-right"></i></a>
    <a href="#/ajustes"><span class="cat-ico"><i class="ti ti-settings"></i></span>Ajustes, plan y respaldo<i class="ti ti-chevron-right"></i></a>
  </div>`;
}

export function auth(mode = 'in', msg = '') {
  return `<div class="auth"><div class="auth-card">
    <div class="auth-logo"><i class="ti ti-flower"></i></div>
    <h1 class="title" style="text-align:center;margin-bottom:4px">Mis gastos</h1>
    <p class="muted" style="text-align:center;margin:0 0 20px">${mode === 'in' ? 'Entra para ver tus datos en todos tus dispositivos.' : 'Crea tu acceso. Solo tú podrás ver tus datos.'}</p>
    <form class="card" data-form="auth" data-mode="${mode}" novalidate>
      <div class="field"><label for="a-email">Correo</label><input id="a-email" class="input" type="email" name="email" autocomplete="email" required></div>
      <div class="field"><label for="a-pass">Contraseña</label><input id="a-pass" class="input" type="password" name="password" autocomplete="${mode === 'in' ? 'current-password' : 'new-password'}" minlength="6" required></div>
      <div class="err" id="auth-err">${esc(msg)}</div>
      <button class="btn primary block" type="submit" style="margin-top:8px">${mode === 'in' ? 'Entrar' : 'Crear acceso'}</button>
      <button class="btn ghost block" type="button" data-act="auth-mode" data-v="${mode === 'in' ? 'up' : 'in'}" style="margin-top:6px">${mode === 'in' ? 'Es mi primera vez' : 'Ya tengo acceso'}</button>
    </form></div></div>`;
}

// ---------------- Hojas (formularios) ----------------
export function movSheet(st, m, draft) {
  const d = draft || m?.data || {};
  const tipo = st.draftTipo || d.tipo || 'gasto';
  const now = new Date();
  const defDate = now.getFullYear() === st.year && now.getMonth() === st.month ? todayISO() : `${st.year}-${String(st.month + 1).padStart(2, '0')}-01`;
  const accs = C.accounts();
  const cats = C.categories();
  const destinos = { pago_tarjeta: accs.filter((a) => a.data.tipo === 'tarjeta'), pago_prestamo: accs.filter((a) => a.data.tipo === 'prestamo'), ahorro: accs.filter((a) => a.data.tipo === 'ahorro') }[tipo];
  const medios = accs.filter((a) => a.data.tipo === 'debito' || a.data.tipo === 'tarjeta');
  const selCuenta = d.cuenta || (tipo === 'gasto' || tipo === 'ingreso' ? 'acc-debito' : destinos?.[0]?.id);

  return `${sheetHeader(m ? 'Editar movimiento' : 'Nuevo movimiento')}
  <form data-form="mov" data-id="${esc(m?.id || '')}" novalidate>
    <div class="seg" style="margin-bottom:14px">${Object.entries(TIPOS).map(([k, t]) => `<button type="button" class="${tipo === k ? 'on' : ''}" data-act="mov-tipo" data-v="${k}">${t.short}</button>`).join('')}</div>
    <input type="hidden" name="tipo" value="${tipo}">
    <input class="amount" name="monto" type="number" inputmode="decimal" step="0.01" min="0" placeholder="$0" value="${esc(d.monto ?? '')}" aria-label="Monto" autofocus>
    <div class="err" data-err="monto"></div>
    ${tipo === 'gasto' ? `<div class="field" style="margin-top:8px"><label>Categoría</label><div class="chips">${cats.map((c) => `<button type="button" class="chip ${d.categoria === c.id ? 'on' : ''}" data-act="pick" data-name="categoria" data-v="${esc(c.id)}"><i class="ti ${esc(c.data.icon)}"></i>${esc(c.data.name)}</button>`).join('')}</div><input type="hidden" name="categoria" value="${esc(d.categoria || '')}"><div class="err" data-err="categoria"></div></div>` : ''}
    ${destinos ? `<div class="field" style="margin-top:8px"><label>${tipo === 'ahorro' ? 'A dónde va' : '¿Qué pagaste?'}</label><div class="chips">${destinos.map((a) => `<button type="button" class="chip ${selCuenta === a.id ? 'on' : ''}" data-act="pick" data-name="cuenta" data-v="${esc(a.id)}">${esc(a.data.name)}</button>`).join('')}</div><input type="hidden" name="cuenta" value="${esc(selCuenta || '')}"><div class="err" data-err="cuenta"></div></div>` : ''}
    <div class="field"><label for="m-desc">¿En qué fue?</label><input id="m-desc" class="input" name="desc" maxlength="80" placeholder="${tipo === 'ingreso' ? 'Quincena' : tipo === 'gasto' ? 'Cafecito' : 'Pago del mes'}" value="${esc(d.desc || '')}"></div>
    <div class="row2">
      ${tipo === 'gasto' ? `<div class="field"><label for="m-cuenta">Pagué con</label><select id="m-cuenta" class="input" name="cuenta">${medios.map((a) => `<option value="${esc(a.id)}" ${selCuenta === a.id ? 'selected' : ''}>${esc(a.data.name)}</option>`).join('')}</select></div>` : tipo === 'ingreso' ? '<input type="hidden" name="cuenta" value="acc-debito">' : ''}
      <div class="field"><label for="m-fecha">Fecha</label><input id="m-fecha" class="input" type="date" name="fecha" value="${esc(d.fecha || defDate)}" required><div class="err" data-err="fecha"></div></div>
    </div>
    <div class="field"><label for="m-nota">Nota</label><input id="m-nota" class="input" name="nota" maxlength="140" value="${esc(d.nota || '')}"></div>
    ${tipo === 'gasto' ? '<div class="note" style="margin-bottom:12px"><i class="ti ti-info-circle"></i><span>Con tarjeta cuenta en tu presupuesto hoy, pero sale del banco cuando pagas la tarjeta. Ese pago regístralo como “Pago tarjeta”.</span></div>' : ''}
    ${tipo === 'pago_tarjeta' ? '<div class="note" style="margin-bottom:12px"><i class="ti ti-info-circle"></i><span>Esto baja tu deuda y sale de tu cuenta, pero no cuenta como gasto otra vez.</span></div>' : ''}
    <button class="btn primary block" type="submit">Guardar</button>
    ${m ? `<button class="btn danger block" type="button" data-act="del-mov" data-id="${esc(m.id)}" style="margin-top:8px"><i class="ti ti-trash"></i> Eliminar</button>` : ''}
  </form>`;
}

export function catSheet(c) {
  const d = c?.data || { icon: 'ti-tag', tipo: 'Flexible' };
  return `${sheetHeader(c ? 'Editar categoría' : 'Nueva categoría')}
  <form data-form="cat" data-id="${esc(c?.id || '')}" novalidate>
    <div class="field"><label for="c-name">Nombre</label><input id="c-name" class="input" name="name" maxlength="40" value="${esc(d.name || '')}" required autofocus><div class="err" data-err="name"></div></div>
    <div class="row2">
      <div class="field"><label for="c-meta">Meta / mes</label><input id="c-meta" class="input" type="number" inputmode="decimal" min="0" name="meta" value="${esc(d.meta ?? 0)}"></div>
      <div class="field"><label for="c-hoy">Hoy gastas / mes</label><input id="c-hoy" class="input" type="number" inputmode="decimal" min="0" name="hoy" value="${esc(d.hoy ?? 0)}"></div>
    </div>
    <div class="field"><label for="c-tipo">Tipo</label><select id="c-tipo" class="input" name="tipo">${['Esencial', 'Flexible', 'Por definir'].map((t) => `<option ${d.tipo === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <div class="field"><label>Ícono</label><div class="chips">${ICONOS.map((i) => `<button type="button" class="chip ${d.icon === i ? 'on' : ''}" data-act="pick" data-name="icon" data-v="${i}" aria-label="${i}"><i class="ti ${i}"></i></button>`).join('')}</div><input type="hidden" name="icon" value="${esc(d.icon)}"></div>
    <div class="field"><label for="c-nota">Nota</label><input id="c-nota" class="input" name="nota" maxlength="120" value="${esc(d.nota || '')}"></div>
    <button class="btn primary block" type="submit">Guardar</button>
    ${c ? `<button class="btn danger block" type="button" data-act="del-cat" data-id="${esc(c.id)}" style="margin-top:8px"><i class="ti ti-trash"></i> Eliminar categoría</button>` : ''}
  </form>`;
}

export function accountSheet(a) {
  const d = a?.data || { tipo: 'tarjeta' };
  const num = (k, label, ph = '') => `<div class="field"><label for="a-${k}">${label}</label><input id="a-${k}" class="input" type="number" inputmode="decimal" min="0" name="${k}" placeholder="${ph}" value="${esc(d[k] ?? '')}"></div>`;
  return `${sheetHeader(a ? 'Editar cuenta' : 'Nueva cuenta')}
  <form data-form="account" data-id="${esc(a?.id || '')}" novalidate>
    <div class="field"><label for="a-name">Nombre</label><input id="a-name" class="input" name="name" maxlength="40" value="${esc(d.name || '')}" required autofocus><div class="err" data-err="name"></div></div>
    <div class="field"><label for="a-tipo">Tipo</label><select id="a-tipo" class="input" name="tipo">${[['tarjeta', 'Tarjeta de crédito'], ['prestamo', 'Préstamo'], ['debito', 'Débito / efectivo'], ['ahorro', 'Ahorro']].map(([k, l]) => `<option value="${k}" ${d.tipo === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="row2">${num('limite', 'Límite (MXN)', 'Solo tarjetas')}${num('saldo_inicial', 'Saldo al empezar el año')}</div>
    <div class="row2">${num('cuota', 'Pago mensual', 'Pendiente')}${num('corte', 'Día de corte', '1-31')}</div>
    <div class="row2">${num('pago', 'Día límite de pago', '1-31')}<div></div></div>
    <div class="field"><label for="a-nota">Notas / condiciones</label><input id="a-nota" class="input" name="nota" maxlength="140" value="${esc(d.nota || '')}"></div>
    <button class="btn primary block" type="submit">Guardar</button>
    ${a && a.id !== 'acc-debito' ? `<button class="btn danger block" type="button" data-act="del-account" data-id="${esc(a.id)}" style="margin-top:8px"><i class="ti ti-trash"></i> Eliminar cuenta</button>` : ''}
  </form>`;
}

export function msiSheet(st, m) {
  const d = m?.data || { inicio: `${st.year}-01` };
  const cards = C.accounts().filter((a) => a.data.tipo === 'tarjeta');
  return `${sheetHeader(m ? 'Editar compra a MSI' : 'Nueva compra a MSI')}
  <form data-form="msi" data-id="${esc(m?.id || '')}" novalidate>
    <div class="field"><label for="x-nombre">Compra</label><input id="x-nombre" class="input" name="nombre" maxlength="60" value="${esc(d.nombre || '')}" placeholder="Celular" required autofocus><div class="err" data-err="nombre"></div></div>
    <div class="row2">
      <div class="field"><label for="x-cuenta">Tarjeta</label><select id="x-cuenta" class="input" name="cuenta">${cards.map((a) => `<option value="${esc(a.id)}" ${d.cuenta === a.id ? 'selected' : ''}>${esc(a.data.name)}</option>`).join('')}</select></div>
      <div class="field"><label for="x-precio">Precio original</label><input id="x-precio" class="input" type="number" inputmode="decimal" min="0" name="precio" value="${esc(d.precio ?? '')}"></div>
    </div>
    <div class="row2">
      <div class="field"><label for="x-mensual">Pago mensual</label><input id="x-mensual" class="input" type="number" inputmode="decimal" min="0" name="mensual" value="${esc(d.mensual ?? '')}" required><div class="err" data-err="mensual"></div></div>
      <div class="field"><label for="x-meses">Número de meses</label><input id="x-meses" class="input" type="number" inputmode="numeric" min="1" name="meses" value="${esc(d.meses ?? '')}" required><div class="err" data-err="meses"></div></div>
    </div>
    <div class="field"><label for="x-inicio">Primer pago</label><input id="x-inicio" class="input" type="month" name="inicio" value="${esc(d.inicio || '')}" required></div>
    <button class="btn primary block" type="submit">Guardar</button>
    ${m ? `<button class="btn danger block" type="button" data-act="del-msi" data-id="${esc(m.id)}" style="margin-top:8px"><i class="ti ti-trash"></i> Eliminar</button>` : ''}
  </form>`;
}

export function goalSheet() {
  const s = store.settings();
  return `${sheetHeader('Colchón de tranquilidad')}
  <form data-form="goal" novalidate>
    <div class="field"><label for="g-obj">Objetivo (MXN)</label><input id="g-obj" class="input" type="number" inputmode="decimal" min="0" name="colchon_objetivo" value="${esc(s.colchon_objetivo ?? '')}" autofocus></div>
    <div class="field"><label for="g-mes">Meta de ahorro extra al mes</label><input id="g-mes" class="input" type="number" inputmode="decimal" min="0" name="meta_ahorro_extra" value="${esc(s.meta_ahorro_extra ?? '')}"></div>
    <div class="note" style="margin-bottom:12px"><i class="ti ti-pig-money"></i><span>Tu ahorro cuenta cuando lo registras como “Ahorro extra” en un movimiento.</span></div>
    <button class="btn primary block" type="submit">Guardar</button>
  </form>`;
}
