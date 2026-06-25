import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { MeetingSummaryEditForm } from "@/components/reuniones/meeting-summary-edit-form";
import { prisma } from "@/lib/prisma";
import { parseStoredMeetingSummary } from "@/lib/informes";
import type { MeetingSummary } from "@/lib/informes";

export default async function EditInformePage({ params, searchParams }: { params: { id: string }; searchParams?: { volver?: string } }) {
  const [informe, areas] = await Promise.all([
    prisma.informeReunion.findUnique({ where: { id: params.id }, include: { area: true } }),
    prisma.area.findMany({ where: { activo: true }, orderBy: { orden: "asc" }, select: { id: true, nombre: true, color: true } })
  ]);
  if (!informe) notFound();
  const backHref = searchParams?.volver?.startsWith("/") ? searchParams.volver : `/informes/${informe.id}`;
  const summary = parseStoredMeetingSummary(informe.texto) ?? {
    titulo: informe.titulo || `Informe ${informe.area.nombre}`,
    resumen: informe.texto,
    puntos_clave: [],
    acuerdos: [],
    pendientes: []
  } satisfies MeetingSummary;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <header className="space-y-4">
        <div className="flex justify-end">
          <BackLink href={`/informes/${informe.id}?volver=${encodeURIComponent(backHref)}`} />
        </div>
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-stone-400">Editar informe</p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl" style={{ color: informe.area.color ?? "#2f6f5e" }}>{summary.titulo}</h1>
          <p className="mt-2 text-sm text-stone-500">Edita el contenido que se ve en la web.</p>
        </div>
      </header>
      <MeetingSummaryEditForm informeId={informe.id} area={informe.area} areas={areas} initialSummary={summary} backHref={backHref} />
    </div>
  );
}
