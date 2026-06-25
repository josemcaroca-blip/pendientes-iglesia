import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ChevronDown, ClipboardCheck, FileText, ListChecks, Pencil } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/page-header";
import { formatDate } from "@/lib/format";
import { BackLink } from "@/components/back-link";
import { generateInformePdf } from "@/lib/actions";
import { MeetingSummary, parseStoredMeetingSummary } from "@/lib/informes";

function splitReadableLines(text: string) {
  return text
    .split(/\n+/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 2);
}

function fallbackMeetingSummary(text: string, title: string, pendingTitles: string[]): MeetingSummary {
  const lines = splitReadableLines(text);
  const bodyLines = lines.filter((line) => !/^(informe de reunión|participantes|formato|tema|unidad|miembros|sacerdotes|adultos participando)$/i.test(line));
  const resumen = bodyLines.slice(0, 5).join(" ").slice(0, 700) || "Informe registrado para revisión y seguimiento.";
  const puntos = bodyLines
    .filter((line) => line.length > 18 && !/^\d[\d,.\s%]*$/.test(line))
    .slice(0, 6);
  const acuerdos = bodyLines
    .filter((line) => /(acord|defini|confirm|aprobar|enviar|presentar|coordinar|preparar|realizar)/i.test(line))
    .slice(0, 5);

  return {
    titulo: title,
    resumen,
    puntos_clave: puntos.length ? puntos : ["Revisar el texto completo para extraer más detalles de la reunión."],
    acuerdos,
    pendientes: pendingTitles
  };
}

function SummaryList({ title, items, icon: Icon }: { title: string; items: string[]; icon: typeof ListChecks }) {
  return (
    <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <h2 className="flex items-center gap-2 font-semibold">
        <Icon size={18} className="text-accent" />
        {title}
      </h2>
      {items.length ? (
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-stone-700">
          {items.map((item, index) => (
            <li key={index} className="flex gap-2 rounded-md bg-stone-50 px-3 py-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-stone-500">Sin elementos registrados.</p>
      )}
    </section>
  );
}

export default async function InformeDetailPage({ params, searchParams }: { params: { id: string }; searchParams?: { guardado?: string; volver?: string; pdf?: string; editado?: string } }) {
  const informe = await prisma.informeReunion.findUnique({
    where: { id: params.id },
    include: { area: true, unidad: true, pendientes: { include: { area: true, responsable: true }, orderBy: { createdAt: "desc" } } }
  });
  if (!informe) notFound();
  const backHref = searchParams?.volver?.startsWith("/") ? searchParams.volver : "/informes";
  const storedSummary = parseStoredMeetingSummary(informe.texto);
  const summary = storedSummary ?? fallbackMeetingSummary(informe.texto, informe.titulo || `Informe - ${informe.area.nombre}`, informe.pendientes.map((pendiente) => pendiente.titulo));

  return (
    <>
      <PageHeader
        title={informe.titulo || `Informe - ${informe.area.nombre}`}
        subtitle={`${formatDate(informe.fechaReunion)} · ${informe.area.nombre}${informe.unidad ? ` · ${informe.unidad.nombre}` : ""}`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/informes/${informe.id}/editar?volver=${encodeURIComponent(backHref)}`} className="btn btn-primary">
              <Pencil size={18} />
              Editar
            </Link>
            <BackLink href={backHref} />
          </div>
        }
        actionPosition="right"
      />
      {searchParams?.guardado === "ok" ? (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          Informe guardado correctamente.
        </div>
      ) : null}
      {searchParams?.pdf === "ok" ? (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          PDF generado correctamente.
        </div>
      ) : null}
      {searchParams?.editado === "ok" ? (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          Cambios guardados correctamente.
        </div>
      ) : null}
      <div className="app-grid">
        <div className="min-w-0 space-y-4">
          <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
            <h2 className="flex items-center gap-2 font-semibold">
              <FileText size={18} className="text-accent" />
              Resumen ejecutivo
            </h2>
            {informe.fotoUrl ? (
              <div className="relative mt-3 aspect-[16/9] overflow-hidden rounded-lg bg-stone-100">
                <Image src={informe.fotoUrl} alt={informe.titulo || "Foto de reunión"} fill className="object-cover" sizes="(max-width: 768px) 100vw, 768px" />
              </div>
            ) : null}
            <p className="mt-3 rounded-md bg-stone-50 p-4 text-sm leading-relaxed text-stone-700">{summary.resumen}</p>
          </section>

          <SummaryList title="Puntos clave" items={summary.puntos_clave} icon={ListChecks} />
          <SummaryList title="Acuerdos" items={summary.acuerdos} icon={ClipboardCheck} />
          <SummaryList title="Pendientes posibles" items={summary.pendientes} icon={ListChecks} />
        </div>
        <aside className="min-w-0 space-y-4">
          <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
            <h2 className="font-semibold">Datos del informe</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-stone-500">Área</dt>
                <dd className="text-right font-medium">{informe.area.nombre}</dd>
              </div>
              {informe.unidad ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-stone-500">Unidad</dt>
                  <dd className="text-right font-medium">{informe.unidad.nombre}</dd>
                </div>
              ) : null}
              {informe.archivoUrl ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-stone-500">PDF</dt>
                  <dd className="min-w-0 truncate text-right font-medium">
                    <a href={informe.archivoUrl} target="_blank" rel="noreferrer" className="text-accent">Abrir</a>
                  </dd>
                </div>
              ) : null}
              {informe.fotoUrl ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-stone-500">Foto</dt>
                  <dd className="min-w-0 truncate text-right font-medium">
                    <a href={informe.fotoUrl} target="_blank" rel="noreferrer" className="text-accent">Abrir</a>
                  </dd>
                </div>
              ) : null}
              {informe.archivoTipo ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-stone-500">Tipo</dt>
                  <dd className="text-right font-medium">{informe.archivoTipo.toUpperCase()}</dd>
                </div>
              ) : null}
            </dl>
            {!informe.archivoUrl ? (
              <form action={generateInformePdf.bind(null, informe.id)} className="mt-4">
                <input type="hidden" name="volver" value={backHref} />
                <button className="btn btn-primary w-full" type="submit">Generar PDF</button>
              </form>
            ) : null}
          </section>
          <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
            <h2 className="font-semibold">Pendientes generados</h2>
            <div className="mt-3 space-y-3">
              {informe.pendientes.map((pendiente) => (
                <Link key={pendiente.id} href={`/pendientes/${pendiente.id}`} className="block rounded-md border border-stone-100 p-3 hover:bg-stone-50">
                  <p className="font-medium">{pendiente.titulo}</p>
                  <p className="mt-1 text-sm text-stone-500">{pendiente.area.nombre} · {pendiente.estado}</p>
                </Link>
              ))}
              {informe.pendientes.length === 0 ? <p className="text-sm text-stone-500">Este informe no generó pendientes.</p> : null}
            </div>
          </section>
        </aside>
      </div>
      <details className="group mt-4 rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-md bg-accent px-4 py-3 font-semibold text-white shadow-sm transition hover:opacity-95">
          <span className="flex items-center gap-2">
            <FileText size={18} />
            Leer todo el texto del informe
          </span>
          <ChevronDown size={18} className="text-white/90 transition group-open:rotate-180" />
        </summary>
        <pre className="mt-3 max-h-[520px] overflow-auto whitespace-pre-wrap rounded-md bg-stone-50 p-4 text-sm leading-relaxed text-stone-700">{informe.texto}</pre>
      </details>
    </>
  );
}
