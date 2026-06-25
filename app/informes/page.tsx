import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/back-link";
import { formatDate } from "@/lib/format";

function areaCode(nombre: string) {
  const normalized = nombre.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (normalized.includes("presidencia")) return "PRES";
  if (normalized.includes("jas")) return "JAS";
  if (normalized.includes("instituto")) return "INST";
  if (normalized.includes("escuela dominical")) return "ED";
  if (normalized.includes("templo") || normalized.includes("historia familiar")) return "TEMP";
  if (normalized.includes("actividades")) return "ACT";
  if (normalized.includes("primaria")) return "PRI";
  if (normalized.includes("sumo consejo")) return "SC";
  return nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
}

export default async function InformesPage({ searchParams }: { searchParams: { area?: string } }) {
  const selectedArea = searchParams.area ?? "";
  const [informes, areas] = await Promise.all([
    prisma.informeReunion.findMany({
      where: {
        areaId: selectedArea || undefined,
        area: { ambito: "IGLESIA" }
      },
      include: { area: true, unidad: true, pendientes: true },
      orderBy: { fechaReunion: "desc" }
    }),
    prisma.area.findMany({ where: { activo: true, ambito: "IGLESIA" }, include: { informes: true }, orderBy: { orden: "asc" } })
  ]);

  return (
    <>
      <PageHeader
        title="Biblioteca de informes"
        subtitle="Filtra por categoría y revisa los informes por fecha."
        action={<BackLink href="/informes/menu" />}
        actionPosition="right"
      />

      <section className="mb-4 rounded-lg border border-stone-200 bg-white p-3 shadow-sm">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="text-sm font-black">Categorías</h2>
          <span className="text-xs font-semibold text-stone-400">{informes.length} informes</span>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        <Link
          href="/informes"
          className={`flex min-h-12 items-center justify-between rounded-md border px-3 py-2 text-left text-sm font-bold transition ${selectedArea ? "border-stone-200 bg-stone-50 text-stone-600 hover:bg-white" : "border-accent bg-accent text-white"}`}
        >
          <span>Todo</span>
          <span className={`rounded-full px-2 py-0.5 text-[11px] ${selectedArea ? "bg-white text-stone-500" : "bg-white/20 text-white"}`}>{areas.reduce((sum, area) => sum + area.informes.length, 0)}</span>
        </Link>
        {areas.map((area) => (
          <Link
            key={area.id}
            href={`/informes?area=${area.id}`}
            className={`flex min-h-12 items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-sm font-bold transition ${selectedArea === area.id ? "text-white" : "border-stone-200 bg-stone-50 text-stone-700 hover:bg-white"}`}
            style={selectedArea === area.id ? { borderColor: area.color ?? "#2f6f5e", backgroundColor: area.color ?? "#2f6f5e" } : undefined}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className={`grid h-7 w-9 shrink-0 place-items-center rounded text-[10px] font-black ${selectedArea === area.id ? "bg-white/20 text-white" : "bg-white"}`} style={selectedArea === area.id ? undefined : { color: area.color ?? "#2f6f5e" }}>
                {areaCode(area.nombre)}
              </span>
              <span className="min-w-0 truncate">{area.nombre}</span>
            </span>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] ${selectedArea === area.id ? "bg-white/20 text-white" : "bg-white text-stone-500"}`}>{area.informes.length}</span>
          </Link>
        ))}
        </div>
      </section>

      <section className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
        <div className="border-b border-stone-100 px-3 py-2">
          <h2 className="text-sm font-black">Últimas reuniones</h2>
        </div>
        <div className="divide-y divide-stone-100">
        {informes.map((informe) => (
          <Link key={informe.id} href={`/informes/${informe.id}?volver=${encodeURIComponent(`/informes${selectedArea ? `?area=${selectedArea}` : ""}`)}`} className="block px-3 py-2.5 hover:bg-stone-50">
            <div className="grid grid-cols-[58px_minmax(0,1fr)_auto] items-center gap-2.5">
              <div className="rounded-md bg-stone-50 px-1.5 py-1 text-center">
                <p className="text-[10px] font-black uppercase leading-none text-stone-400">{new Intl.DateTimeFormat("es-CL", { month: "short" }).format(informe.fechaReunion)}</p>
                <p className="mt-0.5 text-lg font-black leading-none text-ink">{new Intl.DateTimeFormat("es-CL", { day: "2-digit" }).format(informe.fechaReunion)}</p>
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-black leading-tight">{informe.titulo || `Informe - ${informe.area.nombre}`}</p>
                <p className="mt-0.5 truncate text-xs font-medium text-stone-500">{formatDate(informe.fechaReunion)} · {informe.area.nombre}{informe.unidad ? ` · ${informe.unidad.nombre}` : ""}</p>
              </div>
              <span className="shrink-0 rounded-full bg-accent/10 px-2 py-1 text-[11px] font-bold text-accent">{informe.pendientes.length}</span>
            </div>
          </Link>
        ))}
        {informes.length === 0 ? <p className="p-4 text-sm text-stone-500">No hay informes guardados.</p> : null}
        </div>
      </section>
    </>
  );
}
