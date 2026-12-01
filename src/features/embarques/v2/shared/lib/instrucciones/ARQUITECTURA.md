# Embarques v2 · Instrucciones del cliente: lo compartido (maqueta)

**Estado: solo maquetado** (issue #336, parte de #335). Sin API ni guardado: datos de ejemplo y botones de acción
deshabilitados, igual que `v2/general`.

Aquí va lo que usan las dos vistas de la carta de instrucciones:

| Vista        | Carpeta                    |
| ------------ | -------------------------- |
| Del cliente  | `v2/public/instrucciones/` |
| Del operador | `v2/instrucciones/`        |

## Archivos

| Qué                                                                                           | Dónde                               |
| --------------------------------------------------------------------------------------------- | ----------------------------------- |
| Tipos de la definición: actor, área, grupo de campos y campo                                  | `shared/lib/instrucciones/tipos.ts` |
| Definición de las áreas (**fuente de verdad**), `areasDe(actor)` y `editaCampo(campo, actor)` | `shared/lib/instrucciones/areas.ts` |

Se agregan en los siguientes pasos de #336: datos de ejemplo, formulario de un área, tabla de Producto y encabezado.

## La definición

`AREAS_INSTRUCCIONES` tiene las áreas en el orden de los pasos (`STEPS_CTS` del módulo actual). Cada área lleva:

- `titulo` y `ayuda` (texto del paso, de `INSTRUCCIONES_POR_PASO` del módulo actual);
- `soloOperador`: Gastos, Rutas y Seguimiento no los ve el cliente;
- `aplica`: cuándo se muestra, si no es siempre (Documentos y Fechas);
- `grupos`: grupos de campos (`titulo` opcional).

Cada campo (`CampoInstruccion`) reutiliza la clave, etiqueta, tipo y opciones de `CampoEmbarque`
(`shared/lib/campos-embarque.ts`) y agrega:

| Propiedad       | Qué es                                                               |
| --------------- | -------------------------------------------------------------------- |
| `editaCliente`  | El cliente lo edita; si no, lo ve deshabilitado («Solo consulta»)    |
| `editaOperador` | El operador lo edita; si no, lo ve deshabilitado                     |
| `obligatorio`   | Se exige para completar el área                                      |
| `origen`        | De dónde sale el dato: `cliente`, `cotizacion` o `maestro-entidades` |
| `aplica`        | Cuándo aplica el campo, si no es siempre                             |

Cambiar quién edita un campo = cambiar 1 línea en `areas.ts`. Las vistas no deciden nada por su cuenta: leen
`areasDe(actor)` y `editaCampo(campo, actor)`.

## Dependencias

`v2/public/instrucciones/` y `v2/instrucciones/` → `v2/shared/`. `shared` no importa de ninguna de las dos, y
una vista no importa de la otra.
