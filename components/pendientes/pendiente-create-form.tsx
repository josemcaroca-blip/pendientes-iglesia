"use client";

import { Area, Responsable, Unidad } from "@prisma/client";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { useFormStatus } from "react-dom";
import { createPendiente } from "@/lib/actions";
import { prioridadLabels } from "@/lib/format";

type ResponsableOption = Pick<Responsable, "id" | "nombre" | "areaId" | "global">;

function todayInputValue() {
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  return today.toISOString().slice(0, 10);
}

function SavePendienteButton({ compact = false }: { compact?: boolean }) {
  const { pending } = useFormStatus();

  return (
    <button className={`${compact ? "lg:col-span-2" : "lg:col-span-3"} btn btn-primary h-full min-h-12 self-end`} disabled={pending} aria-busy={pending}>
      <Plus size={18} />
      <span>{pending ? "Guardando..." : "Guardar"}</span>
    </button>
  );
}

export function PendienteCreateForm({ areas, unidades, responsables, returnHref }: { areas: Area[]; unidades: Unidad[]; responsables: ResponsableOption[]; returnHref?: string }) {
  const [areaId, setAreaId] = useState(areas[0]?.id ?? "");
  const [responsableId, setResponsableId] = useState("");
  const [hora, setHora] = useState("");
  const [fecha] = useState(() => todayInputValue());
  const addingResponsable = responsableId === "__nuevo__";
  const singleArea = areas.length === 1;

  const responsablesDisponibles = useMemo(() => {
    return responsables.filter((responsable) => responsable.global || responsable.nombre === "Jose Caroca" || responsable.areaId === areaId);
  }, [areaId, responsables]);

  return (
    <form action={createPendiente} className="grid gap-3 lg:grid-cols-12">
      {returnHref ? <input type="hidden" name="volver" value={returnHref} /> : null}
      <input name="titulo" className="control lg:col-span-12" placeholder="Llamar a..., Coordinar..., Revisar..." required />
      {singleArea ? (
        <input type="hidden" name="areaId" value={areaId} />
      ) : (
        <select
          name="areaId"
          className="control lg:col-span-3"
          required
          value={areaId}
          onChange={(event) => {
            setAreaId(event.target.value);
            setResponsableId("");
          }}
        >
          {areas.map((area) => <option key={area.id} value={area.id}>{area.nombre}</option>)}
        </select>
      )}
      <select name="responsableId" className={`control ${singleArea ? "lg:col-span-4" : "lg:col-span-3"}`} value={responsableId} onChange={(event) => setResponsableId(event.target.value)}>
        <option value="">Responsable</option>
        {responsablesDisponibles.map((responsable) => <option key={responsable.id} value={responsable.id}>{responsable.nombre}</option>)}
        <option value="__nuevo__">Agregar responsable...</option>
      </select>
      <label className={`space-y-1 ${singleArea ? "lg:col-span-5" : "lg:col-span-4"}`}>
        <span className="block text-xs font-semibold uppercase text-stone-400">Fecha y hora</span>
        <span className="grid grid-cols-[minmax(0,1fr)_112px] gap-2">
          <input type="date" name="fechaVencimientoFecha" className="control" defaultValue={fecha} aria-label="Fecha límite" />
          <input
            type="text"
            name="fechaVencimientoHora"
            className="control px-2"
            inputMode="numeric"
            placeholder="20:30"
            value={hora}
            maxLength={5}
            aria-label="Hora límite"
            onChange={(event) => {
              const digits = event.target.value.replace(/\D/g, "").slice(0, 4);
              setHora(digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits);
            }}
          />
        </span>
      </label>
      <SavePendienteButton compact={!singleArea} />
      {addingResponsable ? (
        <input
          name="nuevoResponsableNombre"
          className="control lg:col-span-12"
          placeholder="Nombre del nuevo responsable"
          required
        />
      ) : null}
      <details className="lg:col-span-12">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-accent">Más detalles</summary>
        <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <textarea name="descripcion" className="control md:col-span-2" placeholder="Descripción" />
          <select name="unidadId" className="control" defaultValue=""><option value="">Unidad</option>{unidades.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}</select>
          <select name="prioridad" className="control" defaultValue="MEDIA">{Object.entries(prioridadLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        </div>
      </details>
    </form>
  );
}
