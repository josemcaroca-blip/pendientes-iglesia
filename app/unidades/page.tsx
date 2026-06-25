import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { createUnidad, updateUnidad } from "@/lib/actions";
import { PageHeader } from "@/components/page-header";
import { TipoUnidad, tiposUnidad } from "@/lib/format";

const tipos: readonly TipoUnidad[] = tiposUnidad;

export default async function UnidadesPage() {
  const unidades = await prisma.unidad.findMany({ orderBy: { nombre: "asc" } });
  return (
    <>
      <PageHeader title="Unidades" subtitle="Barrios, ramas o estaca para clasificar pendientes." />
      <form action={createUnidad} className="mb-5 grid gap-3 rounded-lg border border-stone-200 bg-white p-4 md:grid-cols-[1fr_160px_auto]">
        <input name="nombre" className="control" placeholder="Nombre" required />
        <select name="tipo" className="control" defaultValue="BARRIO">{tipos.map((tipo) => <option key={tipo} value={tipo}>{tipo}</option>)}</select>
        <button className="btn btn-primary"><Plus size={18} />Agregar</button>
      </form>
      <div className="space-y-3">
        {unidades.map((unidad) => (
          <form key={unidad.id} action={updateUnidad.bind(null, unidad.id)} className="grid gap-3 rounded-lg border border-stone-200 bg-white p-4 md:grid-cols-[1fr_160px_120px_auto]">
            <input name="nombre" className="control" defaultValue={unidad.nombre} required />
            <select name="tipo" className="control" defaultValue={unidad.tipo}>{tipos.map((tipo) => <option key={tipo} value={tipo}>{tipo}</option>)}</select>
            <label className="tap-check"><input type="checkbox" name="activo" defaultChecked={unidad.activo} /> Activa</label>
            <button className="btn btn-muted">Guardar</button>
          </form>
        ))}
      </div>
    </>
  );
}
