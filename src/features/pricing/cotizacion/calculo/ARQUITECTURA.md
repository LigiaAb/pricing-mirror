# Cotizaciones: guía rápida

## ¿Dónde está cada cosa?

```
cotizacion/calculo/
├─ lib/
│  ├─ tipos.ts          ← TIPOS compartidos (Id, MonedaCatalogo, RubroCatalogo, ...)
│  ├─ constantes.ts     ← CÓDIGOS de negocio (TIPO_PAGO.COLLECT = 127, RUBRO.SCALLING = 134, ...) y NOMBRES (NOMBRE_RUBRO, NOMBRE_TRANSPORTE; comparar con esNombre)
│  ├─ utils.ts          ← FUNCIONES pequeñas compartidas (mismoId, numero, normalizarBoolean, limpiarNumero, buscarMoneda, ...)
│  ├─ rubros-manuales.ts← rubros con valor manual (ABIERTO / COBERTURA / COSTO_PORCENTAJE): qué rubro es manual,
│  │                      fórmula de cobertura y detalle "Sobre valor de factura". Compartido por Due Agent y Due
│  │                      Carrier (cualquiera puede traerlos); cada tabla solo decide cómo escribe el valor en su rubro
│  ├─ url-gestion-cotizaciones.ts ← filtros del listado en la URL (sheet, `usuario`, `vista`); la API aplica todo
│  ├─ archivos-costo-rubro.ts ← archivo de respaldo por rubro COSTO_PORCENTAJE (#653): clave por fila, faltantes
│  ├─ porcentajes-rubros.ts ← método PORCENTAJE: rubro = % (entero) de otro rubro (cod_rubro), con mínimos
│  ├─ catalogos.ts      ← normalización de catálogos a { value, label }
│  ├─ cabecera.ts       ← CAMPOS DE LA CABECERA (definición única)
│  ├─ detalle-flete.ts  ← TEXTO DEL DETALLE DE FLETE por tipo de transporte
│  ├─ totales-rubros.ts ← TOTALES Y PAYLOAD DE RUBROS: solo reexporta por nombre (consumidores importan de aquí)
│  │  ├─ totales-rubros-tipos.ts   ← IVA_DEFAULT, Id y todos los tipos (RubroTotal, TotalesPorMoneda, ElementoAgrupado...)
│  │  ├─ totales-rubros-helpers.ts ← getMetodo, letra P/C ↔ cod_tipo_pago, esTipoPagoPrepaid, construirDetalleMetodo,
│  │  │                               esMaritimoExpo / getFactorImpuestoRubros (marítimo expo: sin IVA, venta × 1.0526, #539)
│  │  ├─ totales-rubros-estado.ts  ← separarRubrosParaTotales, agrupación guardada, lista normalizada,
│  │  │                              estado inicial y sugerencias de nombre de grupo
│  │  ├─ totales-rubros-calculo.ts ← calcularTotalesPorMoneda, construirElementosAgrupados
│  │  └─ totales-rubros-payload.ts ← construirPayloadRubrosAgrupados (payload final, con IVA)
│  ├─ formulario-cotizacion-tipos.ts   ← tipos del formulario de cabecera (TipoFormularioCotizacion,
│  │                                    OpcionFormularioCotizacion, CatalogosFormularioCotizacion, ValoresFormulario)
│  ├─ formulario-cotizacion-helpers.ts ← getValue/getLabel, buscarPorValue/Label, entidad/contacto → opción,
│  │                                    PAISES_TERRESTRES, TIPO_PUNTO_POR_TRANSPORTE
│  ├─ calculo-cotizacion-tipos.ts      ← CalculoCotizacionProps (props de CalculoCotizacion, usadas por sus hooks)
│  └─ *.ts              ← lógica pura de cada sección (due-agent, scalling, agrupacion-rubros, ...)
├─ hooks/
│  ├─ use-catalogos-cotizacion.tsx  ← TODOS LOS CATÁLOGOS (provider + hook)
│  ├─ use-formulario-cotizacion.ts  ← FORMULARIO DE CABECERA: defaults, estado, onInput, payload, validez
│  │  │                                (reexporta los tipos; consumidores importan de aquí)
│  │  ├─ use-formulario-cotizacion-entidades.ts ← cliente, contactos y estación (búsquedas y valores guardados)
│  │  └─ use-formulario-cotizacion-reglas.ts    ← catálogos filtrados, visibilidad, solo lectura y obligatorios
│  ├─ use-detalle-calculo-secciones.ts ← lógica de DetalleCalculoCotizacion: criterios → carrier → rubros →
│  │                                     Due Agent / Due Carrier → Scalling → porcentajes → totales
│  ├─ use-detalle-calculo-guardado.ts  ← lógica de DetalleCalculoCotizacion: spot, guardado, reset entre
│  │                                     versiones y acciones (Calcular / Guardar)
│  └─ use-*.ts          ← estado de cada sección
├─ components/          ← lo visual
│  ├─ calculo-cotizacion.tsx ← CÁLCULO: versiones + DetalleCalculoCotizacion (JSX; lógica en use-detalle-calculo-*)
│  └─ utils.tsx         ← COMPONENTES reutilizables (tooltip, Detalles, ValorMoneda, Grupo...)
└─ api/                 ← llamadas al backend
```

**Reutilizables:** una función sin JSX que se usa en varios archivos va en `lib/utils.ts`; un componente visual que
se repite va en `components/utils.tsx`. Antes de escribir un helper nuevo, revisa esos dos archivos.

**Regla:** si cambia _cómo se calcula_ algo, va en `lib/`. Si cambia _cuándo o con qué datos_, va en `hooks/`. Si cambia _cómo se ve_, va en `components/`.

## Dependencias con otros módulos

Cotizaciones **no importa nada de Tarifas** (ni Tarifas de Cotizaciones). Lo que ambos usan está en
`pricing/shared` (`@/features/pricing/shared`): catálogos base (`useCatalogosPricing`), APIs de métodos,
proveedores, clientes y lectura de rangos de tarifa, el componente `FichaResumen` y la **calculadora de
embarques** (`CalculadoraMedidas`, cálculos de CW y `TIPO_TRANSPORTE` / `UNIDAD_DEFAULT`, que `lib/constantes.ts`
re-exporta). Aquí solo queda lo propio de cotizaciones: `lib/dimensiones-cotizacion.ts` (filas guardadas → calculadora).

## Catálogos

`GestionCotizacion` monta `<CatalogosCotizacionProvider>`. Cualquier componente o hook que esté dentro de esa pantalla lee los catálogos así, sin recibirlos por props:

```ts
const { calculo, formulario, criterios, codigosFletes, codRubroIVA, tarifas } =
  useCatalogosCotizacion();

const { monedas, metodos } = useCatalogosCotizacion().calculo;
```

| Campo                          | Qué contiene                                                                                                  |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `calculo`                      | monedas, rubros, servicios, métodos, proveedores, tipos, categorías, puntos de enlace, unidades, reason codes |
| `formulario`                   | opciones `{ value, label }` del formulario y de la tabla de cabeceras                                         |
| `criterios`                    | opciones de los criterios dinámicos por campo (equipo, commodity...)                                          |
| `codigosFletes`, `codRubroIVA` | valores derivados de los rubros                                                                               |

### Agregar un catálogo nuevo

1. Si el tipo es nuevo, decláralo en `lib/tipos.ts`.
2. Si el dato no existe en `useCatalogosPricing` (`pricing/shared/hooks`), agrégalo allí.
3. En `hooks/use-catalogos-cotizacion.tsx`, agrégalo al tipo `CatalogosCalculo` y en `construirCatalogosCalculo`
   (o en `construirCatalogosFormulario` si es para el formulario).
4. Úsalo donde lo necesites: `const { miCatalogo } = useCatalogosCotizacion().calculo;`

Ya no hace falta tocar `gestion-cotizacion`, `calculo-cotizacion-container`, `calculo-cotizacion` ni las Props de los hijos.

### Excepciones (siguen recibiendo catálogos por prop)

- `CotizacionForm`: también la usan **Autorización Spot** y **Plantillas de clientes**. Si recibe `catalogos` por prop, usa esos;
  si no, toma `formulario` del provider.
- `FichaResumen` ya no está aquí: vive en `pricing/shared` y lee sus propios catálogos.

## Cabecera de la cotización

Todos los campos de la cabecera se declaran **una sola vez** en `lib/cabecera.ts` (`CAMPOS_CABECERA`):

```ts
tipoCarga: {
  cod: "cod_tipo_carga",          // nombre en el backend
  esquema: id(),                  // validación al leer (id(), texto(), fecha() o cualquier Zod)
  label: "Tipo de carga",         // texto en el formulario y en "favor de completar"
  formulario: {                   // si lo tiene, el campo está en el formulario
    catalogo: "tiposCarga",       //   catálogo del select
    reset: ["otroCampo"],         //   campos que se limpian al cambiar este
    require: "otroCampo",         //   no se edita hasta que otroCampo tenga valor
    readonly: true,               //   no editable
    requerido: true,              //   obligatorio
  },
  calculo: true,                  // se envía al cálculo de tarifas
  filtro: true,                   // se puede filtrar el listado por este campo
  filtroApi: true,                // el filtro además se envía al backend
},
```

A partir de esa lista se generan solos:

| Qué                                         | Antes estaba escrito a mano en                                                                |
| ------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Esquema Zod y tipo `CotizacionCabecera`     | `api/cotizacion-cabecera.ts`                                                                  |
| Tipo `CotizacionCabeceraPayload`            | `api/cotizacion-cabecera.ts` (otra vez)                                                       |
| Reglas del formulario                       | `hooks/use-formulario-cotizacion.ts`                                                          |
| Lista de campos obligatorios                | `hooks/use-formulario-cotizacion.ts`                                                          |
| Etiquetas del formulario                    | `components/cotizacion-form.tsx`                                                              |
| Filtros del listado y parámetros al backend | `api/cotizacion-cabecera.ts`, `hooks/use-gestion-cotizaciones.ts` (3 funciones de conversión) |
| Datos que van al cálculo                    | `components/gestion-cotizacion.tsx` (`construirFiltrosCalculo`)                               |
| Tipo de `cotizacion` en el cálculo          | `components/calculo-cotizacion.tsx`                                                           |

### Agregar un campo a la cabecera

1. Agrega una entrada en `CAMPOS_CABECERA` (`lib/cabecera.ts`).
2. Si se ve en el formulario, colócalo en el JSX de `components/cotizacion-form.tsx`, dentro del grupo que corresponda:
   `{renderSelect("miCampo")}` o `{renderText("miCampo")}`.

Si necesita un catálogo nuevo, agrégalo antes en `use-catalogos-cotizacion.tsx` (ver sección Catálogos).

Los filtros usan los mismos nombres que el backend (`cod_empresa`, `cod_cc`...), ya no hay versión camelCase.

## Detalle del flete por tipo de transporte

El texto de detalle de los rubros de flete (ej. `CW: 120 / $2.50 Por KILO`) se arma en **una sola función**,
`construirDetalleFlete` en `lib/detalle-flete.ts`. La usan el flete normal y el flete Spot; la diferencia
entre ambos (qué valor se muestra) la indica el campo `tipo: "normal" | "spot"`.

Para cambiar el texto de un transporte, edita `DETALLE_FLETE_POR_TRANSPORTE`:

```ts
[TIPO_TRANSPORTE.MARITIMO]: {
  etiqueta: "CW",            // texto antes de los dos puntos
  unidadTarifa: "Por KILO",  // unidad de la tarifa
  // Opcional: formato totalmente distinto (normal y Spot pueden diferir)
  textoEspecial: ({ tipo, valorCw, simbolo, rate, minimo }) =>
    tipo === "spot" ? `...` : `...`,
},
```

Un transporte con `null` en la tabla (o que no esté en ella) **no lleva detalle de flete**. Hoy Marítimo y Terrestre
están en `null` hasta que el departamento defina sus textos; para activarlos, cambia `null` por su configuración.
El cambio solo afecta lo que se calcula de ahora en adelante; las versiones guardadas conservan su texto.

## Flete con método Costo por porcentaje

El costo del flete se escribe en Due Carrier (`useRubrosDueCarrier`, `onVentaFleteCostoPorcentajeChange`) y la venta
calculada pasa a `useCarrierFlete.cambiarVentaFleteCostoPorcentaje`, que espera `DEMORA_RECALCULO_COSTO_FLETE` ms
(`useDebouncedValue`) y la usa como `valor_flete` para volver a calcular Due Carrier y Due Agent. Ese flete pide un
archivo de respaldo como cualquier rubro Costo por porcentaje (ver abajo) y no ofrece SPOT.

## Archivo de respaldo por rubro Costo por porcentaje (#653)

Due Agent y Due Carrier (incluido el flete y Due Carrier desde Agent) tienen la columna «Archivo»
(`components/celda-archivo-costo-rubro.tsx`): en edición, input obligatorio solo en los rubros COSTO_PORCENTAJE; en
lectura, «Ver archivo» si la versión lo guardó. Estado en `hooks/use-archivos-costo-rubro.ts` (dentro de
`useDetalleCalculoGuardado`), por `value` de la fila; el payload de rubros lleva `clave_rubro` y `costo_porcentaje`.
Al guardar (`use-guardar-version-cotizacion.ts`), cada rubro insertado devuelve su `COTDETRUB_ID` y luego se sube
su archivo (`api/documentos-costo-rubro.ts` → back `cargar_archivo_costo_rubro`, tabla `COTIZACION_DOCUMENTOS` con
`COTDETRUB_ID`, tipo buscado por descripción 'COSTO DE RUBRO'). Una versión nueva vuelve a pedir los archivos.

## Estados de versiones

`useEstadosCotizacion()` (`hooks/use-estados-cotizacion.ts`) resuelve los estados del catálogo; `estados` es `null`
mientras carga o si falta alguno (`faltantes` dice cuáles). `CalculoCotizacionContainer` valida esto antes de montar
el cálculo y muestra un aviso si faltan estados. Dentro del cálculo se usa `useEstadosCalculo()`, que garantiza
`estados` no nulo.

## Flujo del cálculo (`calculo-cotizacion.tsx`)

Las secciones 2 a 9 se conectan en `hooks/use-detalle-calculo-secciones.ts` y la 10 en
`hooks/use-detalle-calculo-guardado.ts`; `calculo-cotizacion.tsx` solo las llama y dibuja.

| #   | Sección           | Hook                             | Lógica (`lib/`)                                  | Componente                    |
| --- | ----------------- | -------------------------------- | ------------------------------------------------ | ----------------------------- |
| 1   | Versiones         | `use-version-cotizacion`         | `versiones.ts`                                   | `versiones-table`             |
| 2   | Criterios         | `use-criterios-cotizacion`       | `criterios-cotizacion`, `dimensiones-cotizacion` | `criterios-form`              |
| 3   | Cálculo (backend) | `use-calculo-cotizacion`         | —                                                | —                             |
| 4   | Carrier / Flete   | `use-carrier-flete`              | `carrier-flete.ts`                               | `carrier-selector`            |
| 5   | Repartir rubros   | `use-rubros-cotizacion`          | `procesar-rubros-calculados`, `rubros-guardados` | —                             |
| 6   | Due Agent         | `use-rubros-due-agent`           | `due-agent.ts`                                   | `due-agent`                   |
| 7   | Due Carrier/Spot  | `use-rubros-due-carrier`         | `due-carrier.ts`                                 | `due-carrier`, `dialogo-spot` |
| 8   | Scalling          | `use-rubros-scalling`            | `scalling.ts`                                    | `scalling`                    |
| 8b  | Método Porcentaje | `use-porcentajes-rubros`         | `porcentajes-rubros.ts`                          | (Due Carrier / Due Agent)     |
| 9   | Totales           | `use-totales-rubros`             | `totales-rubros*.ts`, `agrupacion-rubros.ts`     | `totales-rubros`              |
| 9b  | Spot de rubros    | `use-totales-rubros`             | `spot-rubros.ts`                                 | `boton-spot-rubro`, `dialogo-spot-rubro` |
| 10  | Guardar           | `use-guardar-version-cotizacion` | `guardar-version.ts`                             | `spot-documento-dialog`       |

**Spot de rubros (#656):** en las secciones de valores (Due Carrier y Due Agent; TOTAL solo agrupa), cada rubro que no es flete puede llevar un valor Spot (`es_spot_rubro`). Al guardar va
una fila de `TARIFA_SPOT` por rubro (`cod_rubro`, montos en venta / venta original), con el mismo documento y motivo que
el Spot de flete. La versión se activa sola solo si todos los Spot superan al original. `ES_SPOT` marca cualquier Spot;
el flete guardado solo se marca Spot si la versión tiene fila de flete (`tiene_spot_flete`, `api/versiones.ts`). Al reabrir,
`spots_rubro` (`cod_rubro` → venta original) marca los rubros con `marcarSpotsGuardados`. Al rechazar un Spot, el back
(`actualizar_tarifa_spot`) rechaza todos los Spot de la versión y deja la versión en el estado rechazado; los totales
guardados no cambian (quedan con el Spot).

## Pendientes conocidos

- `criterios` ya trae `cod_commodity` y `cod_equipo` (equipos operativos, `useEquiposOperativos` de pricing/shared); con un
  equipo elegido se calcula aunque peso y volumen sean 0 (`tieneEquipoSeleccionado`; el back cobra 1 equipo en el método 103).
  `calculo.criterios` sigue llegando vacío (marcado con `TODO` en `use-catalogos-cotizacion.tsx`).
- Las reglas especiales del formulario que dependen de otros valores (por ejemplo: ciudad obligatoria solo si es
  TERRESTRE, países filtrados para terrestre) siguen en `hooks/use-formulario-cotizacion-reglas.ts`
  (`verificarSiEsRequerido`, `obtenerCatalogoById`).
- `lib/totales-rubros-calculo.ts` busca la moneda con comparación estricta (`cod_moneda === codMoneda`); si el backend
  manda el código como texto y el catálogo como número, el rubro no suma. Revisar si debe usar `buscarMoneda`.
