import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, Flame, Plus, TriangleAlert } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/page-header";
import { isOverdue } from "@/lib/format";
import { BackLink } from "@/components/back-link";
import { CategoryCreateForm } from "@/components/areas/category-create-form";
import { CategoryDeleteButton } from "@/components/areas/category-delete-button";
import { CategoryDragHandle } from "@/components/areas/category-drag-handle";
import { carryOverPendingTasks } from "@/lib/pendientes-rollover";

const meta = {
  iglesia: { label: "Iglesia", value: "IGLESIA", subtitle: "Tus responsabilidades de un vistazo", color: "#2f6f5e" },
  personal: { label: "Personales", value: "PERSONAL", subtitle: "Hogar, familia, salud y finanzas", color: "#b35c7a" }
} as const;

export default async function AmbitoPage({ params }: { params: { ambito: "iglesia" | "personal" } }) {
  await carryOverPendingTasks();
  const config = meta[params.ambito];
  if (!config) notFound();

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const areas = await prisma.area.findMany({
    where: { ambito: config.value, activo: true },
    include: { pendientes: true, eventos: true },
    orderBy: [{ orden: "asc" }, { createdAt: "asc" }]
  });

  const all = areas.flatMap((area) => area.pendientes);
  const urgent = all.filter((pendiente) => pendiente.estado !== "COMPLETADO" && pendiente.prioridad === "ALTA").length;
  const overdue = all.filter((pendiente) => pendiente.estado !== "COMPLETADO" && isOverdue(pendiente.fechaVencimiento)).length;
  const todayCount = all.filter((pendiente) => pendiente.estado !== "COMPLETADO" && pendiente.fechaVencimiento && pendiente.fechaVencimiento >= today && pendiente.fechaVencimiento < tomorrow).length;

  return (
    <>
      <PageHeader title={config.label} subtitle={config.subtitle} action={<BackLink href="/" />} actionPosition="right" />
      <section className="mb-3 grid grid-cols-3 gap-2">
        <div className="dark-soft-surface rounded-lg border border-stone-200 bg-white px-3 py-2">
          <div className="flex items-center gap-2"><Flame className="text-amber-600" size={16} /><p className="text-xl font-bold">{urgent}</p></div>
          <p className="mt-0.5 text-[11px] font-medium text-stone-500">Urgentes</p>
        </div>
        <div className="dark-soft-surface rounded-lg border border-red-100 bg-red-50 px-3 py-2">
          <div className="flex items-center gap-2"><TriangleAlert className="text-red-600" size={16} /><p className="text-xl font-bold">{overdue}</p></div>
          <p className="mt-0.5 text-[11px] font-medium text-red-700">Vencidos</p>
        </div>
        <div className="dark-soft-surface rounded-lg border border-stone-200 bg-white px-3 py-2">
          <div className="flex items-center gap-2"><CalendarDays className="text-accent" size={16} /><p className="text-xl font-bold">{todayCount}</p></div>
          <p className="mt-0.5 text-[11px] font-medium text-stone-500">Hoy</p>
        </div>
      </section>

      <details className="dark-surface mb-4 rounded-lg border bg-white px-3 py-2 shadow-sm" style={{ borderColor: `${config.color}44`, background: `linear-gradient(135deg, ${config.color}16, #ffffff 70%)` }}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 font-semibold" style={{ color: config.color }}>
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white shadow-sm" style={{ backgroundColor: config.color }}>
              <Plus size={18} />
            </span>
            <span className="min-w-0">
              <span className="block text-sm leading-tight">Agregar categoría</span>
              <span className="block text-xs font-medium opacity-80">solo nombre</span>
            </span>
          </span>
          <span className="rounded-full px-2.5 py-1 text-[11px] font-bold text-white" style={{ backgroundColor: config.color }}>Nuevo</span>
        </summary>
        <CategoryCreateForm ambito={config.value} />
      </details>

      <section className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {areas.map((area) => {
          const total = area.pendientes.length;
          const completed = area.pendientes.filter((pendiente) => pendiente.estado === "COMPLETADO").length;
          const active = total - completed;
          const areaUrgent = area.pendientes.filter((pendiente) => pendiente.estado !== "COMPLETADO" && pendiente.prioridad === "ALTA").length;
          const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
          return (
            <article
              data-area-id={area.id}
              key={area.id}
              className="dark-surface group relative overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              style={{ borderColor: `${area.color ?? "#2f6f5e"}33`, background: `linear-gradient(135deg, ${area.color ?? "#2f6f5e"}12, #ffffff 74%)` }}
            >
              <div className="absolute bottom-1 left-1 z-10 opacity-50">
                <CategoryDragHandle id={area.id} />
              </div>
              <div className="absolute right-1 top-1 z-10 opacity-60">
                <CategoryDeleteButton id={area.id} />
              </div>

              <Link href={`/areas/${area.id}`} className="flex min-h-[88px] flex-col justify-between gap-2 p-2.5 pr-8">
                <div className="min-w-0">
                  <div className="flex items-start gap-1.5">
                    <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full shadow-sm" style={{ backgroundColor: area.color ?? "#2f6f5e" }} />
                    <p className="line-clamp-2 text-[13px] font-black leading-[1.1] text-ink sm:text-sm">{area.nombre}</p>
                  </div>
                  <p className="mt-1 truncate pl-4 text-[10px] font-semibold leading-none text-stone-500">
                    {active} activos · {progress}%
                  </p>
                </div>

                <div className="pl-4">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="rounded-md px-1.5 py-0.5 text-[10px] font-black leading-none text-white" style={{ backgroundColor: area.color ?? "#2f6f5e" }}>
                      {active}
                    </span>
                    {areaUrgent > 0 ? <span className="rounded-full bg-red-50 px-1.5 py-0.5 text-[9px] font-bold leading-none text-red-700">{areaUrgent} urg.</span> : null}
                  </div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-stone-100">
                    <div className="h-full rounded-full" style={{ width: `${progress}%`, backgroundColor: area.color ?? "#2f6f5e" }} />
                  </div>
                </div>
              </Link>
            </article>
          );
        })}
      </section>
    </>
  );
}
