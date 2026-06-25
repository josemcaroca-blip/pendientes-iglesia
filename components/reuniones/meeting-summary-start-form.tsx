"use client";

import { Area } from "@prisma/client";
import { Bot, FileText, Sparkles, UploadCloud } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

function todayValue() {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  return now.toISOString().slice(0, 10);
}

export function MeetingSummaryStartForm({ area }: { area: Pick<Area, "id" | "nombre" | "color"> }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"texto" | "pdf">("texto");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-white" style={{ backgroundColor: area.color ?? "#2f6f5e" }}>
          <Bot size={22} />
        </span>
        <div>
          <h2 className="font-bold">Crear informe desde transcripción</h2>
          <p className="text-sm text-stone-500">Pega el texto o sube un PDF. La IA prepara un borrador antes de guardar.</p>
        </div>
      </div>
      <form
        className="grid gap-3 md:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          setError("");
          const formData = new FormData(event.currentTarget);
          formData.set("areaId", area.id);
          if (mode === "texto") formData.delete("archivo");
          if (mode === "pdf") formData.set("texto", "");
          startTransition(async () => {
            const response = await fetch("/api/reuniones/resumen", {
              method: "POST",
              body: formData
            });
            const payload = await response.json();
            if (!response.ok) {
              setError(payload.error ?? "No se pudo generar el borrador del informe.");
              return;
            }
            sessionStorage.setItem(`reunionDraft:${area.id}`, JSON.stringify(payload));
            router.push(`/areas/${area.id}/reuniones/revisar`);
          });
        }}
      >
        <input name="titulo" className="control md:col-span-2" placeholder={`Título opcional, ej. Reunión ${area.nombre}`} />
        <label className="space-y-1">
          <span className="block text-xs font-semibold uppercase text-stone-400">Fecha reunión</span>
          <input name="fechaReunion" type="date" className="control" defaultValue={todayValue()} required />
        </label>
        <div className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-1 md:col-span-2">
          <button type="button" className={`flex-1 rounded-md px-3 py-2 text-sm font-semibold ${mode === "texto" ? "bg-white text-accent shadow-sm" : "text-stone-600"}`} onClick={() => setMode("texto")}>
            Pegar transcripción
          </button>
          <button type="button" className={`flex-1 rounded-md px-3 py-2 text-sm font-semibold ${mode === "pdf" ? "bg-white text-accent shadow-sm" : "text-stone-600"}`} onClick={() => setMode("pdf")}>
            Subir PDF
          </button>
        </div>
        {mode === "texto" ? (
          <label className="space-y-1 md:col-span-2">
            <span className="block text-xs font-semibold uppercase text-stone-400">Transcripción completa</span>
            <textarea
              name="texto"
              className="control min-h-44"
              placeholder="Pega aquí todo el texto de la reunión grabada. La IA preparará un borrador de informe con resumen, puntos clave, acuerdos y pendientes posibles."
              required
            />
          </label>
        ) : (
          <label className={`flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed p-5 text-center text-sm transition md:col-span-2 ${selectedFile ? "border-accent/40 bg-accent/5 text-stone-600" : "border-stone-300 bg-stone-50 text-stone-500 hover:border-accent/40"}`}>
            {selectedFile ? (
              <>
                <FileText className="mb-2 text-accent" />
                <span className="max-w-full truncate font-semibold text-ink">{selectedFile.name}</span>
                <span className="mt-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-accent shadow-sm">Cambiar PDF</span>
              </>
            ) : (
              <>
                <UploadCloud className="mb-2 text-accent" />
                <span className="font-semibold text-ink">Subir informe en PDF</span>
                <span>La IA leerá el texto y preparará el borrador.</span>
              </>
            )}
            <input
              type="file"
              name="archivo"
              accept=".pdf,application/pdf"
              className="sr-only"
              required={mode === "pdf"}
              onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
            />
          </label>
        )}
        {error ? <p className="rounded-md bg-red-50 p-3 text-sm text-red-700 md:col-span-2">{error}</p> : null}
        <button className="btn btn-primary md:col-span-2" type="submit" disabled={pending}>
          <Sparkles size={18} />
          {pending ? "Preparando borrador..." : "Revisar informe generado"}
        </button>
      </form>
    </section>
  );
}
