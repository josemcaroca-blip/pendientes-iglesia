import Link from "next/link";
import { BarChart3, ImagePlus, UserPlus } from "lucide-react";
import { PageHeader } from "@/components/page-header";

function ActionButton({ href, title, description, icon: Icon, primary = false }: { href: string; title: string; description: string; icon: typeof UserPlus; primary?: boolean }) {
  return (
    <Link
      href={href}
      className={`rounded-lg border p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${primary ? "border-accent/30 bg-accent text-white" : "border-stone-200 bg-white text-ink"}`}
    >
      <span className={`grid h-11 w-11 place-items-center rounded-md ${primary ? "bg-white/15 text-white" : "bg-accent/10 text-accent"}`}>
        <Icon size={22} />
      </span>
      <span className="mt-3 block text-lg font-black leading-tight">{title}</span>
      <span className={`mt-1 block text-sm leading-snug ${primary ? "text-white/80" : "text-stone-500"}`}>{description}</span>
    </Link>
  );
}

export default function EntrevistasPage() {
  return (
    <>
      <PageHeader
        title="Entrevistas"
        subtitle="Base de hermanos para preparar entrevistas y oportunidades de autosuficiencia."
      />

      <section className="mt-4 grid gap-3 md:grid-cols-3">
        <ActionButton href="/entrevistas/subir" title="Subir entrevistas" description="Reconocer agenda desde una imagen." icon={ImagePlus} primary />
        <ActionButton href="/entrevistas/datos" title="Ver datos" description="Gráficos y resumen de la base." icon={BarChart3} />
        <ActionButton href="/entrevistas/completar" title="Completar datos" description="Agregar o editar información útil." icon={UserPlus} />
      </section>
    </>
  );
}
