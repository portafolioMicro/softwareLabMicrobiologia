import { socialLinks } from "@/lib/site-data";

export function Redes({ className = "" }: { className?: string }) {
  const redes = [
    { nombre: "@labmicrobiologiaulp", href: socialLinks.instagramLab },
    { nombre: "@unilibrepereira", href: socialLinks.instagramUniversidad },
  ].filter((r) => r.href);

  return (
    <div className={`flex flex-wrap items-center gap-space-sm ${className}`}>
      {redes.map((r) => (
        <a
          key={r.href}
          href={r.href}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-surface-container-lowest px-2 py-1 rounded text-primary font-bold font-label-md text-label-md hover:underline"
        >
          {r.nombre}
        </a>
      ))}
    </div>
  );
}