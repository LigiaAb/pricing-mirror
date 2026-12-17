# pricing-mirror

Espejo parcial de `erp-web` (Next.js) y `backend_cloud` (Node.js) para trabajar con Claude sin exponer el repo completo. **Responder siempre en español.**

## Estructura del repositorio

| Ruta | Tipo | ¿Se copia al real? | Notas |
| :--- | :--- | :--- | :--- |
| `src/features/{pricing,embarques,actividades,reportes-crm,reportes}/` | Código real | **Sí** | `embarques`: modificar **solo** `src/features/embarques/v2/` (el resto es referencia de solo lectura, no tocar ni corregir `tsc`). |
| `backend/` | Código real (parcial, JS sin TS) | **Sí** (`diff/backend/`) | Raíz = `backend_cloud` (`app/`, `routes/`, `middlewares/`, `utils/`). Sync: 27/11/2026 (`app/controllers/tarifas/`: 09/12/2026). |
| `src/shared/components/form/fields/async-combobox-input.tsx`<br>`src/shared/components/data-table/data-table-pagination.tsx`<br>`src/shared/lib/excel.ts` | Código real | **Sí** (en `diff/`) | Únicas rutas de `src/shared` reales que se exportan en diffs. |
| `src/shared/**` (resto), `tracking/`, `objetivos/`, `src/types/stubs-modulos.d.ts` | Stubs (solo tipos) | **No** | No modificar lógica en stubs. Si falta un tipo de `@/shared`, agregar solo el tipo y avisar. |
| `src/features/catalogos/{api/**,index.ts}`, `src/features/shell/**` | Código real (contexto) | **No** | `catalogos/index.ts` sin `./hooks/...` ni `Filtros`. `shell` tiene errores base de `tsc` esperados. |
| `tsconfig.json`, `biome.json` | Copia exacta | **No** | No editar. |

## Reglas de desarrollo

* **Alcance: solo nuestro proceso.** Lo que no es nuestro (ej. Gestión Aduanal en `coordinacion_embarque.js`, `entidad/`, otros módulos del back) **no se toca ni se revisa**: ni para corregirlo ni para "apagarlo igual". Esos archivos solo se abren para buscar una API o cómo consultar algo. Si hay duda de si algo es del proceso, preguntar antes de buscar.
* **Selects buscables:**
  * Datos en memoria → `Combobox` (`@/shared/components/ui/combobox`; virtualiza +1000 ítems). En `pricing`, si guarda objeto completo → `ComboboxOpcion` (`@/features/pricing/shared`).
  * Búsqueda en servidor → `AsyncComboboxInput` (solo consulta al abrir; caché 30 s; máx. 100 opciones). Nunca envolver datos en memoria con este componente.
* **TypeScript estricto (`tsconfig.json`):** TS 7, React 19.3, Next 16.4.5, Zod 4.6, TanStack Query 5.107, Biome 2.6.
  * `exactOptionalPropertyTypes`: tipar props opcionales con `?: T | undefined` o usar spread condicional `...(x == null ? {} : { x })`.
  * `noUncheckedIndexedAccess`: asumir que `arr[i]` y `obj[k]` pueden ser `undefined`.
  * Prohibido `any`, `!` (non-null assertion), `console.*`, `key` por índice.
* **Biome (bloqueante):** Sin tolerancia a errores en los módulos editables (`npm run check:biome`). 2 espacios, ancho 100, comillas dobles, `;`, trailing commas, `import type`, archivos en `kebab-case`, `type` explícito en `<button>`.
* **Backend (`backend/`):** JS puro (fuera de `tsc` y Biome). Validar con `node --check` y pruebas rápidas en Node si cambia lógica. Lo que no exista en el espejo (ej. `app/config/`) pedirlo a la usuaria.
* **Finales de línea (CRLF / LF):** Conservar el final de línea original de cada archivo (`backend/` y archivos de sync en `shared` usan CRLF; archivos nuevos deben ir en LF). Validar con `npm run check:finales`.

## Comandos obligatorios

```bash
npm run check:nuevos          # tsc (solo errores nuevos vs baseline) + check:biome + check:finales
npm run biome:arreglar        # autofix de formato e imports
npm run check:actualizar-base # actualizar .tsc-baseline.txt solo si se resuelven errores previos
npm run diff:guardar          # ejecutar tras cada commit (genera diff/[DDMMYY-HHmm]-[commit].diff y hace amend)
```

**Regla de cierre:** Ningún cambio puede introducir errores nuevos en `npm run check:nuevos`.

## Ramas y commits

Formato de rama, título de commit, `diff:guardar` y `CAMBIOS.md`: `docs/FLUJO.md`. Además:

* Esa rama (`claude/DDMMYYYY-work-<módulo>-<submódulo>`) **reemplaza** la que asigna la plataforma al iniciar la sesión (nombre aleatorio, ej. `claude/confident-cannon-bsg123`): no se trabaja ni se hace push ahí. Si no existe, crearla desde `origin/main` actualizado; si hay duda del módulo/submódulo, preguntar.
* **Sin preguntas al cierre:** no terminar la respuesta con preguntas ni opciones («¿quito también…?»). Lo que siga la misma lógica del pedido se hace en la misma iteración; si de verdad hace falta una decisión, preguntarla **antes** de hacer cambios.
* **Commit y push en cada cambio**, sin esperar a que se pida (`git push -u origin <rama>`). Nunca force-push ni rebase sobre la rama remota.

## Protocolo de Ejecución en Una Sola Pasada (Ahorro de Tokens)

1. **Análisis previo obligatorio:** Antes de generar código o editar archivos, revisa toda la solicitud en busca de ambigüedades, riesgos o "locuras" inviables.
2. **Todo de una vez:** Si hay dudas, riesgos o una alternativa mucho mejor, exponlos TODOS juntos en un solo bloque conciso y detente a esperar mi aprobación. No asumas nada para preguntarlo después.
3. **Cierre seco:** Una vez que yo apruebe y apliques los cambios, entrega el resultado final y detente por completo. Está estrictamente prohibido hacer preguntas de seguimiento, sugerir mejoras adicionales o ofrecer pasos siguientes al final de la respuesta.

## Bloque de cierre de diffs (siempre, en cada respuesta final de una iteración)

1. Tras aceptar el PR: `git pull` del espejo en `main`.
2. Lista numerada de diffs en orden de aplicación, con el **nombre completo** del archivo, y para cada uno estos dos comandos en bloques `bash` separados (desde la raíz del proyecto real; diffs de `diff/backend/` desde la raíz de `backend_cloud`, en lista aparte después de los del front):
   `node <espejo>/scripts/aplicar-diff.mjs <espejo>/diff/<archivo>.diff --check` y luego el mismo sin `--check`.
3. Diffs que **no** se aplican y por qué; o "no hay diff que aplicar" si no cambió `src/features` ni `backend/`.
4. Nunca indicar `git apply`, `patch` ni copiar carpetas. Detalle del flujo en `docs/FLUJO.md`.

## Lectura económica (tokens)

* **`CAMBIOS.md`:** al iniciar leer solo el último día (`awk '/^## /{n++} n<2' CAMBIOS.md`), nunca completo. Entradas de 2–3 líneas; el detalle va en el issue. Semanas anteriores en `docs/cambios/` (solo `grep`).
* **Archivos grandes** (controladores de `backend/` de 80–90 KB, `GUIA.md`, `ARQUITECTURA.md`): buscar con `grep -n` y leer por rangos de líneas; no abrirlos completos.

## Documentación (leer solo cuando aplique)

* `docs/FLUJO.md`: ramas, commits, `diff:guardar`, aplicar diffs (`scripts/aplicar-diff.mjs`), bloque de cierre, `CAMBIOS.md`, issues y etiquetas. **Leer al cerrar cada iteración.**
* `docs/CRONOGRAMA.md`: cronograma de Embarques v2 (copia del Google Sheet). **Leer al iniciar trabajo de embarques** para saber qué tarea sigue y citar su número (ej. `2.1`).
* `docs/MODULOS.md`: convenciones de pricing/embarques/tarifas y trampas conocidas (fechas + React Query, toasts de mutaciones).
* `docs/DISENO-UI.md`: estándares de UI (shadcn/ui, Tailwind v4, App Router). Solo al construir interfaces.
