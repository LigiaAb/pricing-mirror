# Embarques v2 · Instrucciones del cliente: lo compartido (maqueta)

**Estado: solo maquetado** (issue #336, parte de #335). Sin API ni guardado: datos de ejemplo y botones de acción
deshabilitados, igual que `v2/general`.

Aquí va lo que usan las dos vistas de la carta de instrucciones:

| Vista        | Carpeta                    |
| ------------ | -------------------------- |
| Del cliente  | `v2/public/instrucciones/` |
| Del operador | `v2/instrucciones/`        |

## Archivos

| Qué                                                                                                                                                                                                                                                                                                                       | Dónde                                                          |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Tipos de la definición: actor, área, grupo de campos y campo                                                                                                                                                                                                                                                              | `shared/lib/instrucciones/tipos.ts`                            |
| Definición de las áreas (**fuente de verdad**), `areasDe(actor)` y `editaCampo(campo, actor)`                                                                                                                                                                                                                             | `shared/lib/instrucciones/areas.ts`                            |
| Datos de ejemplo de la carta (`CARTA_MAQUETA`) y estados (`ESTADOS_CARTA`: 1 Incompleta, 83 Completada)                                                                                                                                                                                                                   | `shared/lib/instrucciones/datos-maqueta.ts`                    |
| Link del cliente (#385): ruta pública de v2 (`RUTA_PUBLICA_INSTRUCCIONES`), parámetro del token y URL de la respuesta; vencimiento según el back                                                                                                                                                                          | `shared/lib/instrucciones/link.ts`                             |
| Carta real (#385): carta guardada (`useDatosCartaPrivada` o `useDatosCartaPublica`) → valores por área, filas y encabezado (`cartaDesdeFuente`); un área → payload de `buildCartaJson` (`payloadDeArea`; las dos vistas mandan además la entidad relacionada, #533); «Completar» → la carta tal cual (`payloadCompletar`) | `shared/lib/instrucciones/carta-real.ts`                       |
| Vista base de las dos: encabezado, tabs y área activa con `EncabezadoPaso` (`VistaInstrucciones`)                                                                                                                                                                                                                         | `shared/components/instrucciones/vista-instrucciones.tsx`      |
| Catálogos (#385): opciones de los selects, filtro de entidades por rol, llenado automático (`autofill.ts` del módulo actual) unidades de la calculadora en la vista del cliente (`unidadesPublicas`); origen de cada catálogo en el encabezado                                                                                                 | `shared/lib/instrucciones/catalogos.ts`                        |
| `CatalogosCarta` + `ProveedorCatalogos` (#385): catálogos de cada área (`ConCatalogos` de `VistaInstrucciones`) con endpoints privados (operador) o públicos con el token del link (cliente), según `apiMode`                                                                                                             | `shared/components/instrucciones/catalogos-carta.tsx`          |
| «Nuevo» sin pulsarlo, como el módulo actual (`nuevosEfectivos`): sin entidades del rol (`CatalogosArea.sinOpciones`), entidad nueva ya guardada (sin id, con datos) y contacto nuevo con entidad nueva                                                                                                                    | `shared/lib/instrucciones/estado.ts`                           |
| Encabezado: estado de la carta (solo operador), datos (Transporte con `transporteDe` de `carta-real.ts`; «Operación» solo si viene) y botones de acción                                                                                                                                                                   | `shared/components/instrucciones/encabezado-instrucciones.tsx` |
| Navegación: tabs laterales en web (`TabsAreas`, diseño del tracking); «Paso N de M» en el celular (`StepperMovil`)                                                                                                                                                                                                        | `shared/components/instrucciones/stepper-instrucciones.tsx`    |
| Formulario de un área: grupos de campos con `CampoPorTipo`; lo que el actor no edita sale con «Solo consulta» (`FormularioArea`)                                                                                                                                                                                          | `shared/components/instrucciones/formulario-area.tsx`          |
| Estado de cada área (`estadoArea`, `mensajeEstado`): completa, sin guardar, faltan campos o aún es Pre-Cliente, con lo que falta para el tooltip                                                                                                                                                                          | `shared/lib/instrucciones/estado.ts`                           |
| Producto ↔ calculadora de embarques: carga ↔ inputs (`FormMedida`) y CW (cálculos de `pricing/shared`)                                                                                                                                                                                                                                           | `shared/lib/instrucciones/producto.ts`                         |
| Documentos de la carta (`DOCUMENTOS_CARTA`), qué ve cada actor (`documentosDe`), su marca (`estadoDocumentos`) y los del servidor (`subidosDesdeServidor`)                                                                                                                                                                | `shared/lib/instrucciones/documentos.ts`                       |
| Bitácora de cambios: entradas de ejemplo, solo el operador (`VE_BITACORA`, `bitacoraDe`)                                                                                                                                                                                                                                  | `shared/lib/instrucciones/bitacora.ts`                         |
| Bitácora: Sheet con filtro por área y, el operador, por quién; se abre desde el encabezado o desde cada área, solo el operador (`BitacoraSheet`)                                                                                                                                                                          | `shared/components/instrucciones/bitacora-sheet.tsx`           |
| Área de registro (Seguimiento): formulario (solo maqueta; en el operador, aviso de seguimiento automático, #532) e historial (`AreaRegistro`)                                                                                                                                                                             | `shared/components/instrucciones/area-registro.tsx`            |
| Área de Documentos: tarjetas del cliente o secciones Subidos / Obligatorios / CROPA del operador (`DocumentosArea`); con `acciones`, Guardar, Ver PDF, Editar y Recargar usan el servidor                                                                                                                                 | `shared/components/instrucciones/documentos-area.tsx`          |
| Guardar (subir → crear o actualizar el documento → releer) y Ver PDF; cada vista pasa sus endpoints privados o públicos (`useAccionesDocumentos`)                                                                                                                                                                         | `shared/hooks/instrucciones/use-acciones-documentos.ts`        |
| Área de filas (Producto): tabla con Editar/Eliminar (con confirmación) o Ver, marca por fila, CW total y diálogo de una fila (`TablaFilasArea`)                                                                                                                                                                           | `shared/components/instrucciones/tabla-filas-area.tsx`         |

`VistaInstrucciones` guarda los valores y el modo «Nuevo» de todas las áreas (sobreviven al cambio de tab) y
marca cada tab con su estado, con los mismos iconos, colores y mensajes que el stepper del módulo actual: tooltip al
pasar el mouse por toda la tab (no solo por la marca), leyenda de colores (`LeyendaEstados`) y, en el celular, el texto del estado bajo el nombre del área.
La marca roja («Aún es Pre-Cliente») es solo de Facturación en la vista del operador, como en el módulo actual.

Cada vista pasa a `VistaInstrucciones` su actor, sus botones y, si hace falta, `contenido` propio por área (el
operador: tablas de Gastos y Rutas). Con `ConCatalogos` (componente con render prop, #385) cada vista da los catálogos del
área activa (`CatalogosArea` de `tipos.ts`: opciones por clave, `alCambiar` para llenar o limpiar campos y `cw`
de Producto); sin él, los selects muestran el valor guardado. Shipper y Consignatario llenan al cargar sus campos
vacíos con la entidad elegida (`rellenoEntidad`, como el módulo actual, #426 y #428) con `rellenar` de `PropsConCatalogos`:
lo llenado cuenta como guardado; no se llena lo que el usuario vació a propósito (`modificadosEntidad` de `FuenteCatalogos`). Los catálogos de las áreas no activas también se montan (sin dibujar nada), para que lo que llenan (Facturación desde el maestro, Detalles con las opciones del select) llegue al cargar y la marca de la tab no cambie al abrirla; cada llenado vuelve a montar solo el formulario de su área. Si la carta no trae shipper
guardado, se preselecciona el mismo que ve el cliente (`shipperPorDefecto`: por el nombre guardado o la primera entidad shipper
relacionada) y, al guardar, la entidad se compara contra la guardada en la carta (no contra la preselección), así la preselección también se guarda. Documentos (`area.documentos`) lo dibuja `DocumentosArea`.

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
- `recargar`: actores que ven el botón «Recargar» del área (Facturación: el operador). Facturación muestra el
  maestro (`recuperar-datos-entidad`, `facturacionDelMaestro`) de la empresa a facturar (`entidad_facturacion`):
  el cliente, como `facturacion-publica.tsx`, o una empresa de su grupo (relación GRUPO EMPRESA,
  `empresasDelGrupo`; en el cliente sale de la relación, `maestroDeRelacionada`, porque el maestro público da solo
  la ficha del dueño del link). Ya no se toma del shipper (reemplaza #475). La empresa se guarda en
  `carta_facturacion.cliente.entidad_id` (vacía = el cliente) y el back la copia a la coordinación
  (`JSON_ATRIBUTOS_OPCIONALES.entidad_id_facturacion`, `actualiza_json_carta_instrucciones`); los datos no se editan
  en la carta.
  «Recargar» los vuelve a leer y «Agregar» (`campo.agregar`) abre el alta de NIT, dirección fiscal o contacto en el
  maestro (`CatalogosFacturacion`);
- `avisoPreCliente`: aviso rojo «Pre-cliente pendiente» arriba del área en la vista del operador (Facturación);
- `avisoSinGuardar`: actores que ven el aviso azul «Aún no se ha guardado» mientras faltan campos o hay cambios
  (Detalles y Fechas: el cliente);
  En Fechas, la fecha de recolección (sin hora, `minimoHoras: 24`) es a partir del día siguiente, sin máximo:
  `CampoFecha` avisa el valor vacío (el área queda incompleta) y muestra por qué. Como CRM, se guarda en hora
  local sin zona («AAAA-MM-DDTHH:mm:ss») y al leer se quita la zona que agregue el back (`quitarZonaHoraria`), para
  que no se corra 6 h; las fechas sin hora usan el mismo formato;
  En Detalles, lo guardado como id (tipo de pago, carga, servicio; en el catálogo público de servicios se busca también
  por `codTipo`, porque su `value` es el id de la relación) o código de incoterm pasa a la opción del select al
  llegar los catálogos (`detallesResueltos`, como `buildInitValues` del módulo actual);
- `documentos`: área de documentos (tarjetas para subir PDF) en lugar de campos;
- `registro`: área de registro (Seguimiento): formulario de un registro nuevo e historial (`AreaRegistro`);
- `filas`: área de varias filas (Producto): los `grupos` son los campos de una fila, que se llenan en un diálogo, y
  `columnas` las que salen en la tabla. Un grupo con `disposicion: "calculadora"` (Bultos, peso y medidas) se dibuja
  con los mismos inputs de la calculadora de Cotización (`IngresoMedidas` de `pricing/shared`, en `MedidasProducto`;
  traducción y CW en `producto.ts`) y el diálogo muestra los totales (cantidad, peso y «Peso de cobro / Chargeable weight»).

Cada campo (`CampoInstruccion`) reutiliza la clave, etiqueta, tipo y opciones de `CampoEmbarque`
(`shared/lib/campos-embarque.ts`) y agrega:

| Propiedad        | Qué es                                                                                                               |
| ---------------- | -------------------------------------------------------------------------------------------------------------------- |
| `editaCliente`   | El cliente lo edita; si no, lo ve deshabilitado («Solo consulta»)                                                    |
| `editaOperador`  | El operador lo edita; si no, lo ve deshabilitado                                                                     |
| `obligatorio`    | Se exige para completar el área                                                                                      |
| `origen`         | De dónde sale el dato: `cliente`, `operador`, `cotizacion` o `maestro-entidades`                                     |
| `aplica`         | Cuándo aplica el campo, si no es siempre                                                                             |
| `nuevo`          | Selector con botón «Nuevo»/«Cancelar»: bloquea el selector y vacía lo que depende de él                              |
| `requiere`       | Clave del selector del que depende: se habilita con un valor elegido o en «Nuevo»                                    |
| `agregar`        | Actores que ven «Agregar» junto al campo vacío (alta rápida en el maestro)                                           |
| `condicion`      | Condición de la carta (`CARTA_MAQUETA.condiciones`): si no se cumple, el campo no va                                 |
| `avisoVacio`     | Aviso ámbar arriba del área mientras el campo está vacío, para quien lo edita                                        |
| `hastaCompletar` | Actores que lo editan solo mientras la carta no está Completada (el operador, en todo lo que llena el cliente, #416) |
| `botones`        | Botones deshabilitados junto al campo (Seguimiento: «Editar» y «Nuevo» contacto)                                     |

Cambiar quién edita un campo = cambiar 1 línea en `areas.ts`. Las vistas no deciden nada por su cuenta: leen
`areasDe(actor)` y `editaCampo(campo, actor)`.

## Dependencias

`v2/public/instrucciones/` y `v2/instrucciones/` → `v2/shared/`. `shared` no importa de ninguna de las dos, y
una vista no importa de la otra.
