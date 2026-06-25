"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { deletePendiente } from "@/lib/actions";

export function DeletePendienteButton({ id }: { id: string }) {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-800">Confirmar eliminación definitiva.</p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn btn-muted" onClick={() => setConfirming(false)}>Cancelar</button>
          <form action={deletePendiente.bind(null, id)}>
            <button className="btn w-full bg-red-600 text-white">Eliminar</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <button type="button" className="btn w-full bg-red-600 text-white" onClick={() => setConfirming(true)}>
      <Trash2 size={18} />
      Eliminar
    </button>
  );
}
