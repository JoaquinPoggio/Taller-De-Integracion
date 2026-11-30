// Carga las 24 jurisdicciones del país. Se puede ejecutar más de una vez sin duplicar datos.
// Los costos de envío quedan en 0: el administrador los define desde el panel de "Envíos".
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const PROVINCIAS = [
  "Buenos Aires",
  "Ciudad Autónoma de Buenos Aires",
  "Catamarca",
  "Chaco",
  "Chubut",
  "Córdoba",
  "Corrientes",
  "Entre Ríos",
  "Formosa",
  "Jujuy",
  "La Pampa",
  "La Rioja",
  "Mendoza",
  "Misiones",
  "Neuquén",
  "Río Negro",
  "Salta",
  "San Juan",
  "San Luis",
  "Santa Cruz",
  "Santa Fe",
  "Santiago del Estero",
  "Tierra del Fuego",
  "Tucumán",
];

async function main() {
  for (const nombre of PROVINCIAS) {
    await prisma.provincia.upsert({
      where: { nombre },
      update: {},
      create: { nombre, costoEnvio: 0 },
    });
  }
  console.log(`Provincias cargadas: ${PROVINCIAS.length}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
