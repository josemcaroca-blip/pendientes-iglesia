import Link from "next/link";
import { FilePlus, LibraryBig } from "lucide-react";
import { BackLink } from "@/components/back-link";
import { PageHeader } from "@/components/page-header";

function ReportOption({
  href,
  title,
  description,
  icon: Icon,
  primary = false
}: {
  href: string;
  title: string;
  description: string;
  icon: typeof FilePlus;
  primary?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`rounded-lg border p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${primary ? "border-accent/30 bg-accent text-white" : "border-stone-200 bg-white text-ink"}`}
    >
      <span className={`grid h-12 w-12 place-items-center rounded-md ${primary ? "bg-white/15 text-white" : "bg-accent/10 text-accent"}`}>
        <Icon size={24} />
      </span>
      <span className="mt-4 block text-xl font-black leading-tight">{title}</span>
      <span className={`mt-1 block text-sm leading-snug ${primary ? "text-white/80" : "text-stone-500"}`}>{description}</span>
    </Link>
  );
}

export default function InformesMenuPage() {
  return (
    <>
      <PageHeader
        title="Informe"
        subtitle="Elige si quieres crear uno nuevo o revisar la biblioteca."
        action={<BackLink href="/" />}
        actionPosition="right"
      />

      <section className="grid gap-3 md:grid-cols-2">
        <ReportOption
          href="/informes/nuevo"
          title="Nuevo informe"
          description="Pegar o subir un informe para extraer pendientes."
          icon={FilePlus}
          primary
        />
        <ReportOption
          href="/informes"
          title="Biblioteca de informes"
          description="Ver informes guardados y buscar reuniones anteriores."
          icon={LibraryBig}
        />
      </section>
    </>
  );
}
