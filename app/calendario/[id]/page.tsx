import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarClock, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { deleteEvento } from "@/lib/actions";
import { BackLink } from "@/components/back-link";
import { EventoEditForm } from "@/components/calendario/evento-edit-form";

export default async function EventoDetailPage({ params }: { params: { id: string } }) {
  const [evento, areas, unidades] = await Promise.all([
    prisma.evento.findUnique({ where: { id: params.id }, include: { area: true, unidad: true, pendiente: true } }),
    prisma.area.findMany({ where: { activo: true }, orderBy: { orden: "asc" } }),
    prisma.unidad.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } })
  ]);
  if (!evento) notFound();

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <header className="flex items-center justify-between gap-3">
        <span className="chip border-stone-200 bg-white">
          <CalendarClock size={14} className="mr-1" />
          Actividad
        </span>
        <BackLink href="/calendario" />
      </header>

      <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
        <h1 className="text-2xl font-bold leading-tight">Editar actividad</h1>
        <EventoEditForm evento={evento} areas={areas} unidades={unidades} />
      </section>

      <details className="rounded-lg border border-red-100 bg-red-50 p-4">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-red-700">Eliminar actividad</summary>
        <form action={deleteEvento.bind(null, evento.id)} className="mt-3">
          <button className="btn w-full bg-red-600 text-white">
            <Trash2 size={18} />
            Eliminar
          </button>
        </form>
      </details>
    </div>
  );
}
