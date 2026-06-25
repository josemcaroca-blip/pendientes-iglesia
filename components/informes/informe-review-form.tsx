"use client";

import { Area, Responsable, Unidad } from "@prisma/client";
import { Plus, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

type DraftTask = {
  seleccionado: boolean;
  titulo: string;
  areaId: string;
  areaSugerida: string;
  unidadId: string;
  responsableId: string;
  responsableSugerido: string;
  fechaVencimiento: string;
  prioridad: "ALTA" | "MEDIA" | "BAJA";
  contexto?: string;
};

type Draft = {
  titulo: string;
  areaId: string;
  unidadId: string;
  fechaReunion: string;
  horaReunion?: string;
  texto: string;
  archivoUrl?: string;
  archivoTipo?: string;
  modo?: string;
  pendientes: Array<{ descripcion: string; area_sugerida?: string | null; responsable_sugerido?: string | null; fecha_sugerida?: string | null; prioridad_sugerida?: "ALTA" | "MEDIA" | "BAJA"; contexto?: string | null }>;
};

function normalizeName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function suggestedResponsableId(suggestion: string | null | undefined, responsables: Responsable[]) {
  if (!suggestion) return "";
  const normalizedSuggestion = normalizeName(suggestion);
  if (!normalizedSuggestion) return "";
  const exact = responsables.find((responsable) => normalizeName(responsable.nombre) === normalizedSuggestion);
  if (exact) return exact.id;
  const compactSuggestion = normalizedSuggestion.replace(/\s/g, "");
  const partial = responsables.find((responsable) => {
    const normalizedName = normalizeName(responsable.nombre);
    return normalizedName.includes(normalizedSuggestion) || normalizedSuggestion.includes(normalizedName) || normalizedName.replace(/\s/g, "").includes(compactSuggestion);
  });
  return partial?.id ?? "";
}

function suggestedAreaId(suggestion: string | null | undefined, areas: Area[]) {
  if (!suggestion) return "";
  const normalizedSuggestion = normalizeName(suggestion);
  if (!normalizedSuggestion) return "";
  const exact = areas.find((area) => normalizeName(area.nombre) === normalizedSuggestion);
  if (exact) return exact.id;
  const compactSuggestion = normalizedSuggestion.replace(/\s/g, "");
  const partial = areas.find((area) => {
    const normalizedName = normalizeName(area.nombre);
    return normalizedName.includes(normalizedSuggestion) || normalizedSuggestion.includes(normalizedName) || normalizedName.replace(/\s/g, "").includes(compactSuggestion);
  });
  return partial?.id ?? "";
}

export function InformeReviewForm({ areas, unidades, responsables }: { areas: Area[]; unidades: Unidad[]; responsables: Responsable[] }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [tasks, setTasks] = useState<DraftTask[]>([]);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const raw = sessionStorage.getItem("informeDraft");
    if (!raw) return;
    const parsed = JSON.parse(raw) as Draft;
    setDraft(parsed);
    setTasks(parsed.pendientes.map((item) => ({
      seleccionado: true,
      titulo: item.descripcion,
      areaId: suggestedAreaId(item.area_sugerida, areas) || parsed.areaId,
      areaSugerida: item.area_sugerida ?? "",
      unidadId: parsed.unidadId,
      responsableId: suggestedResponsableId(item.responsable_sugerido, responsables),
      responsableSugerido: item.responsable_sugerido ?? "",
      fechaVencimiento: item.fecha_sugerida ?? "",
      prioridad: item.prioridad_sugerida ?? "MEDIA",
      contexto: item.contexto ?? undefined
    })));
  }, [areas, responsables]);

  const update = (index: number, patch: Partial<DraftTask>) => setTasks((current) => current.map((task, i) => i === index ? { ...task, ...patch } : task));
  const addTask = () => setTasks((current) => [...current, { seleccionado: true, titulo: "", areaId: draft?.areaId ?? areas[0]?.id ?? "", areaSugerida: "", unidadId: draft?.unidadId ?? "", responsableId: "", responsableSugerido: "", fechaVencimiento: "", prioridad: "MEDIA" }]);
  const selectedCount = tasks.filter((task) => task.seleccionado).length;
  const modeLabel = draft?.modo === "gemini" ? "Gemini" : draft?.modo === "openai" ? "OpenAI" : draft?.modo === "claude" ? "Claude" : "modo simple";

  if (!draft) {
    return <p className="rounded-lg border border-stone-200 bg-white p-6 text-sm text-stone-500">No hay informe en revisión. Vuelve a analizar un informe.</p>;
  }

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold">{draft.titulo || "Informe en revisión"}</h2>
        <p className="mt-1 text-sm text-stone-500">
          {tasks.length} posibles pendientes detectados con {modeLabel}. {selectedCount} seleccionados para guardar.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn btn-muted min-h-9 px-3 text-sm" onClick={() => setTasks((current) => current.map((task) => ({ ...task, seleccionado: true })))}>
            Seleccionar todo
          </button>
          <button type="button" className="btn btn-muted min-h-9 px-3 text-sm" onClick={() => setTasks((current) => current.map((task) => ({ ...task, seleccionado: false })))}>
            No seleccionar ninguno
          </button>
        </div>
        <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
          La IA sólo sugiere. Nada se agrega a pendientes hasta que marques las casillas y presiones guardar.
        </p>
      </section>

      {tasks.length === 0 ? <p className="rounded-lg border border-stone-200 bg-white p-4 text-sm text-stone-500">No se detectaron pendientes claros. Puedes agregarlos manualmente.</p> : null}

      {tasks.map((task, index) => (
        <article key={index} className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
          <label className="flex min-h-11 items-start gap-3">
            <input type="checkbox" checked={task.seleccionado} onChange={(event) => update(index, { seleccionado: event.target.checked })} className="mt-3 h-4 w-4 shrink-0 accent-accent" />
            <textarea className="control min-h-20 flex-1 font-semibold" value={task.titulo} onChange={(event) => update(index, { titulo: event.target.value })} placeholder="Pendiente" />
          </label>
          <div className="mt-3 grid gap-3 md:grid-cols-5">
            <label className="space-y-1">
              <select className="control" value={task.areaId} onChange={(event) => update(index, { areaId: event.target.value })}>{areas.map((area) => <option key={area.id} value={area.id}>{area.nombre}</option>)}</select>
              {task.areaSugerida ? <span className="block text-xs text-stone-400">Categoría sugerida: {task.areaSugerida}</span> : null}
            </label>
            <select className="control" value={task.unidadId} onChange={(event) => update(index, { unidadId: event.target.value })}><option value="">Unidad</option>{unidades.map((unidad) => <option key={unidad.id} value={unidad.id}>{unidad.nombre}</option>)}</select>
            <label className="space-y-1">
              <select className="control" value={task.responsableId} onChange={(event) => update(index, { responsableId: event.target.value })}><option value="">Responsable</option>{responsables.map((responsable) => <option key={responsable.id} value={responsable.id}>{responsable.nombre}</option>)}</select>
              {task.responsableSugerido && !task.responsableId ? <span className="block text-xs text-stone-400">Sugerido: {task.responsableSugerido}</span> : null}
            </label>
            <input type="date" className="control" value={task.fechaVencimiento} onChange={(event) => update(index, { fechaVencimiento: event.target.value })} />
            <select className="control" value={task.prioridad} onChange={(event) => update(index, { prioridad: event.target.value as DraftTask["prioridad"] })}><option value="ALTA">Alta</option><option value="MEDIA">Media</option><option value="BAJA">Baja</option></select>
          </div>
          {task.contexto ? <p className="mt-3 text-xs text-stone-400">{task.contexto}</p> : null}
        </article>
      ))}

      {error ? <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
      <div className="flex flex-col gap-3 sm:flex-row">
        <button className="btn btn-muted" type="button" onClick={addTask}><Plus size={18} />Agregar otro</button>
        <button
          className="btn btn-primary flex-1"
          disabled={pending || selectedCount === 0}
          onClick={() => {
            setError("");
            startTransition(async () => {
              const response = await fetch("/api/informes", {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ ...draft, pendientes: tasks })
              });
              const payload = await response.json();
              if (!response.ok) {
                setError(payload.error ?? "No se pudo guardar el informe.");
                return;
              }
              sessionStorage.removeItem("informeDraft");
              router.push(`/informes/${payload.id}`);
            });
          }}
        >
          <Save size={18} />
          {pending ? "Guardando..." : "Guardar seleccionados"}
        </button>
      </div>
    </div>
  );
}
