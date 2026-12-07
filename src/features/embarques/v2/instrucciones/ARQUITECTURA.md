# Embarques v2 · Instrucciones del cliente: vista del operador

**Estado: conectando** (#385). Es la vista interna de la carta de instrucciones. Con `embarqueId` lee y guarda
la carta real (Shipper, Consignatario, Notificación, Producto, Facturación en consulta, Detalles y Fechas, que solo se muestra con gasto de recolección, rubro 12) con
`useCartaInstrucciones`, los documentos de la coordinación (`useDocumentosOperador`), los Gastos
(`useGastosOperador`) y las Rutas (`useRutasOperador`), que el back copia de la cotización al crear la
coordinación, y el Seguimiento (`useSeguimientoOperador`: actividades tipo 35 del embarque, como
`SeguimientoSection`). «Crear coordinación» hace lo mismo que el módulo actual y se habilita con todas las
áreas completas y guardadas. Sin `embarqueId`, maqueta.

- Muestra las áreas de `areasDe("operador")` (`v2/shared/lib/instrucciones/areas.ts`): las del cliente más
  Gastos, Rutas y Seguimiento.
- Un campo que el operador no edita sale deshabilitado con «Solo consulta» (`editaCampo(campo, "operador")`).
- Botones de acción: **Link cliente** y **Crear coordinación**.
- La asignación de guías no va aquí: pasa al tracking (#334).

Lo que comparte con la vista del cliente va en `v2/shared/`. Esta carpeta no importa de
`v2/public/instrucciones/`.

Referencia del módulo actual (solo lectura): `components/cts-detalle/`.

## Archivos

| Qué                                                                                                                                                                                                           | Dónde                                         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `VistaInstruccionesOperador({ embarqueId })`: `VistaInstrucciones` de `shared` con «Link cliente» y «Crear coordinación»; carga y «sin carta»                                                                 | `components/vista-instrucciones-operador.tsx` |
| `ListaInstrucciones` (#419): embarques en CTS con su carta en tabs Incompletas (incluye «Sin carta») / Completas; «Ver» lleva a `<ruta actual>/<id encriptado>` (`encodeId`). Se monta en la página de la lista | `components/lista-instrucciones.tsx` |
| `PaginaInstruccionesOperador({ id })`: página `[id]` de la lista (decodifica con `decodeId`), «Volver a la lista» y la carta del embarque | `components/pagina-instrucciones-operador.tsx` |
| «Link cliente» (#385): diálogo que genera el link de la vista del cliente de v2 (`/public/cts-instrucciones`), con la opción de enviarlo por correo y «Copiar» | `components/dialogo-link-cliente.tsx` |
| `useLinkCliente`: mismo endpoint y payload que v1 (`genera-link-carta-instrucciones-v2`), con la ruta de v2; no guarda el link en la coordinación | `hooks/use-link-cliente.ts` |
| `useSeguimientoOperador`: Seguimiento como `SeguimientoSection` del módulo actual: «Guardar» crea la actividad tipo 35 («Coordinación: [embarque]»), historial = actividades del usuario de ese tipo con el embarque en el asunto, contactos del cliente (3 o Pre-Cliente 5); lógica pura en `lib/seguimiento.ts` | `hooks/use-seguimiento-operador.ts` |
| «Crear coordinación» (`DialogoCrearCoordinacion`): como `CrearCoordinacionModal` del módulo actual (motor de commit de la carta, guía House si es Consolidado o estado 40, «sin seguimiento» = creada) y vuelve a la lista de v2; deshabilitado con áreas pendientes (tooltip con cuáles); Rutas, Fechas y Seguimiento no bloquean (`AREAS_NO_BLOQUEAN_COORDINACION`) | `components/dialogo-crear-coordinacion.tsx` |
| `useBitacoraOperador`: bitácora real en el histórico de la coordinación (`lista-historico-coordinacion` / `insertar-historico-coordinacion`, tipo `ACTUALIZA`, `origen: "carta-instrucciones"`); se registra cada guardado de área (campos antes → después), cada seguimiento, cada tramo de Rutas guardado (`cambiosRuta`) y cada documento subido. Aún no: lo que hace el cliente (guardar y «Completar»), porque no hay ruta pública del histórico | `hooks/use-bitacora-operador.ts` |
| «Nuevo» / «Editar» contacto del cliente en Seguimiento (`NuevoContactoEntidad`) | `components/dialogo-contacto-seguimiento.tsx` |
| `useListaInstrucciones()`: `useCoordinaciones` (estado 75) + estado de la carta por cotización (`fila-carta-instrucciones`), mismos endpoints que la lista del módulo actual                                  | `hooks/use-lista-instrucciones.ts`            |
| `useCartaInstrucciones(embarqueId)`: lee con `useDatosCartaPrivada` (módulo actual) y guarda un área (endpoint privado, toast «Instrucciones guardadas»)                                                      | `hooks/use-carta-instrucciones.ts`            |
| `useDocumentosOperador`: documentos de la coordinación con los endpoints privados (`useAccionesDocumentos`), como `use-documentos-coordinacion.ts` del módulo actual | `hooks/use-documentos-operador.ts` |
| Gastos: Due Agent y Due Carrier con el formato de Cotizaciones en lectura y columnas del módulo actual (Rubro, Tipo de pago, Costo, Venta, Detalle, TOTAL, Recargar). Con embarque, los de la última versión de la coordinación (el back los copia de `COTIZACION_DETALLE_RUBRO`), con las consultas y catálogos de `useGastosCoordinacion` | `components/tabla-gastos.tsx`, `hooks/use-gastos-operador.ts` |
| Rutas: formato de Gastos (barra «RUTAS»), un tramo por fila; sin «Agregar». Con embarque, los tramos migrados a la coordinación (`useCoordinacionLegs`; el back los copia del Scalling de la cotización); sin tramos, «Sin datos»; el lápiz inserta o actualiza el tramo (`useRutasOperador`, `lib/rutas.ts`) | `components/tabla-rutas.tsx`, `hooks/use-rutas-operador.ts`, `lib/rutas.ts` |
| Gastos guardados → Due Agent / Due Carrier (por `COD_ENTIDAD_DUE_AGENT` de `pricing/shared`), nombres de catálogos y TOTAL por moneda, como el módulo actual (#373)                                           | `lib/gastos.ts`                               |
| Datos de ejemplo de Gastos (forma de los gastos guardados y sus catálogos) y Rutas                                                                                                                            | `lib/datos-maqueta.ts`                        |

Los catálogos de los selects (`CatalogosCarta`, modo privado) están en `v2/shared/` porque también los usa la
vista del cliente.

Gastos y Rutas se pasan a `VistaInstrucciones` con `contenido` (en lugar de los campos del área). Seguimiento
usa los campos de `areas.ts` (descripción, contacto y fecha; los llena el operador) con su «Guardar».

Import: `@/features/embarques/v2/instrucciones/components/vista-instrucciones-operador`.
