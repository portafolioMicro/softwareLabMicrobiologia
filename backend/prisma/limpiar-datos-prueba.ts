import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const confirmar = process.argv.includes("--confirmar");
  const conClientes = process.argv.includes("--clientes");

  const [resultados, muestras, sets, clientes] = await Promise.all([
    prisma.muestra_Analisis_Resultado.count(),
    prisma.muestra.count(),
    prisma.set_Muestra.count(),
    prisma.cliente.count(),
  ]);

  console.log("Datos actuales:");
  console.log(`  Resultados: ${resultados}`);
  console.log(`  Muestras:   ${muestras}`);
  console.log(`  Sets:       ${sets}`);
  console.log(`  Clientes:   ${clientes} ${conClientes ? "(se borrarán)" : "(se conservan)"}`);

  if (!confirmar) {
    console.log("\nSimulacro: no se borró nada. Para borrar de verdad agrega --confirmar");
    console.log("Haz un respaldo ANTES (respaldo.bat).");
    return;
  }

  await prisma.$transaction([
    prisma.muestra_Analisis_Resultado.deleteMany(),
    prisma.muestra.deleteMany(),
    prisma.set_Muestra.deleteMany(),
    ...(conClientes ? [prisma.cliente.deleteMany()] : []),
  ]);
  console.log("\nListo: datos de prueba eliminados.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());