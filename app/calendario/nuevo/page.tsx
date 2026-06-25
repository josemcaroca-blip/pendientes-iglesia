import { redirect } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";
import { SaveActionForm } from "@/components/save-action-form";
import { createEvento } from "@/lib/actions";
import { prisma } from "@/lib/prisma";

const weekDays = [
  { label: "Lun", value: 1 },
  { label: "Mar", value: 2 },
  { label: "Mie", value: 3 },
  { label: "Jue", value: 4 },
  { label: "Vie", value: 5 },
  { label: "Sab", value: 6 },
  { label: "Dom", value: 0 }
];

function currentDateInput() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

function currentTimeInput() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(11, 16);
}

export default async function NuevoEventoPage() {
  const [areas, unidades] = await Promise.all([
    prisma.area.findMany({ where: { activo: true }, orderBy: { orden: "asc" } }),
    prisma.unidad.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } })
  ]);

  async function createEventoAndReturn(formData: FormData) {
    "use server";
    const fecha = formData.get("inicioFecha");
    const hora = formData.get("inicioHora");
    if (typeof fecha === "string" && typeof hora === "string" && fecha && hora) {
      formData.set("inicio", `${fecha}T${hora}`);
    }
    await createEvento(formData);
    redirect("/calendario");
  }

  return (
    <>
      <PageHeader
        title="Nuevo evento"
        subtitle="Agrega una actividad al calendario."
        action={<BackLink href="/calendario" />}
        actionPosition="right"
      />

      <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
        <SaveActionForm
          action={createEventoAndReturn}
          className="space-y-3"
          buttonText="Crear evento"
          pendingText="Creando..."
          successText="Evento creado"
        >
          <input name="titulo" className="control" placeholder="Título" required />
          <fieldset>
            <legend className="mb-1 text-xs font-semibold uppercase text-stone-400">Fecha y hora</legend>
            <div className="grid grid-cols-[minmax(0,1fr)_116px] gap-2">
              <input type="date" name="inicioFecha" className="control" defaultValue={currentDateInput()} required />
              <input type="time" name="inicioHora" className="control" defaultValue={currentTimeInput()} required />
            </div>
            <input type="hidden" name="inicio" />
          </fieldset>
          <select name="areaId" className="control" required defaultValue={areas[0]?.id}>
            {areas.map((area) => <option key={area.id} value={area.id}>{area.nombre}</option>)}
          </select>
          <select name="unidadId" className="control" defaultValue="">
            <option value="">Unidad</option>
            {unidades.map((unidad) => <option key={unidad.id} value={unidad.id}>{unidad.nombre}</option>)}
          </select>
          <select name="recurrencia" className="control" defaultValue="NINGUNA">
            <option value="NINGUNA">Sin recurrencia</option>
            <option value="SEMANAL">Semanal</option>
            <option value="MENSUAL">Mensual</option>
          </select>
          <select name="diaSemana" className="control" defaultValue="">
            <option value="">Día semanal</option>
            {weekDays.map((day) => <option key={day.value} value={day.value}>{day.label}</option>)}
          </select>
        </SaveActionForm>
      </section>
    </>
  );
}
