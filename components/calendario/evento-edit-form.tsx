"use client";

import Link from "next/link";
import { Evento, Pendiente } from "@prisma/client";
import { CheckCircle2 } from "lucide-react";
import { useState, useTransition } from "react";
import { updateEvento } from "@/lib/actions";
import { recurrencias } from "@/lib/format";

type EventArea = { id: string; nombre: string };
type EventUnidad = { id: string; nombre: string };
type EditableEvent = Evento & { pendiente: Pendiente | null };

const weekDays = [
  { label: "Lun", value: 1 },
  { label: "Mar", value: 2 },
  { label: "Mie", value: 3 },
  { label: "Jue", value: 4 },
  { label: "Vie", value: 5 },
  { label: "Sab", value: 6 },
  { label: "Dom", value: 0 }
];

function inputDateTimeValue(date?: Date | null) {
  if (!date) return "";
  const local = new Date(date);
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset());
  return local.toISOString().slice(0, 16);
}

export function EventoEditForm({ evento, areas, unidades }: { evento: EditableEvent; areas: EventArea[]; unidades: EventUnidad[] }) {
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [isPending, startTransition] = useTransition();

  return (
    <form
      className="mt-4 space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (isPending) return;
        const formData = new FormData(event.currentTarget);
        setStatus("idle");
        startTransition(async () => {
          try {
            await updateEvento(evento.id, formData);
            setStatus("saved");
          } catch {
            setStatus("error");
          }
        });
      }}
    >
      <input name="titulo" className="control text-lg font-semibold" defaultValue={evento.titulo} required disabled={isPending} />
      <textarea name="descripcion" className="control min-h-24" defaultValue={evento.descripcion ?? ""} placeholder="Descripción" disabled={isPending} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1">
          <span className="block text-xs font-semibold uppercase text-stone-400">Inicio</span>
          <input type="datetime-local" name="inicio" className="control" defaultValue={inputDateTimeValue(evento.inicio)} required disabled={isPending} />
        </label>
        <label className="space-y-1">
          <span className="block text-xs font-semibold uppercase text-stone-400">Fin</span>
          <input type="datetime-local" name="fin" className="control" defaultValue={inputDateTimeValue(evento.fin)} disabled={isPending} />
        </label>
        <select name="areaId" className="control" defaultValue={evento.areaId ?? areas[0]?.id} required disabled={isPending}>
          {areas.map((area) => <option key={area.id} value={area.id}>{area.nombre}</option>)}
        </select>
        <select name="unidadId" className="control" defaultValue={evento.unidadId ?? ""} disabled={isPending}>
          <option value="">Sin unidad</option>
          {unidades.map((unidad) => <option key={unidad.id} value={unidad.id}>{unidad.nombre}</option>)}
        </select>
        <select name="recurrencia" className="control" defaultValue={evento.recurrencia} disabled={isPending}>
          {recurrencias.map((recurrencia) => <option key={recurrencia} value={recurrencia}>{recurrencia === "NINGUNA" ? "Sin recurrencia" : recurrencia === "SEMANAL" ? "Semanal" : "Mensual"}</option>)}
        </select>
        <select name="diaSemana" className="control" defaultValue={evento.diaSemana ?? ""} disabled={isPending}>
          <option value="">Día semanal</option>
          {weekDays.map((day) => <option key={day.value} value={day.value}>{day.label}</option>)}
        </select>
      </div>
      {evento.pendiente ? (
        <Link href={`/pendientes/${evento.pendiente.id}`} className="block rounded-md bg-stone-50 p-3 text-sm font-medium text-accent">
          Ver pendiente asociado
        </Link>
      ) : null}
      <button className="btn btn-primary w-full" disabled={isPending}>
        {isPending ? "Guardando..." : "Guardar cambios"}
      </button>
      {status === "saved" ? (
        <p role="status" className="flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800 shadow-sm">
          <CheckCircle2 size={20} />
          Cambios guardados
        </p>
      ) : null}
      {status === "error" ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700 shadow-sm">No se pudo guardar. Inténtalo de nuevo.</p> : null}
    </form>
  );
}
