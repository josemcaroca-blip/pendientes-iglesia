import { PageHeader } from "@/components/page-header";

export default function AjustesPage() {
  return (
    <>
      <PageHeader title="Ajustes" subtitle="Configuracion general del MVP." />
      <section className="rounded-lg border border-stone-200 bg-white p-5">
        <h2 className="font-semibold">Fase 1</h2>
        <p className="mt-2 text-sm text-stone-500">SQLite local con Prisma, datos semilla editables y estructura lista para agregar nuevas areas como Trabajo.</p>
      </section>
    </>
  );
}
