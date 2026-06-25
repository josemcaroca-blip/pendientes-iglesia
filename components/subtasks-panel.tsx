import { Responsable, SubtareaPendiente } from "@prisma/client";
import { Check, ChevronDown, Clock, Trash2, UserRound } from "lucide-react";
import { deleteSubtarea, setSubtareaCompletada } from "@/lib/actions";
import { formatDateTime, prioridadLabel } from "@/lib/format";

type Subtask = SubtareaPendiente & { responsable: Responsable | null };

const priorityStyles: Record<string, string> = {
  ALTA: "bg-red-500 text-red-700",
  MEDIA: "bg-amber-500 text-amber-700",
  BAJA: "bg-stone-400 text-stone-500"
};

export function SubtasksPanel({ subtareas }: { subtareas: Subtask[] }) {
  const completed = subtareas.filter((item) => item.completada).length;

  return (
    <details className="mt-3 rounded-md border border-stone-100 bg-stone-50/70 px-3 py-2">
      <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-stone-700">
        <span className="inline-flex min-w-0 items-center gap-2">
          <ChevronDown size={16} className="text-stone-400" />
          <span>Desglose</span>
          <span className="rounded-full bg-white px-2 py-0.5 text-[11px] text-stone-500">{completed}/{subtareas.length}</span>
        </span>
      </summary>

      <div className="mt-2 space-y-2">
        {subtareas.map((subtarea) => (
          <div key={subtarea.id} className="grid grid-cols-[28px_minmax(0,1fr)_32px] items-start gap-2 rounded-md bg-white px-2 py-2">
            <form action={setSubtareaCompletada.bind(null, subtarea.id, !subtarea.completada)}>
              <button className={`mt-0.5 h-5 w-5 rounded-full border ${subtarea.completada ? "border-accent bg-accent text-white" : "border-stone-300"}`} aria-label={subtarea.completada ? "Reabrir subtarea" : "Completar subtarea"}>
                {subtarea.completada ? <Check size={13} /> : null}
              </button>
            </form>
            <div className="min-w-0">
              <p className={`min-w-0 text-sm leading-snug ${subtarea.completada ? "text-stone-400 line-through" : "text-ink"}`}>{subtarea.titulo}</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-stone-500">
                <span className={`inline-flex items-center gap-1 font-semibold ${(priorityStyles[subtarea.prioridad] ?? priorityStyles.MEDIA).split(" ")[1]}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${(priorityStyles[subtarea.prioridad] ?? priorityStyles.MEDIA).split(" ")[0]}`} />
                  {prioridadLabel(subtarea.prioridad)}
                </span>
                {subtarea.responsable ? (
                  <span className="inline-flex min-w-0 items-center gap-1">
                    <UserRound size={11} />
                    <span className="truncate">{subtarea.responsable.nombre}</span>
                  </span>
                ) : null}
                {subtarea.fechaVencimiento ? (
                  <span className="inline-flex items-center gap-1">
                    <Clock size={11} />
                    {formatDateTime(subtarea.fechaVencimiento)}
                  </span>
                ) : null}
              </div>
            </div>
            <form action={deleteSubtarea.bind(null, subtarea.id)}>
              <button className="flex h-7 w-7 items-center justify-center rounded-full text-stone-300 hover:bg-red-50 hover:text-red-600" aria-label="Eliminar subtarea">
                <Trash2 size={14} />
              </button>
            </form>
          </div>
        ))}
      </div>
    </details>
  );
}
