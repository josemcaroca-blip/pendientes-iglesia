import Link from "next/link";
import { UserPlus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { createResponsable } from "@/lib/actions";
import { PageHeader } from "@/components/page-header";

export default async function ResponsablesPage() {
  const [responsables, unidades, areas] = await Promise.all([
    prisma.responsable.findMany({ include: { area: true, unidad: true, _count: { select: { pendientes: true } } }, orderBy: { nombre: "asc" } }),
    prisma.unidad.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } }),
    prisma.area.findMany({ where: { activo: true }, orderBy: { orden: "asc" } })
  ]);
  return (
    <>
      <PageHeader title="Responsables" subtitle="Personas asignables y sus pendientes." />
      <form action={createResponsable} className="mb-5 grid gap-3 rounded-lg border border-stone-200 bg-white p-4 md:grid-cols-[1fr_1fr_160px_160px_120px_auto]">
        <input name="nombre" className="control" placeholder="Nombre" required />
        <input name="llamamiento" className="control" placeholder="Llamamiento" />
        <select name="areaId" className="control" defaultValue=""><option value="">Área</option>{areas.map((area) => <option key={area.id} value={area.id}>{area.nombre}</option>)}</select>
        <select name="unidadId" className="control" defaultValue=""><option value="">Unidad</option>{unidades.map((u) => <option key={u.id} value={u.id}>{u.nombre}</option>)}</select>
        <label className="tap-check"><input type="checkbox" name="global" /> Todas</label>
        <button className="btn btn-primary"><UserPlus size={18} />Agregar</button>
      </form>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {responsables.map((responsable) => (
          <Link key={responsable.id} href={`/responsables/${responsable.id}`} className="rounded-lg border border-stone-200 bg-white p-4 hover:border-accent">
            <p className="font-semibold">{responsable.nombre}</p>
            <p className="text-sm text-stone-500">{responsable.llamamiento ?? "Sin llamamiento"}{responsable.unidad ? ` · ${responsable.unidad.nombre}` : ""}</p>
            <p className="mt-1 text-sm text-stone-500">{responsable.global ? "Todas las áreas" : responsable.area?.nombre ?? "Sin área específica"}</p>
            <p className="mt-3 text-sm font-medium text-accent">{responsable._count.pendientes} pendientes</p>
          </Link>
        ))}
      </div>
    </>
  );
}
