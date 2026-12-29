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

module.exports = router;


 // HU1: navegar y filtrar productos sin loguearse.
router.get("/api/productos", async (req, res) => {
  try {
    const {
      buscar,
      animal,
      tamano,
      etapaVida,
      pesoMin,
      pesoMax,
      categoriaId,
      marcaId,
      precioMin,
      precioMax,
      ordenPrecio,
    } = req.query;

    // Validar los valores de los filtros.
    const animalesValidos = ["PERRO", "GATO", "AVE"];
    const tamanosValidos = ["PEQUENO", "MEDIANO", "GRANDE"];
    const etapasValidas = ["CACHORRO", "ADULTO"];

    if (animal && !animalesValidos.includes(animal)) {
      return res.status(400).json({ error: "Tipo de animal no válido." });
    }

    if (tamano && !tamanosValidos.includes(tamano)) {
      return res.status(400).json({ error: "Tamaño no válido." });
    }

    if (etapaVida && !etapasValidas.includes(etapaVida)) {
      return res.status(400).json({ error: "Etapa de vida no válida." });
    }

    if (ordenPrecio && !["asc", "desc"].includes(ordenPrecio)) {
      return res.status(400).json({ error: "Orden de precio no válido." });
    }

    // Convertir los valores numéricos.
    const numeros = {
      pesoMin,
      pesoMax,
      categoriaId,
      marcaId,
      precioMin,
      precioMax,
    };

    for (const [campo, valor] of Object.entries(numeros)) {
      if (valor !== undefined && valor !== "") {
        const numero = Number(valor);

        if (!Number.isFinite(numero) || numero < 0) {
          return res.status(400).json({
            error: `El filtro ${campo} no es válido.`,
          });
        }

        if (
          ["categoriaId", "marcaId"].includes(campo) &&
          !Number.isInteger(numero)
        ) {
          return res.status(400).json({
            error: `El filtro ${campo} debe ser un número entero.`,
          });
        }
      }
    }

    const pesoMinNumero =
      pesoMin !== undefined && pesoMin !== "" ? Number(pesoMin) : undefined;
    const pesoMaxNumero =
      pesoMax !== undefined && pesoMax !== "" ? Number(pesoMax) : undefined;
    const precioMinNumero =
      precioMin !== undefined && precioMin !== ""
        ? Number(precioMin)
        : undefined;
    const precioMaxNumero =
      precioMax !== undefined && precioMax !== ""
        ? Number(precioMax)
        : undefined;

    if (
      pesoMinNumero !== undefined &&
      pesoMaxNumero !== undefined &&
      pesoMinNumero > pesoMaxNumero
    ) {
      return res.status(400).json({
        error: "El peso mínimo no puede superar el peso máximo.",
      });
    }

    if (
      precioMinNumero !== undefined &&
      precioMaxNumero !== undefined &&
      precioMinNumero > precioMaxNumero
    ) {
      return res.status(400).json({
        error: "El precio mínimo no puede superar el precio máximo.",
      });
    }

    // Construir la consulta combinando los filtros seleccionados.
    const where = {
      activo: true,
    };

    if (buscar && buscar.trim() !== "") {
      where.nombre = {
        contains: buscar.trim(),
        mode: "insensitive",
      };
    }

    if (animal) {
      where.animal = animal;
    }

    if (categoriaId) {
      where.categoriaId = Number(categoriaId);
    }

    if (marcaId) {
      where.marcaId = Number(marcaId);
    }

    if (tamano || etapaVida) {
      where.etiqueta = {
        is: {
          ...(tamano && { tamano }),
          ...(etapaVida && { etapaVida }),
        },
      };
    }

    if (pesoMinNumero !== undefined || pesoMaxNumero !== undefined) {
      where.pesoGramos = {
        ...(pesoMinNumero !== undefined && { gte: pesoMinNumero }),
        ...(pesoMaxNumero !== undefined && { lte: pesoMaxNumero }),
      };
    }

    if (precioMinNumero !== undefined || precioMaxNumero !== undefined) {
      where.precio = {
        ...(precioMinNumero !== undefined && { gte: precioMinNumero }),
        ...(precioMaxNumero !== undefined && { lte: precioMaxNumero }),
      };
    }

    const productos = await prisma.producto.findMany({
      where,
      include: INCLUIR,
      ...(ordenPrecio && {
        orderBy: {
          precio: ordenPrecio,
        },
      }),
    });

    res.json(productos);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "No se pudo obtener la lista de productos.",
    });
  }
});

module.exports = router;
