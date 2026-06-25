"use client";

import { CalendarDays, CheckCircle2, ImagePlus, Sparkles, UploadCloud } from "lucide-react";
import { useState, useTransition } from "react";

type DetectedInterview = {
  nombre: string;
  fecha?: string | null;
  hora?: string | null;
  unidad?: string | null;
  notas?: string | null;
};

export function UploadInterviewsForm() {
  const [preview, setPreview] = useState<string | null>(null);
  const [items, setItems] = useState<DetectedInterview[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <section className="overflow-hidden rounded-lg border border-accent/20 bg-white shadow-sm">
      <div className="border-b border-accent/10 bg-gradient-to-r from-accent/12 via-white to-white p-4">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-md bg-accent text-white shadow-sm">
            <ImagePlus size={23} />
          </span>
          <div>
            <h2 className="text-xl font-black leading-tight">Subir entrevistas</h2>
            <p className="mt-0.5 text-sm font-medium text-stone-600">Carga una imagen con entrevistas agendadas para que la IA las reconozca.</p>
          </div>
        </div>
      </div>

      <form
        className="space-y-4 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          setError(null);
          setItems([]);
          startTransition(async () => {
            try {
              const response = await fetch("/api/entrevistas/imagen", { method: "POST", body: formData });
              if (!response.ok) throw new Error("No se pudo analizar la imagen.");
              const data = (await response.json()) as { entrevistas: DetectedInterview[] };
              setItems(data.entrevistas ?? []);
            } catch (caught) {
              setError(caught instanceof Error ? caught.message : "No se pudo analizar la imagen.");
            }
          });
        }}
      >
        <label className="block rounded-lg border border-dashed border-stone-300 bg-stone-50/70 p-4">
          <span className="flex items-center gap-2 text-sm font-black text-ink">
            <UploadCloud size={18} />
            Imagen de entrevistas agendadas
          </span>
          <input
            type="file"
            name="imagen"
            accept="image/*"
            className="mt-3 block w-full text-sm text-stone-600 file:mr-3 file:rounded-md file:border-0 file:bg-accent file:px-3 file:py-2 file:text-sm file:font-bold file:text-white"
            required
            onChange={(event) => {
              const file = event.target.files?.[0];
              setPreview(file ? URL.createObjectURL(file) : null);
            }}
          />
        </label>

        {preview ? <img src={preview} alt="Previsualización de entrevistas" className="max-h-72 w-full rounded-lg border border-stone-200 object-contain" /> : null}

        <button className="btn btn-primary min-h-12 w-full" disabled={isPending}>
          <Sparkles size={18} />
          {isPending ? "Analizando..." : "Reconocer entrevistas"}
        </button>
      </form>

      {error ? <p className="mx-4 mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p> : null}

      {items.length > 0 ? (
        <div className="border-t border-stone-100 p-4">
          <div className="mb-3 flex items-center gap-2">
            <CheckCircle2 size={18} className="text-accent" />
            <h3 className="font-black">Entrevistas detectadas</h3>
          </div>
          <div className="space-y-2">
            {items.map((item, index) => (
              <article key={`${item.nombre}-${index}`} className="rounded-lg border border-stone-200 bg-stone-50/60 p-3">
                <p className="font-black text-ink">{item.nombre}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-stone-600">
                  {item.fecha ? <span className="inline-flex items-center gap-1"><CalendarDays size={14} />{item.fecha}{item.hora ? `, ${item.hora}` : ""}</span> : null}
                  {item.unidad ? <span>{item.unidad}</span> : null}
                </p>
                {item.notas ? <p className="mt-1 text-sm text-stone-500">{item.notas}</p> : null}
              </article>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
