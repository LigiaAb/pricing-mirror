# Embarques v2 · Instrucciones del cliente: lo compartido (maqueta)

**Estado: solo maquetado** (issue #336, parte de #335). Sin API ni guardado: datos de ejemplo y botones de acción
deshabilitados, igual que `v2/general`.

Aquí va lo que usan las dos vistas de la carta de instrucciones:

| Vista        | Carpeta                    |
| ------------ | -------------------------- |
| Del cliente  | `v2/public/instrucciones/` |
| Del operador | `v2/instrucciones/`        |

## Archivos

| Qué                                                                                                                              | Dónde                                                          |
| -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Tipos de la definición: actor, área, grupo de campos y campo                                                                     | `shared/lib/instrucciones/tipos.ts`                            |
| Definición de las áreas (**fuente de verdad**), `areasDe(actor)` y `editaCampo(campo, actor)`                                    | `shared/lib/instrucciones/areas.ts`                            |
| Datos de ejemplo de la carta (`CARTA_MAQUETA`) y estados (`ESTADOS_CARTA`: 1 Incompleta, 83 Completada)                          | `shared/lib/instrucciones/datos-maqueta.ts`                    |
| Vista base de las dos: encabezado, tabs y área activa con `EncabezadoPaso` (`VistaInstrucciones`)                                | `shared/components/instrucciones/vista-instrucciones.tsx`      |
| Encabezado: estado de la carta (solo operador), datos y botones de acción                                                        | `shared/components/instrucciones/encabezado-instrucciones.tsx` |
| Navegación: tabs laterales en web (`TabsAreas`, diseño del tracking); «Paso N de M» en el celular (`StepperMovil`)               | `shared/components/instrucciones/stepper-instrucciones.tsx`    |
| Formulario de un área: grupos de campos con `CampoPorTipo`; lo que el actor no edita sale con «Solo consulta» (`FormularioArea`) | `shared/components/instrucciones/formulario-area.tsx`          |
| Estado de cada área para las tabs (`estadoArea`): completa, sin guardar, incompleta o falta información del cliente              | `shared/lib/instrucciones/estado.ts`                           |

`VistaInstrucciones` guarda los valores y el modo «Nuevo» de todas las áreas (sobreviven al cambio de tab) y
marca cada tab con su estado, con los mismos iconos que el stepper del módulo actual.

Cada vista pasa a `VistaInstrucciones` su actor, sus botones y, si hace falta, `contenido` propio por área (el
operador: tablas de Gastos y Rutas). Falta (paso 5 de #336): la tabla de Producto y
Documentos.

Los campos de Shipper, Consignatario, Notificación, Facturación, Detalles y Fechas salen de `campos-embarque.ts`
(`camposDe` en `areas.ts`); quién los edita es el punto de partida de #336 y se valida área por área en el paso 5.

## La definición

`AREAS_INSTRUCCIONES` tiene las áreas en el orden de los pasos (`STEPS_CTS` del módulo actual). Cada área lleva:

- `titulo` y `ayuda` (texto del paso, de `INSTRUCCIONES_POR_PASO` del módulo actual);
- `icono` y `detalle`: icono y texto corto de su tab (como `icono` y `detalle` de las tabs del tracking);
- `soloOperador`: Gastos, Rutas y Seguimiento no los ve el cliente;
- `aplica`: cuándo se muestra, si no es siempre (Documentos y Fechas);
- `grupos`: grupos de campos (`titulo` opcional).
- `copiar`: botón que llena campos con los de otra área (Notificación: «Copiar de consignatario»).

Cada campo (`CampoInstruccion`) reutiliza la clave, etiqueta, tipo y opciones de `CampoEmbarque`
(`shared/lib/campos-embarque.ts`) y agrega:

| Propiedad       | Qué es                                                                                  |
| --------------- | --------------------------------------------------------------------------------------- |
| `editaCliente`  | El cliente lo edita; si no, lo ve deshabilitado («Solo consulta»)                       |
| `editaOperador` | El operador lo edita; si no, lo ve deshabilitado                                        |
| `obligatorio`   | Se exige para completar el área                                                         |
| `origen`        | De dónde sale el dato: `cliente`, `operador`, `cotizacion` o `maestro-entidades`        |
| `aplica`        | Cuándo aplica el campo, si no es siempre                                                |
| `nuevo`         | Selector con botón «Nuevo»/«Cancelar»: bloquea el selector y vacía lo que depende de él |
| `requiere`      | Clave del selector del que depende: se habilita con un valor elegido o en «Nuevo»       |

Cambiar quién edita un campo = cambiar 1 línea en `areas.ts`. Las vistas no deciden nada por su cuenta: leen
`areasDe(actor)` y `editaCampo(campo, actor)`.

## Dependencias

`v2/public/instrucciones/` y `v2/instrucciones/` → `v2/shared/`. `shared` no importa de ninguna de las dos, y
una vista no importa de la otra.
