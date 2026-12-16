/**
 * obtener_nivel_puesto: nivel del puesto del usuario en sesión (operador, jefe o gerente)
 * para la empresa y el centro de costo actuales. Consulta genérica de catálogos (ruta en
 * `route_catalogos.js`); la usa Embarques v2 / General (`v2/general/hooks/use-nivel-puesto.ts`)
 * como segundo nivel de permisos, encima de las acciones permite-operaciones / permite-bodega /
 * permite-combex.
 *
 * Relación: USUARIO_EMPLEADO_PUESTO (USUARIO_ID, PUESTO_ID) → PUESTO (EMPRESA_ID, CENCOS_ID,
 * ESTADO_ID, TIPO_PUESTO_ID). TIPO_PUESTO_ID (tabla TIPO, TIPO_TABLA = 'PUESTO'):
 * 419 OPERADOR, 420 JEFE, 421 GERENTE.
 *
 * Parámetros: cod_empresa y cod_cc (requeridos); el usuario sale del token (req.user).
 * Respuesta: una fila { COD_TIPO_PUESTO } con el nivel más alto de sus puestos activos de esa
 * empresa y centro de costo, o COD_TIPO_PUESTO null si no tiene ninguno.
 */

/** TIPO_PUESTO_ID de menor a mayor nivel. */
const TIPOS_PUESTO_POR_NIVEL = [419, 420, 421];

/** ESTADO_ID activo de PUESTO. */
const ESTADO_PUESTO_ACTIVO = 1;

module.exports.obtener_nivel_puesto = async (campos, usuario) => {
  if (!usuario?.USUARIO_ID || !campos?.cod_empresa || !campos?.cod_cc)
    return { success: false, cod_mensaje: 1043, mensaje: "faltan parametros requeridos, verifique" };

  try {
    const puestos = await azureSqlClient({ UEP: "USUARIO_EMPLEADO_PUESTO" })
      .join({ P: "PUESTO" }, "P.PUESTO_ID", "UEP.PUESTO_ID")
      .where("UEP.USUARIO_ID", `${usuario.USUARIO_ID}`)
      .where("P.EMPRESA_ID", `${campos.cod_empresa}`)
      .where("P.CENCOS_ID", `${campos.cod_cc}`)
      .where("P.ESTADO_ID", ESTADO_PUESTO_ACTIVO)
      .whereIn("P.TIPO_PUESTO_ID", TIPOS_PUESTO_POR_NIVEL)
      .distinct("P.TIPO_PUESTO_ID");

    const nivel = Math.max(
      -1,
      ...puestos.map((puesto) => TIPOS_PUESTO_POR_NIVEL.indexOf(Number(puesto.TIPO_PUESTO_ID))),
    );

    return [{ COD_TIPO_PUESTO: nivel < 0 ? null : TIPOS_PUESTO_POR_NIVEL[nivel] }];
  } catch (error) {
    return { success: false, error: error.toString() };
  }
};
