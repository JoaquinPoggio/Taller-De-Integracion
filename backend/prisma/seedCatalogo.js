// Carga las categorías y etiquetas del catálogo, según el mockup. Se puede ejecutar más de una vez sin duplicar datos.
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

// Las categorías del mockup que no son animales (Perros, Gatos y Aves van en el campo "animal" del producto).
const CATEGORIAS = ["Ropa", "Comida", "Accesorios"];

const ETIQUETAS = [
  { nombre: "Para perros cachorros", etapaVida: "CACHORRO" },
  { nombre: "Para perros adultos", etapaVida: "ADULTO" },
  { nombre: "Para gatos cachorros", etapaVida: "CACHORRO" },
  { nombre: "Para gatos adultos", etapaVida: "ADULTO" },
  { nombre: "Para aves pequeñas", tamano: "PEQUENO" },
  { nombre: "Para aves grandes", tamano: "GRANDE" },
];

// Etiquetas de ejemplo que se cargaron antes por error.
const ETIQUETAS_A_BORRAR = [
  "Para cachorros",
  "Para adultos",
  "Para razas pequeñas",
  "Para razas grandes",
];

async function main() {
  await prisma.etiqueta.deleteMany({
    where: { nombre: { in: ETIQUETAS_A_BORRAR } },
  });

  for (const nombre of CATEGORIAS) {
    await prisma.categoria.upsert({
      where: { nombre },
      update: {},
      create: { nombre },
    });
  }

  for (const etiqueta of ETIQUETAS) {
    await prisma.etiqueta.upsert({
      where: { nombre: etiqueta.nombre },
      update: {},
      create: etiqueta,
    });
  }

  console.log(`Categorías cargadas: ${CATEGORIAS.length}`);
  console.log(`Etiquetas cargadas: ${ETIQUETAS.length}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());