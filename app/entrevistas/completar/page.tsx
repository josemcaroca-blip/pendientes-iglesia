import { BackLink } from "@/components/back-link";
import { EntrevistadoForm } from "@/components/entrevistas/entrevistado-form";
import { PageHeader } from "@/components/page-header";
import { prisma } from "@/lib/prisma";

export default async function CompletarEntrevistasPage() {
  const unidades = await prisma.unidad.findMany({ where: { activo: true }, orderBy: { nombre: "asc" } });

  return (
    <>
      <PageHeader
        title="Completar datos"
        subtitle="Agrega información útil para preparar entrevistas mejor enfocadas."
        action={<BackLink href="/entrevistas" />}
        actionPosition="right"
      />

      <EntrevistadoForm unidades={unidades} />
    </>
  );
}
