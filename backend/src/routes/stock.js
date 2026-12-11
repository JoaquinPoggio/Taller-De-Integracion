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

// CU15 HU2: registrar la baja de stock de un producto por una extracción (vencido o no apto para la venta).
router.post(
  "/api/productos/:id/stock/baja",
  requiereSesion,
  requiereAdmin,
  async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "El id del producto no es válido." });
    }

    const { cantidad, motivo } = req.body;

    // En una baja el motivo es obligatorio: queda como registro de por qué salió la mercadería.
    const motivoFinal = typeof motivo === "string" ? motivo.trim() : "";

    const errores = [];
    if (!cantidadValida(cantidad)) errores.push("cantidad");
    if (motivoFinal === "" || motivoFinal.length > 200) errores.push("motivo");
    if (errores.length > 0) {
      return res.status(400).json({
        error: "Revisá los datos de la baja de stock.",
        campos: errores,
      });
    }

    try {
      const producto = await prisma.producto.findUnique({ where: { id } });
      if (!producto) {
        return res.status(404).json({ error: "El producto no existe." });
      }
      if (producto.esKit) {
        return res.status(409).json({
          error:
            "Un kit no tiene stock propio: se calcula con el stock de los productos que lo forman.",
        });
      }
      // No se exige que el producto esté activo: uno retirado del catálogo puede
      // tener unidades en depósito que todavía hay que dar de baja.

      const cantidadBaja = Number(cantidad);

      const resultado = await prisma.$transaction(async (tx) => {
        // Descuenta solo si alcanza el stock. La base evalúa la condición y el descuento a la vez,
        // así dos bajas simultáneas no pueden dejar el stock en negativo.
        const { count } = await tx.producto.updateMany({
          where: { id, stockActual: { gte: cantidadBaja } },
          data: { stockActual: { decrement: cantidadBaja } },
        });
        if (count === 0) return null;

        const movimiento = await tx.movimientoStock.create({
          data: {
            productoId: id,
            usuarioId: req.user.id,
            tipo: "EXTRACCION",
            cantidad: cantidadBaja,
            motivo: motivoFinal,
          },
        });
        const productoActualizado = await tx.producto.findUnique({
          where: { id },
          select: { id: true, nombre: true, stockActual: true },
        });
        return { movimiento, producto: productoActualizado };
      });

      if (!resultado) {
        // A1: la baja es mayor al stock disponible, así que se rechaza y no se modifica nada
        const actual = await prisma.producto.findUnique({
          where: { id },
          select: { stockActual: true },
        });
        const stockDisponible = actual?.stockActual ?? 0;
        return res.status(409).json({
          error: `La baja supera el stock disponible, que es de ${stockDisponible} unidades.`,
          stockDisponible,
        });
      }

      res.status(201).json({
        mensaje: "Baja de stock registrada.",
        ...resultado,
      });
    } catch (error) {
      console.error(error);
      res
        .status(500)
        .json({ error: "No se pudo registrar la baja de stock." });
    }
  },
);

module.exports = router;
