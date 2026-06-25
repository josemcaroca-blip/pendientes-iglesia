"use client";

import { CheckCircle2, Plus } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { createAreaWithStatus } from "@/lib/actions";

type Status = "idle" | "created" | "duplicate" | "error";

export function CategoryCreateForm({ ambito }: { ambito: "IGLESIA" | "PERSONAL" }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [isPending, startTransition] = useTransition();

  return (
    <form
      ref={formRef}
      className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]"
      onSubmit={(event) => {
        event.preventDefault();
        if (isPending) return;
        const formData = new FormData(event.currentTarget);
        setStatus("idle");
        startTransition(async () => {
          try {
            const result = await createAreaWithStatus(formData);
            setStatus(result.status);
            if (result.status === "created") formRef.current?.reset();
          } catch {
            setStatus("error");
          }
        });
      }}
    >
      <input type="hidden" name="ambito" value={ambito} />
      <input name="nombre" className="control" placeholder="Nombre de categoría" required disabled={isPending} />
      <button className="btn btn-primary" disabled={isPending}>
        <Plus size={18} />
        {isPending ? "Guardando..." : "Guardar"}
      </button>
      {status === "created" ? (
        <p role="status" className="flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800 shadow-sm sm:col-span-2">
          <CheckCircle2 size={20} />
          Categoría guardada
        </p>
      ) : null}
      {status === "duplicate" ? <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-800 shadow-sm sm:col-span-2">Esa categoría ya existe. No se volvió a crear.</p> : null}
      {status === "error" ? <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700 shadow-sm sm:col-span-2">No se pudo guardar. Inténtalo de nuevo.</p> : null}
    </form>
  );
}
