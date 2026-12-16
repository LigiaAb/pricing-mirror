# Embarques v2 · Vista general (maqueta)

**Estado: maqueta, salvo la tabla, el tracking interactivo, las guías, la reserva (en parte), la gestión aduanera (en parte), la recepción en bodega (en parte), la liberación y despacho (en parte), la recepción en COMBEX (en parte), las tarifas y cargos, la guía final y documentación (en parte), el despacho y salida (en parte), la complementaria (en parte), el arribo y cierre (en parte) e Información** (conectados, ver _Pantalla_). Lo demás sin API ni
lógica: datos de `lib/datos-maqueta.ts`, botones deshabilitados y
campos sin guardado (los de las actividades se pueden llenar solo en pantalla; Información se muestra en cards de consulta). La funcionalidad se agrega después sin cambiar la estructura.

## Carpetas de `v2/`

`general/` es **solo la vista general** (tabla, resumen, tracking, tabs y Sheets). Los formularios de las
actividades van en la carpeta de su actor, y lo que usan todos en `shared/`:

| Carpeta          | Qué tiene                                                                                                                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `general/`       | Vista general: `VistaGeneral`, tabla, resumen, tracking general, tabs, Sheets, Información; operaciones (`lib/operaciones/`, `lib/registro-operaciones.ts`), `lib/pasos.ts` y `lib/datos-maqueta.ts`    |
| `operaciones/`   | Formularios de OPS: `lib/gestion-actividades.ts` (`GESTION_OPERACIONES`) y formularios propios (`components/asignacion-guias.tsx`, `components/solicitud-reserva.tsx`, `components/gestion-seguro.tsx`) |
| `bodegas/`       | Formularios de Bodega: `lib/gestion-actividades.ts` (`GESTION_BODEGAS`)                                                                                                                                 |
| `combex/`        | Formularios de CBX: `lib/gestion-actividades.ts` (`GESTION_COMBEX`)                                                                                                                                     |
| `instrucciones/` | Instrucciones del cliente, vista del operador (maqueta, #336). Ver su `ARQUITECTURA.md`                                                                                                                 |
| `public/`        | Vistas que abre el cliente con el link: `public/instrucciones/` (maqueta, #336). Ver su `ARQUITECTURA.md`                                                                                               |
| `shared/`        | Común: tipos, `DefinicionOperacion` (`lib/operacion.ts`) y su contexto, actividades del Excel, tipos de interacción, motor de gestión (`camposDe`, `accionDe`), tarjeta genérica y piezas (`utils.tsx`) |

Dependencias: `general` → actores → `shared`. `shared` no importa de `general` ni de los actores, y un actor
no importa de otro. La definición de cada operación (en `general/`) es la que junta las piezas de los actores.

## Operaciones (transporte × expo/impo)

La vista **no tiene listas fijas**: pasos del tracking, actividades, tabs, responsables y los campos de
Información que dependen del transporte salen de la **operación del embarque seleccionado**. Agregar o cambiar
una operación = editar solo su definición. Las definiciones son la **fuente de verdad** (no hay Excel para todas
las operaciones) y pueden estar a medias mientras llega el análisis.

| Qué                                    | Dónde                                                                              |
| -------------------------------------- | ---------------------------------------------------------------------------------- |
| Tipo `DefinicionOperacion` y consultas | `shared/lib/operacion.ts` (`actividadesPorId`, `actividadesDelPaso`, …)            |
| Validación de consistencia             | `validarOperacion` en `shared/lib/operacion.ts`                                    |
| Operación del embarque (contexto)      | `OperacionContext` / `useOperacion()` en `shared/components/operacion-context.tsx` |
| Definición de cada operación           | `lib/operaciones/<clave>.ts` (hoy: `aereo-expo.ts`, `AEREO_EXPO`)                  |
| Registro y operación de un embarque    | `lib/registro-operaciones.ts` (`OPERACIONES`, `operacionDeEmbarque`)               |

`DefinicionOperacion`: `clave` (`"<transporte>-<expo|impo>"`), `nombre`, `pasos` (tracking general, ids 1..n),
`actividades` (ids únicos **dentro de la operación**), `tabs` (cada una con su `icono`), `responsables` (por área:
`perfil` y `gestion`), `formularios` (propios por id de actividad) e `informacion` (`rutas`, `fechas`, `producto`,
`iconoRutas`, `guias` = nombre de las guías en la cabecera, aéreo HAWB / MAWB, y `confirmaReserva` = actividad
que confirma la reserva, aéreo OPS 2.3).

Reglas de pantalla de la revisión (#334, `reservaConfirmada` en `lib/pasos.ts`):

- Cabecera (`resumen-embarque.tsx`): HAWB y MAWB reales (`useGuiasEmbarque`), vacías hasta que se asignan; ETD y ETA vacías hasta confirmar
  la reserva.
- Información: Rutas y Fechas vacías hasta confirmar la reserva. En Detalles, Pago y Servicio vienen de la
  cotización (solo lectura) y la fila «Carga» es tipo / clasificación («GENERAL/GENERAL»). La card
  «Documentos de exportación» muestra siempre la factura (254) y el packing list (217) reales de la coordinación,
  solo para ver: los pide la CTS y se suben en OPS 4.2 o en Instrucciones.
- `actividadesDelPaso` cuenta solo las actividades de tabs del flujo: Cancelación no es de un paso.

- `VistaGeneral` obtiene la operación con `operacionDeEmbarque(seleccionado)` y la entrega con
  `OperacionContext`. Si el embarque es de una operación sin definir, muestra un aviso en lugar del resumen y las
  tabs. La tabla toma los pasos de la operación de cada fila.
- `operacionDeEmbarque` arma la clave con el transporte (`AEREO` → `aereo`) y el sentido según el centro de costo
  de la coordinación (`codCc`, el de la lista: 16 = `expo`, cualquier otro = `impo`, como el back en gastos y
  tarifas; #551). Sin operación definida (hoy, toda importación) la vista indica «Operación sin configurar» y la
  tabla muestra solo el número de paso. **Pendiente:** FCL/LCL si aplica.
- `validarOperacion(definicion)` devuelve la lista de problemas (vacía = consistente): pasos 1..n; responsables de
  pasos y actividades definidos; ids de actividades y tabs únicos; cada actividad con gestión y en exactamente una
  tab; las tabs solo usan ids que existen (Información, Archivos y Bitácora sin actividades); la gestión solo define
  actividades de su área, con `requiere` y `key` existentes; formularios propios y fechas de Información de
  actividades que existen. Correrla al agregar o cambiar una operación (prueba rápida con esbuild + node).

### Agregar una operación

1. `lib/operaciones/<clave>.ts` con su `DefinicionOperacion` (actividades, gestión por área en la carpeta de
   cada actor y formularios propios si los hay).
2. 1 entrada en `OPERACIONES` y, si es un transporte nuevo, en `TRANSPORTE_OPERACION`.
3. `validarOperacion` sin errores.

Las rutas de abajo sin carpeta son relativas a `general/`.

## Pantalla (`components/vista-general.tsx`)

1. **Tabla de embarques** — `embarques-table.tsx` (`DataTable`, mismo patrón que Cotizaciones). Coordinaciones
   reales con tracking (`seg_coord_id`) de `hooks/use-embarques-tracking.ts` (mismo query que la tabla de
   tracking del módulo actual), sin las que siguen en CTS (estado 75, instrucciones sin finalizar; «Crear
   coordinación» las pasa a 40). Trae File, cliente, transporte, origen, destino, servicio y estado; ETD
   (salida del primer tramo), ETA (llegada del último) y carrier (aerolíneas de los tramos) salen de
   `hooks/use-tramos-embarques.ts` (`listar-coordinacion-legs-resumen`, una consulta para toda la tabla; OPS 2.3
   la invalida). `pasoActual` = `ESTADO_ID_TRACKING` (base 0) + 1 (`pasoDeEstadoTracking` en
   `shared/lib/operacion.ts`): cada nodo del proceso BPM es un paso, en el mismo orden (Expo Aérea: proceso
   10030, 6 nodos); pasado el último o con `estado_fin_tracking`, «Finalizado» (n + 1).
   El seleccionado va en la URL (`?embarque=<sqid del id de la coordinación>`, `vista-general.tsx`): se cambia
   con `history.replaceState` (sin historial ni petición al servidor) y al entrar con el link se selecciona solo
   cuando la lista lo trae.
2. **Resumen del seleccionado** (siempre visible) — `resumen-embarque.tsx`: franja con file/estado,
   botones **Actividades** (Sheet de detalle) y **Tracking** (Sheet del tracking interactivo), datos breves y el
   **tracking general** de 6 pasos (`tracking-general.tsx`, solo visual).
3. **Tabs de gestión** — `tabs-embarque.tsx` (tabs verticales como `TarifasTabs`). Cada tab es un
   componente en `components/pasos/`.
   Arriba, un buscador (`Combobox`) de tabs y actividades del perfil por nombre o código (`3.1`,
   `OPS 3.1`): abre la tab, la sub-tab del tipo y resalta la tarjeta (`EnfoqueActividad`).
4. **Sheet de tracking interactivo** — `tracking-sheet.tsx`. Solo el componente existente
   `TrackingDetalle` (`@/features/tracking`), con los datos del embarque seleccionado
   (`CoordinacionTracking` en `shared/lib/tipos.ts`: mismos nombres que `Coordinacion`). `puedeRetroceder={false}`;
   `ocupado` mientras se guarda. Conectado en `useEmbarquesTracking` como `TrackingVista` del módulo actual:
   `codTipoDe` (catálogo `EMBARQUE_AEREO_EXPORTACIOES` del transporte) y `actualizar` (seguimiento con
   `http.post` a `actualiza-estado-emb-kb`: el hook `useActualizarEstadoEmbKb` no acepta `meta`; si responde `success: false` no sigue; luego `useUpdateCoordinacionEstado` con
   el estado de tracking; un solo toast y reconsulta). `codTipoTracking` y `onActualizarEstadoTracking` de
   `VistaGeneral` lo reemplazan si la pantalla los pasa. No agregar otro contenido aquí.
5. **Sheet de actividades** — `detalle-actividades-sheet.tsx`: detalle del Excel por paso y área,
   independiente del tracking interactivo.

## Dónde vive cada cosa

| Qué                                    | Dónde                                                                       |
| -------------------------------------- | --------------------------------------------------------------------------- |
| Pasos del tracking y tabs              | `lib/operaciones/<clave>.ts` (`pasos`, `tabs`)                              |
| Reglas de tabs y permisos por perfil   | `lib/pasos.ts` (reciben la operación)                                       |
| Tipos (`PerfilEmbarque`, embarque)     | `shared/lib/tipos.ts`                                                       |
| Datos de ejemplo (borrar con la API)   | `lib/datos-maqueta.ts`                                                      |
| Piezas reutilizables (sección, dato…)  | `shared/components/utils.tsx`                                               |
| Campos de captura (input por tipo)     | `shared/components/campos.tsx`                                              |
| Campos de Información (corporativos)   | `shared/lib/campos-embarque.ts`                                             |
| Valores de Información (reales)        | `hooks/use-informacion-embarque.ts` (`useInformacionEmbarque`)              |
| Actividades de Expo Aérea (69)         | `shared/lib/actividades-tracking.ts` (`actividades` de `AEREO_EXPO`)        |
| Tipos de interacción (9)               | `shared/lib/interacciones.ts`                                               |
| Motor de gestión (tipo y helpers)      | `shared/lib/gestion-actividades.ts`                                         |
| Cómo se trabaja cada actividad         | `<actor>/lib/gestion-actividades.ts` (asignado en `responsables`)           |
| Formulario propio de una actividad     | `<actor>/components/`, asignado en `formularios` de la operación            |
| Embarque seleccionado (formularios)    | `EmbarqueContext` en `shared/components/embarque-context.tsx`               |
| Guías reales (HAWB, MAWB, masters)     | `operaciones/hooks/use-guias-embarque.ts` (OPS 1.1, 1.2 y cabecera)         |
| Tarjeta genérica de una actividad      | `shared/components/tarjeta-actividad.tsx`                                   |
| Tab genérica (todas las del flujo)     | `components/pasos/paso-actividades.tsx`                                     |
| Tabs con contenido propio              | `pasos/paso-informacion.tsx`, `pasos/paso-archivos.tsx`                     |
| Archivos del embarque (conectados)     | `shared/lib/archivos-actividad.ts`; `shared/hooks/use-archivos-embarque.ts` |
| Fechas de movimiento (ATD 158, ATA 160) | `shared/hooks/use-fechas-movimiento.ts`                                    |
| Archivos de una actividad (conectados) | `shared/components/archivos-actividad.tsx` (en `TarjetaActividad`)          |
| Bitácora del embarque                  | `bitacoraEmbarque` en `general/lib/bitacora.ts` (histórico real)            |
| Correo de una actividad (2.1)          | `useEnviarCorreo` + `shared/lib/correo.ts` → `enviar-correo-coordinacion`   |
| Panel de correo (2.2, 10 actividades)  | `shared/components/correo-actividad.tsx` (`CorreoCliente` lo usa)           |

## Tracking general (Exportación Aérea)

Fuente: revisión del ERP Aéreo (#334), `flujo-aereo-expo-nuevo.xlsx` (hoja _Pasos generales_). Cada paso tiene
nombre corto, nombre consolidado, alcance (tooltip) y áreas responsables (OPS, Bodega, CBX):

1. **Reserva** — Coordinación y reserva (OPS, Bodega)
2. **Documentación** — Documentación y gestión aduanera (OPS, CBX)
3. **Bodega** — Recepción, liberación y despacho de bodega (OPS, Bodega)
4. **COMBEX** — Recepción en COMBEX y documentación final (OPS, CBX)
5. **Salida** — Despacho, salida aérea y complementaria (OPS, CBX)
6. **Cierre** — Arribo y cierre de la operación (OPS, CBX)

### Actividades (qué paso original va en cada paso)

`shared/lib/actividades-tracking.ts` (`ACTIVIDADES_TRACKING`) es la hoja _Flujo_ de `flujo-aereo-expo-nuevo.xlsx`:
78 actividades con paso, responsable, código (numerado por pestaña: pestaña 5 → 5.1, 5.2…), proceso, entrada,
actividad, resultado, tipo (Principal/Opcional/Condicional/Excepción/Transversal), control, reglas, mensaje
(número de la hoja _Mensajes_) y `original` (código del Excel anterior, _Tracking 6 pasos_; vacío si es nueva).
La tarjeta muestra las reglas y el mensaje. Responsables: OPS, Bodega, CBX, **Jefe** (marcar exento) y
**Sistema** (avisos automáticos); Jefe y Sistema se trabajan en la pantalla de Operaciones.
El `id` es `"<responsable> <código>"` (ej. `"OPS 3.1"`, `"Bodega 3.2"`) porque los códigos se repiten entre
áreas. Se usa en:

- el tracking general (cantidad de actividades por paso);
- las tabs (cada actividad es una tarjeta con su formulario, ver abajo);
- el Sheet de actividades (`detalle-actividades-sheet.tsx`), por paso y área.

Los pasos son `pasos` de `AEREO_EXPO` (`lib/operaciones/aereo-expo.ts`); otra operación define los suyos.

## Tabs: actividades generalizadas

Las tabs cubren **las 78 actividades** de la hoja _Flujo_ (13 pestañas de flujo + Cancelación), cada una en **exactamente una** tab
(`tabs[].actividades` de la operación, en el orden en que se trabajan). En la lista lateral se agrupan por paso del
tracking (`1 · Reserva`, `2 · Documentación`…); la tab muestra check si su paso ya pasó y un punto si es el actual.

| Paso | Tab                        | Actividades                                           |
| ---- | -------------------------- | ----------------------------------------------------- |
| —    | Información                | —                                                     |
| 1    | Asignación de guías        | OPS 1.1–1.3 (1.3 = draft), Jefe 1.4 (exento)          |
| 1    | Reservas                   | OPS 2.1–2.4                                           |
| 2    | Draft y preaviso           | OPS 3.1                                               |
| 2    | Gestión aduanera           | OPS 4.1–4.4, CBX 4.5                                  |
| 3    | Recepción en bodega        | OPS 5.1, 5.3, 5.12; Bodega 5.2, 5.4–5.18; Sistema 5.9 |
| 3    | Liberación y despacho      | OPS 6.1, Bodega 6.2–6.7                               |
| 4    | Recepción en COMBEX        | CBX 7.1–7.8                                           |
| 4    | Tarifas y cargos           | OPS 8.1                                               |
| 4    | Guía final y documentación | OPS 9.1–9.5, CBX 9.6–9.10                             |
| 5    | Despacho y salida          | CBX 10.1–10.3, 10.5–10.7; OPS 10.4                    |
| 5    | Complementaria             | CBX 11.1, 11.2, 11.4, 11.5; OPS 11.3                  |
| 6    | Arribo y cierre            | CBX 12.1, 12.2; OPS 12.3–12.7                         |
| —    | Archivos (extra)           | —                                                     |
| —    | Bitácora (extra)           | —                                                     |
| —    | Cancelación (extra)        | OPS 13.1                                              |

### Tipos de interacción (`shared/lib/interacciones.ts`)

Cada actividad se trabaja con uno de 10 tipos; todos se ven con la misma tarjeta. **Son de uso interno: el
nombre del tipo no se muestra al usuario** (solo define icono, campos base y botón). En pantalla no usar
términos técnicos: el usuario ve la actividad, sus campos y el botón con la acción.

| Tipo            | Para qué                                  | Campos base                                     |
| --------------- | ----------------------------------------- | ----------------------------------------------- |
| Formulario      | Registro de datos                         | Observaciones                                   |
| Dato especial   | Peso, medidas, correlativo vs. referencia | — (los de la actividad + comparación)           |
| Confirmación    | Verificar y dejar constancia              | Fecha y hora, Confirmado por                    |
| Correo          | Aviso a cliente, destino o proveedor      | Destinatarios, Asunto, Fecha de envío, Adjuntos |
| Aviso           | Mensaje automático del sistema            | — (solo consulta)                               |
| Orden de compra | OC del embarque                           | Proveedor, No. OC, Monto, Moneda                |
| Documento       | Generar, emitir o imprimir                | Fecha                                           |
| Evidencia       | Fotografías                               | Fotografías                                     |
| Seguimiento     | Trámite hasta que concluye                | Estado, Fecha, Observaciones                    |
| Incidencia      | Excepción con motivo y autorización       | Motivo, Autorizado por, Detalle                 |

### Campos de captura (`shared/components/campos.tsx`)

Un componente por tipo de dato, con los mismos componentes que ya usa el proyecto (no inputs a mano):

| `tipo` del campo  | Componente           | Se ve como                                       | Patrón existente                                  |
| ----------------- | -------------------- | ------------------------------------------------ | ------------------------------------------------- |
| `casillas`        | `CampoCasillas`      | `Checkbox` por opción                            | embarques `formulario-alternativo`, detalles      |
| `texto`, `numero` | `CampoTexto`         | `Field` + `InputGroupInput`                      | pricing (`CampoMetodo`)                           |
| `seleccion`       | `CampoSeleccion`     | `Select` con `opciones` fijas (obligatorias)     | embarques `ruta-dialog`, `formulario-alternativo` |
| `catalogo`        | `CampoCatalogo`      | `Combobox` con búsqueda (catálogo por conectar)  | embarques `ruta-dialog`, `nueva-entidad-captura`  |
| `fecha`           | `CampoFecha`         | `Popover` + `Calendar` (fecha en español, `PPP`) | embarques `paso-confirmar-destino`                |
| `fecha-hora`      | `CampoFecha conHora` | lo mismo + hora (`type="time"`)                  | —                                                 |
| `area`            | `CampoArea`          | `Textarea`                                       | embarques `formulario-alternativo`                |
| `archivo`         | `CampoArchivos`      | zona de arrastrar o seleccionar (`acepta`)       | embarques `public/file-dropzone`                  |

Regla: lista corta y fija (Sí/No, PP/CC, estado…) → `seleccion` con `opciones`; proveedores, líneas aéreas,
agentes, monedas, clientes… → `catalogo`. Fotografías → `acepta: "image/*"`. `soloLectura` deshabilita el control.
Con valor y editable, cada campo muestra una **x** al final para limpiarlo (`BotonLimpiar`, mismo estilo que
`ComboboxOpcion` de pricing): selección, fecha, hora, texto, número y área; el `Combobox` usa `clearable`.

### Campos de Información (`shared/lib/campos-embarque.ts`)

v2 es un **rediseño**: la tab Información (`pasos/paso-informacion.tsx`) se lee en **cards**, no en formulario
de solo lectura. Muestra **solo lo que muestra la CTS del módulo actual** (`STEPS_CTS` en
`components/cts-detalle/secciones-wizard-privado.tsx`), sin datos extra: **una card por paso**: Shipper,
Consignatario, Notificación, Facturación, Detalles, Rutas, Fechas y Producto (esta última a todo el ancho).
Gastos y Documentos de la CTS no van aquí (los archivos están en la tab Archivos) y Seguimiento es el tracking.
Cada card junta varios datos en pocas líneas (p. ej. nombre + NIT · industria · país; dirección + municipio ·
departamento · país; contacto con email y teléfono; cada carga con bultos · peso · medidas · CW · embalaje, valor,
país, partida y régimen, y en el encabezado productos, bultos, peso y "CW total" como la tabla de la CTS).
Producto y Rutas son listas (cada carga y tramo). Fechas lista las fechas del embarque
(`CAMPOS_FECHAS`, en el orden del proceso); muestra las que tienen valor y, aunque no tengan, las marcadas
`mostrarSiempre` (Recolección, ETD, ATD, ETA y ATA, con "—"). Son las del módulo actual (Fecha
Inicio, Fecha de Recolección, ETD, ETA y Fecha de entrega COMBEX) y las que registra el Excel de procesos
(envío de solicitud de reserva, recepción en bodega, salida real, aviso de salida, nueva fecha de salida y llegada
real). Cada fecha anota su origen y, en `actividad`, la actividad del Excel que la registra. Los documentos CROPA la CTS los pide solo con el gasto 127, por
eso sin valor no se dibujan. Cod File no se repite (está en el
resumen). Información es solo consulta para todos (sin botón Editar): los datos se cambian en el formulario de cada paso. De la CTS se toman los **pasos** y los
**campos**: misma clave, nombre, obligatorio y opciones (`CAMPOS_SHIPPER`, `CAMPOS_CONSIGNATARIO`,
`CAMPOS_NOTIFICACION`, `CAMPOS_FACTURACION`, `CAMPOS_DETALLES`, `CAMPOS_PRODUCTO`, `CAMPOS_RUTA`,
`CAMPOS_FECHAS`, `CAMPO_COD_FILE`); no sus pestañas ni formularios. Los valores son reales (`useInformacionEmbarque`, por `key`), con las mismas fuentes
que la carta de instrucciones del operador y la CTS del módulo actual:

- Shipper, Consignatario, Notificación, Facturación, Detalles y Producto: la carta guardada
  (`useDatosCartaPrivada` → `cartaDesdeFuente`). Los ids se leen con su nombre con `CatalogosCarta` de la carta
  (`ConNombres` en `paso-informacion.tsx`), que además llena lo que falta como en la carta del operador (Shipper
  con su entidad, Facturación con el maestro del cliente, Detalles con la opción del select); solo en pantalla.
  El CW de cada carga, si no viene, con la unidad de medida (`cw` del catálogo de Producto).
- Rutas: tramos de la coordinación (`useCoordinacionLegs`, `filasRutas` de Instrucciones), con los nombres del registro.
- Fechas: Fecha Inicio (lista de coordinaciones), recolección y entrega COMBEX (fechas de movimiento 266 y 324; la
  recolección, si no se registró, la de la carta), ETD (salida del primer tramo) y ETA (llegada del último). Las
  que solo registra el Excel quedan vacías.
- Rutas y Fechas siguen vacías hasta confirmar la reserva (`reservaConfirmada`, o la validación de OPS 2.3 registrada
  en el histórico: `useRegistrosReserva`). «Documentos de exportación»: archivos reales (`useArchivosEmbarque`, por `tipoId`).
  `key` es el nombre del dato en el módulo actual, para conectar la API sin traducir; el origen de cada lista
  está anotado en el archivo. Cómo se combina cada campo en su card lo decide `pasos/paso-informacion.tsx`. Las actividades que
  piden un dato que ya existe usan el mismo nombre (p. ej. _Aerolínea_, _Nro. Vuelo_, _Cantidad (bultos)_).

### Gestión de cada actividad (`<actor>/lib/gestion-actividades.ts`)

Cada actor define las suyas: `GESTION_OPERACIONES` (31, OPS), `GESTION_BODEGAS` (16, Bodega) y
`GESTION_COMBEX` (22, CBX), las de Expo Aérea; la operación las asigna a cada área en `responsables`. Tipo y
helpers en `shared/lib/gestion-actividades.ts`. Toda actividad debe tener su gestión (`validarOperacion`).

`GESTION_<ACTOR>["<id>"]`: `interaccion`, `campos` propios (van antes de los base), `accion` (texto del
botón), `compara` (referencia del control del Excel: muestra la referencia, "Actual" y "Diferencia"), `requiere`
(actividades previas, se muestran como "Antes: <actividad>") y `pendiente` (parte aún sin maquetar, p. ej. la tabla de rubros de OPS 9.2).

Campo con `key` (`"<sección>.<key>"` de `InformacionEmbarque`, ej. `"cargas.pesoTotal"`, `"fechas.fecha_salida"`): es el
mismo dato que en Información (`shared/lib/campos-embarque.ts`). Sirve para consultarlo si ya se ingresó (#129).
Toda `key` debe existir en los `CAMPOS_*` de su sección.

### Tarjeta (`shared/components/tarjeta-actividad.tsx`) y tab genérica (`pasos/paso-actividades.tsx`)

Tarjeta: encabezado (icono, código, actividad, responsable, tipo del Excel, estado), cuerpo (entrada,
actividades previas, comparación, campos) y pie (control, resultado y botón). Estado de maqueta según el paso
del embarque: Hecha / En curso / Pendiente; las excepciones dicen "Solo si aplica".
Los campos que pinta la tarjeta (`camposDe(gestion)`) no se guardan: van dentro de `CamposSinConectarContext`
(`shared/components/campos.tsx`) y su etiqueta lleva la bandera `BanderaSinConectar` (también en solo consulta),
con una leyenda arriba. Las actividades conectadas pintan sus campos fuera de la tarjeta (`antesDeCampos`), sin bandera.

Tab genérica: encabezado (título y descripción), aviso (si la tab lo define) y **tabs horizontales por tipo**
del Excel (`ORDEN_TIPOS`: Principal, Opcional, Condicional, Transversal, Excepción; siempre las 5, con su
conteo; las que no tienen actividades quedan bloqueadas; abre la primera con actividades). Dentro de cada tipo, actividades agrupadas por proceso. Cada actividad se muestra con la tarjeta común y la gestión de su
responsable en la operación (`responsables[<área>].gestion`), o con su formulario propio si la operación lo
define (`formularios`, ej. OPS 1.1, 1.2 y 2.1 en Expo Aérea).

### Agregar o mover algo

- Mover una actividad de tab: cambiar su id de lista en `tabs` de la operación.
- Agregar una tab: 1 entrada en `tabs` de la operación (con su `icono`).
- Cambiar cómo se captura una actividad: su entrada en `<actor>/lib/gestion-actividades.ts`.
- Un formulario propio de un actor (fuera de la tarjeta común): en `<actor>/components/`, asignado en
  `formularios` de la operación (recibe `PropsActividad` y `gestion`).
  Ej.: OPS 2.1 (`operaciones/components/solicitud-reserva.tsx`) elige el formato de reserva de la aerolínea
  (`operaciones/lib/formatos-reserva.ts`: Iberia, LATAM, Delta; o General) y pinta sus campos controlados en
  `antesDeCampos` de `TarjetaActividad` (`components/campos-reserva.tsx`), sin los de la tarjeta.
- Un campo nuevo para todo un tipo: `base` del tipo en `INTERACCIONES`. Una actividad cuya acción conectada no guarda
  esos campos los quita con `sinBase: true` (ej. OPS 1.1 y 1.2 sin Observaciones; OPS 2.1 con formato de aerolínea, solo General la lleva).

### Guías (OPS 1.1 y 1.2, conectadas)

`operaciones/components/asignacion-guias.tsx` con `operaciones/hooks/use-guias-embarque.ts`, mismos endpoints que el
paso 1 de «Seleccionar destino» del módulo actual: `useFetchGuiasCoordinacion` (HAWB / MAWB),
`useListarMasterDisponiblesCoordinacion` (consolidado) y `useAsignarMasterCoordinacion` (con `num_guia_master` la
elegida; sin número, una nueva o la de directo), y verifica que quedó asignada. OPS 1.1 asigna la HAWB con
`useAssignCorrelativoGuiaXCriterio` (el de «Crear coordinación»; aéreo consolidado y directo, courier no) si aún no
existe; OPS 1.2 espera la HAWB, porque el backend no asigna master sin ella. Con la guía asignada la tarjeta
queda Hecha y solo consulta. Courier no lleva master (sin acción). La tarjeta común acepta `estado`, `onAccion`,
`accionDeshabilitada` y `procesando` para los formularios conectados (sin `onAccion`, el botón sigue deshabilitado).

### Draft de la guía (OPS 1.3, conectado)

`operaciones/components/draft-guia.tsx` con `operaciones/hooks/use-draft-guia.ts`: «Generar draft» abre el PDF de la
guía aérea del módulo actual (`usePdfEmbarque` → `pdf-generator-embarques`, con `isDraft`: marca de agua «DRAFT»)
con coordinación, cargas, tramos, guías, gastos y entidades reales. Antes del botón muestra los datos del control
(Shipper, Consignatario, bultos, peso, destino, HAWB y MAWB) de las mismas consultas. El back no registra que el
draft se generó: el estado de la tarjeta sigue el del paso.

### Reserva (OPS 2.1 y 2.3 conectadas en parte; 2.2 y 2.4 con el correo)

El back no tiene tabla de reserva ni endpoint de booking. `operaciones/lib/reserva.ts` +
`operaciones/hooks/use-reserva-embarque.ts`:

- OPS 2.1 (`components/solicitud-reserva.tsx`): formato General (`CAMPOS_RESERVA_GENERAL`, Excel «Solicitud de
  reserva») o el de la aerolínea del tramo 1 (`formatoDeAerolinea`); campos prellenados con coordinación, cargas,
  tramos y guías (`valorInicial`; el AWB es la MAWB). «Preparar solicitud» la registra en el histórico de la
  coordinación (`insertar-historico-coordinacion`, `ACTUALIZACION`, `origen: "reserva"`) y descarga su Excel
  (`lib/documento-reserva.ts`, ExcelJS por `exportarExcel`): General, Iberia y Delta como formulario dato · valor
  (el General junta UN / Clase / PI en «Si es carga DG incluir»); LATAM, una fila por guía (`disposicion`). Ya
  registrada, «Descargar Excel» lo vuelve a generar con lo registrado.
- OPS 2.3 (`components/validacion-reserva.tsx`): Nro. Vuelo y Fecha de vuelo al tramo 1
  (`actualizar-coordinacion-legs` con `payloadRuta`); booking y condiciones al histórico. Compara con la fecha de la
  solicitud.
- Con su último registro en el histórico, la tarjeta queda Hecha (solo consulta, «Editar» registra uno nuevo).
- OPS 2.2 y 2.4 (correos, `operaciones/components/correo-reserva.tsx` + `lib/correos-reserva.ts`): el correo se arma
  con la solicitud (2.1) o la validación (2.3) en el panel común de correo (`CorreoActividad`); «Registrar envío» (histórico, `origen: "reserva"`)
  deja constancia del envío desde el correo del usuario. Hecha con un correo enviado o el envío registrado.

### Preaviso al destino (OPS 3.1, conectado en parte)

`operaciones/components/preaviso-destino.tsx` + `operaciones/hooks/use-preaviso-embarque.ts` + `operaciones/lib/preaviso.ts`
(#479): datos reales del envío (los de la reserva y el vuelo del tramo 1), agente en destino con `AsyncComboboxInput`
(`buscarEntidadesPorNombre`, PROVEEDOR / PRE-PROVEEDOR), formato según el servicio, correo y observaciones.
«Registrar preaviso» lo guarda en el histórico (`origen: "preaviso"`, helpers genéricos `registroHistorico` /
`registrosDeOrigen` de `lib/reserva.ts`); con registro queda Hecha. Correo con el panel común de correo (`CorreoActividad`) y «Ver draft para
adjuntar» (`useDraftGuia`).

### Gestión aduanera (OPS 4.1–4.4 y CBX 4.5, conectada en parte)

`operaciones/components/gestion-aduanera.tsx` + `operaciones/hooks/use-gestion-aduanera.ts` + `operaciones/lib/aduana.ts`
(#485): un formulario para las 5 actividades de la tab (`DEFINICIONES_ADUANA`). Lo capturado va al histórico
(`origen: "aduana"`); con registro queda Hecha («Editar» registra uno nuevo). Los PDF se suben como documentos de la
coordinación (`useDocumentosOperador`, mismos tipos que Instrucciones): DEPREX en 4.1; Factura, Lista de Empaque y Otros
en 4.2; DUA Simplificada y Definitiva en 4.4. Solo los campos de la gestión de cada actividad (sin campos nuevos). 4.1 registra la referencia (File / HAWB / MAWB reales) y la
moneda del catálogo; 4.2 busca la agencia en proveedores (`AsyncComboboxInput`); 4.4 muestra HAWB y MAWB para comparar.
Sin endpoint de correo: la solicitud a la agencia se envía desde el correo del usuario.

### Recepción en bodega (OPS 5.1 a Bodega 5.18, conectada en parte)

`bodegas/components/recepcion-bodega.tsx` + `bodegas/hooks/use-recepcion-bodega.ts` + `bodegas/lib/recepcion.ts`
(#489): un formulario con los campos de la gestión de cada actividad (`camposRecepcion`, sin campos nuevos). Lo
capturado va al histórico (`origen: "recepcion-bodega"`); con registro queda Hecha («Editar» registra uno nuevo).
OPS 5.1 se prellena con la dirección y la fecha de recolección de la carta y guarda la fecha como fecha de movimiento
266 (la de Información). Proveedores (5.2, 5.11, 5.16) con `AsyncComboboxInput`; moneda del catálogo. 5.5, 5.6 y 5.14
comparan con la carga declarada (5.14, con el repeso de 5.6). OPS 5.3 arma el correo al cliente con el transporte
vigente (5.4 si es posterior a 5.2): panel común de correo (`CorreoActividad`), y se registra. Sistema 5.9 queda Hecha con 5.5 y
muestra sus avisos (ingreso y empaque). Bodega 5.8 solo sube archivos (NRM y boletas de peso, «OTRAS»): queda Hecha con
ambos, sin registro en el histórico, y 5.10 los exige para cerrar (#609). Bodega 5.15 registra la solicitud de material
(material, cantidad, unidad); la salida en SAP queda fuera (#610). Sin conectar: Bodega 5.7 (las fotografías se suben,
pero no se exigen).

### Liberación y despacho (OPS 6.1 y Bodega 6.2 a 6.7, conectada en parte)

`bodegas/components/despacho-bodega.tsx` + `bodegas/hooks/use-despacho-bodega.ts` + `bodegas/lib/despacho.ts`
(#491): mismo formulario que la recepción (campos de la gestión, sin campos nuevos); lo capturado y lo calculado
(guías, piezas, peso, transporte) van al histórico (`origen: "despacho-bodega"`). OPS 6.1 exige la DUCA de OPS 4.4
(prellena el número) y su PDF (DUA Simplificada o Definitiva, documentos de la coordinación). 6.2 busca el proveedor
en entidades; 6.3 genera el PDF de etiquetas en el back (`POST generar-etiquetas`, rango de bultos; lo guarda como
documento de la coordinación) y lo abre para imprimir, sin él no se registra (`etiquetas-carga.tsx`,
`hooks/use-etiquetas-bodega.ts`); 6.4 genera en el navegador el PDF del manifiesto de salida (el del legacy,
`bodegas/lib/pdf-manifiesto.ts`: unidad y piloto de 6.2, guías y un QR con todas ellas con
`shared/lib/generador-qr.ts` y `qrcode-generator`), lo abre para imprimir y lo sube como archivo de la actividad
(OTRAS); sin él no se registra (`manifiesto-salida.tsx`, `hooks/use-manifiesto-bodega.ts`); 6.5 requiere 6.1 y el No. de pase, registra
guías, DUCA, carga y transporte, y una vez registrado imprime el PDF armado en el navegador con jsPDF
(`pase-salida.tsx`, `lib/pdf-pase-salida.ts`); 6.6 requiere 6.5
(transportista de 6.2) y 6.7 requiere 6.6 y compara las piezas despachadas con las recibidas (5.5). Si OPS 5.1 indica
que el cliente entrega en el aeropuerto, 6.2, 6.6 y 6.7 avisan «No aplica» y no se exigen. 6.6 exige la firma o
evidencia de recepción del transportista (PRUEBA ENTREGA, subida en la tarjeta) para confirmar el despacho. Sin
conectar: nada de la tab (el back sigue sin salida en sistema ni inventario).

### Recepción en COMBEX (CBX 7.1 a 7.8, conectada en parte)

`combex/components/recepcion-combex.tsx` + `combex/hooks/use-recepcion-combex.ts` + `combex/lib/recepcion-combex.ts`
(#493): mismo formulario que la liberación y despacho (toma sus datos con `useDespachoBodega`); lo capturado y lo
calculado van al histórico (`origen: "recepcion-combex"`). 7.1 y 7.5 muestran guías, piezas y peso de bodega; 7.2
compara el peso oficial con el de bodega y 7.6 las medidas, y 7.6 exige la DUCA escaneada (DUA Simplificada o
Definitiva). 7.5 y 7.6 avisan «No aplica» si la carga pasó por bodega (OPS 5.1). Requisitos: 7.2 y 7.5 ← 7.1; 7.3 y
7.7 ← 7.2; 7.8 ← 7.2, 7.3 y 7.7. 7.8 arma el correo al cliente (repeso, boleta, selectivo): panel común de correo (`CorreoActividad`), y se
registra. Sin conectar: archivos (comprobante, fotografías, NRM, cierre, boletas) y CBX 7.4.

### Tarifas y cargos (OPS 8.1, conectada)

`operaciones/components/tarifas-cargos.tsx` + `operaciones/hooks/use-tarifas-cargos.ts` +
`operaciones/lib/tarifas-cargos.ts`: compara los gastos de la coordinación de la versión 1 (los que el back copia de
la cotización, `copiar_datos_cotizacion_embarque`) contra los de la última versión (la de cada «Recalcular» del
módulo actual), por servicio y proveedor, con las mismas consultas que los gastos de Instrucciones. Costo y venta
con la moneda de venta; totales, profit real y cotizado por moneda. Rubros con diferencia, no cotizados o quitados
exigen «Autorizado por». Requisitos: repeso oficial (CBX 7.2) y gastos en la coordinación. Lo confirmado y lo
calculado (totales, profit, peso oficial, versión, rubros con diferencia) van al histórico (`origen: "tarifas"`).
El recálculo con el peso oficial sigue en la coordinación del módulo actual.

### Guía final y documentación (OPS 9.1 a CBX 9.10, conectada en parte)

`operaciones/components/guia-final.tsx` + `operaciones/hooks/use-guia-final.ts` + `operaciones/lib/guia-final.ts`
(#499): mismo formulario que la recepción en COMBEX (campos de la gestión, sin campos nuevos); lo capturado y lo
calculado van al histórico (`origen: "guia-final"`). 9.1 se prellena con el peso oficial (CBX 7.2) y las piezas y
se compara con el draft (carga declarada); requiere CBX 7.2 y OPS 8.1. 9.2 y CBX 9.7 abren el PDF de la guía final
(`usePdfEmbarque` sin «DRAFT»: MAWB y HAWB). 9.3 arma el correo al cliente (guía, peso y cargos de OPS 8.1). 9.4
muestra los datos reales para el proveedor de seguros (`DatosParaProveedor`) y exige la Factura Cobertura Seguro;
CBX 9.6, la Hoja de Seguridad MSDS (documentos de la coordinación). 9.9 y 9.10 muestran venta y profit de OPS 8.1
(9.9 prellena el agente en destino de OPS 3.1). Requisitos: 9.2 ← 9.1; 9.3, 9.7 y 9.8 ← 9.2. Sin conectar: descartes,
CCA a la aerolínea, impresión de manifiesto, ND y NC.

### Despacho y salida (CBX 10.1 a CBX 10.7, conectada en parte)

`combex/components/despacho-salida.tsx` + `combex/hooks/use-despacho-salida.ts` + `combex/lib/despacho-salida.ts`
(#501): mismo formulario que la guía final (campos de la gestión, sin campos nuevos); lo capturado y lo calculado van
al histórico (`origen: "despacho-salida"`). 10.1 prellena el vuelo (reserva confirmada o tramo 1) y compara vuelo y
fecha reales con la reserva (OPS 2.3). 10.2 (requiere 10.1) arma el aviso de salida: directo → cliente; consolidado →
cliente y destino, sin la master (también sin el botón del PDF de la MAWB, `PdfGuiaFinal`). 10.3 (requiere OPS 2.3 y
tramos) guarda el vuelo y la ETD en el tramo 1 y la ETA en el último (`actualizar-coordinacion-legs`, como OPS 2.3) y
arma el aviso al cliente. OPS 10.4 requiere la no salida (CBX 10.5) y toma su nueva fecha y motivo. CBX 10.7 requiere
el CCA de OPS 9.5 y lo muestra. 10.1 guarda la ATD como fecha de movimiento tipo 158 (`shared/hooks/use-fechas-movimiento.ts`,
#607). El correo de 10.2 y 10.3 va con el panel común de correo (`CorreoActividad`).

### Complementaria (CBX 11.1 a CBX 11.5, conectada en parte)

`combex/components/complementaria.tsx` + `combex/hooks/use-complementaria.ts` + `combex/lib/complementaria.ts` (#503):
mismo formulario que el despacho y salida (campos de la gestión); lo capturado y lo calculado van al histórico
(`origen: "complementaria"`). 11.1 muestra el Pago de DEPREX (OPS 4.1, requisito). 11.2 (requiere CBX 10.1) arma la
solicitud a la agencia (OPS 4.2) con la DUCA simplificada (OPS 4.4) y sube la DUA Complementaria (documento de la
coordinación, `dua_complementaria`). OPS 11.3 (requiere 11.2) arma la OC a la agencia. 11.4 (requiere 11.2) cuenta los
días desde la solicitud (aviso al operador a los 3 días). 11.5 (requiere 11.4 y la DUA Complementaria subida) arma el
aviso de cierre. Sin conectar: generación de la OC (los correos van con el panel común de correo (`CorreoActividad`)).

### Arribo y cierre (CBX 12.1 a OPS 12.7, conectada en parte)

`operaciones/components/arribo-cierre.tsx` + `operaciones/hooks/use-arribo-cierre.ts` + `operaciones/lib/arribo-cierre.ts`
(#505): mismo formulario que la complementaria; lo capturado y lo calculado van al histórico (`origen: "arribo-cierre"`).
CBX 12.1 (requiere CBX 10.1) compara la ATA con la ETA del último tramo y la guarda como fecha de movimiento tipo 160. CBX 12.2 (requiere 12.1) arma el aviso de
llegada al cliente (consolidado sin la master). OPS 12.3 y 12.4 (requieren OPS 8.1) muestran la tarifa confirmada y son
excluyentes (NO CASS → OC; CASS → reporte), porque el back no tiene la bandera CASS. OPS 12.5 requiere el pago a la
línea aérea (12.3 o 12.4) y «¿Cargos pendientes?» = No. OPS 12.6 resume las fechas reales (ATD y ATA de las fechas de
movimiento 158 y 160, o del histórico si no están; aviso, facturación) y OPS 12.7 las OC registradas (Bodega 5.11, 5.16, OPS 11.3 y 12.3). Sin conectar: generación de OC,
reporte CASS y envío a facturación (el aviso de llegada va con el panel común de correo (`CorreoActividad`)).

## Perfiles: Operaciones, Bodegas, Combex

Los perfiles salen de los **permisos reales** (`hooks/use-acceso-embarque.ts`, #550): acciones
`permite-operaciones`, `permite-bodega` y `permite-combex` de la opción `OPCION_PERMISOS_EMBARQUE` de la categoría
de la pantalla. Un usuario puede tener varias: ve la **unión**. Encima, las acciones normales de esa opción: sin Ver
→ mensaje "sin permisos"; sin Editar → todo en solo consulta. Las funciones de `lib/pasos.ts` reciben un
`AccesoEmbarque` (`perfiles` + `puedeEditar`). El prop `perfil` de `VistaGeneral` se ignora (deprecado).
Segundo nivel, el **puesto** (`hooks/use-nivel-puesto.ts`, back `obtener-nivel-puesto`): `PUESTO.TIPO_PUESTO_ID`
más alto de los puestos activos del usuario en la empresa y CC actuales (`USUARIO_EMPLEADO_PUESTO → PUESTO`; 419
operador, 420 jefe, 421 gerente; sin puesto = operador). Las actividades del responsable Jefe solo las edita un jefe
o gerente; el gerente ve todas las tabs y actividades aunque no tenga `permite-*` y edita como jefe.

Reglas en `lib/pasos.ts` (sección _Permisos por perfil_), según el responsable de cada actividad y el `perfil` que
la operación le da (`responsables`; en Expo Aérea: OPS, Jefe y Sistema → operaciones, Bodega → bodegas, CBX →
combex):

| Perfil      | Tabs                                       | Actividades                                                                                 | Información   |
| ----------- | ------------------------------------------ | ------------------------------------------------------------------------------------------- | ------------- |
| Operaciones | Todas (incluye Archivos y Cancelación)     | Ve las 78; edita las 32 de OPS, Jefe y Sistema; las de Bodega y Combex en **solo consulta** | Edita         |
| Bodegas     | Información, Archivos + tabs de Bodega (2) | Solo las 20 de Bodega                                                                       | Solo consulta |
| Combex      | Información, Archivos + tabs de CBX (6)    | Solo las 26 de CBX                                                                          | Solo consulta |

- `perfilesDeTab`: qué perfiles ven la tab (`paraTodos` = Información y Archivos: Operaciones y los perfiles de
  las áreas de la operación; sin actividades y sin `paraTodos` = solo Operaciones).
- `pasosDelAcceso` / `actividadesDelAcceso` / `veResponsable`: tabs, actividades y áreas que ve el usuario.
- `puedeEditar`: si edita la actividad (Información nunca se edita). Sin edición la tarjeta muestra
  "Solo consulta", los datos registrados y no tiene botón.
- El Sheet de actividades y el buscador de pasos también siguen el acceso.

## Archivos del embarque

**No hay subida general de archivos.** Cada archivo se sube en un solo lugar:

1. **La actividad que lo pide**: campos `tipo: "archivo"` de la gestión del actor (`CampoArchivos`; p. ej.
   comprobantes, fotografías, hojas de seguridad, documento final).
2. **El tracking interactivo** (`TrackingDetalle`, Sheet de tracking): tiene su propia subida. **En pausa**: no se
   modifica desde v2 hasta que se retome.

Mientras se revisa si el tracking ya cubre la subida y la selección de archivos para la notificación (#128), las
actividades editables con campos `archivo` muestran en el pie un botón **Tracking** (copia del de la franja) que abre
el Sheet del tracking. `VistaGeneral` lo da con `AbrirTrackingContext` (`shared/components/tarjeta-actividad.tsx`).

La tab **Archivos** (`pasos/paso-archivos.tsx`, grupo `extra`, `paraTodos`) es solo la **lista** de los archivos
del embarque para consulta y descarga: archivo, tipo, dónde se subió (actividad o Tracking), paso, usuario y
fecha; botones Ver y Descargar. Usa una **tabla propia** (no `DataTable`), con el
mismo formato que `VersionesTable` de Cotizaciones: encabezado con título, conteo y búsqueda (con x para limpiar,
`BotonLimpiar` de `shared/components/campos.tsx`) y `Table` simple sin paginación. No tiene botón ni zona de subida. Datos reales:
los documentos de la coordinación (`useArchivosEmbarque`), los de las actividades y los de Instrucciones.

**Archivos de las actividades** (`shared/lib/archivos-actividad.ts`): con el embarque seleccionado, la tarjeta
sube al momento cada archivo de sus campos `archivo` como documento de la coordinación con el tipo del campo
(`tipoDocumento`: «PAGO COMBEX», «FOTOGRAFIAS CARGA», «PRUEBA ENTREGA»; sin él, «OTRAS») y la descripción
`[<actividad>] <campo>: <nombre>`; siempre crea uno nuevo e Instrucciones no los toma como su «Otros».

**Tipos de documento por nombre** (`shared/lib/tipos-documento.ts`, `shared/hooks/use-tipos-documento.ts`): los ids de
`TIPO` (`TIPO_TABLA = 'COORDINACION DOCUMENTOS'`) cambian entre pruebas y producción, así que v2 usa el nombre
(`TIPO_DESCRIPCION`): al subir, el id sale del catálogo (`tipos` / `tiposPublico`; error con toast si el nombre no
existe); al leer, el documento se reconoce por su `tipoDescripcion`. Aplica a los archivos de las actividades, a
`DOCUMENTOS_CARTA` (Instrucciones, Gestión aduanera, despacho), al instructivo firmado del cliente y a la card
«Documentos de exportación».
Los campos con `comoDocumento` (DUCA, DEPREX, MSDS, seguro, DUA complementaria) se suben como el documento de la
carta de su tipo en la tarjeta conectada. `gestionSinCampos` conserva los campos `archivo`.

**Bitácora** (`pasos/paso-bitacora.tsx`, grupo `extra`, `paraTodos`): historial de solo consulta (fecha, usuario,
acción, detalle y paso), con la misma tabla y búsqueda que Archivos. **Real** (`lib/bitacora.ts`, `bitacoraEmbarque`): el
histórico de la coordinación (`useHistoricoCoordinacion`) leído por `origen` (cambios de la carta, actividades conectadas
con lo capturado y su paso, y filas sin `origen` con su tipo y un resumen del JSON) más los documentos de la coordinación
(«Subió archivo»), del más reciente al más antiguo.

**Facturación** (solo visualización): en pausa. Cuando se retome, sería otra entrada `grupo: "extra"` en
`tabs` de la operación, de solo lectura.
