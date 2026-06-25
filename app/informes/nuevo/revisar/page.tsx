import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/page-header";
import { InformeReviewForm } from "@/components/informes/informe-review-form";
import { BackLink } from "@/components/back-link";

export default async function RevisarInformePage() {
  const [areas, unidades, responsables] = await Promise.all([
    prisma.area.findMany({ where: { activo: true }, orderBy: { orden: "asc" } }),
    prisma.unidad.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } }),
    prisma.responsable.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } })
  ]);

  return (
    <>
      <PageHeader title="Revisar pendientes" subtitle="La IA sugiere; tú decides qué se guarda." action={<BackLink href="/informes/nuevo" />} actionPosition="right" />
      <InformeReviewForm areas={areas} unidades={unidades} responsables={responsables} />
    </>
  );
}
