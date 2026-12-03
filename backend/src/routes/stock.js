const express = require("express");
const prisma = require("../db");
const requiereSesion = require("../middleware/requiereSesion");
const requiereAdmin = require("../middleware/requiereAdmin");

const router = express.Router();

// Tope por ingreso: evita que un error de tipeo (por ejemplo, un cero de más) infle el stock.
const CANTIDAD_MAXIMA = 100000;
const MOTIVO_POR_DEFECTO = "Compra a proveedor";

// La cantidad tiene que ser un número entero entre 1 y el tope. Se aceptan números o textos de solo dígitos.
function cantidadValida(valor) {
  const numero =
    typeof valor === "string" && /^\d+$/.test(valor.trim())
      ? Number(valor)
      : valor;
  return (
    typeof numero === "number" &&
    Number.isInteger(numero) &&
    numero >= 1 &&
    numero <= CANTIDAD_MAXIMA
  );
}

// CU15 HU1: registrar el ingreso de stock de un producto por una compra a proveedor (solo administrador).
router.post(
  "/api/productos/:id/stock/ingreso",
  requiereSesion,
  requiereAdmin,
  async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "El id del producto no es válido." });
    }

    const { cantidad, motivo } = req.body;

    const errores = [];
    if (!cantidadValida(cantidad)) errores.push("cantidad");
    if (
      motivo !== undefined &&
      motivo !== null &&
      (typeof motivo !== "string" || motivo.length > 200)
    ) {
      errores.push("motivo");
    }
    if (errores.length > 0) {
      return res.status(400).json({
        error: "Revisá los datos del ingreso de stock.",
        campos: errores,
      });
    }

    try {
      const producto = await prisma.producto.findUnique({ where: { id } });
      if (!producto) {
        return res.status(404).json({ error: "El producto no existe." });
      }
      if (!producto.activo) {
        return res
          .status(409)
          .json({ error: "El producto fue eliminado del catálogo." });
      }
      if (producto.esKit) {
        return res.status(409).json({
          error:
            "Un kit no tiene stock propio: se calcula con el stock de los productos que lo forman.",
        });
      }

      const cantidadIngresada = Number(cantidad);
      const motivoFinal =
        typeof motivo === "string" && motivo.trim() !== ""
          ? motivo.trim()
          : MOTIVO_POR_DEFECTO;

      // Las dos operaciones van juntas: o se guardan las dos o no se guarda ninguna.
      // El incremento lo hace la base de datos, así dos ingresos simultáneos no se pisan.
      const [movimiento, productoActualizado] = await prisma.$transaction([
        prisma.movimientoStock.create({
          data: {
            productoId: id,
            usuarioId: req.user.id,
            tipo: "INGRESO",
            cantidad: cantidadIngresada,
            motivo: motivoFinal,
          },
        }),
        prisma.producto.update({
          where: { id },
          data: { stockActual: { increment: cantidadIngresada } },
          select: { id: true, nombre: true, stockActual: true },
        }),
      ]);

      res.status(201).json({
        mensaje: "Ingreso de stock registrado.",
        movimiento,
        producto: productoActualizado,
      });
    } catch (error) {
      console.error(error);
      res
        .status(500)
        .json({ error: "No se pudo registrar el ingreso de stock." });
    }
  },
);

module.exports = router;
