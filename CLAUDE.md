# pricing-mirror

Espejo de los módulos **pricing**, **embarques**, **actividades**, **reportes-crm** (CRM) y **reportes** del proyecto `erp-web` (Next.js). Se usa para trabajar con Claude sin dar acceso
al proyecto completo. Responder siempre en **español**.

## Qué es real y qué no

| Ruta                                         | Qué es                                                | ¿Se copia al proyecto real?      |
| -------------------------------------------- | ----------------------------------------------------- | -------------------------------- |
| `src/features/pricing/`, `src/features/embarques/`, `src/features/actividades/`, `src/features/reportes-crm/`, `src/features/reportes/` | Código real de los módulos (actividades = CRM: calendario, lista, detalle; reportes-crm = reportes del CRM, con el ICC; reportes = módulo de reportes) | **Sí**, es lo único que se copia |
| `src/shared/**`                              | STUBS: solo tipos de lo que pricing usa (salvo `async-combobox-input.tsx`, real) | **No** (salvo ese archivo) |
| `src/features/catalogos/api/**`              | Código real de los catálogos (`createCatalogo` y cada catálogo)  | **No**                           |
| `src/features/catalogos/index.ts`            | Copia del `index.ts` real **sin** las exportaciones de `./hooks/...` | **No**                       |
| `src/features/tracking/**`                   | STUB: solo tipos de `TrackingDetalle` (embarques)     | **No**                           |
| `src/features/shell/**`                      | Código real del shell (SYNC CONTEXT): pricing usa sus tipos (`usePermisosCategoria`, `useContextoOperativoStore`); sus errores de `tsc` (faltan `@/features/permisos`, `auth`, `notificaciones`) están en la línea base | **No** |
| `src/features/objetivos/**`                  | STUB: copia del catálogo `objetivos` (Hit Rate)       | **No**                           |
| `src/types/stubs-modulos.d.ts`               | Todo lo demás de `@/shared` / `@/features` como `any` | **No**                           |
| `tsconfig.json`                              | Copia exacta del proyecto real                        | No (ya existe allá)              |
| `backend/**`                                 | Copia **parcial** del backend real (Node.js, JS sin TS: `routes/`, `app/controllers/`, `middlewares/`, `utils/`), SYNC del 27/11/2026. **Código real**: raíz = raíz de `backend_cloud` | **Sí**, al proyecto del back, con sus diffs en `diff/backend/` |

- `src/features/catalogos/api/create-catalogo.ts` contiene el **código real** de `createCatalogo` del proyecto; todo
  `catalogos/api/` es real y `catalogos/index.ts` es el real salvo los hooks (`./hooks/...` no existen en el espejo;
  pricing y embarques no los usan). El real no exporta `Filtros`.
- `src/shared/components/form/fields/async-combobox-input.tsx` contiene el **código real** de `AsyncComboboxInput`,
  idéntico al proyecto (para tipar `onOpenChange` hay stub en `src/shared/components/ui/popover.tsx`). Es la única
  ruta de `src/shared` que **sí** sale en los `diff/` (`RUTAS_CODIGO` de `scripts/guardar-diff.mjs`), junto con
  `src/shared/components/data-table/data-table-pagination.tsx` y `src/shared/lib/excel.ts` (`exportarExcel`; reales,
  del SYNC; en CRLF: `check:biome` revisa cada
  archivo con su propio final de línea, `--line-ending=crlf|lf`).
  Consulta solo con el listado abierto. Caché de 30 s, pero al abrir vuelve a pedir las opciones si `fetchOptions`
  cambió desde la última consulta; las búsquedas en servidor memoizadas no consultan de nuevo al reabrir. Dibuja
  máximo `maxOptions` (100) opciones.
- **Selects buscables** (`docs/FORMULARIOS.md`: "no envuelvas datos en memoria con `AsyncComboboxInput`"):
  - Opciones en memoria → `Combobox` (`@/shared/components/ui/combobox`, código real, valor `string`, con cuadro de
    búsqueda; virtualiza más de 1000 opciones). En pricing, si el formulario guarda la opción completa (objeto),
    `ComboboxOpcion` de `@/features/pricing/shared` (adapta objeto ↔ `string`, "x" para limpiar, `value` numérico).
  - Búsqueda en el servidor → `AsyncComboboxInput` (en pricing: Entidad en Tarifas y Cliente en Cotización).
- Si un cambio necesita un tipo de `@/shared` que no está en los stubs, se agrega al stub (solo tipos) y se avisa.
- Nunca cambiar lógica dentro de los stubs para "hacer pasar" algo.
- **Backend (`backend/`)**: copia parcial del back real (proyecto aparte, `backend_cloud`, Node.js en JS, pnpm).
  `backend/` = raíz de `backend_cloud` (`app/`, `routes/`). **Se modifica directamente** (cambios puntuales, como en
  el front) y sus cambios salen en **`diff/backend/`**, separados de los del front: `diff:guardar` genera ahí un
  diff con el mismo nombre y rutas relativas a esa raíz (`app/...`), que se aplica desde la raíz del back con el
  mismo `aplicar-diff.mjs`. Fuera de `tsc` (solo incluye `.ts`) y Biome; verificar con `node --check` y una prueba
  rápida con node si cambia lógica. Casi todo está en **CRLF**: conservarlo (`check:finales`). Lo que no está en
  el espejo (p. ej. `app/config/`, conexión a la base) se pide a la usuaria. `docs/backend/` queda solo para
  archivos que aún no están en `backend/`.
- **Embarques: se trabaja únicamente en `src/features/embarques/v2/`.** Lo demás de `src/features/embarques/`
  (`api/`, `components/`, `hooks/`, `lib/`, `index.ts`) es el módulo actual y sirve **solo como referencia** de la
  estructura existente: se lee para seguir sus patrones, pero no se modifica, no se corrigen sus errores de `tsc`
  (están en la línea base) y ningún diff lo toca.

## Versiones (iguales al proyecto real)

TypeScript 7 · React 19.3 · zod 4.6 · @tanstack/react-query 5.107 · react-table 9 · date-fns 4 · lucide-react 1.70 · Biome 2.6 ·
Next 16.4.5. Referencia: `package.json` de producción de `erp-web` 2.1.0. Además están instaladas, con los mismos
rangos de producción, las librerías que usa el código real de `src/shared` (Radix, `class-variance-authority`, `sonner`,
`zustand`, `react-hook-form`, `@sentry/nextjs`, etc.). Si un `SYNC` trae código que importa otra librería, agregarla con
el rango de producción (no stubs).

`tsconfig` estricto — lo que más impacta al escribir código:

- `exactOptionalPropertyTypes`: si se asigna un valor que puede ser `undefined` a una prop opcional, tiparla `?: T | undefined`
  o usar spread condicional `...(x == null ? {} : { x })`.
- `noUncheckedIndexedAccess`: `arr[0]` y `obj[clave]` pueden ser `undefined`.
- `noImplicitReturns`, `noImplicitOverride`, `strict`.

## Comandos

```bash
npm install
npm run check:nuevos            # tsc (SOLO errores nuevos vs .tsc-baseline.txt) + check:biome + check:finales (usar este)
npm run check:biome             # Biome (biome.json = copia del proyecto real) sobre pricing, embarques/v2, actividades, reportes-crm, reportes y los 2 reales de shared
npm run biome:arreglar          # aplica formato, orden de imports y arreglos seguros de Biome
npm run check:finales           # falla si un archivo cambió CRLF<->LF o si uno nuevo no está en LF
npm run check                   # tsc completo (incluye ~326 errores previos: stubs any + código existente)
npm run check:actualizar-base   # tras resolver errores previos, guardar nueva línea base
npm run diff:guardar            # tras cada commit: diff/[DDMMYY-HHmm]-[commit].diff y amend
```

Regla: **ningún cambio debe dejar errores nuevos** en `check:nuevos`. Si se resuelven errores previos, actualizar la base.

## Biome

`biome.json` es **copia exacta del proyecto real** (no editarlo aquí). En el proyecto Biome **bloquea el commit**, así que
en el espejo `check:biome` no acepta **ningún error** (no hay línea base): formato (2 espacios, ancho 100, comillas dobles,
`;`, trailing commas), imports ordenados y con `import type`, nombres de archivo en **kebab-case**, sin `any`, sin `!`,
sin `console`, sin `key` por índice, dependencias de hooks exhaustivas, `type` en `<button>`, etc.
El resto de `src/features/embarques/` (referencia) no se revisa. Los archivos CRLF se revisan con `--line-ending=crlf`
(el formato no marca error por CRLF y el archivo no se convierte).

## Finales de línea

`.gitattributes` tiene `* -text`: git guarda cada archivo tal cual. El proyecto real mezcla **CRLF y LF** por archivo.
Al editar, **conservar el final de línea que ya tiene el archivo** (no convertir). Archivos nuevos: LF.

- `check:finales` (incluido en `check:nuevos`) **bloquea** cualquier conversión CRLF<->LF; no se hace commit si falla.
- Los `diff/` son de **texto en LF** (no binarios): no dependen de los finales de línea. Se aplican **solo** con
  `scripts/aplicar-diff.mjs` (ver *Aplicar diffs*).

## Aplicar diffs (en el proyecto real)

**El proyecto real usa pnpm**: los comandos para prod van con `pnpm` / `pnpm exec` (nunca `npm`/`npx`; los scripts del espejo como `biome:arreglar` no existen allá).

Única forma de aplicar un `diff/`: `scripts/aplicar-diff.mjs`. Adapta el diff al final de línea de cada archivo
destino y lo deja como estaba (funciona con cualquier `core.autocrlf`). **Nunca** indicar `git apply`, `patch`
ni copiar carpetas como alternativa.

**Comando (siempre con este formato)**, desde la raíz del proyecto real, con rutas al espejo
(diffs de `diff/backend/`: igual, pero desde la raíz de `backend_cloud` y con `<espejo>/diff/backend/<archivo>.diff`):

```bash
node <espejo>/scripts/aplicar-diff.mjs <espejo>/diff/<archivo>.diff --check
node <espejo>/scripts/aplicar-diff.mjs <espejo>/diff/<archivo>.diff
```

- Primero `--check` (no toca nada); si dice `OK`, el mismo comando sin `--check`.
- Varios diffs: **uno por uno, en orden cronológico** (el nombre `DDMMYY-HHmm` ya los ordena), cada uno con su
  `--check` antes. Si uno falla, no seguir con los siguientes.
- El script no toca nada si algo no aplica. Marca cada archivo de `Archivos en el diff:` así:
  - Sin marca → ese archivo aplica (al final dice `OK: …`).
  - **YA APLICADO** / **IGUAL AL ESPEJO** → ese archivo no necesita el diff. Si todo el diff está así dice
    "Nada que hacer" y termina sin error: seguir con el siguiente.
  - **NO APLICA** → el proyecto difiere de `main`. No forzar: pedir al usuario el archivo real y hacer un diff
    nuevo sobre ese estado (ver *Flujo de trabajo*).

**Al cerrar cada iteración**, la respuesta al usuario incluye siempre este bloque (solo diffs de esa iteración):

1. Tras aceptar el PR: `git pull` del espejo en `main`.
2. Lista numerada de diffs **en el orden de aplicación**, con el nombre completo del archivo, y para cada uno
   el par de comandos de arriba (`--check` y aplicar) en bloques `bash` separados. Si hay diffs del back, van en
   una lista aparte ("En el proyecto del back (`backend_cloud`)"), después de los del front.
3. Diffs que **no** se aplican (reemplazados, `obsoletos/`, ya aplicados) y por qué.
4. Si no hubo cambios en `src/features` ni en `backend/`: decirlo ("no hay diff que aplicar").

## Flujo de trabajo

**Proceso del usuario (no cambia):** Claude sube a la rama → el usuario hace el pull request y lo acepta →
`git pull` del espejo en su PC → aplica los `diff/` en su proyecto.

**Regla base: lo que está en `main` es lo que el usuario ya aplicó en su proyecto.** Lo que no está en `main`
no lo ha aplicado.

- Cada iteración empieza desde `origin/main` actualizado; los diffs se generan sobre ese estado.
- Si un PR ya se aceptó, lo nuevo va en commits nuevos sobre `main` (nuevo PR del usuario).
- Al terminar, decir **qué diffs aplicar y en qué orden** (solo los de esa iteración) y cuáles no, con el
  bloque de cierre de *Aplicar diffs*.
  No pasar rutas de diffs que aún no están en `main` como si ya pudieran aplicarse: el usuario los
  aplica después de aceptar el PR y hacer pull.
- Si el usuario reporta que un diff no aplicó, su proyecto quedó como estaba `main` antes de ese diff:
  la corrección se hace con un diff nuevo sobre el estado real que reporte (pedir el archivo si hace falta).


0. **Al iniciar y en cada iteración, revisar si `main` cambió**: `git fetch origin main` y
   `git log --oneline HEAD..origin/main`. Si hay commits nuevos, integrarlos a la rama (`git merge origin/main`,
   conservando finales de línea) **antes** de seguir trabajando, y avisar al usuario qué entró.
1. Trabajar en una rama; commits pequeños y en español.
2. `npm run check:nuevos` antes de cada commit.
3. Verificación proporcional al cambio: cambio chico → solo `check:nuevos`; cambio de lógica → además una prueba
   rápida en ejecución (esbuild + node) comparando contra el comportamiento anterior.
4. **Después de cada commit que cambie `src/features/pricing`, `src/features/embarques`, `src/features/actividades`, `src/features/reportes-crm`, `src/features/reportes` o `backend/`: `npm run diff:guardar`.** Genera
   `diff/[DDMMYY-HHmm]-[nombre-del-commit].diff` (hora de Guatemala, solo `RUTAS_CODIGO` de `scripts/guardar-diff.mjs`, texto en LF)
   (y `diff/backend/[mismo nombre].diff` si el commit toca `backend/`) y lo agrega al mismo commit (amend). Hacerlo antes del push.
5. El usuario lo aplica con `scripts/aplicar-diff.mjs`, siguiendo *Aplicar diffs* (formato fijo del comando
   y del bloque de cierre).
6. Actualizar el `ARQUITECTURA.md` del submódulo si cambia dónde vive algo.
7. **Registrar cada cambio en `CAMBIOS.md`** (log de cambios, en la raíz) en el mismo commit: entrada nueva arriba,
   bajo la fecha del día (`## DD/MM/AAAA`), con rama, módulo/submódulo, qué se hizo y por qué, y el nombre del
   archivo `diff/` si se generó. Sirve para dar seguimiento a lo hecho entre sesiones; leerlo al iniciar.
8. **Modificar solo las líneas necesarias; nunca reescribir un archivo completo.** Editar con cambios puntuales
   (`Edit`), sin regenerar el archivo entero, sin reordenar, reformatear ni renombrar lo que no forma parte del
   pedido. Así los `diff/` quedan chicos, revisables y aplican en el proyecto real. Excepciones: archivos nuevos,
   o mover código tal cual a otro archivo en un refactor pedido (decirlo en `CAMBIOS.md`). El formato que pida
   Biome se aplica solo a las líneas tocadas.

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

## Diseño UI (Next.js + Tailwind CSS v4 + shadcn/ui)

Al diseñar o construir interfaces en las carpetas del espejo, seguir estos estándares. El skill
`modern-web-guidance:modern-web-guidance` (plugin instalado) sirve de consulta para CSS/JS moderno, pero estas reglas
mandan: no reemplazar componentes de shadcn/ui por APIs nativas.

1. **Sistema de componentes (shadcn/ui, en `@/shared/components/ui`)**
   - Priorizar siempre los componentes existentes (`Dialog`, `Sheet`, `Popover`, `DropdownMenu`, `Accordion`, `Tabs`,
     `Select`, `Combobox`) antes de crear elementos desde cero.
   - No reemplazarlos con APIs nativas (`<dialog>`, `popover` o `<details>`), para mantener consistencia visual, temas
     y accesibilidad.
   - Componer interfaces limpias combinando bloques de shadcn; `cn()` (`clsx` + `tailwind-merge`) para clases dinámicas.
2. **Estilos y layout con Tailwind CSS v4**
   - Sintaxis nativa de v4: no crear ni sugerir `tailwind.config.js`; tokens y variables de tema en CSS con `@theme`
     o `@theme inline`.
   - Solo utilidades de Tailwind y tokens semánticos del tema (`bg-background`, `text-foreground`, `bg-card`,
     `text-muted-foreground`, `border-border`, `bg-primary`). Sin colores fijos (`#hex`, `rgb`), para respetar el
     modo claro/oscuro.
   - Utilidades actualizadas de v4: `shadow-xs`, `ring-3`, `outline-hidden`, `bg-linear-to-*` (no `bg-gradient-to-*`)
     y valores dinámicos sin corchetes innecesarios (`w-17`, `grid-cols-15`).
   - CSS Grid, Subgrid (`grid-cols-subgrid`), propiedades lógicas (`ms-*`, `me-*`, `ps-*`, `pe-*`) y Container Queries
     nativas de v4 (`@container`, `@md:grid-cols-2`, sin plugins).
   - Variantes modernas: `has-[...]` (`has-checked:bg-accent`), `not-[...]` y `starting:` (`@starting-style`, para
     animar entradas sin JS).
3. **Arquitectura Next.js (App Router)**
   - Páginas y contenedores de layout como **Server Components** por defecto.
   - `"use client"` solo en los componentes hoja más pequeños que necesiten interactividad, formularios o hooks.
   - `next/image` (con `priority` en imágenes principales) y `next/link` para navegar.
4. **Formularios y accesibilidad**
   - Formularios con los componentes de shadcn/ui (`Field` / `Form`, `Label`, `Input`), validación accesible y
     mensajes de error claros (ver `docs/FORMULARIOS.md`).
   - HTML semántico (`<header>`, `<main>`, `<nav>`, `<section>`, `<article>`) y estados visibles `focus-visible:` y
     `hover:` en todo elemento interactivo.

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

## Pendientes (optimización, no urgentes)

Viven como **issues con la etiqueta `backlog`** (ver *Issues y etiquetas*); no se listan aquí para no duplicar:
#95 dividir archivos grandes del cálculo ·
#101 `tarifas/api/monedas.ts` → catálogo `monedas`.

## Issues y etiquetas (control de pedidos)

Cada pedido del usuario se lleva en un **issue** de GitHub (`LigiaAb/pricing-mirror`).

1. **Al recibir un pedido**: buscar si ya hay un issue (abierto o cerrado); si no, crearlo con título
   `Submódulo: qué`, descripción (qué, por qué, criterios, decisiones pendientes) y etiquetas. Al empezar, `en-progreso`.
2. **Commits**: título `CLDDMMYYYY ACCION` igual que siempre y, en el cuerpo, `Closes #N` (o `Refs #N` si el
   issue sigue abierto después). GitHub lo cierra al aceptar el PR: **issue cerrado = en `main` = aplicado**.
3. **Al terminar la iteración**: comentar en el issue la rama, los diffs en orden de aplicación y el resultado de
   `check:nuevos`; cambiar `en-progreso` → `listo-para-pr`. La entrada de `CAMBIOS.md` lleva `(#N)`.
4. **Si un diff no aplica**: reabrir el issue (o uno nuevo que lo enlace) con lo que reportó el usuario.
5. Al iniciar sesión, revisar los issues abiertos junto con `CAMBIOS.md`.

Etiquetas (una de cada grupo; GitHub las crea al asignarlas, colores en *Issues → Labels*):

| Grupo  | Etiquetas |
| ------ | --------- |
| Módulo | `pricing:cotizacion`, `pricing:tarifas`, `pricing:autorizacion-spot`, `pricing:plantillas`, `pricing:reportes`, `pricing:carga-masiva`, `pricing:shared`, `embarques:general`, `embarques:operaciones`, `embarques:bodegas`, `embarques:combex`, `crm:actividades`, `crm:calendario`, `crm:reportes`, `reportes:<submódulo>`, `reglas` (espejo, scripts, `CLAUDE.md`) |
| Tipo   | `mejora`, `bug`, `refactor` (sin cambio de lógica), `sync` (validar un SYNC), `calidad` (Biome, `tsc`, finales de línea) |
| Estado | `en-progreso`, `listo-para-pr`, `bloqueado` (falta algo del usuario), `backlog` (no urgente, sin empezar) |

usar la rama con formato claude/[fecha con formato DDMMYYYY]-work-[modulo]-[submodulo]

en commits agregar titulo CL[fecha en formato DDMMYYY] ACCION
