"use client";

import { Area } from "@prisma/client";
import { X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { quickCreatePendiente } from "@/lib/actions";

export function QuickAdd({ areas, trigger }: { areas: Area[]; trigger: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const hiddenPrefixes = ["/pendientes", "/entrevistas", "/calendario", "/informes", "/responsables", "/areas", "/ambitos", "/unidades", "/ajustes"];
  const hidden = hiddenPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  if (hidden) return null;

  return (
    <>
      <span onClick={() => setOpen(true)}>{trigger}</span>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-end bg-ink/30 p-3 sm:items-center sm:justify-center">
          <form
            ref={formRef}
            action={(formData) => {
              startTransition(async () => {
                await quickCreatePendiente(formData);
                formRef.current?.reset();
                setOpen(false);
              });
            }}
            className="w-full rounded-lg bg-white p-4 shadow-soft sm:max-w-md"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold">Agregar pendiente</h2>
              <button type="button" className="flex h-10 w-10 items-center justify-center rounded-md hover:bg-stone-50" onClick={() => setOpen(false)} aria-label="Cerrar">
                <X size={20} />
              </button>
            </div>
            <input name="titulo" className="control" placeholder="Que hay que resolver?" autoFocus required onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.form?.requestSubmit();
            }} />
            <select name="areaId" className="control mt-3" required defaultValue={areas[0]?.id}>
              {areas.map((area) => <option key={area.id} value={area.id}>{area.nombre}</option>)}
            </select>
            <button className="btn btn-primary mt-4 w-full" disabled={pending}>{pending ? "Guardando..." : "Guardar"}</button>
          </form>
        </div>
      ) : null}
    </>
  );
}
