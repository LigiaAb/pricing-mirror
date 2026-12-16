/**
 * Bandera única de las notificaciones del proceso de embarques (cotización → CTS →
 * coordinación v2). Mientras no esté ENVIAR_NOTIFICACIONES_EMBARQUES=1 en el back no sale
 * NINGÚN correo del proceso:
 *   - Correo de una actividad de v2 (`enviar-correo-coordinacion`).
 *   - Cotización aprobada al cliente (`cotizacion_documentosj.js`).
 *   - Carta de instrucciones: «URL ACTUALIZADA» y «FORMULARIO COMPLETADO»
 *     (`coordinacion_link_carta_instrucciones.js`).
 * No aplica a Gestión Aduanal, tarifas vencidas ni avisos de entidades (otros procesos).
 */
module.exports.notificaciones_embarques_habilitadas = () =>
  process.env.ENVIAR_NOTIFICACIONES_EMBARQUES === "1";
