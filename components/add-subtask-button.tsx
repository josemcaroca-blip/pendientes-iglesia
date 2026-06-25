"use client";

import { Responsable } from "@prisma/client";
import { Plus } from "lucide-react";
import { useMemo, useRef, useState, useTransition } from "react";
import { addSubtarea } from "@/lib/actions";
import { prioridadLabels } from "@/lib/format";

type ResponsableOption = Pick<Responsable, "id" | "nombre" | "areaId" | "global">;

export function AddSubtaskButton({ pendienteId, responsables, areaId }: { pendienteId: string; responsables: ResponsableOption[]; areaId: string }) {
  const [open, setOpen] = useState(false);
  const [hora, setHora] = useState("");
  const [isPending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  const responsablesDisponibles = useMemo(() => {
    return responsables.filter((responsable) => responsable.global || responsable.nombre === "Jose Caroca" || responsable.areaId === areaId);
  }, [areaId, responsables]);

  return (
    <>
      <button
        type="button"
        className="flex h-7 w-7 items-center justify-center rounded-lg border border-accent/25 bg-accent/10 text-accent shadow-sm transition hover:border-accent/40 hover:bg-accent/15 sm:h-8 sm:w-8"
        aria-label="Agregar desglose"
        onClick={() => setOpen((value) => !value)}
      >
        <Plus size={14} className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
      </button>
      {open ? (
        <form
          ref={formRef}
          className="col-start-2 col-span-3 mt-1.5 rounded-lg border border-stone-200 bg-stone-50/80 p-2 shadow-inner sm:mt-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (isPending) return;
            const formData = new FormData(event.currentTarget);
            startTransition(async () => {
              await addSubtarea(pendienteId, formData);
              formRef.current?.reset();
              setHora("");
              setOpen(false);
            });
          }}
        >
          <input name="titulo" className="control min-h-10 text-sm" placeholder="Nuevo paso..." required autoFocus disabled={isPending} />
          <div className="mt-2 grid gap-2">
            <select name="responsableId" className="control min-h-10 text-sm" defaultValue="" disabled={isPending}>
              <option value="">Responsable</option>
              {responsablesDisponibles.map((responsable) => <option key={responsable.id} value={responsable.id}>{responsable.nombre}</option>)}
            </select>
            <select name="prioridad" className="control min-h-10 text-sm" defaultValue="MEDIA" disabled={isPending}>
              {Object.entries(prioridadLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <div className="grid grid-cols-[minmax(0,1fr)_96px] gap-2">
              <input type="date" name="fechaVencimientoFecha" className="control min-h-10 text-sm" aria-label="Fecha límite subtarea" disabled={isPending} />
              <input
                type="text"
                name="fechaVencimientoHora"
                className="control min-h-10 px-2 text-sm"
                inputMode="numeric"
                placeholder="20:30"
                value={hora}
                maxLength={5}
                aria-label="Hora límite subtarea"
                disabled={isPending}
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, "").slice(0, 4);
                  setHora(digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits);
                }}
              />
            </div>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button type="button" className="btn btn-muted min-h-9 text-sm" disabled={isPending} onClick={() => setOpen(false)}>
              Cancelar
            </button>
            <button className="btn btn-primary min-h-9 text-sm" disabled={isPending}>
              {isPending ? "Agregando..." : "Agregar"}
            </button>
          </div>
        </form>
      ) : null}
    </>
  );
}
