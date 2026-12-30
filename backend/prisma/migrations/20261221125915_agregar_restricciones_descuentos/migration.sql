-- Restricciones para promociones

ALTER TABLE "promociones"
ADD CONSTRAINT "promociones_valor_positivo"
CHECK ("valor" > 0);

ALTER TABLE "promociones"
ADD CONSTRAINT "promociones_porcentaje_maximo"
CHECK (
    "tipoDescuento" <> 'PORCENTAJE'::"TipoDescuento"
    OR "valor" <= 100
);

ALTER TABLE "promociones"
ADD CONSTRAINT "promociones_fechas_validas"
CHECK ("fechaFin" > "fechaInicio");


-- Restricciones para cupones

ALTER TABLE "cupones"
ADD CONSTRAINT "cupones_valor_positivo"
CHECK ("valor" > 0);

ALTER TABLE "cupones"
ADD CONSTRAINT "cupones_porcentaje_maximo"
CHECK (
    "tipoDescuento" <> 'PORCENTAJE'::"TipoDescuento"
    OR "valor" <= 100
);

ALTER TABLE "cupones"
ADD CONSTRAINT "cupones_fechas_validas"
CHECK ("fechaFin" > "fechaInicio");