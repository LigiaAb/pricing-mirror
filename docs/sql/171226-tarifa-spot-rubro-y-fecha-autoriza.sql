-- TARIFA_SPOT: spot por rubro y fecha de autorización (#654).
-- Ejecutar ANTES de aplicar el diff del back. No migra datos: las filas actuales quedan
-- con RUBRO_ID NULL (= spot de flete) y sin fecha de autorización.

ALTER TABLE ERPCROPA.dbo.TARIFA_SPOT ADD
  RUBRO_ID numeric(18,0) NULL,               -- NULL = flete; con valor = spot de ese rubro
  TARIFASPOT_FECHA_AUTORIZA datetime NULL;   -- hora de Guatemala al autorizar o rechazar
