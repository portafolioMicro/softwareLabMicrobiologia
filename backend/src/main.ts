import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { json } from "express";
import { AppModule } from "./app.module";
import { RegistroErroresFilter } from "./common/registro-errores.filter";

// El servidor se niega a arrancar si la configuración es insegura
function exigirVariables() {
  if ((process.env.JWT_SECRET ?? "").length < 32) {
    throw new Error("JWT_SECRET debe tener al menos 32 caracteres");
  }
  if (!process.env.DATABASE_URL) {
    throw new Error("Falta DATABASE_URL");
  }
}

async function bootstrap() {
  exigirVariables();
  const app = await NestFactory.create(AppModule);

  // Detrás de Nginx, para que el límite de intentos use la IP real de cada persona
  if (process.env.TRUST_PROXY === "1") {
    app.getHttpAdapter().getInstance().set("trust proxy", 1);
  }

  app.use(helmet());
  app.use(json({ limit: "1mb" }));
  app.use(cookieParser());
  app.useGlobalFilters(new RegistroErroresFilter());

  app.enableCors({
    // En producción: FRONTEND_URL=https://dirección-real-del-sistema (varias, separadas por coma)
    origin: (process.env.FRONTEND_URL ?? "http://localhost:3000").split(","),
    credentials: true,
  });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const port = process.env.PORT ?? 3001;
  await app.listen(port);
  console.log(`Backend corriendo en http://localhost:${port}`);
}
bootstrap();