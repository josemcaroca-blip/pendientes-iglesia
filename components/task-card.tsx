import { Pendiente, Area, Unidad, Responsable } from "@prisma/client";
import Link from "next/link";
import { Clock, Phone } from "lucide-react";
import { estadoLabel, formatDate, isOverdue, prioridadLabel } from "@/lib/format";
import { setPendienteEstado } from "@/lib/actions";

type Task = Pendiente & { area: Area; unidad: Unidad | null; responsable: Responsable | null };

export function TaskCard({ pendiente, compact = false }: { pendiente: Task; compact?: boolean }) {
  const overdue = pendiente.estado !== "COMPLETADO" && isOverdue(pendiente.fechaVencimiento);

  return (
    <article className={`rounded-lg border border-stone-200 bg-white p-4 shadow-sm ${overdue ? "border-red-200 bg-red-50/50" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`/pendientes/${pendiente.id}`} className="block font-semibold leading-snug hover:text-accent">{pendiente.titulo}</Link>
          {!compact && pendiente.descripcion ? <p className="mt-1 line-clamp-2 text-sm text-stone-500">{pendiente.descripcion}</p> : null}
        </div>
        <span className={`chip shrink-0 ${pendiente.prioridad === "ALTA" ? "border-red-200 bg-red-50 text-red-700" : "border-stone-200 bg-stone-50 text-stone-600"}`}>{prioridadLabel(pendiente.prioridad)}</span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="chip border-stone-200 bg-white" style={{ borderColor: pendiente.area.color ?? undefined }}>
          <span className="mr-1.5 h-2 w-2 rounded-full" style={{ backgroundColor: pendiente.area.color ?? "#2f6f5e" }} />
          {pendiente.area.nombre}
        </span>
        {pendiente.unidad ? <span className="chip border-stone-200 bg-stone-50">{pendiente.unidad.nombre}</span> : null}
        {pendiente.fechaVencimiento ? <span className={`chip ${overdue ? "border-red-200 bg-red-100 text-red-700" : "border-stone-200 bg-stone-50"}`}><Clock size={13} className="mr-1" />{formatDate(pendiente.fechaVencimiento)}</span> : null}
      </div>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 text-sm text-stone-500">
          {pendiente.responsable ? (
            <span>{pendiente.responsable.nombre}{pendiente.responsable.telefono ? <a className="ml-2 inline-flex text-accent" href={`tel:${pendiente.responsable.telefono}`}><Phone size={14} /></a> : null}</span>
          ) : "Sin responsable"}
        </div>
        <form action={setPendienteEstado.bind(null, pendiente.id, pendiente.estado === "COMPLETADO" ? "PENDIENTE" : "COMPLETADO")}>
          <button className="btn btn-muted min-h-9 px-3 py-1 text-xs">{pendiente.estado === "COMPLETADO" ? "Reabrir" : "Completar"}</button>
        </form>
      </div>
      <p className="mt-3 text-xs text-stone-400">{estadoLabel(pendiente.estado)}</p>
    </article>
  );
}
