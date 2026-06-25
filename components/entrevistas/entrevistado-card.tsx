"use client";

import { Entrevistado, Unidad } from "@prisma/client";
import { BookOpen, BriefcaseBusiness, CalendarDays, HeartHandshake, Languages, Pencil, Phone, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { updateEntrevistado } from "@/lib/actions";
import { SaveActionForm } from "@/components/save-action-form";

type EntrevistadoConUnidad = Entrevistado & { unidad: Unidad | null; llamamiento?: string | null };

function formatInterviewDate(date: Date | null) {
  if (!date) return "Sin fecha";
  return new Intl.DateTimeFormat("es-CL", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

function dateInputValue(date: Date | null) {
  if (!date) return "";
  const local = new Date(date);
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset());
  return local.toISOString().slice(0, 10);
}

function localPhoneValue(phone: string | null) {
  if (!phone) return "";
  return phone.replace(/^\+?569/, "").replace(/\D/g, "");
}

function optionLabel(value: string | null) {
  if (!value) return "";
  if (value === "SI") return "Sí";
  if (value === "EN_PROCESO") return "En proceso";
  return value.charAt(0) + value.slice(1).toLowerCase();
}

function LevelBadge({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  const color = value === "ALTO" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : value === "MEDIO" ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-red-50 text-red-700 border-red-200";
  return <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${color}`}>{label}: {optionLabel(value)}</span>;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <span className="mb-1.5 block text-[11px] font-black uppercase tracking-wide text-stone-500">{children}</span>;
}

function EditSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-lg border border-stone-200 bg-stone-50/60 p-3">
      <legend className="px-1 text-xs font-black uppercase tracking-wide text-stone-500">{title}</legend>
      <div className="mt-2 grid gap-3 md:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function InfoTile({ title, value, icon: Icon }: { title: string; value: string | null | undefined; icon: typeof BriefcaseBusiness }) {
  if (!value) return null;
  return (
    <div className="rounded-lg border border-stone-200 bg-white p-3">
      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wide text-stone-500">
        <Icon size={14} />
        {title}
      </div>
      <p className="mt-1 text-sm font-medium leading-snug text-stone-700">{value}</p>
    </div>
  );
}

export function EntrevistadoCard({ hermano, unidades }: { hermano: EntrevistadoConUnidad; unidades: Unidad[] }) {
  const [editing, setEditing] = useState(false);

  return (
    <article className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
      <div className="h-1.5 bg-accent" />
      <div className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-accent text-base font-black text-white shadow-sm">
            {initials(hermano.nombre) || "H"}
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-lg font-black">{hermano.nombre}</h3>
            <p className="text-sm font-medium text-stone-500">{hermano.unidad?.nombre ?? "Sin unidad"}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden items-center gap-1 rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent sm:inline-flex">
            <CalendarDays size={13} />
            {formatInterviewDate(hermano.proximaEntrevista)}
          </span>
          <button
            type="button"
            className="flex h-10 w-10 items-center justify-center rounded-md border border-accent/20 bg-accent/10 text-accent hover:bg-accent hover:text-white"
            onClick={() => setEditing((value) => !value)}
            aria-label={editing ? "Cerrar edición" : "Editar hermano"}
          >
            {editing ? <X size={18} /> : <Pencil size={18} />}
          </button>
        </div>
      </div>
      <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent sm:hidden">
        <CalendarDays size={13} />
        {formatInterviewDate(hermano.proximaEntrevista)}
      </span>

      {editing ? (
        <SaveActionForm
          action={updateEntrevistado.bind(null, hermano.id)}
          className="mt-4 space-y-3"
          buttonText="Guardar cambios"
          successText="Hermano actualizado"
          buttonClassName="btn btn-primary w-full"
        >
          <input type="hidden" name="activo" value="true" />
          <EditSection title="Datos básicos">
            <label className="md:col-span-2">
              <FieldLabel>Nombre</FieldLabel>
              <input name="nombre" className="control" defaultValue={hermano.nombre} required />
            </label>
            <label>
              <FieldLabel>Unidad</FieldLabel>
              <select name="unidadId" className="control" defaultValue={hermano.unidadId ?? ""}>
                <option value="">Unidad opcional</option>
                {unidades.map((unidad) => <option key={unidad.id} value={unidad.id}>{unidad.nombre}</option>)}
              </select>
            </label>
            <label>
              <FieldLabel>Próxima entrevista</FieldLabel>
              <input name="proximaEntrevista" type="date" className="control" defaultValue={dateInputValue(hermano.proximaEntrevista)} />
            </label>
            <label>
              <FieldLabel>Teléfono</FieldLabel>
              <span className="grid grid-cols-[76px_minmax(0,1fr)] rounded-md border border-stone-200 bg-white focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
                <span className="flex min-h-11 items-center justify-center border-r border-stone-200 bg-stone-50 text-base font-semibold text-stone-600 sm:text-sm">+569</span>
                <input name="telefonoLocal" inputMode="numeric" className="min-h-11 min-w-0 rounded-r-md px-3 py-2 text-base outline-none sm:text-sm" defaultValue={localPhoneValue(hermano.telefono)} placeholder="1234 5678" />
              </span>
            </label>
            <label>
              <FieldLabel>A qué se dedica</FieldLabel>
              <input name="trabajo" className="control" defaultValue={hermano.trabajo ?? ""} />
            </label>
          </EditSection>

          <EditSection title="Perfil personal">
            <label className="md:col-span-2">
              <FieldLabel>Llamamiento actual</FieldLabel>
              <input name="llamamiento" className="control" defaultValue={hermano.llamamiento ?? ""} />
            </label>
            <label>
              <FieldLabel>Llamamientos anteriores</FieldLabel>
              <input name="llamamientosAnteriores" className="control" defaultValue={hermano.llamamientosAnteriores ?? ""} />
            </label>
            <label>
              <FieldLabel>Qué estudió</FieldLabel>
              <input name="queEstudio" className="control" defaultValue={hermano.queEstudio ?? ""} />
            </label>
            <label>
              <FieldLabel>Está estudiando</FieldLabel>
              <input name="estudios" className="control" defaultValue={hermano.estudios ?? ""} />
            </label>
            <label>
              <FieldLabel>Hobbie</FieldLabel>
              <input name="hobbie" className="control" defaultValue={hermano.hobbie ?? ""} />
            </label>
            <label>
              <FieldLabel>Idiomas</FieldLabel>
              <input name="idiomas" className="control" defaultValue={hermano.idiomas ?? ""} />
            </label>
          </EditSection>

          <EditSection title="Autosuficiencia y seguimiento">
            <label>
              <FieldLabel>Curso de finanzas personales</FieldLabel>
              <select name="cursoFinanzasPersonales" className="control" defaultValue={hermano.cursoFinanzasPersonales ?? ""}>
                <option value="">Sin registrar</option>
                <option value="SI">Sí</option>
                <option value="EN_PROCESO">En proceso</option>
                <option value="NO">No</option>
              </select>
            </label>
            <label>
              <FieldLabel>Plan familiar de autosuficiencia</FieldLabel>
              <select name="planAutosuficienciaFamiliar" className="control" defaultValue={hermano.planAutosuficienciaFamiliar ?? ""}>
                <option value="">Sin registrar</option>
                <option value="SI">Sí</option>
                <option value="EN_PROCESO">En proceso</option>
                <option value="NO">No</option>
              </select>
            </label>
            <label>
              <FieldLabel>Ven Sígueme personal y familiar</FieldLabel>
              <select name="estudioVenSigueme" className="control" defaultValue={hermano.estudioVenSigueme ?? ""}>
                <option value="">Sin evaluar</option>
                <option value="ALTO">Alto</option>
                <option value="MEDIO">Medio</option>
                <option value="BAJO">Bajo</option>
              </select>
            </label>
            <label>
              <FieldLabel>Asistencia al templo anterior</FieldLabel>
              <select name="asistenciaTemplo" className="control" defaultValue={hermano.asistenciaTemplo ?? ""}>
                <option value="">Sin evaluar</option>
                <option value="ALTO">Alto</option>
                <option value="MEDIO">Medio</option>
                <option value="BAJO">Bajo</option>
              </select>
            </label>
            <label className="md:col-span-2">
              <FieldLabel>Habilidades para autosuficiencia</FieldLabel>
              <textarea name="habilidades" className="control min-h-24" defaultValue={hermano.habilidades ?? ""} />
            </label>
            <label className="md:col-span-2">
              <FieldLabel>Notas</FieldLabel>
              <textarea name="notas" className="control min-h-24" defaultValue={hermano.notas ?? ""} />
            </label>
          </EditSection>
        </SaveActionForm>
      ) : null}

      <div className="mt-4 grid gap-2 text-sm text-stone-600 sm:grid-cols-2">
        {hermano.telefono ? <p className="flex items-center gap-2"><Phone size={16} />{hermano.telefono}</p> : null}
        {hermano.trabajo ? <p className="flex items-center gap-2 sm:col-span-2"><BriefcaseBusiness size={16} />{hermano.trabajo}</p> : null}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <LevelBadge label="Ven Sígueme" value={hermano.estudioVenSigueme} />
        <LevelBadge label="Templo" value={hermano.asistenciaTemplo} />
        {hermano.planAutosuficienciaFamiliar ? <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">Plan familiar: {optionLabel(hermano.planAutosuficienciaFamiliar)}</span> : null}
        {hermano.cursoFinanzasPersonales ? <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">Finanzas personales: {optionLabel(hermano.cursoFinanzasPersonales)}</span> : null}
      </div>

      <div className="mt-3 grid gap-2 md:grid-cols-3">
        <InfoTile title="Llamamiento actual" value={hermano.llamamiento} icon={Sparkles} />
        <InfoTile title="Llamamientos anteriores" value={hermano.llamamientosAnteriores} icon={Sparkles} />
        <InfoTile title="Qué estudió" value={hermano.queEstudio} icon={BookOpen} />
        <InfoTile title="Estudia" value={hermano.estudios} icon={BookOpen} />
        <InfoTile title="Hobbie" value={hermano.hobbie} icon={Sparkles} />
        <InfoTile title="Idiomas" value={hermano.idiomas} icon={Languages} />
        <InfoTile title="Autosuficiencia" value={hermano.habilidades} icon={HeartHandshake} />
        <InfoTile title="Notas" value={hermano.notas} icon={Pencil} />
      </div>
      </div>
    </article>
  );
}
