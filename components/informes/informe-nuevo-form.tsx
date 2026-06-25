"use client";

import { Area, Unidad } from "@prisma/client";
import { FileText, UploadCloud } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

function localDateValue(date = new Date()) {
  const local = new Date(date);
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset());
  return local.toISOString().slice(0, 10);
}

function localTimeValue(date = new Date()) {
  const local = new Date(date);
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset());
  return local.toISOString().slice(11, 16);
}

function fileSizeLabel(size: number) {
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function InformeNuevoForm({ areas, unidades }: { areas: Area[]; unidades: Unidad[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<"texto" | "archivo">("texto");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const now = new Date();

  return (
    <form
      className="space-y-4 rounded-lg border border-stone-200 bg-white p-4 shadow-sm"
      onSubmit={(event) => {
        event.preventDefault();
        setError("");
        const form = event.currentTarget;
        const formData = new FormData(form);
        startTransition(async () => {
          const response = await fetch("/api/informes/analizar", { method: "POST", body: formData });
          const payload = await response.json();
          if (!response.ok) {
            setError(payload.error ?? "No se pudo analizar el informe.");
            return;
          }
          const draft = {
            titulo: formData.get("titulo")?.toString() ?? "",
            areaId: formData.get("areaId")?.toString() ?? "",
            unidadId: formData.get("unidadId")?.toString() ?? "",
            fechaReunion: formData.get("fechaReunion")?.toString() ?? "",
            horaReunion: formData.get("horaReunion")?.toString() ?? "",
            texto: payload.texto,
            archivoUrl: payload.archivoUrl,
            archivoTipo: payload.archivoTipo,
            modo: payload.modo,
            pendientes: payload.pendientes
          };
          sessionStorage.setItem("informeDraft", JSON.stringify(draft));
          router.push("/informes/nuevo/revisar");
        });
      }}
    >
      <div className="grid gap-3 md:grid-cols-2">
        <input name="titulo" className="control md:col-span-2" placeholder="Título opcional" />
        <select name="areaId" className="control" required defaultValue={areas[0]?.id}>{areas.map((area) => <option key={area.id} value={area.id}>{area.nombre}</option>)}</select>
        <select name="unidadId" className="control" defaultValue=""><option value="">Unidad opcional</option>{unidades.map((unidad) => <option key={unidad.id} value={unidad.id}>{unidad.nombre}</option>)}</select>
        <label className="space-y-1">
          <span className="block text-xs font-semibold uppercase text-stone-400">Fecha</span>
          <input type="date" name="fechaReunion" className="control" defaultValue={localDateValue(now)} required />
        </label>
        <label className="space-y-1">
          <span className="block text-xs font-semibold uppercase text-stone-400">Hora</span>
          <input type="time" name="horaReunion" className="control" defaultValue={localTimeValue(now)} required />
        </label>
      </div>

      <div className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-1">
        <button type="button" className={`rounded-md px-3 py-2 text-sm font-semibold ${mode === "texto" ? "bg-white text-accent shadow-sm" : "text-stone-600"}`} onClick={() => setMode("texto")}>Pegar texto</button>
        <button type="button" className={`rounded-md px-3 py-2 text-sm font-semibold ${mode === "archivo" ? "bg-white text-accent shadow-sm" : "text-stone-600"}`} onClick={() => setMode("archivo")}>Subir archivo</button>
      </div>

      {mode === "texto" ? <textarea name="texto" className="control min-h-72" placeholder="Pega aquí el informe completo de la reunión..." /> : null}
      {mode === "archivo" ? (
        <label className={`flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed p-6 text-center text-sm transition ${selectedFile ? "border-accent/40 bg-accent/5 text-stone-600" : "border-stone-300 bg-stone-50 text-stone-500 hover:border-accent/40"}`}>
          {selectedFile ? (
            <>
              <FileText className="mb-2 text-accent" />
              <span className="max-w-full truncate font-semibold text-ink">{selectedFile.name}</span>
              <span>{fileSizeLabel(selectedFile.size)} · {selectedFile.name.split(".").pop()?.toUpperCase() || "ARCHIVO"}</span>
              <span className="mt-3 rounded-full bg-white px-3 py-1 text-xs font-semibold text-accent shadow-sm">Cambiar archivo</span>
            </>
          ) : (
            <>
              <UploadCloud className="mb-2 text-accent" />
              <span className="font-semibold text-ink">Subir informe</span>
              <span>.txt, .docx o .pdf</span>
            </>
          )}
          <input
            type="file"
            name="archivo"
            accept=".txt,.docx,.pdf"
            className="sr-only"
            onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
          />
        </label>
      ) : null}

      {error ? <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
      <button className="btn btn-primary w-full" disabled={pending}>{pending ? "Analizando informe..." : "Analizar informe"}</button>
    </form>
  );
}
