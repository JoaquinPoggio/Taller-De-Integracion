const express = require("express");
const prisma = require("../db");
const requiereSesion = require("../middleware/requiereSesion");
const requiereAdmin = require("../middleware/requiereAdmin");

const router = express.Router();

const ANIMALES = ["PERRO", "GATO", "AVE"];
const TALLES = ["XS", "S", "M", "L", "XL"];

// Valida los datos del formulario. Lo usan el alta (HU1) y la modificación (HU2).
function validar(body) {
  const {
    nombre,
    descripcion,
    precio,
    stock,
    animal,
    talle,
    pesoValor,
    pesoUnidad,
    categoriaId,
    etiquetaId,
    marcaId,
    imagenUrl,
  } = body;

  const errores = [];

  if (
    typeof nombre !== "string" ||
    nombre.trim() === "" ||
    nombre.length > 100
  ) {
    errores.push("nombre");
  }
  if (
    typeof descripcion !== "string" ||
    descripcion.trim() === "" ||
    descripcion.length > 500
  ) {
    errores.push("descripcion");
  }
  if (!(Number(precio) > 0)) errores.push("precio");
  if (!Number.isInteger(Number(stock)) || Number(stock) < 0)
    errores.push("stock");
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
      pesoGramos = Math.round(
        Number(pesoValor) * (pesoUnidad === "Kilos" ? 1000 : 1),
      );
    }
  }

  if (errores.length > 0) return { errores };

  return {
    errores,
    datos: {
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
      imagenUrl: imagenUrl || null,
    },
  };
}

// Verifica que la categoría, la etiqueta y la marca elegidas existan en la base.
async function relacionesInexistentes(datos) {
  const campos = [];
  const categoria = await prisma.categoria.findUnique({
    where: { id: datos.categoriaId },
  });
  if (!categoria) campos.push("categoriaId");
  if (datos.etiquetaId) {
    const etiqueta = await prisma.etiqueta.findUnique({
      where: { id: datos.etiquetaId },
    });
    if (!etiqueta) campos.push("etiquetaId");
  }
  if (datos.marcaId) {
    const marca = await prisma.marca.findUnique({
      where: { id: datos.marcaId },
    });
    if (!marca) campos.push("marcaId");
  }
  return campos;
}

const INCLUIR = {
  categoria: true,
  etiqueta: true,
  marca: true,
  imagenes: true,
};

// HU1: agregar un producto al catálogo (solo administrador).
router.post(
  "/api/productos",
  requiereSesion,
  requiereAdmin,
  async (req, res) => {
    const { errores, datos } = validar(req.body);
    if (errores.length > 0) {
      return res
        .status(400)
        .json({ error: "Revisá los datos del producto.", campos: errores });
    }

    try {
      const inexistentes = await relacionesInexistentes(datos);
      if (inexistentes.length > 0) {
        return res
          .status(400)
          .json({ error: "Hay datos que no existen.", campos: inexistentes });
      }

      const { imagenUrl, ...resto } = datos;
      const producto = await prisma.producto.create({
        data: {
          ...resto,
          imagenes: imagenUrl
            ? { create: { url: imagenUrl, esPrincipal: true } }
            : undefined,
        },
        include: INCLUIR,
      });

      res.status(201).json(producto);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "No se pudo guardar el producto." });
    }
  },
);

// HU2: modificar un producto existente (solo administrador).
router.put(
  "/api/productos/:id",
  requiereSesion,
  requiereAdmin,
  async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res
        .status(400)
        .json({ error: "El id del producto no es válido." });
    }

    const { errores, datos } = validar(req.body);
    if (errores.length > 0) {
      return res
        .status(400)
        .json({ error: "Revisá los datos del producto.", campos: errores });
    }

    try {
      const existente = await prisma.producto.findUnique({ where: { id } });
      if (!existente) {
        return res.status(404).json({ error: "El producto no existe." });
      }

      const inexistentes = await relacionesInexistentes(datos);
      if (inexistentes.length > 0) {
        return res
          .status(400)
          .json({ error: "Hay datos que no existen.", campos: inexistentes });
      }

      // Si se cambió la imagen, reemplaza la anterior (en el mockup: "Cambiar imagen").
      const { imagenUrl, ...resto } = datos;
      const producto = await prisma.producto.update({
        where: { id },
        data: {
          ...resto,
          imagenes: imagenUrl
            ? { deleteMany: {}, create: { url: imagenUrl, esPrincipal: true } }
            : undefined,
        },
        include: INCLUIR,
      });

      res.json(producto);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "No se pudo modificar el producto." });
    }
  },
);


// CU18: crear un combo (solo administrador).
router.post(
  "/api/productos/combos",
  requiereSesion,
  requiereAdmin,
  async (req, res) => {
    const { nombre, precioFinal, productosIds } = req.body;

    if (
      typeof nombre !== "string" ||
      nombre.trim() === "" ||
      nombre.length > 100 ||
      !Number.isFinite(Number(precioFinal)) ||
      Number(precioFinal) <= 0 ||
      !Array.isArray(productosIds) ||
      productosIds.length === 0 ||
      !productosIds.every((id) => Number.isInteger(id)) ||
      new Set(productosIds).size !== productosIds.length
    ) {
      return res.status(400).json({
        error: "Revisá los datos del combo.",
      });
    }

    try {
      const productos = await prisma.producto.findMany({
        where: {
          id: { in: productosIds },
          activo: true,
          esKit: false,
        },
      });

      if (productos.length !== productosIds.length) {
        return res.status(400).json({
          error: "Uno o más productos seleccionados no existen o no están disponibles.",
        });
      }

      const animales = [
        ...new Set(
          productos
            .map((producto) => producto.animal)
            .filter((animal) => animal !== null)
        ),
      ];

      if (animales.length > 1) {
        return res.status(400).json({
          error: "Los productos seleccionados pertenecen a distintos animales.",
        });
      }

      const totalOriginal = productos.reduce(
        (total, producto) => total + Number(producto.precio),
        0
      );

      if (Number(precioFinal) >= totalOriginal) {
        return res.status(400).json({
          error: "El precio final debe ser menor al total de los productos.",
        });
      }

      const combo = await prisma.$transaction(async (tx) => {
        const nuevoCombo = await tx.producto.create({
          data: {
            nombre: nombre.trim(),
            descripcion: `Combo de ${nombre.trim()}`,
            precio: Number(precioFinal),
            stockActual: 0,
            esKit: true,
            animal: animales.length === 1 ? animales[0] : null,
            categoriaId: productos[0].categoriaId,
          },
        });

        await tx.componenteKit.createMany({
          data: productos.map((producto) => ({
            kitId: nuevoCombo.id,
            productoId: producto.id,
          })),
        });

        return tx.producto.findUnique({
          where: { id: nuevoCombo.id },
          include: {
            ...INCLUIR,
            componentesKit: {
              include: {
                producto: true,
              },
            },
          },
        });
      });

      res.status(201).json(combo);
    } catch (error) {
      console.error(error);
      res.status(500).json({
        error: "No se pudo guardar el combo.",
      });
    }
  }
);


module.exports = router;

// HU3: eliminar un producto del catálogo (solo administrador).
// Es una baja lógica: el producto queda inactivo pero se conserva en la base,
// así no se pierde del historial de pedidos.
router.delete(
  "/api/productos/:id",
  requiereSesion,
  requiereAdmin,
  async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res
        .status(400)
        .json({ error: "El id del producto no es válido." });
    }

    try {
      const existente = await prisma.producto.findUnique({ where: { id } });
      if (!existente) {
        return res.status(404).json({ error: "El producto no existe." });
      }
      if (!existente.activo) {
        return res
          .status(409)
          .json({ error: "El producto ya fue eliminado del catálogo." });
      }

      // Pendiente (A2): cuando exista la tabla de kits, avisar acá si el producto
      // forma parte de un kit activo antes de confirmar la baja.

      const producto = await prisma.producto.update({
        where: { id },
        data: { activo: false },
        include: INCLUIR,
      });

      res.json({ mensaje: "Producto eliminado del catálogo.", producto });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "No se pudo eliminar el producto." });
    }
  },
);

// HU1: navegar sin loguearse
router.get("/api/productos", async (req, res) => {
  try {
    const productos = await prisma.producto.findMany({
      where: { activo: true },
      include: INCLUIR,
    });
    res.json(productos);
  }
  catch (error) {
    console.error(error);
    res.status(500).json({ error: "No se pudo obtener la lista de productos." });
  }
});
