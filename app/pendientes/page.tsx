import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/page-header";
import { PendienteCreateForm } from "@/components/pendientes/pendiente-create-form";
import { CurrentDateTime } from "@/components/current-date-time";
import { Estado, estadoLabel, estadoLabels, formatDateTime, isOverdue, prioridadLabel, prioridadLabels } from "@/lib/format";
import { carryOverPendingTasks } from "@/lib/pendientes-rollover";

const priorityDot: Record<string, string> = {
  ALTA: "bg-red-500",
  MEDIA: "bg-amber-500",
  BAJA: "bg-stone-400"
};

const priorityText: Record<string, string> = {
  ALTA: "text-red-700",
  MEDIA: "text-amber-700",
  BAJA: "text-stone-500"
};

function areaShortLabel(nombre: string) {
  if (nombre.includes("Escuela Dominical")) return "Esc. Dom.";
  if (nombre.includes("Templo")) return "Templo";
  if (nombre.includes("Historia Familiar")) return "Templo e HF";
  if (nombre.length > 13) return `${nombre.slice(0, 11)}.`;
  return nombre;
}

export default async function PendientesPage({ searchParams }: { searchParams: { area?: string; unidad?: string; estado?: Estado; responsable?: string } }) {
  await carryOverPendingTasks();
  const [areas, unidades, responsables, pendientes] = await Promise.all([
    prisma.area.findMany({ where: { activo: true }, orderBy: { orden: "asc" } }),
    prisma.unidad.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } }),
    prisma.responsable.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } }),
    prisma.pendiente.findMany({
      where: {
        areaId: searchParams.area,
        unidadId: searchParams.unidad,
        estado: searchParams.estado,
        responsableId: searchParams.responsable
      },
      include: { area: true, unidad: true, responsable: true },
      orderBy: [{ fechaVencimiento: "asc" }, { createdAt: "desc" }]
    })
  ]);

  const prioridadOrden: Record<string, number> = { ALTA: 0, MEDIA: 1, BAJA: 2 };
  const estadoOrden: Record<string, number> = { PENDIENTE: 0, EN_PROGRESO: 1, EN_ESPERA: 2, COMPLETADO: 3 };
  const pendientesOrdenados = [...pendientes].sort((a, b) => {
    const estadoDiff = (estadoOrden[a.estado] ?? 9) - (estadoOrden[b.estado] ?? 9);
    if (estadoDiff) return estadoDiff;
    const prioridadDiff = (prioridadOrden[a.prioridad] ?? 9) - (prioridadOrden[b.prioridad] ?? 9);
    if (prioridadDiff) return prioridadDiff;
    const aDate = a.fechaVencimiento ? +a.fechaVencimiento : Number.MAX_SAFE_INTEGER;
    const bDate = b.fechaVencimiento ? +b.fechaVencimiento : Number.MAX_SAFE_INTEGER;
    return aDate - bDate;
  });

  return (
    <>
      <PageHeader title="Pendientes" subtitle="Bandeja con filtros por área, unidad, estado y responsable." action={<CurrentDateTime />} />
      <section className="mb-5 rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
        <PendienteCreateForm areas={areas} unidades={unidades} responsables={responsables} returnHref="/pendientes" />
      </section>

      <div className="mobile-scroll -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-2">
        <a className="chip border-stone-200 bg-white" href="/pendientes">Todo</a>
        {areas.map((area) => <a key={area.id} className="chip border-stone-200 bg-white" href={`/pendientes?area=${area.id}`}>{area.nombre}</a>)}
        {Object.entries(estadoLabels).map(([value, label]) => <a key={value} className="chip border-stone-200 bg-white" href={`/pendientes?estado=${value}`}>{label}</a>)}
      </div>

      <section className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-stone-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <span className="font-semibold text-ink">Prioridad:</span>
            <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-red-500" />Alta</span>
            <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-amber-500" />Media</span>
            <span className="inline-flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-stone-400" />Baja</span>
          </div>
          <span className="hidden text-xl leading-none text-stone-500 sm:block">...</span>
        </div>

        <div className="divide-y divide-stone-100 md:hidden">
          {pendientesOrdenados.map((pendiente) => {
            const overdue = pendiente.estado !== "COMPLETADO" && isOverdue(pendiente.fechaVencimiento);
            return (
              <article key={pendiente.id} className={`p-4 ${overdue ? "bg-red-50/60" : "bg-white"}`}>
                <div className="flex gap-3">
                  <span className={`mt-1.5 h-3.5 w-3.5 shrink-0 rounded-full ${priorityDot[pendiente.prioridad] ?? "bg-stone-300"}`} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/pendientes/${pendiente.id}`} className="block font-semibold leading-snug text-ink hover:text-accent">
                      {pendiente.titulo}
                    </Link>
                    {pendiente.unidad ? <p className="mt-1 text-sm text-stone-500">{pendiente.unidad.nombre}</p> : null}
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs font-semibold uppercase text-stone-400">Área</p>
                    <span className="chip mt-1 border-stone-200 bg-white" style={{ borderColor: pendiente.area.color ?? undefined }}>
                      <span className="mr-1.5 h-2 w-2 rounded-full" style={{ backgroundColor: pendiente.area.color ?? "#2f6f5e" }} />
                      {areaShortLabel(pendiente.area.nombre)}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase text-stone-400">Responsable</p>
                    <p className="mt-2 truncate text-stone-700">{pendiente.responsable?.nombre ?? "Sin responsable"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase text-stone-400">Estado</p>
                    <span className={`chip mt-1 ${pendiente.estado === "COMPLETADO" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : pendiente.estado === "EN_ESPERA" ? "border-amber-200 bg-amber-50 text-amber-700" : "border-stone-200 bg-stone-50 text-stone-700"}`}>
                      {estadoLabel(pendiente.estado)}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase text-stone-400">Prioridad</p>
                    <span className={`chip mt-1 ${pendiente.prioridad === "ALTA" ? "border-red-200 bg-red-50 text-red-700" : pendiente.prioridad === "BAJA" ? "border-stone-200 bg-stone-50 text-stone-500" : "border-amber-200 bg-amber-50 text-amber-700"}`}>
                      {prioridadLabel(pendiente.prioridad)}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase text-stone-400">Fecha límite</p>
                    <p className={`mt-1 font-medium ${overdue ? "text-red-700" : "text-stone-700"}`}>{pendiente.fechaVencimiento ? formatDateTime(pendiente.fechaVencimiento) : "Sin fecha"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase text-stone-400">Creado</p>
                    <p className="mt-1 font-medium text-stone-700">{formatDateTime(pendiente.createdAt)}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[980px] border-collapse text-left text-sm">
            <thead className="bg-white text-sm font-semibold text-stone-600">
              <tr>
                <th className="w-[38%] px-5 py-4">Pendiente</th>
                <th className="px-5 py-4">Área</th>
                <th className="px-5 py-4">Responsable</th>
                <th className="px-5 py-4">Estado</th>
                <th className="px-5 py-4">Prioridad</th>
                <th className="px-5 py-4">Vence</th>
                <th className="px-5 py-4">Creado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {pendientesOrdenados.map((pendiente) => {
                const overdue = pendiente.estado !== "COMPLETADO" && isOverdue(pendiente.fechaVencimiento);
                return (
                  <tr key={pendiente.id} className={`${overdue ? "bg-red-50/60" : "bg-white"} hover:bg-stone-50/80`}>
                    <td className="max-w-[420px] px-5 py-4 align-top">
                      <div className="flex gap-3">
                        <span className={`mt-1.5 h-3.5 w-3.5 shrink-0 rounded-full ${priorityDot[pendiente.prioridad] ?? "bg-stone-300"}`} />
                        <div className="min-w-0">
                          <Link href={`/pendientes/${pendiente.id}`} className="block truncate text-base font-semibold text-ink hover:text-accent">
                            {pendiente.titulo}
                          </Link>
                          <p className="mt-1 truncate text-sm text-stone-500">{pendiente.unidad ? pendiente.unidad.nombre : pendiente.descripcion ? pendiente.descripcion : `Creado ${formatDateTime(pendiente.createdAt)}`}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <span className="chip border-transparent bg-stone-50" style={{ backgroundColor: `${pendiente.area.color ?? "#2f6f5e"}18`, color: pendiente.area.color ?? "#2f6f5e" }}>
                        <span className="mr-1.5 h-2 w-2 rounded-full" style={{ backgroundColor: pendiente.area.color ?? "#2f6f5e" }} />
                        {areaShortLabel(pendiente.area.nombre)}
                      </span>
                    </td>
                    <td className="px-5 py-4 align-top text-base text-stone-700">{pendiente.responsable?.nombre ?? "Sin responsable"}</td>
                    <td className="px-5 py-4 align-top">
                      <span className={`chip border-transparent ${pendiente.estado === "COMPLETADO" ? "bg-emerald-50 text-emerald-700" : pendiente.estado === "EN_PROGRESO" ? "bg-blue-100 text-blue-700" : pendiente.estado === "EN_ESPERA" ? "bg-amber-50 text-amber-800" : "bg-stone-50 text-stone-700"}`}>
                        {estadoLabel(pendiente.estado)}
                      </span>
                    </td>
                    <td className="px-5 py-4 align-top">
                      <span className={`font-semibold ${priorityText[pendiente.prioridad] ?? "text-stone-600"}`}>
                        {prioridadLabel(pendiente.prioridad)}
                      </span>
                    </td>
                    <td className={`px-5 py-4 align-top text-base font-medium ${overdue ? "text-red-700" : "text-stone-700"}`}>
                      {pendiente.fechaVencimiento ? formatDateTime(pendiente.fechaVencimiento) : "Sin fecha"}
                    </td>
                    <td className="px-5 py-4 align-top text-base font-medium text-stone-700">{formatDateTime(pendiente.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {pendientesOrdenados.length === 0 ? <p className="border-t border-stone-100 p-6 text-sm text-stone-500">No hay pendientes para estos filtros.</p> : null}
      </section>
    </>
  );
}
