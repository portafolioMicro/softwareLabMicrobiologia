import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from "@nestjs/common";
import type { Request, Response } from "express";
import { appendFile, mkdir } from "fs/promises";
import { join } from "path";

@Catch()
export class RegistroErroresFilter implements ExceptionFilter {
  private readonly logger = new Logger("Errores");

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    // Errores normales (400, 401, 403, 404...): se responden igual que antes
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      return res.status(status).json(typeof body === "string" ? { statusCode: status, message: body } : body);
    }

    // Error inesperado: se guarda completo y al usuario le llega un mensaje genérico
    const detalle =
      exception instanceof Error ? `${exception.name}: ${exception.message}\n${exception.stack ?? ""}` : String(exception);
    const usuario = (req.user as { id_usuario?: number } | undefined)?.id_usuario ?? "-";
    this.logger.error(`${req.method} ${req.originalUrl}\n${detalle}`);

    const dir = join(process.cwd(), "logs");
    mkdir(dir, { recursive: true })
      .then(() =>
        appendFile(
          join(dir, "errores.log"),
          `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} usuario=${usuario}\n${detalle}\n\n`,
        ),
      )
      .catch(() => undefined);

    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: 500,
      message: "Error interno del servidor. Intenta de nuevo; si sigue, avisa al administrador",
    });
  }
}