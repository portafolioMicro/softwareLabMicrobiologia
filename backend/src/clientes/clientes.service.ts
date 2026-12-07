import { ConflictException, Injectable, NotFoundException, BadRequestException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { CreateClienteDto } from "./dto/create-cliente.dto";
import { UpdateClienteDto } from "./dto/update-cliente.dto";

@Injectable()
export class ClientesService {
  constructor(private prisma: PrismaService) {}

  findAll(search?: string) {
    const q = search?.trim();
    return this.prisma.cliente.findMany({
      where: q
        ? {
            OR: [
              { nombre_empresa: { contains: q, mode: "insensitive" } },
              { nombre_responsable: { contains: q, mode: "insensitive" } },
              { nit: { contains: q } },
            ],
          }
        : undefined,
      orderBy: { nombre_empresa: "asc" },
    });
  }

  async findOne(id: number) {
    const cliente = await this.prisma.cliente.findUnique({ where: { id_cliente: id } });
    if (!cliente) throw new NotFoundException("Cliente no encontrado");
    return cliente;
  }

  async create(dto: CreateClienteDto) {
    try {
      return await this.prisma.cliente.create({ data: dto });
    } catch (e) {
      this.handleError(e);
    }
  }

  async update(id: number, dto: UpdateClienteDto) {
    try {
      return await this.prisma.cliente.update({ where: { id_cliente: id }, data: dto });
    } catch (e) {
      this.handleError(e);
    }
  }

  async remove(id: number) {
    try {
      return await this.prisma.cliente.delete({ where: { id_cliente: id } });
    } catch (e) {
      this.handleError(e);
    }
  }

  private handleError(e: unknown): never {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2002") {
        throw new ConflictException("Ya existe un cliente con ese NIT");
      }
      if (e.code === "P2003") {
        throw new ConflictException(
          "No se puede eliminar: el cliente tiene sets de muestra asociados",
        );
      }
      if (e.code === "P2025") {
        throw new NotFoundException("Cliente no encontrado");
      }
    }
    throw e;
  }

    /** Servicios y muestras de un cliente, con filtro opcional por fecha de recepción (AAAA-MM-DD). */
  async historial(id: number, desde?: string, hasta?: string) {
    const fechaValida = (v?: string) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v);
    if (!fechaValida(desde) || !fechaValida(hasta)) throw new BadRequestException("Fecha no válida");

    const cliente = await this.prisma.cliente.findUnique({ where: { id_cliente: id } });
    if (!cliente) throw new NotFoundException("Cliente no encontrado");

    const rango: { gte?: Date; lte?: Date } = {};
    if (desde) rango.gte = new Date(`${desde}T00:00:00`);
    if (hasta) rango.lte = new Date(`${hasta}T23:59:59.999`);

    const sets = await this.prisma.set_Muestra.findMany({
      where: { id_cliente: id, ...(desde || hasta ? { fecha_hora_recepcion: rango } : {}) },
      orderBy: { id_set_muestra: "desc" },
      select: {
        id_set_muestra: true,
        codigo_set: true,
        estado_set: true,
        fecha_hora_recepcion: true,
        causa_analisis: true,
        muestras: {
          orderBy: { codigo_muestra: "asc" },
          select: {
            id_muestra: true,
            codigo_muestra: true,
            nombre_muestra: true,
            numero_informe: true,
            fecha_emision: true,
            norma: { select: { nombre_norma: true } },
            resultados: { select: { resultado_final: true, metodo_utilizado: true } },
          },
        },
      },
    });
    return { cliente, sets };
  }
}