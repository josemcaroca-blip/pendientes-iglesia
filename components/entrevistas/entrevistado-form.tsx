import { BookOpen, HeartHandshake, Phone, UserPlus } from "lucide-react";
import { createEntrevistado } from "@/lib/actions";

type UnidadOption = {
  id: string;
  nombre: string;
};

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <span className="mb-1.5 block text-[11px] font-black uppercase tracking-wide text-stone-500">{children}</span>;
}

function FormSection({
  title,
  index,
  icon: Icon,
  children
}: {
  title: string;
  index: string;
  icon: typeof UserPlus;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="border-t border-stone-200 pt-4">
      <legend className="mb-3 flex w-full items-center gap-2 text-sm font-black text-ink">
        <span className="grid h-7 w-7 place-items-center rounded-md bg-accent/10 text-xs text-accent">{index}</span>
        <Icon size={16} className="text-accent" />
        {title}
      </legend>
      <div className="grid gap-3 md:grid-cols-2">{children}</div>
    </fieldset>
  );
}

export function EntrevistadoForm({ unidades }: { unidades: UnidadOption[] }) {
  return (
    <section className="overflow-hidden rounded-lg border border-accent/20 bg-white shadow-sm">
      <div className="border-b border-accent/10 bg-gradient-to-r from-accent/12 via-white to-white p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-accent text-white shadow-sm">
            <UserPlus size={22} />
          </div>
          <div>
            <h2 className="text-xl font-black leading-tight">Agregar hermano</h2>
            <p className="mt-0.5 text-sm font-medium text-stone-600">Registra sólo lo útil para preparar una entrevista mejor enfocada.</p>
          </div>
        </div>
      </div>

      <form action={createEntrevistado} className="space-y-5 p-4">
        <FormSection title="Datos básicos" index="1" icon={UserPlus}>
          <label className="md:col-span-2">
            <FieldLabel>Nombre</FieldLabel>
            <input name="nombre" className="control" placeholder="Nombre del hermano" required />
          </label>
          <label>
            <FieldLabel>Unidad</FieldLabel>
            <select name="unidadId" className="control" defaultValue="">
              <option value="">Unidad opcional</option>
              {unidades.map((unidad) => <option key={unidad.id} value={unidad.id}>{unidad.nombre}</option>)}
            </select>
          </label>
          <label>
            <FieldLabel>Próxima entrevista</FieldLabel>
            <input name="proximaEntrevista" type="date" className="control" />
          </label>
          <label>
            <FieldLabel>Teléfono</FieldLabel>
            <span className="grid grid-cols-[76px_minmax(0,1fr)] rounded-md border border-stone-200 bg-white focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
              <span className="flex min-h-11 items-center justify-center gap-1 border-r border-stone-200 bg-stone-50 text-base font-bold text-stone-700 sm:text-sm"><Phone size={14} />+569</span>
              <input name="telefonoLocal" inputMode="numeric" className="min-h-11 min-w-0 rounded-r-md px-3 py-2 text-base outline-none sm:text-sm" placeholder="1234 5678" />
            </span>
            <input type="hidden" name="telefono" />
          </label>
          <label>
            <FieldLabel>A qué se dedica</FieldLabel>
            <input name="trabajo" className="control" placeholder="Trabajo u oficio" />
          </label>
        </FormSection>

        <FormSection title="Perfil personal" index="2" icon={BookOpen}>
          <label className="md:col-span-2">
            <FieldLabel>Llamamiento actual</FieldLabel>
            <input name="llamamiento" className="control" placeholder="Ej: secretario, maestro, líder misional" />
          </label>
          <label>
            <FieldLabel>Llamamientos anteriores</FieldLabel>
            <input name="llamamientosAnteriores" className="control" placeholder="Ej: secretario, maestro, líder misional" />
          </label>
          <label>
            <FieldLabel>Qué estudió</FieldLabel>
            <input name="queEstudio" className="control" placeholder="Formación o profesión" />
          </label>
          <label>
            <FieldLabel>Está estudiando</FieldLabel>
            <input name="estudios" className="control" placeholder="Carrera, curso o programa actual" />
          </label>
          <label>
            <FieldLabel>Hobbie</FieldLabel>
            <input name="hobbie" className="control" placeholder="Intereses personales" />
          </label>
          <label>
            <FieldLabel>Idiomas</FieldLabel>
            <input name="idiomas" className="control" placeholder="Idiomas que sabe" />
          </label>
        </FormSection>

        <FormSection title="Autosuficiencia y seguimiento" index="3" icon={HeartHandshake}>
          <label>
            <FieldLabel>Curso de finanzas personales</FieldLabel>
            <select name="cursoFinanzasPersonales" className="control" defaultValue="">
              <option value="">Sin registrar</option>
              <option value="SI">Sí</option>
              <option value="EN_PROCESO">En proceso</option>
              <option value="NO">No</option>
            </select>
          </label>
          <label>
            <FieldLabel>Plan familiar de autosuficiencia</FieldLabel>
            <select name="planAutosuficienciaFamiliar" className="control" defaultValue="">
              <option value="">Sin registrar</option>
              <option value="SI">Sí</option>
              <option value="EN_PROCESO">En proceso</option>
              <option value="NO">No</option>
            </select>
          </label>
          <label>
            <FieldLabel>Ven Sígueme personal y familiar</FieldLabel>
            <select name="estudioVenSigueme" className="control" defaultValue="">
              <option value="">Sin evaluar</option>
              <option value="ALTO">Alto</option>
              <option value="MEDIO">Medio</option>
              <option value="BAJO">Bajo</option>
            </select>
          </label>
          <label>
            <FieldLabel>Asistencia al templo anterior</FieldLabel>
            <select name="asistenciaTemplo" className="control" defaultValue="">
              <option value="">Sin evaluar</option>
              <option value="ALTO">Alto</option>
              <option value="MEDIO">Medio</option>
              <option value="BAJO">Bajo</option>
            </select>
          </label>
          <label className="md:col-span-2">
            <FieldLabel>Habilidades para autosuficiencia</FieldLabel>
            <textarea name="habilidades" className="control min-h-24" placeholder="Experiencia o formas en que podría ayudar" />
          </label>
          <label className="md:col-span-2">
            <FieldLabel>Notas</FieldLabel>
            <textarea name="notas" className="control min-h-24" placeholder="Notas personales de seguimiento" />
          </label>
        </FormSection>

        <button className="btn btn-primary min-h-12 w-full text-base shadow-sm" type="submit">
          <UserPlus size={18} />
          Guardar hermano
        </button>
      </form>
    </section>
  );
}
