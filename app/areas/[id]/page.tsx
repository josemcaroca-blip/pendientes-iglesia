import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, FileClock, Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { CompactTaskRow } from "@/components/compact-task-row";
import { BackLink } from "@/components/back-link";
import { PendienteCreateForm } from "@/components/pendientes/pendiente-create-form";
import { carryOverPendingTasks } from "@/lib/pendientes-rollover";

const prioridadOrden: Record<string, number> = { ALTA: 0, MEDIA: 1, BAJA: 2 };

export default async function AreaDetailPage({
  params,
  searchParams
}: {
  params: { id: string };
  searchParams?: { guardado?: string };
}) {
  await carryOverPendingTasks();
  const [area, unidades, responsables] = await Promise.all([
    prisma.area.findUnique({
      where: { id: params.id },
      include: {
        pendientes: {
          include: { area: true, unidad: true, responsable: true, subtareas: { include: { responsable: true }, orderBy: { orden: "asc" } } },
          orderBy: [{ orden: "asc" }, { fechaVencimiento: "asc" }, { createdAt: "desc" }]
        }
      }
    }),
    prisma.unidad.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } }),
    prisma.responsable.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } })
  ]);
  if (!area) notFound();

  const total = area.pendientes.length;
  const completed = area.pendientes.filter((pendiente) => pendiente.estado === "COMPLETADO").length;
  const active = total - completed;
  const urgent = area.pendientes.filter((pendiente) => pendiente.estado !== "COMPLETADO" && pendiente.prioridad === "ALTA").length;
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
  const pendientes = [...area.pendientes].sort((a, b) => {
    const order = (a.orden ?? 0) - (b.orden ?? 0);
    if (order) return order;
    const priority = (prioridadOrden[a.prioridad] ?? 9) - (prioridadOrden[b.prioridad] ?? 9);
    if (priority) return priority;
    const aDate = a.fechaVencimiento ? +a.fechaVencimiento : Number.MAX_SAFE_INTEGER;
    const bDate = b.fechaVencimiento ? +b.fechaVencimiento : Number.MAX_SAFE_INTEGER;
    return aDate - bDate;
  });

  return (
    <div className="mx-auto max-w-2xl">
      {searchParams?.guardado === "ok" ? (
        <div role="status" className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800 shadow-sm">
          Pendiente guardado correctamente.
        </div>
      ) : null}
      <header className="mb-5">
        <div className="mb-5 flex items-center justify-between">
          <div className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-stone-600 shadow-sm ring-1 ring-stone-200">
            {active} activos
          </div>
          <BackLink href={`/ambitos/${area.ambito.toLowerCase()}`} />
        </div>
        <h1 className="text-5xl font-bold tracking-tight" style={{ color: area.color ?? "#2f6f5e" }}>{area.nombre}</h1>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-lg bg-white px-3 py-2 shadow-sm ring-1 ring-stone-100">
            <p className="text-lg font-bold">{urgent}</p>
            <p className="text-xs text-stone-500">Urgentes</p>
          </div>
          <div className="rounded-lg bg-white px-3 py-2 shadow-sm ring-1 ring-stone-100">
            <p className="text-lg font-bold">{completed}</p>
            <p className="text-xs text-stone-500">Completados</p>
          </div>
          <div className="rounded-lg bg-white px-3 py-2 shadow-sm ring-1 ring-stone-100">
            <p className="text-lg font-bold">{progress}%</p>
            <p className="text-xs text-stone-500">Avance</p>
          </div>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-stone-100">
          <div className="h-full rounded-full" style={{ width: `${progress}%`, backgroundColor: area.color ?? "#2f6f5e" }} />
        </div>
        <Link
          href={`/areas/${area.id}/reuniones`}
          className="mt-4 flex min-h-20 w-full items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          style={{ borderColor: `${area.color ?? "#2f6f5e"}55`, background: `linear-gradient(135deg, ${area.color ?? "#2f6f5e"}16, #ffffff 70%)` }}
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-md text-white shadow-sm" style={{ backgroundColor: area.color ?? "#2f6f5e" }}>
              <FileClock size={24} />
            </span>
            <span className="min-w-0">
              <span className="block text-lg font-bold leading-tight text-ink">Reuniones anteriores</span>
              <span className="mt-0.5 block text-sm font-medium text-stone-500">Ver historial y subir informe de reunión</span>
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold text-white" style={{ backgroundColor: area.color ?? "#2f6f5e" }}>
            Abrir
            <ArrowRight size={14} />
          </span>
        </Link>
      </header>

      <details className="mb-4 rounded-lg border bg-white px-3 py-2 shadow-sm" style={{ borderColor: `${area.color ?? "#2f6f5e"}44`, background: `linear-gradient(135deg, ${area.color ?? "#2f6f5e"}14, #ffffff 72%)` }}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-semibold" style={{ color: area.color ?? "#2f6f5e" }}>
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white shadow-sm" style={{ backgroundColor: area.color ?? "#2f6f5e" }}>
              <Plus size={18} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm leading-tight">Agregar pendiente</span>
              <span className="block text-xs font-medium opacity-80">en {area.nombre}</span>
            </span>
          </span>
          <span className="rounded-full px-2.5 py-1 text-[11px] font-bold text-white" style={{ backgroundColor: area.color ?? "#2f6f5e" }}>Nuevo</span>
        </summary>
        <div className="mt-3">
          <PendienteCreateForm areas={[area]} unidades={unidades} responsables={responsables} returnHref={`/areas/${area.id}`} />
        </div>
      </details>

      <section className="rounded-lg border border-stone-200 bg-white px-2 shadow-sm sm:px-3">
        {pendientes.map((pendiente) => <CompactTaskRow key={pendiente.id} pendiente={pendiente} responsables={responsables} />)}
        {pendientes.length === 0 ? <p className="py-6 text-sm text-stone-500">No hay pendientes en esta área.</p> : null}
      </section>
    </div>
  );
}
