import { Area, Pendiente, Responsable, SubtareaPendiente, Unidad } from "@prisma/client";
import Link from "next/link";
import { Circle, CircleCheck, Clock, Flag, UserRound } from "lucide-react";
import { estadoLabel, formatDateTime, isOverdue, prioridadLabel } from "@/lib/format";
import { setPendienteEstado } from "@/lib/actions";
import { CompactDeletePendienteButton } from "@/components/compact-delete-pendiente-button";
import { SubtasksPanel } from "@/components/subtasks-panel";
import { AddSubtaskButton } from "@/components/add-subtask-button";
import { ReorderPendienteControls } from "@/components/reorder-pendiente-controls";
import { ReorderableTaskArticle } from "@/components/reorderable-task-article";

type Subtask = SubtareaPendiente & { responsable: Responsable | null };
type CompactTask = Pendiente & { area: Area; unidad: Unidad | null; responsable: Responsable | null; subtareas: Subtask[] };

const priorityStyles: Record<string, string> = {
  ALTA: "bg-red-500 text-red-700",
  MEDIA: "bg-amber-500 text-amber-700",
  BAJA: "bg-stone-400 text-stone-500"
};

export function CompactTaskRow({ pendiente, responsables }: { pendiente: CompactTask; responsables: Responsable[] }) {
  const completed = pendiente.estado === "COMPLETADO";
  const overdue = !completed && isOverdue(pendiente.fechaVencimiento);
  const priority = priorityStyles[pendiente.prioridad] ?? priorityStyles.MEDIA;
  const [dotColor, textColor] = priority.split(" ");

  return (
    <ReorderableTaskArticle id={pendiente.id} className={`group relative border-b border-stone-100 px-1 py-2 last:border-0 sm:px-2 sm:py-2.5 ${completed ? "opacity-60" : ""}`}>
      <ReorderPendienteControls id={pendiente.id} iconSize={16} className="absolute left-0 top-3 !h-8 !w-4 !border-0 !bg-transparent text-stone-300 !shadow-none hover:bg-stone-50 hover:text-stone-500 sm:top-3.5 sm:!h-9" />
      <div className="grid grid-cols-[28px_minmax(0,1fr)_auto] items-start gap-x-2 gap-y-1 sm:grid-cols-[36px_minmax(0,1fr)_32px_32px] sm:gap-1.5">
        <form action={setPendienteEstado.bind(null, pendiente.id, completed ? "PENDIENTE" : "COMPLETADO")} className="pt-0.5">
          <button className={`flex h-7 w-7 items-center justify-center rounded-full transition sm:h-8 sm:w-8 ${completed ? "text-accent" : "text-stone-300 hover:text-accent"}`} aria-label={completed ? "Reabrir pendiente" : "Completar pendiente"}>
            {completed ? <CircleCheck size={20} /> : <Circle size={20} />}
          </button>
        </form>

        <div className="min-w-0">
          <Link href={`/pendientes/${pendiente.id}`} className={`line-clamp-2 block text-[15px] font-semibold leading-5 tracking-tight text-ink hover:text-accent sm:text-[17px] sm:leading-snug ${completed ? "line-through" : ""}`}>
            {pendiente.titulo}
          </Link>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] leading-4 text-stone-500 sm:mt-1 sm:gap-x-3 sm:text-xs">
            <span className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 font-semibold ${textColor} bg-white/70 ring-1 ring-inset ring-stone-100`}>
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotColor} sm:h-2 sm:w-2`} />
              {prioridadLabel(pendiente.prioridad)}
            </span>
            <span className="inline-flex items-center rounded-full bg-stone-50 px-1.5 py-0.5 font-medium text-stone-600 ring-1 ring-inset ring-stone-100">{estadoLabel(pendiente.estado)}</span>
            {pendiente.responsable ? (
              <span className="inline-flex min-w-0 items-center gap-1 rounded-full bg-stone-50 px-1.5 py-0.5 ring-1 ring-inset ring-stone-100">
                <UserRound size={11} className="shrink-0" />
                <span className="truncate">{pendiente.responsable.nombre}</span>
              </span>
            ) : null}
            {pendiente.fechaVencimiento ? (
              <span className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 ring-1 ring-inset ring-stone-100 ${overdue ? "bg-red-50 font-semibold text-red-700 ring-red-100" : "bg-stone-50"}`}>
                <Clock size={11} className="shrink-0" />
                {formatDateTime(pendiente.fechaVencimiento)}
              </span>
            ) : null}
            {pendiente.unidad ? <span className="hidden rounded-full bg-stone-50 px-1.5 py-0.5 ring-1 ring-inset ring-stone-100 sm:inline-flex">{pendiente.unidad.nombre}</span> : null}
            {pendiente.origenInformeId ? (
              <span className="hidden items-center gap-1 rounded-full bg-stone-50 px-1.5 py-0.5 text-stone-400 ring-1 ring-inset ring-stone-100 sm:inline-flex">
                <Flag size={11} className="shrink-0" />
                Informe
              </span>
            ) : null}
          </div>
          {pendiente.subtareas.length > 0 ? <SubtasksPanel subtareas={pendiente.subtareas} /> : null}
        </div>
        <div className="flex items-start gap-1 sm:gap-1.5">
          <AddSubtaskButton pendienteId={pendiente.id} responsables={responsables} areaId={pendiente.areaId} />
          <CompactDeletePendienteButton id={pendiente.id} />
        </div>
      </div>
    </ReorderableTaskArticle>
  );
}
