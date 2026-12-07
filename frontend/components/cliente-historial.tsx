"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "./icon";
import { EstadoBadge } from "./estado-badge";
import { ErrorBox, TableShell, errorMessage, inputClass } from "./ui-bits";
import { getHistorialCliente, type HistorialCliente } from "@/lib/api";
import { formatFechaHora } from "@/lib/format";

export function ClienteHistorial({ id }: { id: number }) {
  const [datos, setDatos] = useState<HistorialCliente | null>(null);
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(
    async (d: string, h: string) => {
      setLoading(true);
      setError(null);
      try {
        setDatos(await getHistorialCliente(id, d, h));
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setLoading(false);
      }
    },
    [id],
  );

  useEffect(() => {
    cargar("", "");
  }, [cargar]);

  function filtrar() {
    if (desde && hasta && desde > hasta) {
      setError("La fecha «Desde» no puede ser posterior a «Hasta»");
      return;
    }
    cargar(desde, hasta);
  }

  function limpiar() {
    setDesde("");
    setHasta("");
    cargar("", "");
  }

  const c = datos?.cliente;
  const muestras = datos?.sets.flatMap((s) => s.muestras) ?? [];
  const informes = muestras.filter((m) => m.numero_informe).length;

  return (
    <div className="flex flex-col gap-space-md max-w-6xl">
      <Link href="/panel/clientes" className="font-label-lg text-label-lg text-tertiary hover:underline flex items-center gap-1 w-fit">
        <Icon name="arrow_back" className="text-lg" /> Clientes
      </Link>

      {error && <ErrorBox message={error} onRetry={() => cargar(desde, hasta)} />}
      {!c && loading && <p className="font-body-md text-secondary">Cargando...</p>}

      {c && datos && (
        <>
          <div className="bg-surface-container-lowest rounded-xl shadow-sm p-space-lg flex flex-col gap-space-xs">
            <h1 className="font-headline-md text-headline-md text-on-surface font-bold">{c.nombre_empresa}</h1>
            <p className="font-body-md text-body-md text-secondary">
              NIT {c.nit} · Responsable: {c.nombre_responsable}
              {c.ciudad ? ` · ${c.ciudad}` : ""}
            </p>
            <p className="font-body-sm text-body-sm text-secondary">
              {[c.direccion, c.telefono, c.correo].filter(Boolean).join(" · ") || "Sin datos de contacto"}
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-space-sm">
            <div className="flex flex-col gap-1">
              <label htmlFor="h_desde" className="font-label-md text-label-md text-on-surface font-semibold">Desde</label>
              <input id="h_desde" type="date" value={desde} onChange={(e) => setDesde(e.target.value)} className={inputClass} />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="h_hasta" className="font-label-md text-label-md text-on-surface font-semibold">Hasta</label>
              <input id="h_hasta" type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} className={inputClass} />
            </div>
            <button onClick={filtrar} className="font-label-lg text-label-lg bg-primary-container hover:bg-primary text-on-primary px-space-md py-2.5 rounded-lg shadow-sm transition-colors">
              Filtrar
            </button>
            <button onClick={limpiar} className="font-label-lg text-label-lg bg-surface-container hover:bg-surface-variant text-on-surface px-space-md py-2.5 rounded-lg transition-colors">
              Limpiar
            </button>
          </div>

          <p className="font-body-md text-body-md text-secondary">
            {datos.sets.length} servicio(s) · {muestras.length} muestra(s) · {informes} informe(s) emitido(s)
          </p>

          {datos.sets.length === 0 && !loading && (
            <p className="font-body-md text-secondary">No hay servicios en ese rango de fechas.</p>
          )}

          {datos.sets.map((s) => (
            <div key={s.id_set_muestra} className="bg-surface-container-lowest rounded-xl shadow-sm p-space-lg flex flex-col gap-space-sm">
              <div className="flex flex-wrap items-center justify-between gap-space-sm">
                <div className="flex items-center gap-space-sm">
                  <Link href={`/panel/sets/${s.id_set_muestra}`} className="font-title-md text-title-md text-primary font-bold hover:underline">
                    Servicio {s.codigo_set}
                  </Link>
                  <EstadoBadge estado={s.estado_set} />
                </div>
                <div className="flex items-center gap-space-md font-body-sm text-body-sm text-secondary">
                  <span>Recepción: {formatFechaHora(s.fecha_hora_recepcion)}</span>
                  <Link href={`/panel/sets/${s.id_set_muestra}/acta`} className="text-tertiary hover:underline">
                    Acta F-31
                  </Link>
                </div>
              </div>

              <TableShell
                heads={["Código", "Muestra", "Norma", "Análisis", "Informe"]}
                loading={false}
                isEmpty={s.muestras.length === 0}
                emptyText="Este servicio no tiene muestras."
              >
                {s.muestras.map((m) => {
                  const hechos = m.resultados.filter((r) => r.resultado_final).length;
                  return (
                    <tr key={m.id_muestra} className="border-t border-surface-variant">
                      <td className="px-space-md py-3 whitespace-nowrap">
                        <Link href={`/panel/muestras/${m.id_muestra}`} className="font-semibold text-primary hover:underline">
                          {m.codigo_muestra}
                        </Link>
                      </td>
                      <td className="px-space-md py-3">{m.nombre_muestra}</td>
                      <td className="px-space-md py-3 text-body-sm">{m.norma.nombre_norma}</td>
                      <td className="px-space-md py-3 whitespace-nowrap">{hechos} de {m.resultados.length}</td>
                      <td className="px-space-md py-3 whitespace-nowrap">
                        {m.numero_informe ? (
                          <Link href={`/panel/muestras/${m.id_muestra}/informe`} className="text-tertiary hover:underline">
                            No. {m.numero_informe} · Ver informe
                          </Link>
                        ) : (
                          <span className="text-secondary">Sin emitir</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </TableShell>
            </div>
          ))}
        </>
      )}
    </div>
  );
}