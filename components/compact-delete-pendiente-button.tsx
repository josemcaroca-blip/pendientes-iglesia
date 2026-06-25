"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { deletePendienteInline } from "@/lib/actions";

export function CompactDeletePendienteButton({ id }: { id: string }) {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <div className="absolute right-0 top-full z-20 mt-2 w-[min(17rem,calc(100vw-1.5rem))] rounded-lg border border-red-100 bg-red-50 p-3 shadow-lg">
        <div className="flex items-start gap-2">
          <Trash2 size={17} className="mt-0.5 shrink-0 text-red-600" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-red-800">Eliminar pendiente?</p>
            <p className="mt-0.5 text-xs text-red-700/75">Esta acción no se puede deshacer.</p>
          </div>
        </div>
        <form action={deletePendienteInline.bind(null, id)} className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            className="btn min-h-10 border border-stone-200 bg-white px-3 text-xs text-ink hover:bg-stone-50"
            onClick={() => setConfirming(false)}
          >
            Cancelar
          </button>
          <button className="btn min-h-10 bg-red-600 px-3 text-xs text-white hover:bg-red-700">
            Borrar
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="relative flex justify-end">
      <button
        type="button"
        className="flex h-7 w-7 items-center justify-center rounded-lg border border-red-100 bg-red-50 text-red-500 shadow-sm transition hover:border-red-200 hover:bg-red-100 hover:text-red-700 sm:h-8 sm:w-8"
        aria-label="Eliminar pendiente"
        onClick={() => setConfirming(true)}
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}
