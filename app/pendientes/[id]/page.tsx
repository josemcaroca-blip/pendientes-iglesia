import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Circle, Clock, FileText, Pencil, UserRound } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { addSeguimiento, agendarPendiente, setPendienteEstado, updatePendiente } from "@/lib/actions";
import { estadoLabel, estados, estadoLabels, formatDateTime, inputDateValue, prioridades, prioridadLabel, prioridadLabels } from "@/lib/format";
import { DeletePendienteButton } from "@/components/delete-pendiente-button";
import { BackLink } from "@/components/back-link";
import { SaveActionForm } from "@/components/save-action-form";

function inputDateTimeValue(date?: Date | null) {
  if (!date) return "";
  const local = new Date(date);
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset());
  return local.toISOString().slice(0, 16);
}

function inputTimeValue(date?: Date | null) {
  return inputDateTimeValue(date).slice(11, 16);
}

function priorityClass(value: string) {
  if (value === "ALTA") return "border-red-200 bg-red-50 text-red-700";
  if (value === "BAJA") return "border-stone-200 bg-stone-50 text-stone-600";
  return "border-amber-200 bg-amber-50 text-amber-700";
}

export default async function PendienteDetailPage({ params }: { params: { id: string } }) {
  const [pendiente, areas, unidades, responsables] = await Promise.all([
    prisma.pendiente.findUnique({ where: { id: params.id }, include: { area: true, unidad: true, responsable: true, origenInforme: true, seguimientos: { orderBy: { createdAt: "desc" } }, eventos: true } }),
    prisma.area.findMany({ where: { activo: true }, orderBy: { orden: "asc" } }),
    prisma.unidad.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } }),
    prisma.responsable.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } })
  ]);
  if (!pendiente) notFound();

  const completed = pendiente.estado === "COMPLETADO";
  const nextState = completed ? "PENDIENTE" : "COMPLETADO";

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <header className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <span className={`chip border ${priorityClass(pendiente.prioridad)}`}>{prioridadLabel(pendiente.prioridad)}</span>
          <BackLink href={`/areas/${pendiente.areaId}`} />
        </div>

        <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
          <div className="grid grid-cols-[44px_minmax(0,1fr)] gap-2">
            <form action={setPendienteEstado.bind(null, pendiente.id, nextState)}>
              <button className={`flex h-10 w-10 items-center justify-center rounded-full ${completed ? "text-accent" : "text-stone-300"}`} aria-label={completed ? "Reabrir pendiente" : "Completar pendiente"}>
                {completed ? <CheckCircle2 size={29} /> : <Circle size={29} />}
              </button>
            </form>
            <div className="min-w-0">
              <h1 className={`text-2xl font-bold leading-tight tracking-tight ${completed ? "text-stone-400 line-through" : "text-ink"}`}>{pendiente.titulo}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-stone-500">
                <span className="chip border-stone-200 bg-white" style={{ borderColor: pendiente.area.color ?? undefined }}>
                  <span className="mr-1.5 h-2 w-2 rounded-full" style={{ backgroundColor: pendiente.area.color ?? "#2f6f5e" }} />
                  {pendiente.area.nombre}
                </span>
                <span>{estadoLabel(pendiente.estado)}</span>
              </div>
            </div>
          </div>
        </section>
      </header>

      <section className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-stone-200 bg-white p-3">
          <p className="flex items-center gap-1 text-xs font-semibold uppercase text-stone-400"><Clock size={13} />Vence</p>
          <p className="mt-1 text-sm font-semibold">{pendiente.fechaVencimiento ? formatDateTime(pendiente.fechaVencimiento) : "Sin fecha"}</p>
        </div>
        <div className="rounded-lg border border-stone-200 bg-white p-3">
          <p className="flex items-center gap-1 text-xs font-semibold uppercase text-stone-400"><UserRound size={13} />Responsable</p>
          <p className="mt-1 truncate text-sm font-semibold">{pendiente.responsable?.nombre ?? "Sin responsable"}</p>
        </div>
        <div className="rounded-lg border border-stone-200 bg-white p-3">
          <p className="text-xs font-semibold uppercase text-stone-400">Creado</p>
          <p className="mt-1 text-sm font-semibold">{formatDateTime(pendiente.createdAt)}</p>
        </div>
        <div className="rounded-lg border border-stone-200 bg-white p-3">
          <p className="text-xs font-semibold uppercase text-stone-400">Unidad</p>
          <p className="mt-1 truncate text-sm font-semibold">{pendiente.unidad?.nombre ?? "Sin unidad"}</p>
        </div>
      </section>

      {pendiente.descripcion ? (
        <section className="rounded-lg border border-stone-200 bg-white p-4">
          <p className="text-sm leading-relaxed text-stone-700">{pendiente.descripcion}</p>
        </section>
      ) : null}

      <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
        <h2 className="font-semibold">Seguimiento</h2>
        <SaveActionForm
          action={addSeguimiento.bind(null, pendiente.id)}
          className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]"
          buttonText="Agregar"
          pendingText="Agregando..."
          successText="Nota agregada y guardada"
          resetOnSuccess
        >
          <input name="nota" className="control" placeholder="Agregar nota rápida" required />
        </SaveActionForm>
        <div className="mt-4 space-y-2">
          {pendiente.seguimientos.slice(0, 4).map((item) => (
            <div key={item.id} className="rounded-md bg-stone-50 p-3">
              <p className="text-sm">{item.nota}</p>
              <p className="mt-1 text-xs text-stone-400">{formatDateTime(item.createdAt)}</p>
            </div>
          ))}
          {pendiente.seguimientos.length === 0 ? <p className="text-sm text-stone-500">Aún no hay notas.</p> : null}
        </div>
      </section>

      <details className="rounded-lg border border-accent/30 bg-white p-4 shadow-sm">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-center gap-2 rounded-md bg-accent px-4 font-semibold text-white shadow-sm transition hover:bg-accent-dark">
          <Pencil size={18} />
          Editar pendiente
        </summary>
        <SaveActionForm
          action={updatePendiente.bind(null, pendiente.id)}
          className="mt-3 space-y-3"
          buttonText="Guardar cambios"
          successText="Pendiente guardado correctamente"
        >
          <input name="titulo" className="control font-semibold" defaultValue={pendiente.titulo} required />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 sm:col-span-2">
              <span className="block text-xs font-semibold uppercase text-stone-400">Categoría</span>
              <select name="areaId" className="control" defaultValue={pendiente.areaId}>
                {areas.map((area) => <option key={area.id} value={area.id}>{area.nombre}</option>)}
              </select>
            </label>
            <select name="estado" className="control" defaultValue={pendiente.estado}>{estados.map((estado) => <option key={estado} value={estado}>{estadoLabels[estado]}</option>)}</select>
            <select name="prioridad" className="control" defaultValue={pendiente.prioridad}>{prioridades.map((prioridad) => <option key={prioridad} value={prioridad}>{prioridadLabels[prioridad]}</option>)}</select>
            <select name="responsableId" className="control" defaultValue={pendiente.responsableId ?? ""}><option value="">Sin responsable</option>{responsables.map((responsable) => <option key={responsable.id} value={responsable.id}>{responsable.nombre}</option>)}</select>
            <div className="grid gap-2 sm:grid-cols-[1fr_150px]">
              <label className="space-y-1">
                <span className="block text-xs font-semibold uppercase text-stone-400">Fecha límite</span>
                <input type="date" name="fechaVencimientoFecha" className="control" defaultValue={inputDateValue(pendiente.fechaVencimiento)} />
              </label>
              <label className="space-y-1">
                <span className="block text-xs font-semibold uppercase text-stone-400">Hora</span>
                <input type="time" name="fechaVencimientoHora" className="control" defaultValue={inputTimeValue(pendiente.fechaVencimiento)} />
              </label>
            </div>
          </div>
          <textarea name="descripcion" className="control min-h-24" defaultValue={pendiente.descripcion ?? ""} placeholder="Descripción" />
          <details>
            <summary className="flex min-h-10 cursor-pointer items-center text-sm font-medium text-stone-500">Opciones avanzadas</summary>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <select name="unidadId" className="control" defaultValue={pendiente.unidadId ?? ""}><option value="">Sin unidad</option>{unidades.map((unidad) => <option key={unidad.id} value={unidad.id}>{unidad.nombre}</option>)}</select>
              <input type="date" name="proximaRevision" className="control" defaultValue={inputDateValue(pendiente.proximaRevision)} aria-label="Próxima revisión" />
              <label className="tap-check"><input type="checkbox" name="recordatorio" defaultChecked={pendiente.recordatorio} /> Agendar / recordar</label>
            </div>
          </details>
        </SaveActionForm>
      </details>

      <details className="rounded-lg border border-stone-200 bg-white p-4">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-stone-700">Calendario y origen</summary>
        <div className="mt-3 space-y-3">
          {pendiente.origenInforme ? (
            <Link href={`/informes/${pendiente.origenInforme.id}`} className="flex items-center gap-2 rounded-md bg-stone-50 p-3 text-sm font-medium text-accent">
              <FileText size={16} />
              {pendiente.origenInforme.titulo ?? "Informe de reunión"}
            </Link>
          ) : null}
          <SaveActionForm
            action={agendarPendiente.bind(null, pendiente.id)}
            className="space-y-2"
            buttonText="Agendar"
            pendingText="Agendando..."
            successText="Actividad agregada al calendario"
            buttonClassName="btn btn-muted w-full"
          >
            <label className="block text-xs font-semibold uppercase text-stone-400">
              Fecha y hora
              <input type="datetime-local" name="inicio" className="control mt-1" defaultValue={inputDateTimeValue(pendiente.fechaVencimiento)} />
            </label>
          </SaveActionForm>
        </div>
      </details>

      <details className="rounded-lg border border-red-100 bg-red-50 p-4">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-red-700">Eliminar</summary>
        <div className="mt-3">
          <DeletePendienteButton id={pendiente.id} />
        </div>
      </details>
    </div>
  );
}
