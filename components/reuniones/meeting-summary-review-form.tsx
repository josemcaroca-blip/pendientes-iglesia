"use client";

import { Area } from "@prisma/client";
import { FileText, ImagePlus, Plus, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";

type Draft = {
  areaId: string;
  areaNombre: string;
  titulo: string;
  fechaReunion: string;
  texto: string;
  summary: {
    titulo: string;
    resumen: string;
    puntos_clave: string[];
    acuerdos: string[];
    pendientes: string[];
  };
};

type ListKey = "puntos_clave" | "acuerdos" | "pendientes";

const labels: Record<ListKey, string> = {
  puntos_clave: "Puntos clave",
  acuerdos: "Acuerdos",
  pendientes: "Pendientes posibles"
};

function normalizeList(values: string[]) {
  return values.map((value) => value.trim()).filter(Boolean);
}

export function MeetingSummaryReviewForm({ area }: { area: Pick<Area, "id" | "nombre" | "color"> }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const storageKey = useMemo(() => `reunionDraft:${area.id}`, [area.id]);

  useEffect(() => {
    const raw = sessionStorage.getItem(storageKey);
    if (!raw) return;
    setDraft(JSON.parse(raw) as Draft);
  }, [storageKey]);

  const updateSummary = (patch: Partial<Draft["summary"]>) => {
    setDraft((current) => current ? { ...current, summary: { ...current.summary, ...patch } } : current);
  };

  const updateList = (key: ListKey, index: number, value: string) => {
    setDraft((current) => {
      if (!current) return current;
      const next = [...current.summary[key]];
      next[index] = value;
      return { ...current, summary: { ...current.summary, [key]: next } };
    });
  };

  const addListItem = (key: ListKey) => {
    setDraft((current) => current ? { ...current, summary: { ...current.summary, [key]: [...current.summary[key], ""] } } : current);
  };

  const removeListItem = (key: ListKey, index: number) => {
    setDraft((current) => {
      if (!current) return current;
      return { ...current, summary: { ...current.summary, [key]: current.summary[key].filter((_, itemIndex) => itemIndex !== index) } };
    });
  };

  if (!draft) {
    return (
      <div className="rounded-lg border border-stone-200 bg-white p-6 text-sm text-stone-500">
        No hay un informe generado para revisar. Vuelve a pegar una transcripción.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
        <p className="font-bold">Borrador generado. Revisa antes de guardar.</p>
        <p className="mt-1">Nada se guarda todavía. Corrige lo necesario y al final guarda el informe para verlo en la web.</p>
      </section>

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          setError("");
          const form = event.currentTarget;
          const formData = new FormData(form);
          const summary = {
            ...draft.summary,
            puntos_clave: normalizeList(draft.summary.puntos_clave),
            acuerdos: normalizeList(draft.summary.acuerdos),
            pendientes: normalizeList(draft.summary.pendientes)
          };
          formData.set("areaId", area.id);
          formData.set("titulo", summary.titulo);
          formData.set("fechaReunion", draft.fechaReunion);
          formData.set("texto", draft.texto);
          formData.set("summary", JSON.stringify(summary));
          startTransition(async () => {
            const response = await fetch("/api/reuniones", { method: "POST", body: formData });
            const payload = await response.json();
            if (!response.ok) {
              setError(payload.error ?? "No se pudo guardar el informe.");
              return;
            }
            sessionStorage.removeItem(storageKey);
            router.push(`/informes/${payload.id}?guardado=ok`);
          });
        }}
      >
        <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-white" style={{ backgroundColor: area.color ?? "#2f6f5e" }}>
              <FileText size={22} />
            </span>
            <div>
              <h2 className="font-bold">Informe revisable</h2>
              <p className="text-sm text-stone-500">{area.nombre} · {draft.fechaReunion}</p>
            </div>
          </div>

          <div className="grid gap-3">
            <label className="space-y-1">
              <span className="block text-xs font-semibold uppercase text-stone-400">Título del informe</span>
              <input
                className="control"
                value={draft.summary.titulo}
                onChange={(event) => updateSummary({ titulo: event.target.value })}
              />
            </label>
            <label className="space-y-1">
              <span className="block text-xs font-semibold uppercase text-stone-400">Resumen</span>
              <textarea
                className="control min-h-36"
                value={draft.summary.resumen}
                onChange={(event) => updateSummary({ resumen: event.target.value })}
              />
            </label>
          </div>
        </section>

        {(["puntos_clave", "acuerdos", "pendientes"] as ListKey[]).map((key) => (
          <section key={key} className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="font-bold">{labels[key]}</h3>
              <button type="button" className="btn btn-muted min-h-9 px-3 text-xs" onClick={() => addListItem(key)}>
                <Plus size={16} />
                Agregar
              </button>
            </div>
            <div className="space-y-2">
              {draft.summary[key].map((item, index) => (
                <div key={`${key}-${index}`} className="grid grid-cols-[1fr_auto] gap-2">
                  <textarea
                    className="control min-h-12 resize-y text-sm"
                    value={item}
                    onChange={(event) => updateList(key, index, event.target.value)}
                    placeholder={`Agregar ${labels[key].toLowerCase()}`}
                  />
                  <button type="button" className="flex h-12 w-12 items-center justify-center rounded-md border border-red-100 bg-red-50 text-red-600" onClick={() => removeListItem(key, index)} aria-label="Eliminar punto">
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
              {draft.summary[key].length === 0 ? <p className="rounded-md bg-stone-50 p-3 text-sm text-stone-500">Sin elementos. Puedes agregar uno si corresponde.</p> : null}
            </div>
          </section>
        ))}

        <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
          <label className="rounded-lg border border-dashed border-stone-300 bg-stone-50 p-4 text-sm text-stone-600 block">
            <span className="flex items-center gap-2 font-bold text-ink"><ImagePlus size={18} />Foto de la reunión</span>
            <span className="mt-1 block text-xs text-stone-500">Opcional, si quieres asociar una foto al informe final.</span>
            <input name="foto" type="file" accept="image/*" className="mt-3 block w-full text-sm" />
          </label>
        </section>

        {error ? <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
        <button className="btn btn-primary w-full" type="submit" disabled={pending}>
          <Save size={18} />
          {pending ? "Guardando..." : "Guardar"}
        </button>
      </form>
    </div>
  );
}
