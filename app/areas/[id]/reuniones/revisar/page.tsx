import { notFound } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { MeetingSummaryReviewForm } from "@/components/reuniones/meeting-summary-review-form";
import { prisma } from "@/lib/prisma";

export default async function ReviewAreaMeetingPage({ params }: { params: { id: string } }) {
  const area = await prisma.area.findUnique({ where: { id: params.id } });
  if (!area) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <header className="space-y-4">
        <div className="flex justify-end">
          <BackLink href={`/areas/${area.id}/reuniones`} />
        </div>
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-stone-400">Revisar informe generado</p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl" style={{ color: area.color ?? "#2f6f5e" }}>{area.nombre}</h1>
          <p className="mt-2 text-sm text-stone-500">Edita el borrador antes de guardarlo como PDF.</p>
        </div>
      </header>
      <MeetingSummaryReviewForm area={area} />
    </div>
  );
}
