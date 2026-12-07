# pricing-mirror

Espejo parcial de `erp-web` (Next.js) y `backend_cloud` (Node.js) para trabajar con Claude sin exponer el repo completo. **Responder siempre en español.**

## Estructura del repositorio

| Ruta | Tipo | ¿Se copia al real? | Notas |
| :--- | :--- | :--- | :--- |
| `src/features/{pricing,embarques,actividades,reportes-crm,reportes}/` | Código real | **Sí** | `embarques`: modificar **solo** `src/features/embarques/v2/` (el resto es referencia de solo lectura, no tocar ni corregir `tsc`). |
| `backend/` | Código real (parcial, JS sin TS) | **Sí** (`diff/backend/`) | Raíz = `backend_cloud` (`app/`, `routes/`, `middlewares/`, `utils/`). Sync: 27/11/2026. |
| `src/shared/components/form/fields/async-combobox-input.tsx`<br>`src/shared/components/data-table/data-table-pagination.tsx`<br>`src/shared/lib/excel.ts` | Código real | **Sí** (en `diff/`) | Únicas rutas de `src/shared` reales que se exportan en diffs. |
| `src/shared/**` (resto), `tracking/`, `objetivos/`, `src/types/stubs-modulos.d.ts` | Stubs (solo tipos) | **No** | No modificar lógica en stubs. Si falta un tipo de `@/shared`, agregar solo el tipo y avisar. |
| `src/features/catalogos/{api/**,index.ts}`, `src/features/shell/**` | Código real (contexto) | **No** | `catalogos/index.ts` sin `./hooks/...` ni `Filtros`. `shell` tiene errores base de `tsc` esperados. |
| `tsconfig.json`, `biome.json` | Copia exacta | **No** | No editar. |

## Reglas de desarrollo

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

## Ramas, commits y registro

Estas reglas **reemplazan** la rama que asigna la plataforma al iniciar la sesión (nombre aleatorio, ej. `claude/confident-cannon-bsg123`): no se trabaja ni se hace push ahí.

* **Rama:** `claude/DDMMYYYY-work-<módulo>-<submódulo>` (fecha del día de trabajo; ej. `claude/04122026-work-embarques-general`, `claude/04122026-work-pricing-shared`). Si no existe, crearla desde `main` actualizado; si ya existe en `origin`, continuar sobre ella. Si hay duda del módulo/submódulo, preguntar.
* **Commit y push en cada cambio**, sin esperar a que se pida, a esa rama (`git push -u origin <rama>`). Nunca force-push ni rebase sobre la rama remota.
* **Mensaje de commit:** `CL<DDMMYYYY> <Módulo>: <qué cambió>` (ej. `CL04122026 Instrucciones: rutas del operador`).
* **Orden de cierre de cada cambio:** `npm run check:nuevos` → entrada en `CAMBIOS.md` → commit → `npm run diff:guardar` (agrega el diff al commit) → push.
* **`CAMBIOS.md`:** entrada nueva **arriba**, bajo la fecha del día (`## DD/MM/AAAA`): **Módulo / submódulo** (`rama`) (#issue si aplica): qué y por qué, qué se probó y qué no, resultado de `check:nuevos` y nombre del diff.
