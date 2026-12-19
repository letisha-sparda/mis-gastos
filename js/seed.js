// Datos de arranque tomados de "MIS GASTOS.xlsx" (hojas Mi punto de partida, Mi plan, Mis tarjetas, Metas, Aprende).

export const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
export const MESES_CORTO = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export const TIPOS = {
  gasto: { label: 'Gasto', short: 'Gasto', icon: 'ti-shopping-bag' },
  ingreso: { label: 'Ingreso', short: 'Ingreso', icon: 'ti-cash' },
  pago_tarjeta: { label: 'Pago tarjeta', short: 'Pago TC', icon: 'ti-credit-card-pay' },
  pago_prestamo: { label: 'Pago préstamo', short: 'Préstamo', icon: 'ti-building-bank' },
  ahorro: { label: 'Ahorro extra', short: 'Ahorro', icon: 'ti-pig-money' },
};

export const CHECKS = [
  ['registre', 'Registré mis gastos'],
  ['revise', 'Revisé mis estados'],
  ['respete', 'Respeté mis topes'],
  ['evite', 'Evité compras impulsivas'],
];

export const LECCIONES = [
  ['La foto real', 'Tener $15,000 en depósitos no equivale a tener $15,000 libres.', 'Anota cada ingreso y cada compra durante 30 días.'],
  ['Regla 24 horas', 'Una compra impulsiva pierde fuerza cuando pasa un día.', 'Todo capricho de más de $300 espera 24 horas.'],
  ['Necesidad o gusto', 'Renta, gasolina y alimento de tu gata no compiten con cafés.', 'Marca tus compras como esenciales o flexibles.'],
  ['Presupuesto por quincena', 'Apartar dinero antes de gastarlo es más fácil que ahorrar sobrantes.', 'Separa renta y obligaciones en cuanto cobres.'],
  ['Tarjeta ≠ ingreso', 'El límite de tus tarjetas no es extensión de tu sueldo.', 'No uses crédito para algo que no podrías pagar con tu ingreso.'],
  ['Meses sin intereses', 'MSI no elimina deudas, solo reparte el pago y compromete meses futuros.', 'Anota las cuotas MSI y su fecha de término.'],
  ['Fecha de corte y pago', 'La fecha de corte arma tu estado de cuenta; la fecha límite marca cuándo pagar.', 'Registra días de corte y pago de cada tarjeta.'],
  ['Pago para no generar intereses', 'No siempre equivale al mínimo ni al saldo total de la tarjeta.', 'Confirma con el banco el importe exacto antes de pagar.'],
  ['Fondo de emergencia', 'El ahorro para imprevistos debe ser accesible y separado del dinero diario.', 'Acumula una pequeña reserva e impide compras casuales con ella.'],
  ['Gastos hormiga', 'Los gastos pequeños pueden sumar miles sin que lo notes.', 'Haz un conteo real de cafés, delivery y compras rápidas.'],
  ['Intereses de préstamos', 'No solo importa lo que te prestaron; también el costo total y la tasa.', 'Consulta tu contrato: tasa, CAT, cuotas y total a pagar.'],
  ['Cierre con calma', 'Tu sistema sirve si te ayuda a decidir sin castigarte.', 'Revisa qué categoría te sorprendió y ajusta el plan del próximo año.'],
];

const cat = (id, name, hoy, meta, tipo, nota, icon, sort) =>
  ({ id: 'cat-' + id, kind: 'category', data: { name, hoy, meta, tipo, nota, icon, sort } });
const acc = (id, name, tipo, limite, saldo_inicial, nota, sort) =>
  ({ id: 'acc-' + id, kind: 'account', data: { name, tipo, limite, saldo_inicial, cuota: null, corte: null, pago: null, nota, sort } });

export function seedItems() {
  return [
    {
      id: 'settings', kind: 'settings', data: {
        year: 2027,
        ingreso_bruto: 16000,
        fondo_nomina: 1000,
        quincena1: 7000,
        quincena2: 8000,
        meta_ahorro_extra: 0,
        colchon_objetivo: 5000,
      },
    },
    cat('renta', 'Renta', 2800, 2800, 'Esencial', 'Monto mensual declarado', 'ti-home', 1),
    cat('gasolina', 'Gasolina', 1600, 1600, 'Esencial', '$800 por quincena', 'ti-gas-station', 2),
    cat('alimento-gata', 'Alimento gata', 300, 300, 'Esencial', 'Alimento mensual', 'ti-cat', 3),
    cat('arena-gata', 'Arena gata', 500, 500, 'Esencial', 'Arena mensual', 'ti-paw', 4),
    cat('varios', 'Gastos varios y cafés', 4000, 2500, 'Flexible', 'Meta sugerida: $2,500 (antes $4,000)', 'ti-coffee', 5),
    cat('super', 'Supermercado', 0, 0, 'Por definir', 'Compras personales de comida', 'ti-shopping-cart', 6),
    cat('servicios', 'Servicios y celular', 0, 0, 'Por definir', 'Luz, agua, teléfono, internet', 'ti-bulb', 7),
    cat('salud', 'Salud y farmacia', 0, 0, 'Por definir', 'Consultas y medicamentos', 'ti-first-aid-kit', 8),
    cat('personales', 'Compras personales', 0, 0, 'Flexible', 'Ropa, online, belleza, electrónicos', 'ti-shirt', 9),
    cat('ocio', 'Salidas y ocio', 0, 0, 'Flexible', 'Planes no contemplados en varios', 'ti-confetti', 10),
    cat('vet', 'Veterinario y mascotas', 0, 0, 'Por definir', 'Vacunas, urgencias, accesorios', 'ti-stethoscope', 11),
    cat('imprevistos', 'Imprevistos', 0, 0, 'Por definir', 'Gastos no recurrentes', 'ti-alert-triangle', 12),
    cat('otros', 'Otros', 0, 0, 'Por definir', 'Lo que no encaje en otra categoría', 'ti-dots', 13),
    acc('debito', 'Débito / efectivo', 'debito', null, 0, 'Dinero de tu cuenta', 1),
    acc('bbva', 'BBVA', 'tarjeta', 21000, 10000, 'Saldo reportado; compras a MSI.', 2),
    acc('nu', 'Nu', 'tarjeta', 7000, 1000, 'Confirma pago para no generar intereses.', 3),
    acc('didicard', 'DidiCard', 'tarjeta', 2000, 0, 'Sin saldo utilizado.', 4),
    acc('prestamo-didi', 'Préstamo Didi', 'prestamo', null, 3000, 'Anota cuota, tasa, vencimiento y saldo exacto.', 5),
    acc('ahorro', 'Cuenta ahorro', 'ahorro', null, 0, 'Destino de tu ahorro extra', 6),
  ];
}
