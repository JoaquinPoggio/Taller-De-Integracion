const express = require("express");
const prisma = require("../db");
const requiereSesion = require("../middleware/requiereSesion");
const requiereAdmin = require("../middleware/requiereAdmin");

const router = express.Router();

const ANIMALES = ["PERRO", "GATO", "AVE"];
const TALLES = ["XS", "S", "M", "L", "XL"];


// Valida una fecha recibida como YYYY-MM-DD.
function fechaCuponValida(fecha) {
  if (typeof fecha !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return false;
  }

  const [anio, mes, dia] = fecha.split("-").map(Number);
  const fechaComprobada = new Date(Date.UTC(anio, mes - 1, dia));

  return (
    fechaComprobada.getUTCFullYear() === anio &&
    fechaComprobada.getUTCMonth() === mes - 1 &&
    fechaComprobada.getUTCDate() === dia
  );
}

// Valida y prepara los datos de un cupón.
function validarCupon(body) {
  const { codigo, tipoDescuento, valor, fechaInicio, fechaFin } = body;

  const errores = [];

  if (typeof codigo !== "string" || codigo.trim() === "") {
    errores.push("codigo");
  }

  if (!["PORCENTAJE", "MONTO_FIJO"].includes(tipoDescuento)) {
    errores.push("tipoDescuento");
  }

  const valorNumerico = Number(valor);

  if (
    !Number.isFinite(valorNumerico) ||
    valorNumerico <= 0 ||
    (tipoDescuento === "PORCENTAJE" && valorNumerico > 100)
  ) {
    errores.push("valor");
  }

  if (!fechaCuponValida(fechaInicio)) errores.push("fechaInicio");
  if (!fechaCuponValida(fechaFin)) errores.push("fechaFin");

  if (
    fechaCuponValida(fechaInicio) &&
    fechaCuponValida(fechaFin) &&
    fechaInicio > fechaFin
  ) {
    errores.push("vigencia");
  }

  if (errores.length > 0) return { errores };

  return {
    errores,
    datos: {
      codigo: codigo.trim().toUpperCase(),
      tipoDescuento,
      valor: valorNumerico,
      fechaInicio: new Date(`${fechaInicio}T00:00:00.000Z`),
      fechaFin: new Date(`${fechaFin}T23:59:59.999Z`),
    },
  };
}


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

      const animalCombo = animales.length === 1 ? animales[0] : null;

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
            animal: animalCombo,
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


// CU18: consultar un combo para modificarlo (solo administrador).
router.get(
  "/api/productos/combos/:id",
  requiereSesion,
  requiereAdmin,
  async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "El ID del combo no es válido.",
      });
    }

    try {
      const combo = await prisma.producto.findFirst({
        where: {
          id,
          esKit: true,
          activo: true,
        },
        include: {
          ...INCLUIR,
          componentesKit: {
            orderBy: {
              productoId: "asc",
            },
            include: {
              producto: {
                include: INCLUIR,
              },
            },
          },
        },
      });

      if (!combo) {
        return res.status(404).json({
          error: "El combo no existe o ya fue eliminado.",
        });
      }

      return res.json(combo);
    } catch (error) {
      console.error("Error al consultar el combo:", error);

      return res.status(500).json({
        error: "No se pudo obtener el combo.",
      });
    }
  }
);

// CU18: modificar un combo (solo administrador).
router.put(
  "/api/productos/combos/:id",
  requiereSesion,
  requiereAdmin,
  async (req, res) => {
    const id = Number(req.params.id);
    const { nombre, precioFinal, productosIds } = req.body;

    if (
      !Number.isInteger(id) ||
      id <= 0 ||
      typeof nombre !== "string" ||
      nombre.trim() === "" ||
      nombre.length > 100 ||
      !Number.isFinite(Number(precioFinal)) ||
      Number(precioFinal) <= 0 ||
      !Array.isArray(productosIds) ||
      productosIds.length === 0 ||
      !productosIds.every((productoId) => Number.isInteger(productoId)) ||
      new Set(productosIds).size !== productosIds.length
    ) {
      return res.status(400).json({
        error: "Revisá los datos del combo.",
      });
    }

    try {
      const comboExistente = await prisma.producto.findFirst({
        where: {
          id,
          esKit: true,
          activo: true,
        },
      });

      if (!comboExistente) {
        return res.status(404).json({
          error: "El combo no existe o ya fue eliminado.",
        });
      }

      const productos = await prisma.producto.findMany({
        where: {
          id: { in: productosIds },
          activo: true,
          esKit: false,
        },
      });

      if (productos.length !== productosIds.length) {
        return res.status(400).json({
          error:
            "Uno o más productos seleccionados no existen o no están disponibles.",
        });
      }

      const totalOriginal = productos.reduce(
        (total, producto) => total + Number(producto.precio),
        0
      );

      if (Number(precioFinal) >= totalOriginal) {
        return res.status(400).json({
          error:
            "El precio final debe ser menor al total de los productos.",
        });
      }

      const animales = [
        ...new Set(
          productos
            .map((producto) => producto.animal)
            .filter((animal) => animal !== null)
        ),
      ];

      const animalCombo =
        animales.length === 1 ? animales[0] : null;

      const comboActualizado = await prisma.$transaction(async (tx) => {
        await tx.producto.update({
          where: { id },
          data: {
            nombre: nombre.trim(),
            descripcion: `Combo de ${nombre.trim()}`,
            precio: Number(precioFinal),
            animal: animalCombo,
            categoriaId: productos[0].categoriaId,
          },
        });

        await tx.componenteKit.deleteMany({
          where: {
            kitId: id,
          },
        });

        await tx.componenteKit.createMany({
          data: productos.map((producto) => ({
            kitId: id,
            productoId: producto.id,
          })),
        });

        return tx.producto.findUnique({
          where: { id },
          include: {
            ...INCLUIR,
            componentesKit: {
              orderBy: {
                productoId: "asc",
              },
              include: {
                producto: {
                  include: INCLUIR,
                },
              },
            },
          },
        });
      });

      return res.json(comboActualizado);
    } catch (error) {
      console.error("Error al modificar el combo:", error);

      return res.status(500).json({
        error: "No se pudo modificar el combo.",
      });
    }
  }
);

// Eliminar un combo (baja lógica)
router.delete(
  "/api/productos/combos/:id",
  requiereSesion,
  requiereAdmin,
  async (req, res) => {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          error: "El ID del combo no es válido.",
        });
      }

      const combo = await prisma.producto.findFirst({
        where: {
          id,
          esKit: true,
        },
      });

      if (!combo) {
        return res.status(404).json({
          error: "El combo no existe.",
        });
      }

      await prisma.producto.update({
        where: { id },
        data: { activo: false },
      });

      return res.json({
        mensaje: "Combo eliminado correctamente.",
      });
    } catch (error) {
      console.error("Error al eliminar el combo:", error);

      return res.status(500).json({
        error: "No se pudo eliminar el combo.",
      });
    }
  }
);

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


// CU18: crear una promoción porcentual (solo administrador).
router.post(
  "/api/productos/promociones",
  requiereSesion,
  requiereAdmin,
  async (req, res) => {
    const { descuento, fechaInicio, fechaFin, productosIds } = req.body;

    function fechaValida(fecha) {
      if (
        typeof fecha !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(fecha)
      ) {
        return false;
      }

      const [anio, mes, dia] = fecha.split("-").map(Number);
      const fechaComprobada = new Date(Date.UTC(anio, mes - 1, dia));

      return (
        fechaComprobada.getUTCFullYear() === anio &&
        fechaComprobada.getUTCMonth() === mes - 1 &&
        fechaComprobada.getUTCDate() === dia
      );
    }

    if (
      ![10, 20, 30, 40, 50, 60].includes(Number(descuento)) ||
      !fechaValida(fechaInicio) ||
      !fechaValida(fechaFin) ||
      fechaInicio > fechaFin ||
      !Array.isArray(productosIds) ||
      productosIds.length === 0 ||
      !productosIds.every((id) => Number.isInteger(id)) ||
      new Set(productosIds).size !== productosIds.length
    ) {
      return res.status(400).json({
        error: "Revisá los datos de la promoción.",
      });
    }

    try {
      const productos = await prisma.producto.findMany({
        where: {
          id: { in: productosIds },
          activo: true,
        },
      });

      if (productos.length !== productosIds.length) {
        return res.status(400).json({
          error: "Uno o más productos no existen o no están disponibles.",
        });
      }

      if (productos.some((producto) => producto.esKit)) {
        return res.status(400).json({
          error: "No se pueden aplicar promociones porcentuales a los combos.",
        });
      }

      const inicio = new Date(`${fechaInicio}T00:00:00.000Z`);
      const fin = new Date(`${fechaFin}T23:59:59.999Z`);

      const promocionesSuperpuestas =
        await prisma.promocionProducto.findMany({
          where: {
            productoId: { in: productosIds },
            promocion: {
              is: {
                activa: true,
                fechaInicio: { lte: fin },
                fechaFin: { gte: inicio },
              },
            },
          },
        });

      if (promocionesSuperpuestas.length > 0) {
        return res.status(409).json({
          error:
            "Uno o más productos ya tienen una promoción durante ese período.",
        });
      }

      const promocion = await prisma.promocion.create({
        data: {
          nombre: `Promoción - ${Number(descuento)}% de descuento`,
          tipoDescuento: "PORCENTAJE",
          valor: Number(descuento),
          fechaInicio: inicio,
          fechaFin: fin,
          activa: true,
          productos: {
            create: productosIds.map((productoId) => ({
              producto: {
                connect: { id: productoId },
              },
            })),
          },
        },
        include: {
          productos: {
            include: {
              producto: true,
            },
          },
        },
      });

      res.status(201).json(promocion);
    } catch (error) {
      console.error(error);
      res.status(500).json({
        error: "No se pudo guardar la promoción.",
      });
    }
  }
);

// CU18: modificar una promoción porcentual (solo administrador).
router.put(
  "/api/productos/promociones/:id",
  requiereSesion,
  requiereAdmin,
  async (req, res) => {
    const id = Number(req.params.id);
    const { descuento, fechaInicio, fechaFin, productosIds } = req.body;

    function fechaValida(fecha) {
      if (
        typeof fecha !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(fecha)
      ) {
        return false;
      }

      const [anio, mes, dia] = fecha.split("-").map(Number);
      const fechaComprobada = new Date(Date.UTC(anio, mes - 1, dia));

      return (
        fechaComprobada.getUTCFullYear() === anio &&
        fechaComprobada.getUTCMonth() === mes - 1 &&
        fechaComprobada.getUTCDate() === dia
      );
    }

    if (
      !Number.isInteger(id) ||
      id <= 0 ||
      ![10, 20, 30, 40, 50, 60].includes(Number(descuento)) ||
      !fechaValida(fechaInicio) ||
      !fechaValida(fechaFin) ||
      fechaInicio > fechaFin ||
      !Array.isArray(productosIds) ||
      productosIds.length === 0 ||
      !productosIds.every((id) => Number.isInteger(id)) ||
      new Set(productosIds).size !== productosIds.length
    ) {
      return res.status(400).json({
        error: "Revisá los datos de la promoción.",
      });
    }

    try {
      const promocionExistente = await prisma.promocion.findFirst({
        where: {
          id,
          activa: true,
        },
      });

      if (!promocionExistente) {
        return res.status(404).json({
          error: "La promoción no existe o ya fue eliminada.",
        });
      }

      const productos = await prisma.producto.findMany({
        where: {
          id: { in: productosIds },
          activo: true,
        },
      });

      if (productos.length !== productosIds.length) {
        return res.status(400).json({
          error: "Uno o más productos no existen o no están disponibles.",
        });
      }

      if (productos.some((producto) => producto.esKit)) {
        return res.status(400).json({
          error: "No se pueden aplicar promociones porcentuales a los combos.",
        });
      }

      const inicio = new Date(`${fechaInicio}T00:00:00.000Z`);
      const fin = new Date(`${fechaFin}T23:59:59.999Z`);

      const promocionesSuperpuestas =
        await prisma.promocionProducto.findMany({
          where: {
            productoId: { in: productosIds },
            promocionId: { not: id },
            promocion: {
              is: {
                activa: true,
                fechaInicio: { lte: fin },
                fechaFin: { gte: inicio },
              },
            },
          },
        });

      if (promocionesSuperpuestas.length > 0) {
        return res.status(409).json({
          error:
            "Uno o más productos ya tienen una promoción durante ese período.",
        });
      }

      const promocion = await prisma.promocion.update({
        where: { id },
        data: {
          nombre: `Promoción - ${Number(descuento)}% de descuento`,
          valor: Number(descuento),
          fechaInicio: inicio,
          fechaFin: fin,
          productos: {
            deleteMany: {},
            create: productosIds.map((productoId) => ({
              producto: {
                connect: { id: productoId },
              },
            })),
          },
        },
        include: {
          productos: {
            include: {
              producto: true,
            },
          },
        },
      });

      res.json(promocion);
    } catch (error) {
      console.error(error);
      res.status(500).json({
        error: "No se pudo actualizar la promoción.",
      });
    }
  }
);


// CU18: consultar las ofertas vigentes (solo administrador).
router.get(
  "/api/admin/promociones",
  requiereSesion,
  requiereAdmin,
  async (req, res) => {
    try {
      const ahora = new Date();

      const [promociones, combos, cupones] = await Promise.all([
        prisma.promocion.findMany({
          where: {
            activa: true,
            fechaFin: { gte: ahora },
          },
          include: {
            productos: {
              orderBy: {
                productoId: "asc",
              },
              include: {
                producto: {
                  include: {
                    imagenes: {
                      orderBy: [
                        { esPrincipal: "desc" },
                        { orden: "asc" },
                      ],
                      take: 1,
                    },
                  },
                },
              },
            },
          },
        }),

        prisma.producto.findMany({
          where: {
            activo: true,
            esKit: true,
          },
          include: {
            componentesKit: {
              orderBy: {
                productoId: "asc",
              },
              take: 1,
              include: {
                producto: {
                  include: {
                    imagenes: {
                      orderBy: [
                        { esPrincipal: "desc" },
                        { orden: "asc" },
                      ],
                      take: 1,
                    },
                  },
                },
              },
            },
          },
        }),

        prisma.cupon.findMany({
          where: {
            activo: true,
            fechaFin: { gte: ahora },
          },
        }),
      ]);

      const ofertas = [
        ...promociones.map((promocion) => ({
          id: promocion.id,
          nombre: promocion.nombre,
          tipo: "Promoción",
          estado:
            promocion.fechaInicio > ahora ? "Programada" : "Vigente",
          descuento: Number(promocion.valor),
          fechaInicio: promocion.fechaInicio,
          fechaFin: promocion.fechaFin,
          productosIds: promocion.productos.map(
            (relacion) => relacion.productoId
          ),
          imagenUrl:
            promocion.productos[0]?.producto.imagenes[0]?.url || null,
        })),

        ...combos.map((combo) => ({
          id: combo.id,
          nombre: combo.nombre,
          tipo: "Combo",
          fechaFin: null,
          imagenUrl:
            combo.componentesKit[0]?.producto.imagenes[0]?.url || null,
        })),

        ...cupones.map((cupon) => ({
            id: cupon.id,
            nombre: cupon.codigo,
            codigo: cupon.codigo,
            tipo: "Cupón",
            tipoDescuento: cupon.tipoDescuento,
            valor: Number(cupon.valor),
            fechaInicio: cupon.fechaInicio,
            fechaFin: cupon.fechaFin,
            estado: cupon.fechaInicio > ahora ? "Programada" : "Vigente",
            imagenUrl: null,
        })),
      ];

      res.json(ofertas);
    } catch (error) {
      console.error(error);
      res.status(500).json({
        error: "No se pudieron obtener las ofertas vigentes.",
      });
    }
  }
);

// Eliminar una promoción (baja lógica)
router.delete("/api/admin/promociones/:id", requiereSesion, requiereAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "El ID de la promoción no es válido.",
      });
    }

    const promocion = await prisma.promocion.findUnique({
      where: { id },
    });

    if (!promocion) {
      return res.status(404).json({
        error: "La promoción no existe.",
      });
    }

    await prisma.promocion.update({
      where: { id },
      data: { activa: false },
    });

    return res.json({
      mensaje: "Promoción eliminada correctamente.",
    });
  } catch (error) {
    console.error("Error al eliminar la promoción:", error);

    return res.status(500).json({
      error: "No se pudo eliminar la promoción.",
    });
  }
});


// CU18: crear un cupón (solo administrador).
router.post(
  "/api/admin/cupones",
  requiereSesion,
  requiereAdmin,
  async (req, res) => {
    const { errores, datos } = validarCupon(req.body);

    if (errores.length > 0) {
      return res.status(400).json({
        error: "Revisá los datos del cupón.",
        campos: errores,
      });
    }

    try {
      const existente = await prisma.cupon.findUnique({
        where: { codigo: datos.codigo },
      });

      if (existente) {
        return res.status(409).json({
          error: "Ya existe un cupón con ese código.",
        });
      }

      const cupon = await prisma.cupon.create({
        data: datos,
      });

      return res.status(201).json(cupon);
    } catch (error) {
      console.error("Error al crear el cupón:", error);

      if (error.code === "P2002") {
        return res.status(409).json({
          error: "Ya existe un cupón con ese código.",
        });
      }

      return res.status(500).json({
        error: "No se pudo crear el cupón.",
      });
    }
  }
);


// CU18: modificar un cupón (solo administrador).
router.put(
  "/api/admin/cupones/:id",
  requiereSesion,
  requiereAdmin,
  async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "El ID del cupón no es válido.",
      });
    }

    const { errores, datos } = validarCupon(req.body);

    if (errores.length > 0) {
      return res.status(400).json({
        error: "Revisá los datos del cupón.",
        campos: errores,
      });
    }

    try {
      const cuponExistente = await prisma.cupon.findUnique({
        where: { id },
      });

      if (!cuponExistente || !cuponExistente.activo) {
        return res.status(404).json({
          error: "El cupón no existe o ya fue eliminado.",
        });
      }

      const codigoDuplicado = await prisma.cupon.findFirst({
        where: {
          codigo: datos.codigo,
          id: { not: id },
        },
      });

      if (codigoDuplicado) {
        return res.status(409).json({
          error: "Ya existe otro cupón con ese código.",
        });
      }

      const cupon = await prisma.cupon.update({
        where: { id },
        data: datos,
      });

      return res.json(cupon);
    } catch (error) {
      console.error("Error al modificar el cupón:", error);

      if (error.code === "P2002") {
        return res.status(409).json({
          error: "Ya existe otro cupón con ese código.",
        });
      }

      return res.status(500).json({
        error: "No se pudo modificar el cupón.",
      });
    }
  }
);


// Eliminar un cupón (baja lógica)
router.delete(
  "/api/admin/cupones/:id",
  requiereSesion,
  requiereAdmin,
  async (req, res) => {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          error: "El ID del cupón no es válido.",
        });
      }

      const cupon = await prisma.cupon.findUnique({
        where: { id },
      });

      if (!cupon) {
        return res.status(404).json({
          error: "El cupón no existe.",
        });
      }

      if (!cupon.activo) {
        return res.status(409).json({
          error: "El cupón ya fue eliminado.",
        });
      }

      await prisma.cupon.update({
        where: { id },
        data: { activo: false },
      });

      return res.json({
        mensaje: "Cupón eliminado correctamente.",
      });
    } catch (error) {
      console.error("Error al eliminar el cupón:", error);

      return res.status(500).json({
        error: "No se pudo eliminar el cupón.",
      });
    }
  }
);

module.exports = router;