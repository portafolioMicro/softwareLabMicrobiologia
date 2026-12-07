"use client";

import { useEffect } from "react";

export default function ErrorGeneral({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-6">
      <div className="bg-surface-container-lowest rounded-xl shadow-sm p-8 max-w-md w-full flex flex-col gap-4 text-center">
        <h1 className="font-headline-md text-headline-md text-on-surface font-bold">
          No se pudo conectar con el sistema
        </h1>
        <p className="font-body-md text-body-md text-secondary">
          El servidor del laboratorio no está respondiendo. Verifica que esté encendido (ejecuta
          «iniciar-sistema.bat») y vuelve a intentar. Si el problema continúa, avisa a la persona que
          administra el sistema.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="font-label-lg text-label-lg bg-primary-container hover:bg-primary text-on-primary px-6 py-2.5 rounded-lg shadow-sm transition-colors w-fit mx-auto"
        >
          Reintentar
        </button>
      </div>
    </div>
  );
}