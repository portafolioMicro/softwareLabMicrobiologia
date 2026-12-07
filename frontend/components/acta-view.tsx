"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useState, type ReactNode } from "react";
import { Icon } from "./icon";
import { FirmaImg } from "./firma-img";
import { ErrorBox, Field, errorMessage, inputClass } from "./ui-bits";
import { getSet, listFirmantes, saveActa, type Firmante, type SetDetalle,  } from "@/lib/api";
import { formatFecha, formatFechaHora, toLocalInput } from "@/lib/format";
import { firmaPorNombre } from "@/lib/firmas";
import { NOTA_CLIENTE, NOTA_CUMPLE, NOTA_TIPOS, completarActa, type Acta, type CNC } from "@/lib/acta";

const th = "border border-black px-1.5 py-1 font-bold bg-neutral-100 text-left align-middle";
const td = "border border-black px-1.5 py-1 align-top";
const lado = "border border-black px-1 py-1 font-bold bg-neutral-100 text-center align-middle w-24";

const marca = (v: boolean) => (v ? "☒" : "☐");
const fechaOVacio = (f: string) => (f ? formatFecha(f) : "");
const fechaLocal = (iso: string) => new Date(iso).toLocaleDateString("es-CO", { dateStyle: "medium" });
const horaLocal = (iso: string) => new Date(iso).toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });

// En el formato versión 3 el tipo de muestra se marca en una de cinco casillas
const TIPOS = [
  { codigo: "A", etiqueta: "H2O" },
  { codigo: "AL", etiqueta: "AL" },
  { codigo: "MA", etiqueta: "MA" },
  { codigo: "S", etiqueta: "S" },
  { codigo: "AM", etiqueta: "AM" },
];

/* ---------- Piezas del formulario ---------- */

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="bg-surface-container-low rounded-lg p-space-md flex flex-col gap-space-sm">
      <h3 className="font-title-md text-title-md text-on-surface font-bold">{titulo}</h3>
      {children}
    </div>
  );
}

function Campo({
  etiqueta,
  valor,
  onChange,
  tipo = "text",
  filas,
  lista,
}: {
  etiqueta: string;
  valor: string;
  onChange: (v: string) => void;
  tipo?: string;
  filas?: number;
  lista?: string;
}) {
  const id = useId();
  return (
    <Field id={id} label={etiqueta}>
      {filas ? (
        <textarea id={id} rows={filas} value={valor} onChange={(e) => onChange(e.target.value)} className={inputClass} />
      ) : (
        <input id={id} type={tipo} list={lista} value={valor} onChange={(e) => onChange(e.target.value)} className={inputClass} />
      )}
    </Field>
  );
}

function Opciones({
  etiqueta,
  valor,
  onChange,
  opciones,
}: {
  etiqueta: string;
  valor: string;
  onChange: (v: string) => void;
  opciones: { value: string; label: string }[];
}) {
  const id = useId();
  return (
    <Field id={id} label={etiqueta}>
      <select id={id} value={valor} onChange={(e) => onChange(e.target.value)} className={inputClass}>
        <option value="">Sin evaluar</option>
        {opciones.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

const CNC_OPCIONES = [
  { value: "C", label: "Cumple (C)" },
  { value: "NC", label: "No cumple (NC)" },
];

/* ---------- Piezas de la hoja ---------- */

function Bloque({ titulo, cabeceras, valores }: { titulo: string; cabeceras: string[]; valores: ReactNode[] }) {
  return (
    <table className="w-full border-collapse mt-1">
      <tbody>
        <tr>
          <th rowSpan={2} className={lado}>
            {titulo}
          </th>
          {cabeceras.map((h) => (
            <th key={h} className={`${th} text-center`}>
              {h}
            </th>
          ))}
        </tr>
        <tr>
          {valores.map((v, i) => (
            <td key={i} className={`${td} ${cabeceras[i] === "C" || cabeceras[i] === "NC" ? "text-center" : ""}`}>
              {v}
            </td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

/* ---------- Pantalla ---------- */

export function ActaView({ id }: { id: number }) {
  const [set, setSet] = useState<SetDetalle | null>(null);
  const [acta, setActa] = useState<Acta | null>(null);
  const [firmantes, setFirmantes] = useState<Firmante[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const aplicar = useCallback((s: SetDetalle) => {
    setSet(s);
    setActa(
      completarActa(s.acta, {
        responsableRecepcion: s.usuarioRecepcion.nombre_completo,
        fechaIngreso: s.fecha_hora_recepcion ? toLocalInput(s.fecha_hora_recepcion).slice(0, 10) : "",
      }),
    );
  }, []);

  useEffect(() => {
    Promise.all([getSet(id), listFirmantes().catch(() => [] as Firmante[])])
      .then(([s, f]) => {
        aplicar(s);
        setFirmantes(f);
      })
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, [id, aplicar]);

  // Cambia un campo de primer nivel del acta
  function poner<K extends keyof Acta>(clave: K, valor: Acta[K]) {
    setAviso(null);
    setActa((a) => (a ? { ...a, [clave]: valor } : a));
  }

  // Cambia un campo dentro de una sección (toma, recepcion, transporte, entrega, disposicion)
  function ponerEn(seccion: "toma" | "recepcion" | "transporte" | "entrega" | "disposicion", campo: string, valor: string) {
    setAviso(null);
    setActa((a) => (a ? ({ ...a, [seccion]: { ...a[seccion], [campo]: valor } } as Acta) : a));
  }

  async function guardar() {
    if (!acta) return;
    setSaving(true);
    setError(null);
    setAviso(null);
    try {
      aplicar(await saveActa(id, acta));
      setAviso("Acta guardada");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="font-body-md text-secondary">Cargando...</p>;
  if (!set || !acta) return <ErrorBox message={error ?? "No se encontró el set"} />;

  const cliente = set.cliente;
  const parametros = [
    ...new Set(set.muestras.flatMap((m) => (m.resultados ?? []).map((r) => r.analisis.nombre_analisis))),
  ].sort((a, b) => a.localeCompare(b, "es"));
  const analisisARealizar = acta.parametros_observaciones.trim() || parametros.join(", ");
  const fechaRecepcion = set.fecha_hora_recepcion ? formatFecha(toLocalInput(set.fecha_hora_recepcion).slice(0, 10)) : "";

  return (
    <div className="flex flex-col gap-space-md">
      {/* ---- Formulario (no se imprime) ---- */}
      <div className="no-print flex flex-col gap-space-md max-w-[1100px] w-full mx-auto">
        <Link
          href={`/panel/sets/${id}`}
          className="font-label-lg text-label-lg text-tertiary hover:underline flex items-center gap-1 w-fit"
        >
          <Icon name="arrow_back" className="text-lg" /> Servicio {set.codigo_set}
        </Link>

        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface font-bold">
            Acta de toma y recepción · Servicio {set.codigo_set}
          </h1>
          <p className="font-body-md text-body-md text-secondary">
            La fecha y hora de toma, el lugar, el responsable y la recepción se editan con el botón Editar del servicio.
            Las muestras y los análisis a realizar salen de las muestras registradas.
          </p>
        </div>

        {error && <ErrorBox message={error} />}
        {aviso && (
          <div className="bg-tertiary-fixed text-on-tertiary-fixed font-body-sm text-body-sm rounded-lg px-3 py-2 flex items-center gap-space-xs">
            <Icon name="check_circle" className="text-lg" />
            <span>{aviso}</span>
          </div>
        )}

        <div className="bg-surface-container-lowest rounded-xl shadow-sm p-space-lg flex flex-col gap-space-md">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
            <Seccion titulo="Contacto del solicitante">
              <Campo etiqueta={`Teléfono (si es distinto a ${cliente.telefono ?? "—"})`} valor={acta.contacto_telefono} onChange={(v) => poner("contacto_telefono", v)} />
              <Campo etiqueta={`Correo (si es distinto a ${cliente.correo ?? "—"})`} valor={acta.contacto_correo} onChange={(v) => poner("contacto_correo", v)} />
            </Seccion>

            <Seccion titulo="Condiciones de toma de la muestra">
              <Opciones etiqueta="Cumple / No cumple" valor={acta.toma.cumple} onChange={(v) => ponerEn("toma", "cumple", v as CNC)} opciones={CNC_OPCIONES} />
              <Campo etiqueta="Descripción de hallazgos" valor={acta.toma.hallazgos} onChange={(v) => ponerEn("toma", "hallazgos", v)} filas={2} />
              <Campo etiqueta="Acción a realizar" valor={acta.toma.accion} onChange={(v) => ponerEn("toma", "accion", v)} filas={2} />
            </Seccion>

            <Seccion titulo="Condiciones de recepción de la muestra">
              <Campo etiqueta="Responsable de recepción" valor={acta.recepcion.responsable} onChange={(v) => ponerEn("recepcion", "responsable", v)} />
              <Opciones etiqueta="Cumple / No cumple" valor={acta.recepcion.cumple} onChange={(v) => ponerEn("recepcion", "cumple", v)} opciones={CNC_OPCIONES} />
              <Campo etiqueta="Descripción de hallazgos" valor={acta.recepcion.hallazgos} onChange={(v) => ponerEn("recepcion", "hallazgos", v)} filas={2} />
              <Campo etiqueta="Acción a realizar" valor={acta.recepcion.accion} onChange={(v) => ponerEn("recepcion", "accion", v)} filas={2} />
            </Seccion>

            <Seccion titulo="Análisis a realizar">
              <div className="flex flex-wrap gap-1">
                {parametros.length === 0 && (
                  <span className="font-body-sm text-body-sm text-secondary">Todavía no hay muestras con análisis.</span>
                )}
                {parametros.map((p) => (
                  <span key={p} className="font-label-sm text-label-sm bg-surface-container px-2 py-0.5 rounded text-on-surface">
                    {p}
                  </span>
                ))}
              </div>
              <Campo
                etiqueta="Texto personalizado (opcional: si lo escribes, reemplaza la lista automática)"
                valor={acta.parametros_observaciones}
                onChange={(v) => poner("parametros_observaciones", v)}
                filas={2}
              />
            </Seccion>

            <Seccion titulo="Condiciones ambientales de toma y transporte">
              <Campo etiqueta="Medio de transporte" valor={acta.transporte.medio} onChange={(v) => ponerEn("transporte", "medio", v)} />
              <Campo etiqueta="Condiciones ambientales (°C)" valor={acta.transporte.temperatura} onChange={(v) => ponerEn("transporte", "temperatura", v)} />
              <Opciones etiqueta="Cumple / No cumple" valor={acta.transporte.cumple} onChange={(v) => ponerEn("transporte", "cumple", v)} opciones={CNC_OPCIONES} />
              <Opciones
                etiqueta="Cadena de frío"
                valor={acta.transporte.cadena_frio}
                onChange={(v) => ponerEn("transporte", "cadena_frio", v)}
                opciones={[
                  { value: "SI", label: "Sí" },
                  { value: "NO", label: "No" },
                ]}
              />
              <Campo etiqueta="Descripción de hallazgos" valor={acta.transporte.hallazgos} onChange={(v) => ponerEn("transporte", "hallazgos", v)} filas={2} />
              <Campo etiqueta="Acción a realizar" valor={acta.transporte.accion} onChange={(v) => ponerEn("transporte", "accion", v)} filas={2} />
            </Seccion>

            <Seccion titulo="Fecha de entrega de resultados">
              <Campo etiqueta="Fecha de aprobación de resultados" tipo="date" valor={acta.entrega.fecha_aprobacion} onChange={(v) => ponerEn("entrega", "fecha_aprobacion", v)} />
              <Campo etiqueta="Fecha de emisión de resultados" tipo="date" valor={acta.entrega.fecha_emision} onChange={(v) => ponerEn("entrega", "fecha_emision", v)} />
              <Campo etiqueta="Fecha de entrega de resultados" tipo="date" valor={acta.entrega.fecha_entrega} onChange={(v) => ponerEn("entrega", "fecha_entrega", v)} />
              <Campo etiqueta="Descripción de hallazgos" valor={acta.entrega.hallazgos} onChange={(v) => ponerEn("entrega", "hallazgos", v)} filas={2} />
              <Campo etiqueta="Acción a realizar" valor={acta.entrega.accion} onChange={(v) => ponerEn("entrega", "accion", v)} filas={2} />
            </Seccion>

            <Seccion titulo="Disposición final de muestras">
              <Campo etiqueta="Fecha de ingreso" tipo="date" valor={acta.disposicion.fecha_ingreso} onChange={(v) => ponerEn("disposicion", "fecha_ingreso", v)} />
              <Campo etiqueta="Ubicación" valor={acta.disposicion.ubicacion} onChange={(v) => ponerEn("disposicion", "ubicacion", v)} />
              <Campo etiqueta="Fecha de eliminación tentativa" tipo="date" valor={acta.disposicion.fecha_eliminacion_tentativa} onChange={(v) => ponerEn("disposicion", "fecha_eliminacion_tentativa", v)} />
              <Campo etiqueta="Fecha de eliminación real" tipo="date" valor={acta.disposicion.fecha_eliminacion_real} onChange={(v) => ponerEn("disposicion", "fecha_eliminacion_real", v)} />
              <Campo etiqueta="Descripción de hallazgos" valor={acta.disposicion.hallazgos} onChange={(v) => ponerEn("disposicion", "hallazgos", v)} filas={2} />
              <Campo etiqueta="Acción a realizar" valor={acta.disposicion.accion} onChange={(v) => ponerEn("disposicion", "accion", v)} filas={2} />
            </Seccion>

            <Seccion titulo="Autorizado por">
              <Campo etiqueta="Representante Laboratorio Prestación de Servicios" lista="personal" valor={acta.representante_laboratorio} onChange={(v) => poner("representante_laboratorio", v)} />
              <Campo etiqueta="Nombre de quien aprueba el servicio" lista="personal" valor={acta.aprueba_servicio} onChange={(v) => poner("aprueba_servicio", v)} />
              <span className="font-body-sm text-body-sm text-secondary">
                Si el nombre coincide con un usuario que tiene firma cargada, la firma sale en el acta.
              </span>
            </Seccion>
          </div>

          <datalist id="personal">
            {firmantes.map((f) => (
              <option key={f.id_usuario} value={f.nombre_completo} />
            ))}
          </datalist>

          <div className="flex flex-wrap gap-space-sm">
            <button
              onClick={guardar}
              disabled={saving}
              className="font-label-lg text-label-lg bg-primary-container hover:bg-primary text-on-primary px-space-md py-2.5 rounded-lg shadow-sm transition-colors disabled:opacity-60 flex items-center gap-space-xs"
            >
              <Icon name="save" className="text-lg" />
              {saving ? "Guardando..." : "Guardar acta"}
            </button>
            <button
              onClick={() => window.print()}
              className="font-label-lg text-label-lg bg-surface-container hover:bg-surface-variant text-on-surface px-space-md py-2.5 rounded-lg transition-colors flex items-center gap-space-xs"
            >
              <Icon name="print" className="text-lg" /> Imprimir / Guardar PDF
            </button>
          </div>
        </div>
      </div>

      {/* ---- Hoja del acta (formato F-31, versión 3) ---- */}
      <div className="hoja-acta bg-white text-black w-full max-w-[1100px] mx-auto p-5 shadow-sm print:shadow-none print:p-0 print:max-w-none text-[10px] leading-snug">
        <table className="w-full border-collapse">
          <tbody>
            <tr>
              <td className={`${td} w-20 text-center align-middle`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo-unilibre.png" alt="Universidad Libre" className="h-14 mx-auto" />
              </td>
              <td className={`${td} text-center align-middle font-bold text-[13px] leading-tight`}>
                FORMATO ACTA DE TOMA Y RECEPCIÓN DE MUESTRAS
                <br />
                LABORATORIO PRESTACIÓN DE SERVICIOS
              </td>
              <td className={`${td} w-32 text-center align-middle`}>
                <div className="font-bold">F-31</div>
                <div>Versión 3</div>
                <div>2026-09-08</div>
                <div>Página 1 de 1</div>
              </td>
            </tr>
          </tbody>
        </table>

        <table className="w-full border-collapse mt-1">
          <thead>
            <tr>
              {["Número de servicio", "Nombre de la empresa", "NIT de la empresa", "Solicitante", "Dirección de muestreo", "Número de contacto", "Correo electrónico", "Fecha de ingreso de la muestra"].map((h) => (
                <th key={h} className={`${th} text-center`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {[
                set.codigo_set,
                cliente.nombre_empresa,
                cliente.nit,
                set.solicitante ?? cliente.nombre_responsable,
                set.direccion_muestreo ?? "",
                acta.contacto_telefono || cliente.telefono || "",
                acta.contacto_correo || cliente.correo || "",
                fechaRecepcion,
              ].map((v, i) => (
                <td key={i} className={td}>
                  {v || "N.A."}
                </td>
              ))}
            </tr>
          </tbody>
        </table>

        <Bloque
          titulo="CONDICIONES DE TOMA DE LA MUESTRA"
          cabeceras={["Fecha toma de muestra", "Hora de toma", "Lugar / Punto de muestreo", "Responsable de muestreo", "C", "NC", "Descripción de hallazgos", "Acción a realizar"]}
          valores={[
            set.fecha_hora_toma ? fechaLocal(set.fecha_hora_toma) : "",
            set.fecha_hora_toma ? horaLocal(set.fecha_hora_toma) : "",
            set.lugar_toma ?? "",
            set.responsable_toma ?? "",
            marca(acta.toma.cumple === "C"),
            marca(acta.toma.cumple === "NC"),
            acta.toma.hallazgos,
            acta.toma.accion,
          ]}
        />

        <Bloque
          titulo="CONDICIONES DE RECEPCIÓN DE LA MUESTRA"
          cabeceras={["Fecha y hora de recepción", "Responsable de recepción de muestra", "C", "NC", "Descripción de hallazgos", "Acción a realizar"]}
          valores={[
            set.fecha_hora_recepcion ? formatFechaHora(set.fecha_hora_recepcion) : "",
            acta.recepcion.responsable,
            marca(acta.recepcion.cumple === "C"),
            marca(acta.recepcion.cumple === "NC"),
            acta.recepcion.hallazgos,
            acta.recepcion.accion,
          ]}
        />

        <table className="w-full border-collapse mt-1">
          <tbody>
            <tr>
              <th rowSpan={set.muestras.length + 2} className={lado}>
                IDENTIFICACIÓN Y CANTIDAD DE MUESTRAS POR TIPO
              </th>
              <th rowSpan={2} className={`${th} text-center`}>
                Código de muestra
              </th>
              <th colSpan={TIPOS.length} className={`${th} text-center`}>
                Tipo de muestra
              </th>
              {["Nombre de muestra", "Proveedor", "Responsable / Encargado", "Lote", "Fecha de producción", "Fecha de vencimiento", "Tipo de empaque", "Cantidad (mL / g)", "Temp. toma (°C)", "Temp. recepción (°C)", "Técnica de muestreo"].map((h) => (
                <th key={h} rowSpan={2} className={`${th} text-center`}>
                  {h}
                </th>
              ))}
            </tr>
            <tr>
              {TIPOS.map((t) => (
                <th key={t.codigo} className={`${th} text-center`}>
                  {t.etiqueta}
                </th>
              ))}
            </tr>
            {set.muestras.map((m) => (
              <tr key={m.id_muestra}>
                <td className={`${td} text-center`}>{m.codigo_muestra}</td>
                {TIPOS.map((t) => (
                  <td key={t.codigo} className={`${td} text-center`}>
                    {marca(m.tipo_matriz === t.codigo)}
                  </td>
                ))}
                <td className={td}>{m.nombre_muestra}</td>
                <td className={td}>{m.proveedor_manipulador ?? "N.A."}</td>
                <td className={td}>{m.responsable_encargado ?? "N.A."}</td>
                <td className={td}>{m.lote ?? "N.A."}</td>
                <td className={td}>{m.fecha_produccion ? formatFecha(m.fecha_produccion) : "N.A."}</td>
                <td className={td}>{m.fecha_vencimiento ? formatFecha(m.fecha_vencimiento) : "N.A."}</td>
                <td className={td}>{m.estado_fisico ?? "N.A."}</td>
                <td className={td}>{m.cantidad ?? "N.A."}</td>
                <td className={td}>{m.temp_toma ?? "N.A."}</td>
                <td className={td}>{m.temp_recepcion ?? "N.A."}</td>
                <td className={td}>{m.tecnica_muestreo ?? "N.A."}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="border border-black border-t-0 px-1.5 py-0.5 font-bold">{NOTA_TIPOS}</div>

        <table className="w-full border-collapse mt-1">
          <tbody>
            <tr>
              <th className={lado}>N° total de muestras</th>
              <td className={`${td} w-24 text-center align-middle font-bold text-[13px]`}>{set.muestras.length}</td>
              <td className={td}>
                <div className="font-bold">ANÁLISIS A REALIZAR:</div>
                <div>{analisisARealizar}</div>
              </td>
            </tr>
          </tbody>
        </table>

        <Bloque
          titulo="CONDICIONES AMBIENTALES DE TOMA Y TRANSPORTE"
          cabeceras={["Medio de transporte", "Cond. amb. °C", "C", "NC", "Cadena de frío SI", "Cadena de frío NO", "Descripción de hallazgos", "Acción a realizar"]}
          valores={[
            acta.transporte.medio,
            acta.transporte.temperatura,
            marca(acta.transporte.cumple === "C"),
            marca(acta.transporte.cumple === "NC"),
            marca(acta.transporte.cadena_frio === "SI"),
            marca(acta.transporte.cadena_frio === "NO"),
            acta.transporte.hallazgos,
            acta.transporte.accion,
          ]}
        />

        <Bloque
          titulo="FECHA DE ENTREGA DE RESULTADOS"
          cabeceras={["Fecha de aprobación de resultados", "Fecha de emisión de resultados", "Fecha de entrega de resultados", "Descripción de hallazgos", "Acción a realizar"]}
          valores={[
            fechaOVacio(acta.entrega.fecha_aprobacion),
            fechaOVacio(acta.entrega.fecha_emision),
            fechaOVacio(acta.entrega.fecha_entrega),
            acta.entrega.hallazgos,
            acta.entrega.accion,
          ]}
        />

        <Bloque
          titulo="DISPOSICIÓN FINAL DE MUESTRAS"
          cabeceras={["Fecha de ingreso", "Ubicación", "Fecha de eliminación tentativa", "Fecha de eliminación real", "Descripción de hallazgos", "Acción a realizar"]}
          valores={[
            fechaOVacio(acta.disposicion.fecha_ingreso),
            acta.disposicion.ubicacion,
            fechaOVacio(acta.disposicion.fecha_eliminacion_tentativa),
            fechaOVacio(acta.disposicion.fecha_eliminacion_real),
            acta.disposicion.hallazgos,
            acta.disposicion.accion,
          ]}
        />

        <div className="border border-black border-t-0 px-1.5 py-0.5 font-bold">{NOTA_CUMPLE}</div>
        <div className="border border-black border-t-0 px-1.5 py-1">{NOTA_CLIENTE}</div>

        <table className="w-full border-collapse mt-1">
          <tbody>
            <tr>
              <th className={lado}>Autorizado por:</th>
              <td className={`${td} h-24 text-center align-bottom`}>
                <FirmaImg src={firmaPorNombre(acta.representante_laboratorio, firmantes)} />
                <div>{acta.representante_laboratorio}</div>
                <div className="font-bold">Representante Laboratorio Prestación de Servicios</div>
              </td>
              <td className={`${td} h-24 text-center align-bottom`}>
                <FirmaImg src={firmaPorNombre(acta.aprueba_servicio, firmantes)} />
                <div>{acta.aprueba_servicio}</div>
                <div className="font-bold">Nombre de quien aprueba el servicio</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}