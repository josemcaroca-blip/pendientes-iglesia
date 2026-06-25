import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/page-header";
import { InformeNuevoForm } from "@/components/informes/informe-nuevo-form";
import { BackLink } from "@/components/back-link";

export default async function NuevoInformePage() {
  const [areas, unidades] = await Promise.all([
    prisma.area.findMany({ where: { activo: true }, orderBy: { orden: "asc" } }),
    prisma.unidad.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } })
  ]);

  return (
    <>
      <PageHeader
        title="Nuevo informe"
        subtitle="Pega o sube un informe de reunión para extraer pendientes."
        action={<div className="flex flex-wrap items-center gap-2"><Link href="/informes" className="btn btn-muted">Biblioteca</Link><BackLink href="/informes" /></div>}
        actionPosition="right"
      />
      <InformeNuevoForm areas={areas} unidades={unidades} />
    </>
  );
}
