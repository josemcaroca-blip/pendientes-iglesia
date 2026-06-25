import Link from "next/link";
import { ArrowRight, CheckCircle2, Church, Circle, Heart, TriangleAlert } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDateTime, isOverdue } from "@/lib/format";
import { carryOverPendingTasks } from "@/lib/pendientes-rollover";
import { createSmartPendiente, setPendienteEstado } from "@/lib/actions";
import { SmartPendienteForm } from "@/components/smart-pendiente-form";

const ambitoMeta = {
  IGLESIA: { title: "Iglesia", icon: Church, descriptor: "gestión de estaca", href: "/ambitos/iglesia", color: "#2f6f5e" },
  PERSONAL: { title: "Personales", icon: Heart, descriptor: "Hogar · Familia · Salud · Finanzas", href: "/ambitos/personal", color: "#b35c7a" }
};

function todayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

export default async function HomePage() {
  await carryOverPendingTasks();
  const { start, end } = todayRange();
  const [areas, pendientesHoy] = await Promise.all([
    prisma.area.findMany({
      where: { activo: true },
      include: { pendientes: { include: { area: true }, orderBy: [{ prioridad: "asc" }, { fechaVencimiento: "asc" }] } },
      orderBy: { orden: "asc" }
    }),
    prisma.pendiente.findMany({
      where: {
        fechaVencimiento: { gte: start, lt: end }
      },
      include: { area: true, responsable: true },
      orderBy: [{ completadoEn: "asc" }, { prioridad: "asc" }, { fechaVencimiento: "asc" }],
      take: 8
    })
  ]);

  const ambitos = (["IGLESIA", "PERSONAL"] as const).map((ambito) => {
    const ambitoAreas = areas.filter((area) => area.ambito === ambito);
    const all = ambitoAreas.flatMap((area) => area.pendientes);
    const total = all.length;
    const completed = all.filter((pendiente) => pendiente.estado === "COMPLETADO").length;
    const active = total - completed;
    const urgent = all.filter((pendiente) => pendiente.estado !== "COMPLETADO" && pendiente.prioridad === "ALTA").length;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { ambito, areas: ambitoAreas.length, active, urgent, progress, ...ambitoMeta[ambito] };
  });

  return (
    <>
      <header className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Hola José!</h1>
        <p className="mt-1 text-sm font-medium text-stone-500">Hoy será un gran día</p>
      </header>
      <section className="grid grid-cols-2 gap-2 sm:gap-3">
        {ambitos.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.ambito}
              href={item.href}
            className="dark-surface group flex min-h-[104px] flex-col justify-between rounded-lg border bg-white p-2.5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:min-h-[112px] sm:p-3"
              style={{ borderColor: `${item.color}33`, background: `linear-gradient(135deg, ${item.color}18, #ffffff 68%)` }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-white shadow-sm" style={{ backgroundColor: item.color }}><Icon size={17} /></span>
                  <div className="min-w-0">
                    <h2 className="truncate text-[15px] font-black leading-tight sm:text-base">{item.title}</h2>
                    <p className="mt-0.5 line-clamp-2 text-[11px] font-medium leading-snug text-stone-500">{item.areas} áreas · {item.descriptor}</p>
                  </div>
                </div>
                {item.urgent > 0 ? <span className="shrink-0 rounded-full bg-red-50 px-1.5 py-0.5 text-[10px] font-bold leading-none text-red-700">{item.urgent} urg.</span> : null}
              </div>
              <div className="mt-2 flex items-end justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xl font-black leading-none sm:text-2xl">{item.active}</p>
                  <p className="mt-0.5 truncate text-[10px] font-bold text-stone-500">
                    activos <span className="text-stone-300">·</span> {item.progress}% avance
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center justify-center gap-1 rounded-md px-3 py-1 text-xs font-black text-white" style={{ backgroundColor: item.color }}>
                  Abrir
                  <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </section>

      <section className="dark-surface mt-4 rounded-lg border border-stone-200 bg-white p-3 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <TriangleAlert size={18} className="text-red-600" />
          <h2 className="font-semibold">Para hoy</h2>
        </div>
        <div className="divide-y divide-stone-100">
          {pendientesHoy.map((pendiente) => {
            const completed = pendiente.estado === "COMPLETADO";
            const venceHoy = pendiente.fechaVencimiento && pendiente.fechaVencimiento >= start && pendiente.fechaVencimiento < end;
            const vencido = isOverdue(pendiente.fechaVencimiento);
            return (
              <article key={pendiente.id} className={`grid grid-cols-[34px_minmax(0,1fr)_auto] items-center gap-2 py-2 ${completed ? "opacity-60" : ""}`}>
                <form action={setPendienteEstado.bind(null, pendiente.id, completed ? "PENDIENTE" : "COMPLETADO")}>
                  <button className={`grid h-8 w-8 place-items-center rounded-full hover:bg-emerald-50 ${completed ? "text-accent" : "text-stone-300 hover:text-accent"}`} aria-label={completed ? "Marcar como pendiente" : "Marcar como completado"}>
                    {completed ? <CheckCircle2 size={22} /> : <Circle size={22} />}
                  </button>
                </form>
                <Link href={`/pendientes/${pendiente.id}`} className="min-w-0">
                  <p className={`truncate text-sm font-bold leading-tight text-ink ${completed ? "line-through decoration-2" : ""}`}>{pendiente.titulo}</p>
                  <p className={`mt-0.5 truncate text-xs text-stone-500 ${completed ? "line-through" : ""}`}>
                    {pendiente.area.nombre}
                    {pendiente.fechaVencimiento ? ` · ${formatDateTime(pendiente.fechaVencimiento)}` : ""}
                  </p>
                </Link>
                {completed ? (
                  <span className="rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700">Hecho</span>
                ) : venceHoy || vencido ? (
                  <span className={`rounded-full px-2 py-1 text-[11px] font-bold ${vencido ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>{vencido ? "Vencido" : "Hoy"}</span>
                ) : null}
              </article>
            );
          })}
          {pendientesHoy.length === 0 ? <p className="text-sm text-stone-500">No hay pendientes urgentes o vencimientos para hoy.</p> : null}
        </div>
      </section>

      <SmartPendienteForm action={createSmartPendiente} />
    </>
  );
}
