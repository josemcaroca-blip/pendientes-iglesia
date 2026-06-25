import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/page-header";
import { TaskCard } from "@/components/task-card";
import { BackLink } from "@/components/back-link";

export default async function ResponsableDetailPage({ params }: { params: { id: string } }) {
  const responsable = await prisma.responsable.findUnique({
    where: { id: params.id },
    include: { area: true, unidad: true, pendientes: { include: { area: true, unidad: true, responsable: true }, orderBy: { createdAt: "desc" } } }
  });
  if (!responsable) notFound();

  const alcance = responsable.global ? "Todas las áreas" : responsable.area?.nombre ?? "Sin área específica";

  return (
    <>
      <PageHeader title={responsable.nombre} subtitle={`${responsable.llamamiento ?? "Responsable"} · ${alcance}${responsable.unidad ? ` · ${responsable.unidad.nombre}` : ""}`} action={<BackLink href="/responsables" />} actionPosition="right" />
      <div className="space-y-3">
        {responsable.pendientes.map((pendiente) => <TaskCard key={pendiente.id} pendiente={pendiente} />)}
        {responsable.pendientes.length === 0 ? <p className="rounded-lg border border-stone-200 bg-white p-6 text-sm text-stone-500">No tiene pendientes asignados.</p> : null}
      </div>
    </>
  );
}
