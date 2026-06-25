import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/page-header";
import { TaskCard } from "@/components/task-card";
import { estados, estadoLabels } from "@/lib/format";

export default async function TableroPage() {
  const pendientes = await prisma.pendiente.findMany({ include: { area: true, unidad: true, responsable: true }, orderBy: [{ prioridad: "asc" }, { createdAt: "desc" }] });
  return (
    <>
      <PageHeader title="Tablero" subtitle="Estados de avance en columnas." />
      <div className="grid gap-4 xl:grid-cols-4">
        {estados.map((estado) => (
          <section key={estado} className="min-h-40 rounded-lg border border-stone-200 bg-white/70 p-3">
            <h2 className="mb-3 flex items-center justify-between font-semibold">
              {estadoLabels[estado]}
              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs">{pendientes.filter((p) => p.estado === estado).length}</span>
            </h2>
            <div className="space-y-3">
              {pendientes.filter((p) => p.estado === estado).map((pendiente) => <TaskCard key={pendiente.id} pendiente={pendiente} compact />)}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
