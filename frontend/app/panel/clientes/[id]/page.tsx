import { notFound } from "next/navigation";
import { ClienteHistorial } from "@/components/cliente-historial";

export default async function ClientePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const numero = Number(id);
  if (!Number.isInteger(numero)) notFound();
  return <ClienteHistorial id={numero} />;
}