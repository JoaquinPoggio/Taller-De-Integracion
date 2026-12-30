-- This is an empty migration.-- =====================================================
-- RESTRICCIONES DE COMPONENTES_KIT
-- =====================================================

ALTER TABLE "componentes_kit"
ADD CONSTRAINT "componentes_kit_cantidad_positiva"
CHECK ("cantidad" >= 1);

ALTER TABLE "componentes_kit"
ADD CONSTRAINT "componentes_kit_no_autorreferencia"
CHECK ("kitId" <> "productoId");


-- =====================================================
-- RESTRICCIONES DE CUPONES
-- =====================================================

ALTER TABLE "cupones"
ADD CONSTRAINT "cupones_codigo_normalizado"
CHECK (
    "codigo" = UPPER("codigo")
    AND "codigo" NOT LIKE '% %'
);


-- =====================================================
-- TRIGGER: NORMALIZAR CÓDIGO DE CUPÓN
-- =====================================================

CREATE OR REPLACE FUNCTION fn_cupon_normalizar_codigo()
RETURNS TRIGGER AS $$
BEGIN
    NEW."codigo" := UPPER(REPLACE(NEW."codigo", ' ', ''));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tgr_cupon_normalizar_codigo
BEFORE INSERT OR UPDATE OF "codigo"
ON "cupones"
FOR EACH ROW
EXECUTE FUNCTION fn_cupon_normalizar_codigo();


-- =====================================================
-- TRIGGER: VALIDAR COMPONENTES DE UN KIT
-- =====================================================

CREATE OR REPLACE FUNCTION fn_componente_kit_valido()
RETURNS TRIGGER AS $$
DECLARE
    v_es_kit BOOLEAN;
    v_es_componente_kit BOOLEAN;
BEGIN
    SELECT "esKit"
    INTO v_es_kit
    FROM "productos"
    WHERE id = NEW."kitId";

    SELECT "esKit"
    INTO v_es_componente_kit
    FROM "productos"
    WHERE id = NEW."productoId";

    IF v_es_kit IS DISTINCT FROM TRUE THEN
        RAISE EXCEPTION 'El producto indicado como kit debe tener esKit = TRUE';
    END IF;

    IF v_es_componente_kit IS DISTINCT FROM FALSE THEN
        RAISE EXCEPTION 'El componente de un kit no puede ser otro kit';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tgr_componente_kit_valido
BEFORE INSERT OR UPDATE
ON "componentes_kit"
FOR EACH ROW
EXECUTE FUNCTION fn_componente_kit_valido();


-- =====================================================
-- TRIGGER: VALIDAR DESCUENTO FIJO POR PRODUCTO
-- =====================================================

CREATE OR REPLACE FUNCTION fn_promocion_producto_descuento_valido()
RETURNS TRIGGER AS $$
DECLARE
    v_tipo_descuento "TipoDescuento";
    v_valor NUMERIC(10, 2);
    v_precio NUMERIC(10, 2);
BEGIN
    SELECT "tipoDescuento", "valor"
    INTO v_tipo_descuento, v_valor
    FROM "promociones"
    WHERE id = NEW."promocionId";

    SELECT "precio"
    INTO v_precio
    FROM "productos"
    WHERE id = NEW."productoId";

    IF v_tipo_descuento = 'MONTO_FIJO'
       AND v_valor >= v_precio THEN
        RAISE EXCEPTION
            'El descuento fijo debe ser menor que el precio del producto';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tgr_promocion_producto_descuento_valido
BEFORE INSERT OR UPDATE
ON "promocion_producto"
FOR EACH ROW
EXECUTE FUNCTION fn_promocion_producto_descuento_valido();