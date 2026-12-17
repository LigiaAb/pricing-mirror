-- TARIFA_SPOT: total original del flete (#656).
-- Ejecutar ANTES de aplicar el diff del back. Del flete se guardaban tarifas por unidad
-- (VENTA / VENTA_ORIGINAL) y el total Spot (TARIFASPOT_FLETE), pero no el total original.
-- Al rechazar un Spot, el back usa esta columna para devolver la versión al total original.
-- Las filas previas quedan en NULL (su rechazo no cambia la versión).

ALTER TABLE ERPCROPA.dbo.TARIFA_SPOT ADD
  TARIFASPOT_FLETE_ORIGINAL numeric(18,9) NULL;  -- total original del flete (con el mismo impuesto que TARIFASPOT_FLETE)
