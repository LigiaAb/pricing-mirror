# Convenciones de los módulos y trampas conocidas

Movido tal cual desde `CLAUDE.md` (versión del 02/12/2026, #433). Leer antes de tocar el submódulo correspondiente.

## Convenciones del módulo

Leer primero la guía del submódulo:

- `src/features/pricing/cotizacion/calculo/ARQUITECTURA.md`
- `src/features/pricing/tarifas/ARQUITECTURA.md`
- `src/features/embarques/v2/general/ARQUITECTURA.md` (embarques: solo `v2/`, el resto es referencia)
- `src/features/reportes/ARQUITECTURA.md` (reportes) y `src/features/reportes/GUIA.md` (paso a paso para agregar un reporte)

Resumen:

- **APIs**: usar `createCatalogo` de `@/features/catalogos` (estándar del proyecto). En Tarifas, los métodos usan
  `crearCatalogoMetodo` (`tarifas/api/catalogo-metodo.ts`), un adaptador delgado (filtros camelCase, eliminar = `cod_estado: 4`, payload tipado).
- **Cotizaciones**
  - Catálogos: `useCatalogosCotizacion()` (provider en `GestionCotizacion`); no pasar catálogos por props.
  - Campos de la cabecera: definición única en `lib/cabecera.ts` (`CAMPOS_CABECERA`).
  - Tipos compartidos `lib/tipos.ts`; funciones `lib/utils.ts`; códigos de negocio `lib/constantes.ts`;
    componentes reutilizables `components/utils.tsx`.
  - Detalle de flete por transporte: `lib/detalle-flete.ts` (`null` = ese transporte no lleva detalle).
  - Estados: `useEstadosCalculo()` dentro del cálculo (el container valida que existan).
- **Calculadora de embarques** (`pricing/shared/calculadora-embarque/`, con sus propias `components/`, `hooks/`, `lib/`): corporativa, lee sus unidades sola
  (`useUnidadesEmbarque`); cada módulo solo adapta sus filas guardadas y decide qué hacer en `onAplicar`.
- **Tarifas**
  - Campos de los métodos: definición única en `lib/metodos/<metodo>.ts` (`definirMetodo`; rango en
    `pricing/shared/lib/metodos/rango.ts`). Agregar un campo = 1 línea en `campos` + `<CampoMetodo>` en su
    `-form.tsx` si se ve (+ su código en `columnasMetodo` si va en tabla). Ver `tarifas/ARQUITECTURA.md`.
  - Monedas: `useMonedasOperativas()`; opciones de select en `hooks/use-opciones-tarifa.ts`, dibujadas con
    `ComboboxOpcion` (`@/features/pricing/shared`).
  - Helpers en `lib/tarifa-helpers.ts`.

## Trampas conocidas

- **Fechas + React Query**: datos con `Date` (ej. métodos usa `z.coerce.date()`) rompen el structural sharing; cada
  recarga entrega arreglos nuevos. Tablas TanStack regresan a la página 1 → usar `useReferenciaEstable(data)`
  (`tarifas/hooks/use-referencia-estable.ts`).
- Funciones devueltas por hooks y usadas en `useMemo` de tablas deben estar memoizadas (ej. `mapWithCatalogo`).
- Equipo (tarifas) usa `value` numérico en monedas porque se envía tal cual al backend.
- **Toasts de mutaciones** (ADR-0005): `meta: { successMessage }` / `meta: { silent: true }`, nunca toasts a mano.
  Una acción = un toast: si una acción hace varias mutaciones, el mensaje va en una sola (crear tarifa → método).
  Si el backend responde `success: false`, `exigirExitoDeMutacion(respuesta, contexto)` en el `mutationFn`
  (`@/shared/api/respuesta-mutacion`; si no, sale el toast de éxito).
  Validaciones que se resuelven en pantalla van **antes** de la mutación (`validarAntesDeGuardar`).
  Si la pantalla ya muestra el resultado o el error, `silent: true` (carga masiva, reactivar cabecera).
  Tipos de `meta`: `Register` en `src/shared/lib/tanstack/query-client.ts` (`successMessage` acepta string o `(data) => string`).
- `CotizacionForm` y `FichaResumen` se usan fuera de sus pantallas (Autorización Spot, Plantillas, Tarifas):
  no depender solo de providers ahí.
