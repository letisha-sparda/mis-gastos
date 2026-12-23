// Datos de arranque tomados de "MIS GASTOS.xlsx" (hojas Mi punto de partida, Mi plan, Mis tarjetas, Metas).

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

// Cápsulas y checklist de "Mis_finanzas_2027.xlsx" (hoja Mi plan personal), una por mes.
export const CAPSULAS = [
  {
    titulo: '¿En qué se me fue el dinero?',
    texto: 'Al revisar mis gastos, cuento cada compra una sola vez. Si ya anoté el súper cuando pagué con tarjeta, registro el pago de la tarjeta como un movimiento entre cuentas.',
    checks: [
      'Anoté cuánto recibo al mes después de descuentos.',
      'Registré mis gastos durante siete días.',
      'Separé gastos fijos y variables.',
      'Revisé las suscripciones que ya no uso.',
      'Elegí una meta de ahorro con monto y fecha.',
    ],
  },
  {
    titulo: 'Mi límite de gasto',
    texto: 'El banco fija mi línea de crédito. Yo fijo cuánto puedo pagar. Si después de cubrir mis compromisos me quedan $2,000, ese es mi margen aunque la app muestre $15,000 disponibles.',
    checks: [
      'Consulté el límite de cada tarjeta de crédito (TDC).',
      'Anoté la fecha de corte y la fecha límite de pago.',
      'Resté mis gastos básicos y pagos pendientes de mi ingreso.',
      'Fijé un tope de gasto para todas mis tarjetas juntas.',
      'Aparté el dinero para cubrir mis nuevas compras.',
    ],
  },
  {
    titulo: '¿Qué monto pago en mi TDC?',
    texto: 'El corte cierra el periodo de compras. Pagar el mínimo a tiempo mantiene mi cuenta al corriente, pero el saldo pendiente puede generar intereses. Busco el monto para no generar intereses y su fecha límite.',
    checks: [
      'Descargué mi estado de cuenta más reciente.',
      'Comparé el mínimo con el pago para no generar intereses.',
      'Revisé los intereses y las comisiones del periodo.',
      'Programé una alerta antes del vencimiento.',
      'Definí cuánto pagaré y cuándo haré el depósito.',
    ],
  },
  {
    titulo: 'Mi fondo de ahorro',
    texto: 'Para estimar mi fondo, sumo mis aportaciones y las de mi empresa, si aplican. Reviso las reglas de retiro antes de contar con ese dinero para un gasto próximo.',
    checks: [
      'Revisé el descuento en mi recibo de nómina.',
      'Confirmé si mi empresa aporta y cuánto.',
      'Consulté las condiciones de retiro.',
      'Anoté la fecha estimada de entrega y el monto esperado.',
      'Elegí para qué quiero usar ese dinero.',
    ],
  },
  {
    titulo: 'Mi fondo de emergencia',
    texto: 'Una urgencia puede llegar antes de que me entreguen el fondo de ahorro. Por eso guardo dinero de fácil acceso. Puedo empezar con una semana de gastos básicos y avanzar hacia tres a seis meses.',
    checks: [
      'Sumé mis gastos básicos mensuales.',
      'Calculé cuánto necesito para cubrir una semana.',
      'Elegí dónde guardar el dinero para tenerlo disponible.',
      'Definí qué situaciones justifican usarlo.',
      'Programé una aportación que puedo mantener.',
    ],
  },
  {
    titulo: 'Un plan para mi ahorro',
    texto: 'Si recibiera $10,000, podría usar $4,000 para deuda con intereses, $3,000 para emergencias, $2,000 para una meta y $1,000 para disfrutar. Ajusto el reparto según mis prioridades.',
    checks: [
      'Actualicé el monto que espero recibir.',
      'Identifiqué las deudas que me generan intereses.',
      'Decidí cuánto reservar para emergencias.',
      'Asigné dinero a una meta y a un gusto personal.',
      'Comprobé que la suma cabe en el monto esperado.',
    ],
  },
  {
    titulo: '¿Cuánto suman mis mensualidades?',
    texto: 'Una compra de $6,000 a 12 meses sin intereses suma $500 al mes. Si ya pago $900 por el celular y $650 por la televisión, tendré que cubrir $2,050 al mes mientras coincidan las tres.',
    checks: [
      'Hice una lista de mis compras a meses sin intereses.',
      'Anoté el último pago de cada compra.',
      'Sumé las mensualidades que coinciden este mes.',
      'Calculé cuánto me queda después de pagarlas.',
      'Decidí si puedo asumir otra mensualidad.',
    ],
  },
  {
    titulo: '¿Qué deuda pago primero?',
    texto: 'Si tengo varias deudas, mantengo los pagos requeridos en todas. Puedo dirigir el dinero extra a la tasa más alta para reducir intereses o al saldo más pequeño para cerrar una deuda pronto.',
    checks: [
      'Anoté el saldo de cada deuda.',
      'Comparé las tasas anuales.',
      'Reservé los pagos requeridos de este mes.',
      'Elegí cuál tendrá prioridad si me sobra dinero.',
      'Definí el abono extra o mi siguiente meta de ahorro.',
    ],
  },
  {
    titulo: '¿Cómo llego a la quincena?',
    texto: 'Si compro despensa con crédito porque se acabó mi dinero, reviso cuánto me faltó y en qué momento. Esa cifra me ayuda a ajustar la próxima quincena y a detectar gastos que puedo anticipar.',
    checks: [
      'Revisé mis compras de los últimos días de la quincena.',
      'Identifiqué cuáles dependían del siguiente depósito.',
      'Calculé cuánto necesito hasta el próximo pago.',
      'Aparté primero el dinero de comida y transporte.',
      'Probé una semana con un presupuesto diario.',
    ],
  },
  {
    titulo: 'Diciembre empieza en octubre',
    texto: 'Divido lo que me falta ahorrar para las fiestas entre las quincenas disponibles. Si necesito $4,800 y quedan cuatro quincenas, tendría que separar $1,200 en cada una o ajustar mis planes.',
    checks: [
      'Calculé mis gastos de regalos, reuniones y viajes.',
      'Revisé cuánto tengo ahorrado para las fiestas.',
      'Conté las quincenas que faltan antes de las compras.',
      'Calculé cuánto puedo apartar por quincena.',
      'Reservé dinero para los primeros pagos de enero.',
    ],
  },
  {
    titulo: '¿De verdad es una oferta?',
    texto: 'Si algo costaba $2,000 y hoy cuesta $1,500, ahorro $500 solo si ya pensaba comprarlo a ese precio original. Si surgió por la promoción, estoy agregando $1,500 a mis gastos.',
    checks: [
      'Hice mi lista antes del Buen Fin.',
      'Comparé el precio anterior con el de oferta.',
      'Revisé el costo total con envío y comisiones.',
      'Sumé la nueva mensualidad a las que ya tengo.',
      'Esperé 48 horas antes de decidir una compra imprevista.',
    ],
  },
  {
    titulo: '¿Qué hago con lo que recibí?',
    texto: 'Reviso los depósitos reales del fondo y del aguinaldo. Primero aparto lo que vence en enero. Después ajusto mi plan de ahorro, pagos y gustos con el dinero disponible, sin contar dos veces lo que ya asigné.',
    checks: [
      'Confirmé los depósitos que recibí.',
      'Aparté lo necesario para enero.',
      'Revisé si puedo reducir alguna deuda con intereses.',
      'Transferí el ahorro que decidí conservar.',
      'Fijé mi presupuesto para las fiestas y una meta para 2028.',
    ],
  },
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
