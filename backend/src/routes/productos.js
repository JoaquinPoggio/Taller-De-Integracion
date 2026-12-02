const express = require("express");
const prisma = require("../db");
const requiereSesion = require("../middleware/requiereSesion");
const requiereAdmin = require("../middleware/requiereAdmin");

const router = express.Router();

const ANIMALES = ["PERRO", "GATO", "AVE"];
const TALLES = ["XS", "S", "M", "L", "XL"];

// HU1: agregar un producto al catálogo (solo administrador).
router.post("/api/productos", requiereSesion, requiereAdmin, async (req, res) => {
  const {
    nombre, descripcion, precio, stock, animal, talle,
    pesoValor, pesoUnidad, categoriaId, etiquetaId, marcaId, imagenUrl,
  } = req.body;

  // Si falta algo, no se guarda y se avisa qué campos están mal (CU14, flujo A1).
  const errores = [];

  if (typeof nombre !== "string" || nombre.trim() === "" || nombre.length > 100) {
    errores.push("nombre");
  }
  if (typeof descripcion !== "string" || descripcion.trim() === "" || descripcion.length > 500) {
    errores.push("descripcion");
  }
  if (!(Number(precio) > 0)) errores.push("precio");
  if (!Number.isInteger(Number(stock)) || Number(stock) < 0) errores.push("stock");
  if (!Number.isInteger(Number(categoriaId))) errores.push("categoriaId");
  if (animal && !ANIMALES.includes(animal)) errores.push("animal");
  if (talle && !TALLES.includes(talle)) errores.push("talle");
  if (imagenUrl && (typeof imagenUrl !== "string" || imagenUrl.length > 255)) {
    errores.push("imagenUrl");
  }

  // El peso llega en gramos o kilos y se guarda siempre en gramos.
  let pesoGramos = null;
  if (pesoValor !== undefined && pesoValor !== null && pesoValor !== "") {
    if (!(Number(pesoValor) > 0) || !["Gramos", "Kilos"].includes(pesoUnidad)) {
      errores.push("peso");
    } else {
      pesoGramos = Math.round(Number(pesoValor) * (pesoUnidad === "Kilos" ? 1000 : 1));
    }
  }

  if (errores.length > 0) {
    return res.status(400).json({ error: "Revisá los datos del producto.", campos: errores });
  }

  try {
    const categoria = await prisma.categoria.findUnique({ where: { id: Number(categoriaId) } });
    if (!categoria) {
      return res.status(400).json({ error: "La categoría no existe.", campos: ["categoriaId"] });
    }

    if (etiquetaId) {
      const etiqueta = await prisma.etiqueta.findUnique({ where: { id: Number(etiquetaId) } });
      if (!etiqueta) {
        return res.status(400).json({ error: "La etiqueta no existe.", campos: ["etiquetaId"] });
      }
    }

    const producto = await prisma.producto.create({
      data: {
        nombre: nombre.trim(),
        descripcion: descripcion.trim(),
        precio: Number(precio),
        stockActual: Number(stock),
        animal: animal || null,
        talle: talle || null,
        pesoGramos,
        categoriaId: Number(categoriaId),
        etiquetaId: etiquetaId ? Number(etiquetaId) : null,
        marcaId: marcaId ? Number(marcaId) : null,
        imagenes: imagenUrl ? { create: { url: imagenUrl, esPrincipal: true } } : undefined,
      },
      include: { categoria: true, etiqueta: true, marca: true, imagenes: true },
    });

    res.status(201).json(producto);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "No se pudo guardar el producto." });
  }
});

module.exports = router;