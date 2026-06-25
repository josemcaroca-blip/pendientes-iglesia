import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { createArea, updateArea } from "@/lib/actions";
import { PageHeader } from "@/components/page-header";

export default async function AreasPage() {
  const areas = await prisma.area.findMany({ include: { _count: { select: { pendientes: true } } }, orderBy: { orden: "asc" } });
  return (
    <>
      <PageHeader title="Areas" subtitle="Categorias editables para crecer hacia otras responsabilidades." />
      <form action={createArea} className="mb-5 grid gap-3 rounded-lg border border-stone-200 bg-white p-4 md:grid-cols-[1fr_1fr_140px_150px_auto]">
        <input name="nombre" className="control" placeholder="Nombre" required />
        <input name="descripcion" className="control" placeholder="Descripcion" />
        <input name="color" className="control" type="color" defaultValue="#2f6f5e" />
        <select name="ambito" className="control" defaultValue="IGLESIA"><option value="IGLESIA">Iglesia</option><option value="PERSONAL">Personal</option></select>
        <button className="btn btn-primary"><Plus size={18} />Agregar</button>
      </form>
      <div className="space-y-3">
        {areas.map((area) => (
          <form key={area.id} action={updateArea.bind(null, area.id)} className="grid gap-3 rounded-lg border border-stone-200 bg-white p-4 md:grid-cols-[1fr_1fr_120px_150px_120px_auto]">
            <input name="nombre" className="control" defaultValue={area.nombre} required />
            <input name="descripcion" className="control" defaultValue={area.descripcion ?? ""} />
            <input name="color" className="control" type="color" defaultValue={area.color ?? "#2f6f5e"} />
            <select name="ambito" className="control" defaultValue={area.ambito}><option value="IGLESIA">Iglesia</option><option value="PERSONAL">Personal</option></select>
            <label className="tap-check"><input type="checkbox" name="activo" defaultChecked={area.activo} /> Activa</label>
            <button className="btn btn-muted">Guardar</button>
          </form>
        ))}
      </div>
    </>
  );
}
