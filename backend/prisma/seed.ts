import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcrypt";
import { randomBytes } from "crypto";

const prisma = new PrismaClient();

const categorias = [
  "Productos lácteos",
  "Frutas, vegetales y bebidas",
  "Panadería, cereales y confitería",
  "Productos pecuarios y marinos",
  "Agua de proceso",
  "Equipos y utensilios",
  "Ambientes de proceso",
  "Material de empaque",
  "Manipuladores de alimentos",
  "Superficies de contacto",
];

const analisis = [
  "Coliformes",
  "Escherichia coli",
  "Salmonella spp.",
  "Staphylococcus aureus",
  "Mohos",
  "Levaduras",
  "Bacillus cereus",
  "Enterobacterias",
  "Microorganismos indicadores",
];

async function main() {
  const correoAdmin = "admin@unilibre.edu.co";
  const existente = await prisma.usuario.findUnique({ where: { correo: correoAdmin } });
  if (!existente) {
    const password = process.env.SEED_ADMIN_PASSWORD ?? randomBytes(9).toString("base64url");
    await prisma.usuario.create({
      data: {
        nombre_completo: "Administrador",
        correo: correoAdmin,
        cargo: "Administrador del sistema",
        rol: "Administrador",
        password_hash: await bcrypt.hash(password, 10),
        activo: true,
      },
    });
    console.log(`Administrador creado: ${correoAdmin} · contraseña inicial: ${password}`);
  }

  for (const nombre_categoria of categorias) {
    await prisma.categoria_Matriz.upsert({
      where: { nombre_categoria },
      update: {},
      create: { nombre_categoria },
    });
  }

  for (const nombre_analisis of analisis) {
    await prisma.analisis.upsert({
      where: { nombre_analisis },
      update: {},
      create: { nombre_analisis },
    });
  }

  console.log("Seed listo: usuario admin, categorías y análisis del portafolio");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });