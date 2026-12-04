# Embarques v2 · Instrucciones del cliente: vista del cliente

**Estado: conectando** (#385; maqueta en #336). Es la vista que abre el cliente con el link. Lee y guarda la
carta real con los endpoints públicos (Shipper, Consignatario, Notificación, Producto, Facturación en consulta,
Detalles y Fechas) y «Completar» la cierra (estado 83). Documentos sigue con datos de ejemplo.

- Muestra las áreas de `areasDe("cliente")` (`v2/shared/lib/instrucciones/areas.ts`): sin Gastos, Rutas ni
  Seguimiento.
- Solo muestra los campos que llena el cliente; no indica quién llena qué. Un campo que el cliente no edita sale
  deshabilitado con «Solo consulta».
- Botón de acción: **Completar**, habilitado cuando todas las áreas reales están completas y guardadas; pide
  confirmación. Aún no pide subir el instructivo firmado ni descarga el PDF (pendiente de #385).
- La firma del instructivo se queda como hoy: descargar, firmar y subir el PDF.

Lo que comparte con la vista del operador (definición de áreas, datos de ejemplo, formulario de un área, tabla
de Producto y encabezado) va en `v2/shared/`. Esta carpeta no importa de `v2/instrucciones/`.

Referencia del módulo actual (solo lectura): `components/public/`.

## Archivos

| Qué                                                                           | Dónde                                        |
| ----------------------------------------------------------------------------- | -------------------------------------------- |
| `VistaInstruccionesCliente`: `VistaInstrucciones` de `shared` con los catálogos públicos (`CatalogosCarta`) y «Completar»; sin `carta`, maqueta | `components/vista-instrucciones-cliente.tsx` |
| «Completar» (#385): confirmación y guardado con estado Completada | `components/dialogo-completar.tsx` |
| `useCartaCliente` (#385): lee con `useDatosCartaPublica` (módulo actual), guarda un área y completa con `actualizar-json-link` (token del link); 1002 → «Formulario registrado» | `hooks/use-carta-cliente.ts` |
| `PaginaInstruccionesCliente` (#385): página de `/public/cts-instrucciones?cli_inf=<token>` (sin lista); lee el token y muestra «Enlace inválido», «Formulario registrado» (carta Completada o recién completada), «Link expirado» o la carta | `components/pagina-instrucciones-cliente.tsx` |

Import de la página: `@/features/embarques/v2/public/instrucciones/components/pagina-instrucciones-cliente`. Los campos de cada
área los dibuja `FormularioArea` (`v2/shared/components/instrucciones/formulario-area.tsx`).
