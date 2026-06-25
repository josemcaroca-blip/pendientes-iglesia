"use client";

import { Area } from "@prisma/client";
import { Plus, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { MeetingSummary } from "@/lib/informes";

type ListKey = "puntos_clave" | "acuerdos" | "pendientes";

const labels: Record<ListKey, string> = {
  puntos_clave: "Puntos clave",
  acuerdos: "Acuerdos",
  pendientes: "Pendientes posibles"
};

function normalizeList(values: string[]) {
  return values.map((value) => value.trim()).filter(Boolean);
}

export function MeetingSummaryEditForm({
  informeId,
  area,
  areas,
  initialSummary,
  backHref
}: {
  informeId: string;
  area: Pick<Area, "id" | "nombre" | "color">;
  areas: Pick<Area, "id" | "nombre" | "color">[];
  initialSummary: MeetingSummary;
  backHref: string;
}) {
  const router = useRouter();
  const [summary, setSummary] = useState(initialSummary);
  const [areaId, setAreaId] = useState(area.id ?? areas[0]?.id ?? "");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const updateList = (key: ListKey, index: number, value: string) => {
    setSummary((current) => {
      const next = [...current[key]];
      next[index] = value;
      return { ...current, [key]: next };
    });
  };

  const addListItem = (key: ListKey) => {
    setSummary((current) => ({ ...current, [key]: [...current[key], ""] }));
  };

  const removeListItem = (key: ListKey, index: number) => {
    setSummary((current) => ({ ...current, [key]: current[key].filter((_, itemIndex) => itemIndex !== index) }));
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        setError("");
        const cleaned = {
          ...summary,
          puntos_clave: normalizeList(summary.puntos_clave),
          acuerdos: normalizeList(summary.acuerdos),
          pendientes: normalizeList(summary.pendientes)
        };
        startTransition(async () => {
          const response = await fetch(`/api/reuniones/${informeId}`, {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ titulo: cleaned.titulo, areaId, summary: cleaned })
          });
          const payload = await response.json();
          if (!response.ok) {
            setError(payload.error ?? "No se pudo guardar la edición.");
            return;
          }
          router.push(`/informes/${informeId}?volver=${encodeURIComponent(backHref)}&editado=ok`);
        });
      }}
    >
      <section className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-bold">Editando informe guardado.</p>
        <p className="mt-1">Si este informe tenía PDF, al guardar la edición tendrás que generarlo nuevamente para que quede actualizado.</p>
      </section>

      <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-stone-500">
          <span>Editar título, categoría y resumen.</span>
          <span className="rounded-full px-2 py-1 text-xs font-bold" style={{ backgroundColor: `${area.color ?? "#2f6f5e"}18`, color: area.color ?? "#2f6f5e" }}>
            Actual: {area.nombre}
          </span>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="space-y-1 md:col-span-2">
            <span className="block text-xs font-semibold uppercase text-stone-400">Título del informe</span>
            <input className="control" value={summary.titulo} onChange={(event) => setSummary((current) => ({ ...current, titulo: event.target.value }))} />
          </label>
          <label className="space-y-1 md:col-span-2">
            <span className="block text-xs font-semibold uppercase text-stone-400">Categoría / área</span>
            <select className="control" value={areaId} onChange={(event) => setAreaId(event.target.value)}>
              {areas.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 md:col-span-2">
            <span className="block text-xs font-semibold uppercase text-stone-400">Resumen</span>
            <textarea className="control min-h-40" value={summary.resumen} onChange={(event) => setSummary((current) => ({ ...current, resumen: event.target.value }))} />
          </label>
        </div>
      </section>

      {(["puntos_clave", "acuerdos", "pendientes"] as ListKey[]).map((key) => (
        <section key={key} className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-bold">{labels[key]}</h2>
            <button type="button" className="btn btn-muted min-h-9 px-3 text-xs" onClick={() => addListItem(key)}>
              <Plus size={16} />
              Agregar
            </button>
          </div>
          <div className="space-y-2">
            {summary[key].map((item, index) => (
              <div key={`${key}-${index}`} className="grid grid-cols-[1fr_auto] gap-2">
                <textarea className="control min-h-12 resize-y text-sm" value={item} onChange={(event) => updateList(key, index, event.target.value)} />
                <button type="button" className="flex h-12 w-12 items-center justify-center rounded-md border border-red-100 bg-red-50 text-red-600" onClick={() => removeListItem(key, index)} aria-label="Eliminar punto">
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
            {summary[key].length === 0 ? <p className="rounded-md bg-stone-50 p-3 text-sm text-stone-500">Sin elementos.</p> : null}
          </div>
        </section>
      ))}

      {error ? <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
      <button className="btn btn-primary w-full" type="submit" disabled={pending}>
        <Save size={18} />
        {pending ? "Guardando..." : "Guardar cambios"}
      </button>
    </form>
  );
}
