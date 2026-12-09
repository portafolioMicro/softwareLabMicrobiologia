# Sistema de información del Laboratorio de Prestación de Servicios Microbiológicos

Sistema web del Laboratorio de Prestación de Servicios Microbiológicos de la Universidad Libre, Seccional Pereira. Tiene dos partes: un sitio público con el portafolio de servicios del laboratorio y un panel interno, protegido con usuario y contraseña, para gestionar clientes, el catálogo de normas y análisis, los servicios (sets de muestras), las muestras, los resultados y los formatos oficiales del laboratorio:

- **F-31:** acta de toma y recepción de muestras.
- **F-11:** hoja de conteos.
- **F-12:** informe de resultados.

Proyecto de grado de Ingeniería de Sistemas, Universidad Libre, Seccional Pereira.

## Tecnologías

| Parte | Tecnología |
|---|---|
| Frontend | Next.js 16 (App Router), React, TypeScript, Tailwind CSS 4 |
| Backend | NestJS, TypeScript, Prisma 6 |
| Base de datos | PostgreSQL 15 o superior (desarrollado con la 17) |
| Autenticación | JWT en cookie httpOnly, roles Administrador / Analista / Técnico |
| Entorno | Node.js 20 o superior (desarrollado con la 22) |

> Se usa Prisma 6 a propósito. Prisma 7 cambió la forma de configurar el cliente y las migraciones; no se debe actualizar sin migrar el código.

El sistema es un **monolito modular**: una API REST (backend) organizada en módulos por dominio y una aplicación web (frontend) que la consume.

## Estructura

```
frontend/   Sitio público (/) y panel interno (/panel)
backend/    API REST (puerto 3001)
  prisma/   schema.prisma, migraciones, seeds, datos de normativa y limpieza de datos de prueba
  src/      módulos: auth, usuarios, clientes, catalogo, muestras
iniciar-sistema.bat   arranca backend y frontend en modo producción (Windows)
respaldo.bat          copia de seguridad de la base de datos (Windows)
```

## Módulos del panel

| Módulo | Estado |
|---|---|
| Autenticación y roles | Listo |
| Clientes e historial del cliente | Listo |
| Catálogo (categorías, normas, análisis) | Listo |
| Sets de muestras y muestras, con selección de análisis | Listo |
| Resultados | Listo |
| Informe de resultados (F-12) en PDF | Listo |
| Acta de toma y recepción (F-31) y hoja de conteos (F-11) | Listo |
| Gestión de usuarios y firmas | Listo |

## Roles

- **Administrador:** acceso total, incluida la gestión de usuarios, la modificación del catálogo y la eliminación de registros.
- **Analista** y **Técnico:** trabajan con clientes, servicios, muestras y resultados según los permisos de cada módulo.

## Instalación para desarrollo

Requisitos: Node.js 20 o superior, PostgreSQL 15 o superior y Git.

```bash
git clone https://github.com/portafolioMicro/softwareLabMicrobiologia.git
cd softwareLabMicrobiologia
```

**1. Base de datos.** Crea una base vacía:

```sql
CREATE DATABASE laboratorio_microbiologia;
```

**2. Backend.**

```bash
cd backend
npm install
cp .env.example .env        # en PowerShell: Copy-Item .env.example .env
```

Edita `backend/.env` con tu usuario y contraseña de PostgreSQL y un `JWT_SECRET` propio de al menos 32 caracteres. Luego:

```bash
npx prisma migrate dev                  # crea las tablas
npx prisma db seed                      # usuario administrador, categorías y análisis base
npx ts-node prisma/seed-normativa.ts    # catálogo de normas (Resolución 1407 de 2022 y otras)
npm run start:dev                       # http://localhost:3001
```

**3. Frontend** (en otra terminal).

```bash
cd frontend
npm install
cp .env.example .env.local  # en PowerShell: Copy-Item .env.example .env.local
npm run dev                 # http://localhost:3000
```

**4. Primer ingreso.** Entra a http://localhost:3000/login con `admin@unilibre.edu.co`. El usuario administrador se crea al ejecutar el seed solo si no existe; su contraseña inicial es la variable `SEED_ADMIN_PASSWORD` o, si no se define, una aleatoria que se muestra una sola vez en la consola. Cámbiala después del primer ingreso.

## Instalación en producción (computador del laboratorio)

El sistema se entrega para un único computador con Windows, accesible desde ese equipo (`localhost`). Los pasos completos están en la sección 13 del manual técnico. En resumen:

1. Instalar Node.js 22 y PostgreSQL 17 (con una contraseña nueva para `postgres`).
2. Crear `backend/.env` con `NODE_ENV=production`, `FRONTEND_URL=http://localhost:3000`, `COOKIE_SECURE=false`, un `JWT_SECRET` nuevo y la conexión a la base; y `frontend/.env.local` con `NEXT_PUBLIC_API_URL=http://localhost:3001`.
3. En `backend`: `npm ci`, `npx prisma generate`, `npx prisma migrate deploy`, `npx prisma db seed`, `npx ts-node prisma/seed-normativa.ts` y `npm run build`.
4. En `frontend`: `npm ci` y `npm run build`.
5. Ejecutar `iniciar-sistema.bat` y entrar a http://localhost:3000.
6. Programar el respaldo diario (ver más abajo).

Si el sistema se publica en un servidor con HTTPS, se debe poner `COOKIE_SECURE=true`.

## Copias de respaldo

`respaldo.bat` genera una copia de la base con `pg_dump` (formato personalizado), conserva las de los últimos 30 días y puede copiar cada respaldo a otra ruta definida en `COPIA_EXTRA`. Se programa una vez al día con una tarea de Windows:

```
schtasks /create /tn "RespaldoLaboratorio" /tr "C:\ruta\respaldo.bat" /sc daily /st 18:00
```

La restauración y el resto del mantenimiento están en el manual técnico (sección 12).

## Datos de prueba

Antes de entregar el sistema se limpian los datos de prueba (respaldo primero):

```bash
.\respaldo.bat
cd backend
npx ts-node prisma/limpiar-datos-prueba.ts                        # simulación, no borra nada
npx ts-node prisma/limpiar-datos-prueba.ts --confirmar            # borra servicios, muestras y resultados
npx ts-node prisma/limpiar-datos-prueba.ts --confirmar --clientes # además borra los clientes
```

El script no toca los usuarios ni el catálogo de normas.

## Seguridad

- Los archivos `.env` y `.env.local`, los registros (`logs/`) y los respaldos no se suben al repositorio.
- La validación de permisos se hace en el backend (guardas de autenticación y de rol); el frontend solo oculta opciones.
- Las contraseñas se guardan con bcrypt.
- Los errores internos del servidor se guardan en `backend/logs/errores.log`.
- Se limita el número de intentos de inicio de sesión y se usan cabeceras de seguridad (helmet) y CORS restringido.

## Documentación

La documentación del proyecto se entrega aparte, junto con el trabajo de grado:

- Manual de usuario.
- Manual técnico.
- Plan de pruebas del sistema (30 casos, con evidencia y hallazgos).
- Acta de entrega y aceptación.
- Artículo científico.

## Limitaciones conocidas

No hay recuperación de contraseña por correo (la restablece el Administrador), no hay rol de coordinador, las firmas son imágenes y no firmas digitales con validez legal, y no hay pruebas automatizadas. La lista completa está en el manual técnico (sección 14).

## Autores

Julio Cesar Valencia Osorio y Juan Stevan Posada Marín. Asesor: Luis Miguel Escobar Falcon. Universidad Libre, Seccional Pereira, 2026.
