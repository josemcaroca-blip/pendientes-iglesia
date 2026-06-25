import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, ChevronDown, FileText, UploadCloud } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { BackLink } from "@/components/back-link";
import { formatDate } from "@/lib/format";
import { MeetingSummaryStartForm } from "@/components/reuniones/meeting-summary-start-form";
import { parseStoredMeetingSummary } from "@/lib/informes";

export default async function AreaMeetingsPage({ params, searchParams }: { params: { id: string }; searchParams?: { resumen?: string } }) {
  const area = await prisma.area.findUnique({
    where: { id: params.id },
    include: {
      informes: {
        include: { pendientes: true },
        orderBy: { fechaReunion: "desc" }
      }
    }
  });
  if (!area) notFound();

  const lastMeeting = area.informes[0];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <header className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <span className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-stone-600 shadow-sm ring-1 ring-stone-200">
            {area.informes.length} reuniones
          </span>
          <BackLink href={`/areas/${area.id}`} />
        </div>
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-stone-400">Reuniones anteriores</p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl" style={{ color: area.color ?? "#2f6f5e" }}>{area.nombre}</h1>
          <p className="mt-2 text-sm text-stone-500">
            {lastMeeting ? `Última reunión: ${formatDate(lastMeeting.fechaReunion)}` : "Aún no hay reuniones registradas."}
          </p>
        </div>
      </header>

      {searchParams?.resumen === "ok" ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          Resumen generado y guardado como PDF.
        </div>
      ) : null}

      <details className="group overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
        <summary
          className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-bold transition"
          style={{ background: `linear-gradient(135deg, ${area.color ?? "#2f6f5e"}18, #ffffff 70%)` }}
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-white shadow-sm" style={{ backgroundColor: area.color ?? "#2f6f5e" }}>
              <UploadCloud size={22} />
            </span>
            <span className="min-w-0">
              <span className="block leading-tight">Subir reunión</span>
              <span className="block text-sm font-medium text-stone-500">Pegar transcripción y generar borrador con IA</span>
            </span>
          </span>
          <ChevronDown className="shrink-0 text-stone-400 transition group-open:rotate-180" size={22} />
        </summary>
        <div className="border-t border-stone-100 p-3">
          <MeetingSummaryStartForm area={area} />
        </div>
      </details>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Últimas reuniones</h2>
          <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-600">{area.informes.length} guardadas</span>
        </div>

        {area.informes.map((informe) => {
          const summary = parseStoredMeetingSummary(informe.texto);
          return (
          <article key={informe.id} className="overflow-hidden rounded-lg border border-stone-200 bg-white shadow-sm">
            {informe.fotoUrl ? (
              <div className="relative aspect-[16/9] bg-stone-100">
                <Image src={informe.fotoUrl} alt={informe.titulo || `Foto de reunión ${area.nombre}`} fill className="object-cover" sizes="(max-width: 768px) 100vw, 768px" />
              </div>
            ) : null}
            <div className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate font-bold">{informe.titulo || `Reunión ${area.nombre}`}</h3>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-stone-500">
                    <span className="inline-flex items-center gap-1"><CalendarDays size={14} />{formatDate(informe.fechaReunion)}</span>
                    <span>{informe.pendientes.length} pendientes</span>
                  </p>
                </div>
                <Link href={`/informes/${informe.id}?volver=${encodeURIComponent(`/areas/${area.id}/reuniones`)}`} className="btn btn-muted min-h-9 shrink-0 px-3 text-xs">Abrir</Link>
              </div>
              <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-stone-600">{summary?.resumen ?? informe.texto}</p>
              {informe.archivoUrl ? (
                <a href={informe.archivoUrl} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-accent" target="_blank" rel="noreferrer">
                  <FileText size={16} />
                  Ver PDF resumen
                </a>
              ) : null}
            </div>
          </article>
        );})}

        {area.informes.length === 0 ? (
          <p className="rounded-lg border border-stone-200 bg-white p-6 text-sm text-stone-500">
            No hay reuniones registradas para esta categoría.
          </p>
        ) : null}
      </section>

      <Link href={`/areas/${area.id}`} className="btn btn-muted w-full">
        <ArrowLeft size={18} />
        Volver a {area.nombre}
      </Link>
    </div>
  );
}
