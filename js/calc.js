// Todas las cuentas de la app. Misma lógica que el Excel:
// - "Gasto" cuenta en tu presupuesto aunque lo pagues con tarjeta.
// - "Pago tarjeta/préstamo" baja la deuda y sale del banco, pero NO es otro gasto.
// - El flujo de efectivo solo toma lo que entra o sale de tu cuenta de débito.
import * as store from './store.js';
import { CAPSULAS } from './seed.js';

const n = (v) => Number(v) || 0;

export const money = (v, dec = 0) => new Intl.NumberFormat('es-MX', {
  style: 'currency', currency: 'MXN', minimumFractionDigits: dec, maximumFractionDigits: dec,
}).format(Math.round(n(v) * 100) / 100);
export const pct = (v) => `${Math.round(n(v) * 100)}%`;

export const categories = () => store.all('category').sort((a, b) => n(a.data.sort) - n(b.data.sort));
export const accounts = () => store.all('account').sort((a, b) => n(a.data.sort) - n(b.data.sort));
export const debtAccounts = () => accounts().filter((a) => a.data.tipo === 'tarjeta' || a.data.tipo === 'prestamo');
export const isCard = (accId) => store.get(accId)?.data.tipo === 'tarjeta';

export const movements = (year) => store.all('movement')
  .filter((m) => !year || (m.data.fecha || '').startsWith(String(year)))
  .sort((a, b) => (b.data.fecha || '').localeCompare(a.data.fecha || '') || (b.data.creado || 0) - (a.data.creado || 0));

export const monthOf = (m) => Number((m.data.fecha || '').slice(5, 7)) - 1;
export const quincenaOf = (m) => (Number((m.data.fecha || '').slice(8, 10)) <= 15 ? 1 : 2);

export function plan() {
  const s = store.settings();
  const cats = categories();
  const metaGasto = cats.reduce((t, c) => t + n(c.data.meta), 0);
  const cuotas = debtAccounts().reduce((t, a) => t + n(a.data.cuota), 0);
  const ingreso = n(s.quincena1) + n(s.quincena2);
  return {
    ingreso, metaGasto, cuotas,
    ahorroExtra: n(s.meta_ahorro_extra),
    hoyGasto: cats.reduce((t, c) => t + n(c.data.hoy), 0),
    sinAsignar: ingreso - metaGasto - cuotas - n(s.meta_ahorro_extra),
    faltanCuotas: debtAccounts().some((a) => a.data.cuota == null || a.data.cuota === ''),
  };
}

function emptyBucket() {
  return { ingresos: 0, gastos: 0, pagos: 0, ahorro: 0, flujo: 0, comprasTC: 0, gastoDebito: 0, byCat: {}, count: 0 };
}

function addTo(b, m) {
  const d = m.data, monto = n(d.monto);
  b.count++;
  switch (d.tipo) {
    case 'ingreso': b.ingresos += monto; b.flujo += monto; break;
    case 'gasto':
      b.gastos += monto;
      b.byCat[d.categoria] = (b.byCat[d.categoria] || 0) + monto;
      if (isCard(d.cuenta)) b.comprasTC += monto; else { b.flujo -= monto; b.gastoDebito += monto; }
      break;
    case 'pago_tarjeta': case 'pago_prestamo': b.pagos += monto; b.flujo -= monto; break;
    case 'ahorro': b.ahorro += monto; b.flujo -= monto; break;
  }
}

export function month(year, mi) {
  const b = emptyBucket();
  movements(year).filter((m) => monthOf(m) === mi).forEach((m) => addTo(b, m));
  return b;
}

export function quincenas(year) {
  const s = store.settings(), p = plan();
  const out = [];
  for (let mi = 0; mi < 12; mi++) {
    for (const q of [1, 2]) {
      const b = emptyBucket();
      movements(year).filter((m) => monthOf(m) === mi && quincenaOf(m) === q).forEach((m) => addTo(b, m));
      const ingresoPlan = q === 1 ? n(s.quincena1) : n(s.quincena2);
      out.push({ mi, q, b, ingresoPlan, gastoPlan: p.metaGasto / 2, cuotasPlan: p.cuotas / 2, margen: ingresoPlan - p.metaGasto / 2 - p.cuotas / 2 - p.ahorroExtra / 2 });
    }
  }
  return out;
}

// Mes de referencia del año que se está viendo: el actual si es este año.
export function currentIndex(year) {
  const now = new Date();
  if (now.getFullYear() === year) return now.getMonth();
  if (now.getFullYear() > year) return 11;
  return -1; // año que aún no empieza
}

export function status(real, planned) {
  if (!planned) return real > 0 ? 'over' : 'ok';
  if (real > planned) return 'over';
  if (real >= planned * 0.9) return 'near';
  return 'ok';
}

export function year(y) {
  const p = plan();
  const months = Array.from({ length: 12 }, (_, mi) => month(y, mi));
  const cur = currentIndex(y);
  const lastWithData = months.reduce((last, b, i) => (b.count ? i : last), -1);
  const ref = Math.max(cur, lastWithData);
  const complete = months.filter((b, i) => i < ref && b.count);
  const avgGasto = complete.length ? complete.reduce((t, b) => t + b.gastos, 0) / complete.length : p.metaGasto;
  const avgPagos = complete.length ? complete.reduce((t, b) => t + b.pagos, 0) / complete.length : p.cuotas;
  const projected = months.map((b, i) => {
    if (i < ref) return b.gastos;
    if (i === ref) return Math.max(b.gastos, avgGasto);
    return avgGasto;
  });
  const debtNow = debts(y).total;
  const remaining = Math.max(0, 11 - Math.max(ref, 0));
  const tot = (k) => months.reduce((t, b) => t + b[k], 0);
  return {
    months, cur, ref, avgGasto,
    ingresoPlan: p.ingreso * 12, ingresoReal: tot('ingresos'),
    gastoPlan: p.metaGasto * 12, gastoReal: tot('gastos'),
    pagos: tot('pagos'), ahorro: tot('ahorro'), flujo: tot('flujo'), comprasTC: tot('comprasTC'),
    gastoProyectado: projected.reduce((t, v) => t + v, 0), projected,
    deudaProyectada: Math.max(0, debtNow - avgPagos * remaining),
    hasData: lastWithData >= 0,
  };
}

export function debts(y) {
  const movs = movements(y);
  const rows = debtAccounts().map((a) => {
    const d = a.data;
    const compras = movs.filter((m) => m.data.tipo === 'gasto' && m.data.cuenta === a.id).reduce((t, m) => t + n(m.data.monto), 0);
    const abonos = movs.filter((m) => (m.data.tipo === 'pago_tarjeta' || m.data.tipo === 'pago_prestamo') && m.data.cuenta === a.id).reduce((t, m) => t + n(m.data.monto), 0);
    const saldo = n(d.saldo_inicial) + compras - abonos;
    const limite = d.limite ? n(d.limite) : null;
    return { a, compras, abonos, saldo, limite, disponible: limite != null ? limite - saldo : null, uso: limite ? saldo / limite : null };
  });
  return {
    rows,
    total: rows.reduce((t, r) => t + Math.max(0, r.saldo), 0),
    inicial: rows.reduce((t, r) => t + n(r.a.data.saldo_inicial), 0),
  };
}

export function msiList() {
  const now = new Date();
  return store.all('msi').map((it) => {
    const d = it.data;
    const [yy, mm] = (d.inicio || '').split('-').map(Number);
    const elapsed = yy ? (now.getFullYear() - yy) * 12 + (now.getMonth() + 1 - mm) + 1 : 0;
    const pagados = Math.min(n(d.meses), Math.max(0, elapsed));
    const faltan = Math.max(0, n(d.meses) - pagados);
    return { it, pagados, faltan, pendiente: faltan * n(d.mensual), activo: faltan > 0 };
  }).sort((a, b) => b.faltan - a.faltan);
}

export function savings(y) {
  const s = store.settings();
  const extra = movements(y).filter((m) => m.data.tipo === 'ahorro').reduce((t, m) => t + n(m.data.monto), 0);
  const objetivo = n(s.colchon_objetivo);
  return { extra, objetivo, falta: Math.max(0, objetivo - extra), progreso: objetivo ? Math.min(1, extra / objetivo) : 0, nomina: n(s.fondo_nomina), nominaAnual: n(s.fondo_nomina) * 12 };
}

export function signals(y, mi) {
  const out = [];
  const b = month(y, mi);
  const now = new Date();
  const isNow = now.getFullYear() === y && now.getMonth() === mi;
  categories().forEach((c) => {
    const real = b.byCat[c.id] || 0, meta = n(c.data.meta);
    if (meta > 0 && real > meta) out.push({ level: 'danger', icon: 'ti-alert-circle', text: `${c.data.name}: te pasaste por ${money(real - meta)}.` });
    else if (meta > 0 && real >= meta * 0.8 && real < meta) out.push({ level: 'warn', icon: 'ti-alert-triangle', text: `${c.data.name}: vas al ${pct(real / meta)} del tope.` });
    else if (!meta && real > 0) out.push({ level: 'warn', icon: 'ti-help-circle', text: `${c.data.name} no tiene tope y ya llevas ${money(real)}.` });
  });
  if (isNow) {
    debtAccounts().forEach((a) => {
      const dia = n(a.data.pago);
      if (!dia) return;
      const diff = dia - now.getDate();
      if (diff >= 0 && diff <= 7) out.push({ level: 'info', icon: 'ti-calendar-due', text: `Pago de ${a.data.name} ${diff === 0 ? 'vence hoy' : `vence en ${diff} día${diff === 1 ? '' : 's'}`} (día ${dia}).` });
    });
  }
  const p = plan();
  if (p.faltanCuotas) out.push({ level: 'info', icon: 'ti-pencil', text: 'Falta escribir la cuota mensual de tus tarjetas o préstamo (Tarjetas → editar).' });
  const sinTope = categories().filter((c) => !n(c.data.meta)).length;
  if (sinTope) out.push({ level: 'info', icon: 'ti-list-check', text: `${sinTope} categorías siguen sin tope. $0 es "pendiente", no "gratis".` });
  return out;
}

// ---------------- Presupuesto del mes ----------------
export const budgetId = (y, mi) => `bud-${y}-${mi}`;
const ymOf = (y, mi) => `${y}-${String(mi + 1).padStart(2, '0')}`;
const written = (v) => v != null && v !== '';

// Últimos 3 meses con gastos antes del mes indicado. El primer mes que usaste la app
// solo cuenta si empezaste en la primera semana; si no, el promedio saldría más bajo de lo real.
function historyMonths(ym) {
  const first = {};
  store.all('movement').forEach((m) => {
    if (m.data.tipo !== 'gasto' || !m.data.fecha) return;
    const k = m.data.fecha.slice(0, 7);
    if (!first[k] || m.data.fecha < first[k]) first[k] = m.data.fecha;
  });
  const all = Object.keys(first).sort();
  return all.filter((k, i) => k < ym && (i > 0 || Number(first[k].slice(8, 10)) <= 7)).slice(-3);
}

// Pagos de una tarjeta o préstamo en el mes. Lo que cubre compras ya registradas
// no se vuelve a descontar: esas compras ya contaron como gasto.
function payments(accId, ym) {
  const isBuy = (m) => m.data.tipo === 'gasto';
  const movs = store.all('movement')
    .filter((m) => m.data.cuenta === accId && (m.data.fecha || '').slice(0, 7) <= ym
      && ['gasto', 'pago_tarjeta', 'pago_prestamo'].includes(m.data.tipo))
    .sort((a, b) => a.data.fecha.localeCompare(b.data.fecha) || Number(isBuy(b)) - Number(isBuy(a)));
  let porPagar = 0, pagado = 0, cubierto = 0;
  movs.forEach((m) => {
    const monto = n(m.data.monto);
    if (isBuy(m)) { porPagar += monto; return; }
    const c = Math.min(porPagar, monto);
    porPagar -= c;
    if (m.data.fecha.slice(0, 7) === ym) { pagado += monto; cubierto += c; }
  });
  return { porPagar, pagado, cubierto };
}

export function budget(y, mi) {
  const s = store.settings();
  const saved = store.get(budgetId(y, mi))?.data || {};
  const ym = ymOf(y, mi);
  const b = month(y, mi);
  const now = new Date();
  const cerrado = ym < ymOf(now.getFullYear(), now.getMonth());
  const hist = historyMonths(ym);
  const histMovs = store.all('movement').filter((m) => hist.includes((m.data.fecha || '').slice(0, 7)));
  const avg = (test) => (hist.length ? Math.ceil(histMovs.filter(test).reduce((t, m) => t + n(m.data.monto), 0) / hist.length) : 0);
  const deHist = `Promedio de ${hist.length === 1 ? 'tu último mes' : `tus últimos ${hist.length} meses`}`;
  const falta = (plan, real) => (cerrado ? 0 : Math.max(0, plan - real));
  const pick = (own, auto, fuente) => (written(own) ? { valor: n(own), auto, fuente: 'Lo escribiste tú', editado: true } : { valor: auto, auto, fuente, editado: false });

  const cats = categories().map((c) => {
    const real = b.byCat[c.id] || 0, meta = n(c.data.meta);
    const prom = avg((m) => m.data.tipo === 'gasto' && m.data.categoria === c.id);
    const [auto, fuente] = prom ? [prom, deHist] : meta ? [meta, 'Tu tope'] : real ? [real, 'Lo que llevas este mes'] : [0, 'Sin gastos registrados'];
    const v = pick(saved.cats?.[c.id], auto, fuente);
    return { id: c.id, name: c.data.name, icon: c.data.icon, real, apartado: falta(v.valor, real), ...v };
  });
  const known = new Set(cats.map((c) => c.id));
  const sinCategoria = Object.entries(b.byCat).filter(([id]) => !known.has(id)).reduce((t, [, v]) => t + v, 0);

  const pagos = debtAccounts().map((a) => {
    const p = payments(a.id, ym);
    const prom = avg((m) => m.data.cuenta === a.id && (m.data.tipo === 'pago_tarjeta' || m.data.tipo === 'pago_prestamo'));
    const [auto, fuente] = written(a.data.cuota) ? [n(a.data.cuota), 'Tu cuota mensual'] : prom ? [prom, deHist] : p.pagado ? [p.pagado, 'Lo que llevas este mes'] : [0, 'Sin cuota escrita'];
    const v = pick(saved.pagos?.[a.id], auto, fuente);
    return { id: a.id, name: a.data.name, icon: a.data.tipo === 'prestamo' ? 'ti-building-bank' : 'ti-credit-card', real: p.pagado, cubierto: p.cubierto, usado: p.pagado - p.cubierto, apartado: falta(v.valor, p.pagado + p.porPagar), porPagar: p.porPagar, ...v };
  });

  const ahorro = { real: b.ahorro, ...pick(saved.ahorro, n(s.meta_ahorro_extra), 'Tu meta de ahorro') };
  ahorro.apartado = falta(ahorro.valor, b.ahorro);

  const planIngreso = n(s.quincena1) + n(s.quincena2);
  const usaReal = b.ingresos > 0 && (cerrado || b.ingresos > planIngreso);
  const ingreso = pick(saved.ingreso, usaReal ? b.ingresos : planIngreso, usaReal ? 'Lo que registraste' : 'Tus dos quincenas');

  const sum = (rows, k) => rows.reduce((t, r) => t + r[k], 0);
  const usado = b.gastos + sum(pagos, 'usado') + b.ahorro;
  const apartado = sum(cats, 'apartado') + sum(pagos, 'apartado') + ahorro.apartado;
  return {
    ingreso, cats, pagos, ahorro, sinCategoria, cerrado, usado, apartado,
    noDisponible: usado + apartado,
    disponible: ingreso.valor - usado - apartado,
    totalCats: sum(cats, 'valor'), gastado: b.gastos,
    editado: ingreso.editado || ahorro.editado || cats.some((c) => c.editado) || pagos.some((p) => p.editado),
  };
}

// ---------------- Cápsulas ----------------
export function capsuleProgress(y) {
  const porMes = CAPSULAS.map((c, i) => {
    const d = store.get(`chk-${y}-${i}`)?.data || {};
    return c.checks.filter((_, k) => d[`c${k}`]).length;
  });
  const total = CAPSULAS.reduce((t, c) => t + c.checks.length, 0);
  const hechas = porMes.reduce((t, v) => t + v, 0);
  return { porMes, total, hechas, progreso: hechas / total };
}
