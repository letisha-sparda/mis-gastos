# Mis gastos ✿

App para controlar tus gastos mes a mes con proyección anual. Se instala en el celular y en la computadora, funciona sin señal y se sincroniza con tu cuenta de Supabase.

## Qué tiene

- **Panel del mes**: cuánto depositaste y gastaste, cuánto te queda del tope, deuda total, topes por categoría, distribución y señales.
- **Presupuesto**: cuánto tienes disponible, cuánto ya usaste y cuánto está apartado. Se calcula con lo que has registrado y puedes cambiar cada monto por mes.
- **Movimientos**: tu diario. Hay cinco tipos: Gasto, Ingreso, Pago de tarjeta, Pago de préstamo y Ahorro extra.
- **Mi año**: plan contra real de los 12 meses, por quincena y por categoría, y la proyección de cómo cierras diciembre.
- **Tarjetas y préstamo**: saldo estimado, uso del límite, cuotas y compras a meses sin intereses.
- **Metas**: el colchón de tranquilidad, el fondo de nómina, y el check-in del mes.
- **Aprende**: 12 cápsulas de educación financiera con su checklist y tu avance del año (de `Mis_finanzas_2027.xlsx`).
- **Ajustes**: tu punto de partida, los topes por categoría, tus cuentas, respaldo y exportar a Excel (CSV).

Los datos de arranque (ingresos, topes, tarjetas y deudas) vienen de tu archivo `MIS GASTOS.xlsx`.

---

## Paso 1 · Preparar Supabase (una sola vez)

1. En tu proyecto de Supabase abre **SQL Editor → New query**.
2. Copia todo el contenido de `supabase/schema.sql`, pégalo y da clic en **Run**. Debe decir "Success".
3. Ve a **Authentication → URL Configuration** y en **Site URL** pon la dirección donde publicarás la app (paso 3), por ejemplo `https://TU-USUARIO.github.io/mis-gastos/`. Ahí te manda el enlace del correo de confirmación.
4. En **Project Settings → API** copia la **Project URL** y la **anon public key** y escríbelas en `js/config.js`. Si quieres, pásamelas y lo hago yo.

## Paso 2 · Probar en tu computadora (opcional)

```bash
cd mis-gastos
python3 -m http.server 5173
```

Abre http://localhost:5173

## Paso 3 · Publicar gratis en GitHub Pages

1. En GitHub da clic en **New repository**, ponle de nombre `mis-gastos` y déjalo **Public** (GitHub Pages gratis lo pide). Tus datos **no** quedan en GitHub: viven en Supabase, protegidos con tu usuario.
2. Da clic en **uploading an existing file** y arrastra **todo el contenido** de la carpeta `mis-gastos`: `index.html`, `css`, `js`, `icons`, etc. Luego da clic en **Commit changes**.
3. Ve a **Settings → Pages**. En "Branch" elige `main` y `/ (root)`, y da clic en **Save**.
4. En uno o dos minutos tu app estará en `https://TU-USUARIO.github.io/mis-gastos/`.

## Paso 4 · Instalarla

- **iPhone**: ábrela en Safari, toca Compartir y luego "Agregar a pantalla de inicio".
- **Android**: ábrela en Chrome, abre el menú ⋮ y toca "Instalar app".
- **Computadora**: en Chrome o Edge, usa el ícono de instalar en la barra de direcciones.

La primera vez toca **"Es mi primera vez"**, crea tu acceso con tu correo y confírmalo desde el email. Después entra con ese mismo correo en todos tus dispositivos.

---

## Cómo se hacen las cuentas (igual que en tu Excel)

- Un **Gasto** cuenta en tu presupuesto aunque lo pagues con tarjeta, y sube la deuda de esa tarjeta.
- Un **Pago de tarjeta o préstamo** baja la deuda y sale de tu cuenta, pero **no** es otro gasto.
- El **flujo de efectivo** solo toma lo que entra o sale de tu débito.
- La **proyección anual** usa el promedio de tus meses completos. Si todavía no hay meses completos, usa tu plan.
- El **saldo de las tarjetas** es una estimación: saldo inicial + compras − abonos, sin intereses.

- El **presupuesto del mes** usa el promedio de tus últimos 3 meses registrados. Sin historial, usa tu tope. **Disponible** = ingreso − lo ya usado − lo apartado (presupuestado y aún sin gastar).
- Un pago de tarjeta que cubre compras ya registradas no se descuenta otra vez del disponible.

## Actualizar la app después

Cuando cambie algo, sube los archivos nuevos al repositorio y cambia `VERSION` en `sw.js` (por ejemplo `mis-gastos-v3`). Así los celulares bajan la nueva versión.
