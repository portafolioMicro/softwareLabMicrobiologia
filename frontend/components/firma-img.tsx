/* eslint-disable @next/next/no-img-element */
export function FirmaImg({ src }: { src?: string | null }) {
  if (!src) return <div className="h-14" />; // deja el espacio para firmar a mano
  return <img src={src} alt="Firma" className="h-14 mx-auto object-contain" />;
}