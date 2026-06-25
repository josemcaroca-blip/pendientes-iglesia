"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { deleteAreaWithStatus } from "@/lib/actions";

type DeleteStatus =
  | { type: "idle" }
  | { type: "blocked"; message: string }
  | { type: "error"; message: string };

export function CategoryDeleteButton({ id }: { id: string }) {
  const [confirming, setConfirming] = useState(false);
  const [status, setStatus] = useState<DeleteStatus>({ type: "idle" });
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    if (isPending) return;
    startTransition(async () => {
      try {
        const result = await deleteAreaWithStatus(id);
        if (result.status === "blocked") {
          const items = [
            result.pendientes ? `${result.pendientes} pendientes` : "",
            result.eventos ? `${result.eventos} eventos` : "",
            result.informes ? `${result.informes} informes` : "",
            result.responsables ? `${result.responsables} responsables` : ""
          ].filter(Boolean).join(", ");
          setStatus({ type: "blocked", message: `No se puede eliminar: tiene ${items}.` });
          setConfirming(false);
        } else if (result.status === "missing") {
          setStatus({ type: "error", message: "La categoría ya no existe." });
          setConfirming(false);
        }
      } catch {
        setStatus({ type: "error", message: "No se pudo eliminar." });
        setConfirming(false);
      }
    });
  }

  if (confirming) {
    return (
      <div className="flex flex-col items-end gap-1">
        <div className="flex items-center gap-1">
          <button type="button" className="h-7 rounded-full px-1.5 text-[10px] font-semibold text-stone-500" onClick={() => setConfirming(false)}>
            No
          </button>
          <button type="button" className="h-7 rounded-full bg-red-600 px-2 text-[10px] font-bold text-white disabled:opacity-60" disabled={isPending} onClick={handleDelete}>
            {isPending ? "..." : "Borrar"}
          </button>
        </div>
        {status.type !== "idle" ? <p className="max-w-40 text-right text-[11px] font-semibold text-red-700">{status.message}</p> : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        className="flex h-7 w-7 items-center justify-center rounded-full text-stone-300 transition hover:bg-red-50 hover:text-red-600"
        aria-label="Eliminar categoría"
        onClick={() => {
          setStatus({ type: "idle" });
          setConfirming(true);
        }}
      >
        <Trash2 size={14} />
      </button>
      {status.type !== "idle" ? <p className="max-w-40 text-right text-[11px] font-semibold text-red-700">{status.message}</p> : null}
    </div>
  );
}
