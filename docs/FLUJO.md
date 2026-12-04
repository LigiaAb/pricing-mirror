# Flujo de trabajo, diffs e issues

Movido tal cual desde `CLAUDE.md` (versión del 02/12/2026, #433) para no cargarlo en cada turno. Leer al cerrar una iteración (bloque de cierre), al generar o aplicar diffs y al manejar issues.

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
   archivo `diff/` si se generó. **Máximo 2–3 líneas por entrada** (qué, por qué, diff, `#N`); el detalle técnico
   (causa, pruebas, intentos) va en el comentario del issue. Al iniciar, leer **solo el último día**:
   `awk '/^## /{n++} n<2' CAMBIOS.md` (nunca el archivo completo). Al empezar una semana nueva, mover las
   semanas anteriores tal cual a `docs/cambios/AAAA-MM.md` (no se leen salvo que haga falta buscar con `grep`).
8. **Modificar solo las líneas necesarias; nunca reescribir un archivo completo.** Editar con cambios puntuales
   (`Edit`), sin regenerar el archivo entero, sin reordenar, reformatear ni renombrar lo que no forma parte del
   pedido. Así los `diff/` quedan chicos, revisables y aplican en el proyecto real. Excepciones: archivos nuevos,
   o mover código tal cual a otro archivo en un refactor pedido (decirlo en `CAMBIOS.md`). El formato que pida
   Biome se aplica solo a las líneas tocadas.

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
