import type { Firmante } from "./api";

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

/** Busca la firma de una persona escrita por nombre (F-31 y F-11 guardan nombres como texto). */
export function firmaPorNombre(nombre: string, firmantes: Firmante[]): string | null {
  if (!nombre.trim()) return null;
  const n = normalizar(nombre);
  return firmantes.find((f) => normalizar(f.nombre_completo) === n)?.firma ?? null;
}