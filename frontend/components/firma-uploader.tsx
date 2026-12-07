"use client";

import { useRef, useState } from "react";
import { Icon } from "./icon";
import { ErrorBox, errorMessage } from "./ui-bits";
import { saveFirma, type UsuarioAdmin } from "@/lib/api";

function reducir(file: File, anchoMax = 600): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const escala = Math.min(1, anchoMax / img.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * escala);
      canvas.height = Math.round(img.height * escala);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error("No se pudo procesar la imagen"));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("El archivo no es una imagen válida"));
    };
    img.src = url;
  });
}

export function FirmaUploader({ usuario, onChange }: { usuario: UsuarioAdmin; onChange: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [firma, setFirma] = useState<string | null>(usuario.firma);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function guardar(valor: string | null) {
    setSaving(true);
    setError(null);
    try {
      const u = await saveFirma(usuario.id_usuario, valor);
      setFirma(u.firma);
      onChange();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  async function elegir(file: File | undefined) {
    if (!file) return;
    try {
      await guardar(await reducir(file));
    } catch (e) {
      setError(errorMessage(e));
    }
    if (input.current) input.current.value = "";
  }

  return (
    <div className="flex flex-col gap-space-xs bg-surface-container-low rounded-lg p-space-sm">
      <span className="font-label-md text-label-md text-on-surface font-semibold">
        Firma (imagen PNG o JPG; se imprime en los formatos)
      </span>
      <div className="flex items-center gap-space-sm">
        <div className="bg-white border border-outline-variant rounded-lg h-20 w-40 flex items-center justify-center overflow-hidden">
          {firma ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={firma} alt="Firma" className="max-h-full max-w-full object-contain" />
          ) : (
            <span className="font-body-sm text-body-sm text-secondary">Sin firma</span>
          )}
        </div>
        <div className="flex flex-col gap-1">
          <input ref={input} type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => elegir(e.target.files?.[0])} />
          <button
            type="button"
            disabled={saving}
            onClick={() => input.current?.click()}
            className="font-label-md text-label-md bg-surface-container hover:bg-surface-variant text-on-surface px-3 py-2 rounded-lg transition-colors flex items-center gap-1 disabled:opacity-60"
          >
            <Icon name="upload" className="text-lg" />
            {saving ? "Guardando..." : firma ? "Cambiar firma" : "Subir firma"}
          </button>
          {firma && (
            <button
              type="button"
              disabled={saving}
              onClick={() => guardar(null)}
              className="font-label-md text-label-md text-error hover:underline text-left"
            >
              Quitar firma
            </button>
          )}
        </div>
      </div>
      {error && <ErrorBox message={error} />}
    </div>
  );
}