# Embarques v2 · Instrucciones del cliente: vista del operador

**Estado: conectando** (#385). Es la vista interna de la carta de instrucciones. Con `embarqueId` lee y guarda
la carta real (Shipper, Consignatario, Notificación, Producto, Facturación en consulta, Detalles y Fechas) con
`useCartaInstrucciones`; Gastos, Rutas, Documentos y Seguimiento siguen con datos de ejemplo, y los botones de
acción, deshabilitados. Sin `embarqueId`, maqueta.

- Muestra las áreas de `areasDe("operador")` (`v2/shared/lib/instrucciones/areas.ts`): las del cliente más
  Gastos, Rutas y Seguimiento.
- Un campo que el operador no edita sale deshabilitado con «Solo consulta» (`editaCampo(campo, "operador")`).
- Botones de acción: **Link cliente** y **Crear coordinación** (deshabilitados).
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
| `useListaInstrucciones()`: `useCoordinaciones` (estado 75) + estado de la carta por cotización (`fila-carta-instrucciones`), mismos endpoints que la lista del módulo actual                                  | `hooks/use-lista-instrucciones.ts`            |
| `CatalogosOperador` + `ProveedorCatalogos`: catálogos de cada área (`ConCatalogos` de `VistaInstrucciones`): Shipper/Consignatario (entidades por rol, geografía, industria, contactos y tipos, con llenado automático), Detalles y Producto | `components/catalogos-operador.tsx` |
| Catálogos (#385): opciones de los selects, filtro de entidades por rol, llenado automático (`autofill.ts` del módulo actual) y CW con la unidad de medida de la calculadora (`convertirLongitud`); origen de cada catálogo en el encabezado | `lib/catalogos.ts` |
| `useCartaInstrucciones(embarqueId)`: lee con `useDatosCartaPrivada` (módulo actual) y guarda un área (endpoint privado, toast «Instrucciones guardadas»)                                                      | `hooks/use-carta-instrucciones.ts`            |
| Gastos: Due Agent y Due Carrier con el formato de Cotizaciones en lectura y columnas del módulo actual (Rubro, Tipo de pago, Costo, Venta, Detalle, TOTAL, Recargar)                                          | `components/tabla-gastos.tsx`                 |
| Rutas: formato de Gastos (barra «RUTAS»), un tramo por fila; sin «Agregar»; lápiz «Editar Ruta» que actualiza la tabla                                                                                        | `components/tabla-rutas.tsx`                  |
| Gastos guardados → Due Agent / Due Carrier (por `COD_ENTIDAD_DUE_AGENT` de `pricing/shared`), nombres de catálogos y TOTAL por moneda, como el módulo actual (#373)                                           | `lib/gastos.ts`                               |
| Datos de ejemplo de Gastos (forma de los gastos guardados y sus catálogos) y Rutas                                                                                                                            | `lib/datos-maqueta.ts`                        |

Gastos y Rutas se pasan a `VistaInstrucciones` con `contenido` (en lugar de los campos del área). Seguimiento
usa los campos de `areas.ts` (descripción, contacto y fecha; los llena el operador) con su «Guardar».

Import: `@/features/embarques/v2/instrucciones/components/vista-instrucciones-operador`.
