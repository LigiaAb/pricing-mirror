# Cronograma — Embarques v2 (Exportación Aérea)

Copia del Google Sheet **Cronograma_Desglosado_Estado**
(`1ccRyMAtpcTk6Lf4Nga_xWMCbk2E0r5w1KVxXyNk2GL0`, hojas *Cronograma* y *Desglose*). **La fuente de verdad es
el Sheet**: si cambia, pedir a Claude "sincroniza el cronograma" para regenerar este archivo.
Última sincronización: **16/12/2026**.

**Uso:** al iniciar una sesión de embarques, ver aquí qué tarea sigue (la primera *En curso* o *Pendiente* en
orden) y mencionar su número (ej. `2.1`) en el issue y en `CAMBIOS.md`. Al terminar una tarea, avisar a la
usuaria para que la marque en el Sheet.

## Parámetros

Inicio 09/12/2026 · 80 % de dedicación · reuniones 4 h/semana · 15 % de contingencia · capacidad efectiva 70 %.
Cierre: optimista 10/02/2027 · **probable 25/02/2027** · conservador 15/03/2027.
Días no laborables: 24, 25 y 31/12/2026, 01/01/2027, vacaciones del 04 al 08/01/2027 y 24–26/03/2027.

Alcance: solo Exportación Aérea de Embarques v2, con la Carta de instrucciones ya terminada. Quedan fuera SAP,
la modificación de información en Bodegas (issue bloqueado) y guardar el instructivo en una tabla propia.
Ya conectadas (no entran): OPS 1.1–12.7, salvo OPS 2.2, 2.4, Bodega 5.7, 5.8, 5.15, CBX 7.4 y OPS 13.1.

## Fases

| Fase | Días plan. | Inicio | Fin | Avance |
| :--- | ---: | :--- | :--- | :--- |
| 1 · Vista general | 5 | 09/12/2026 | 15/12/2026 | 5 de 5 |
| 2 · Backend | 8 | 16/12/2026 | 29/12/2026 | 0 de 4 |
| 3 · Actividades | 7 | 30/12/2026 | 18/01/2027 | 0 de 8 |
| 4 · Contable | 13 | 19/01/2027 | 04/02/2027 | 0 de 7 |
| 5 · Backlog | 8 | 05/02/2027 | 16/02/2027 | 0 de 4 |
| 6 · Validación | 7 | 17/02/2027 | 25/02/2027 | 0 de 3 |
| **Total** | **48** | 09/12/2026 | 25/02/2027 | 5 de 31 |

## Tareas

| # | Tarea | Detalle | Inicio | Fin | Estado | Nota / dependencia |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1.1 | ETD/ETA y carrier | ETD/ETA y aerolínea reales en el resumen y la tabla. | 09/12 | 09/12 | Completada | |
| 1.2 | Mapeo estado → paso | Paso actual desde el estado del tracking. | 09/12 | 11/12 | Completada | Reglas del mapeo |
| 1.3 | Permisos reales | Acciones y tabs según el perfil real (OPS, Bodega, CBX). | 11/12 | 11/12 | Completada | |
| 1.4 | Expo / impo | Distinguir exportación e importación con el campo del back. | 11/12 | 14/12 | Completada | |
| 1.5 | Información y documentos de exportación | Tab Información y documentos de exportación. | 14/12 | 15/12 | Completada | |
| 2.1 | Endpoint de correo | Destinatarios, asunto, cuerpo y adjuntos de la coordinación; registro en el histórico. | 16/12 | 21/12 | En curso | Backend |
| 2.2 | Conectar 10 actividades al correo | OPS 2.2, 2.4, 3.1, 5.3 · CBX 7.8 · OPS 9.3 · CBX 10.2, 10.3, 11.2, 12.2. | 21/12 | 23/12 | En curso | Requiere 2.1; faltan OPS 2.2 y 2.4 |
| 2.3 | Tipos de documento faltantes | Tipos que hoy se suben como «Otros». | 28/12 | 29/12 | En curso | Hecho en #605; falta aplicar y probar. Crear «PAGO COMBEX» en pruebas |
| 2.4 | Fecha ATD | ATD/ATA como fechas de movimiento (CBX 10.1 y 12.1, tipos 158 y 160); OPS 12.6 y card de fechas. | 29/12 | 29/12 | En curso | Hecho en #607; falta aplicar y probar. En v2 la ATD es CBX 10.1 (10.3 = cambio de vuelo) |
| 3.1 | Fotografías | Bodega 5.7 y CBX 7.4: fotos como documentos de la coordinación. | 30/12 | 30/12 | En curso | Sube como FOTOGRAFIAS CARGA (#605). Falta: Hecha con fotos y validar en 5.10/7.8 |
| 3.2 | NRM y boletas de peso | Bodega 5.8. | 30/12 | 11/01 | En curso | Hecho en #609 (OTRAS; Hecha con ambos; 5.10 los exige); falta aplicar y probar |
| 3.3 | Solicitud de material | Bodega 5.15, solo lo que no depende de SAP. | 11/01 | 12/01 | Pendiente | Excluye SAP |
| 3.4 | Firma de entrega | Bodega 6.6: firma del transportista. | 12/01 | 13/01 | Pendiente | |
| 3.5 | Etiquetas | Impresión de etiquetas de la carga. | 13/01 | 14/01 | Pendiente | |
| 3.6 | Manifiesto con QR | Generar e imprimir el manifiesto con QR. | 14/01 | 15/01 | Pendiente | |
| 3.7 | Pase de salida | Generar e imprimir el pase de salida. | 15/01 | 18/01 | Pendiente | |
| 3.8 | Descartes | Registro de descartes en la guía final. | 18/01 | 18/01 | Pendiente | |
| 4.1 | Órdenes de compra (OC) | Crear y registrar OC (OPS 11.3, 12.7). | 19/01 | 21/01 | Pendiente | Reglas contables |
| 4.2 | Reporte CASS | OPS 12.4 con la tarifa de OPS 8.1. | 21/01 | 25/01 | Pendiente | |
| 4.3 | Información para facturación | Datos para facturar al cierre. | 25/01 | 26/01 | Pendiente | |
| 4.4 | Notas de débito y crédito | CBX 9.9 y 9.10 con los cargos de OPS 8.1. | 26/01 | 28/01 | Pendiente | |
| 4.5 | CCA a la aerolínea | Flujo de aprobación, solo en la master (OPS 9.5, CBX 10.7). | 28/01 | 01/02 | Pendiente | |
| 4.6 | Anular embarque sin costos | OPS 13.1, solo el componente. | 01/02 | 02/02 | Pendiente | Validación de costos = SAP |
| 4.7 | NC PROFIT → pago a DSV | Nota de crédito de profit y pago a DSV. | 02/02 | 04/02 | Pendiente | |
| 5.1 | Sheet de seguimiento | Sheet del embarque seleccionado. | 05/02 | 08/02 | Pendiente | |
| 5.2 | Archivos adjuntos | Elegir cuáles van en notificación, tracking y generación, y cuáles por SFTP. | 08/02 | 10/02 | Pendiente | Usa el correo de 2.1 |
| 5.3 | Gastos: cargos pendientes | Seleccionar los cargos pendientes del cliente. | 11/02 | 12/02 | Pendiente | |
| 5.4 | Preaviso: archivos cliente y DSV | Archivo del cliente y de DSV para consolidados. | 15/02 | 16/02 | Pendiente | Fuera: modificación en Bodegas |
| 6.1 | Pruebas con usuarios | Recorrido completo por perfil (OPS, Bodega, CBX, Contable). | 17/02 | 19/02 | Pendiente | |
| 6.2 | Ajustes por hallazgos | Correcciones pedidas en las pruebas. | 19/02 | 24/02 | Pendiente | |
| 6.3 | Regresión y entrega | Revisión final y cierre. | 24/02 | 25/02 | Pendiente | |

Fechas de 1.x–2.x en 2026; de 3.2 en adelante cruzan a 2027 (ver tabla de fases).
