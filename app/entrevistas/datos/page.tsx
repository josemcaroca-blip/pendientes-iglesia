import { BarChart3, BookOpen, BriefcaseBusiness, HeartHandshake, Languages, PieChart, UsersRound } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/page-header";
import { BackLink } from "@/components/back-link";

type Row = { label: string; value: number; color?: string };

function labelValue(value: string | null) {
  if (!value) return "Sin registrar";
  if (value === "SI") return "Sí";
  if (value === "EN_PROCESO") return "En proceso";
  return value.charAt(0) + value.slice(1).toLowerCase();
}

function percent(value: number, total: number) {
  if (!total) return 0;
  return Math.round((value / total) * 100);
}

function countBy(values: string[]) {
  const counts = new Map<string, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  return [...counts.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
}

function splitValues(values: Array<string | null>) {
  return values
    .flatMap((value) => value?.split(",") ?? [])
    .map((value) => value.trim())
    .filter(Boolean);
}

function StatCard({ title, value, subtitle, icon: Icon, tone }: { title: string; value: number | string; subtitle: string; icon: typeof UsersRound; tone: string }) {
  return (
    <div className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <span className={`flex h-10 w-10 items-center justify-center rounded-md ${tone}`}><Icon size={20} /></span>
        <p className="text-3xl font-bold text-ink">{value}</p>
      </div>
      <p className="mt-3 text-sm font-bold text-ink">{title}</p>
      <p className="text-xs text-stone-500">{subtitle}</p>
    </div>
  );
}

function HorizontalBars({ title, rows, emptyText = "Sin datos para graficar." }: { title: string; rows: Row[]; emptyText?: string }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <h2 className="text-base font-bold">{title}</h2>
      <div className="mt-4 space-y-3">
        {rows.length ? rows.map((row) => (
          <div key={row.label}>
            <div className="mb-1 flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium text-stone-700">{row.label}</span>
              <span className="shrink-0 font-bold text-ink">{row.value}</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-stone-100">
              <div className="h-full rounded-full" style={{ width: `${Math.max(8, (row.value / max) * 100)}%`, backgroundColor: row.color ?? "#2f6f5e" }} />
            </div>
          </div>
        )) : <p className="text-sm text-stone-500">{emptyText}</p>}
      </div>
    </section>
  );
}

function DonutChart({ title, rows, total }: { title: string; rows: Row[]; total: number }) {
  let start = 0;
  const colors = ["#2f6f5e", "#456fb0", "#f59e0b", "#b35c51", "#7b5aa6"];
  const segments = rows.map((row, index) => {
    const degrees = total ? (row.value / total) * 360 : 0;
    const segment = `${colors[index % colors.length]} ${start}deg ${start + degrees}deg`;
    start += degrees;
    return segment;
  });
  const background = total && segments.length ? `conic-gradient(${segments.join(", ")})` : "#f5f5f4";

  return (
    <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <h2 className="text-base font-bold">{title}</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-[160px_minmax(0,1fr)] sm:items-center">
        <div className="relative mx-auto h-40 w-40 rounded-full" style={{ background }}>
          <div className="absolute inset-8 flex flex-col items-center justify-center rounded-full bg-white text-center shadow-inner">
            <span className="text-3xl font-bold">{total}</span>
            <span className="text-xs font-medium text-stone-500">registros</span>
          </div>
        </div>
        <div className="space-y-2">
          {rows.length ? rows.map((row, index) => (
            <div key={row.label} className="flex items-center justify-between gap-3 rounded-md bg-stone-50 px-3 py-2 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} />
                <span className="truncate">{row.label}</span>
              </span>
              <span className="font-bold">{row.value} · {percent(row.value, total)}%</span>
            </div>
          )) : <p className="text-sm text-stone-500">Sin datos para graficar.</p>}
        </div>
      </div>
    </section>
  );
}

function LevelGrid({ title, rows, total }: { title: string; rows: Row[]; total: number }) {
  const levelOrder = ["Alto", "Medio", "Bajo", "Sin registrar"];
  const ordered = levelOrder.map((label) => rows.find((row) => row.label === label) ?? { label, value: 0 });
  const colorByLevel: Record<string, string> = { Alto: "#059669", Medio: "#f59e0b", Bajo: "#dc2626", "Sin registrar": "#a8a29e" };

  return (
    <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <h2 className="text-base font-bold">{title}</h2>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ordered.map((row) => (
          <div key={row.label} className="rounded-lg bg-stone-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colorByLevel[row.label] }} />
              <span className="text-xs font-bold text-stone-500">{percent(row.value, total)}%</span>
            </div>
            <p className="mt-3 text-2xl font-bold">{row.value}</p>
            <p className="text-sm text-stone-500">{row.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default async function EntrevistasDatosPage() {
  const entrevistados = await prisma.entrevistado.findMany({
    where: { activo: true },
    include: { unidad: true },
    orderBy: [{ unidad: { nombre: "asc" } }, { nombre: "asc" }]
  });

  const total = entrevistados.length;
  const withWork = entrevistados.filter((item) => item.trabajo || item.habilidades).length;
  const withFinance = entrevistados.filter((item) => item.cursoFinanzasPersonales || item.planAutosuficienciaFamiliar).length;
  const withTempleHigh = entrevistados.filter((item) => item.asistenciaTemplo === "ALTO").length;
  const byUnit = countBy(entrevistados.map((item) => item.unidad?.nombre ?? "Sin unidad"));
  const financeCourse = countBy(entrevistados.map((item) => labelValue(item.cursoFinanzasPersonales)));
  const familyPlan = countBy(entrevistados.map((item) => labelValue(item.planAutosuficienciaFamiliar)));
  const venSigueme = countBy(entrevistados.map((item) => labelValue(item.estudioVenSigueme)));
  const temple = countBy(entrevistados.map((item) => labelValue(item.asistenciaTemplo)));
  const jobs = countBy(entrevistados.map((item) => item.trabajo?.trim() || "Sin registrar")).slice(0, 8);
  const studies = countBy(entrevistados.map((item) => item.queEstudio?.trim() || item.estudios?.trim() || "Sin registrar")).slice(0, 8);
  const languages = countBy(splitValues(entrevistados.map((item) => item.idiomas))).slice(0, 8);
  const callings = countBy(splitValues(entrevistados.map((item) => item.llamamientosAnteriores))).slice(0, 8);

  return (
    <>
      <PageHeader
        title="Datos"
        subtitle="Lectura visual de la información capturada en entrevistas."
        action={<BackLink href="/entrevistas" />}
        actionPosition="right"
      />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Hermanos registrados" value={total} subtitle="Base activa para entrevistas" icon={UsersRound} tone="bg-accent/10 text-accent" />
        <StatCard title="Trabajo o habilidades" value={`${percent(withWork, total)}%`} subtitle={`${withWork} con datos útiles`} icon={BriefcaseBusiness} tone="bg-amber-50 text-amber-700" />
        <StatCard title="Autosuficiencia" value={`${percent(withFinance, total)}%`} subtitle={`${withFinance} con seguimiento`} icon={HeartHandshake} tone="bg-blue-50 text-blue-700" />
        <StatCard title="Templo alto" value={`${percent(withTempleHigh, total)}%`} subtitle={`${withTempleHigh} con asistencia alta`} icon={PieChart} tone="bg-purple-50 text-purple-700" />
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <HorizontalBars title="Distribución por barrio" rows={byUnit.map((row, index) => ({ ...row, color: ["#2f6f5e", "#456fb0", "#9a6a2f", "#7b5aa6", "#b35c51", "#2f8a9a"][index % 6] }))} />
        <DonutChart title="Curso de finanzas personales" rows={financeCourse} total={total} />
        <DonutChart title="Plan familiar de autosuficiencia" rows={familyPlan} total={total} />
        <LevelGrid title="Estudio Ven Sígueme" rows={venSigueme} total={total} />
        <LevelGrid title="Asistencia al templo anterior" rows={temple} total={total} />
        <HorizontalBars title="A qué se dedican" rows={jobs} />
        <HorizontalBars title="Estudios registrados" rows={studies} />
        <HorizontalBars title="Idiomas" rows={languages} emptyText="No hay idiomas registrados todavía." />
        <HorizontalBars title="Llamamientos anteriores" rows={callings} emptyText="No hay llamamientos anteriores registrados todavía." />
        <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm lg:col-span-2">
          <div className="flex items-center gap-2">
            <BarChart3 className="text-accent" size={20} />
            <h2 className="text-base font-bold">Lecturas rápidas</h2>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <div className="rounded-lg bg-stone-50 p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-stone-400">Más oportunidad</p>
              <p className="mt-1 text-sm font-medium text-stone-700">Completar datos de trabajo, habilidades e idiomas para detectar apoyos de autosuficiencia.</p>
            </div>
            <div className="rounded-lg bg-stone-50 p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-stone-400">Seguimiento espiritual</p>
              <p className="mt-1 text-sm font-medium text-stone-700">Cruzar Ven Sígueme y templo ayuda a preparar preguntas de acompañamiento.</p>
            </div>
            <div className="rounded-lg bg-stone-50 p-3">
              <p className="text-xs font-bold uppercase tracking-wide text-stone-400">Mapa de recursos</p>
              <p className="mt-1 text-sm font-medium text-stone-700">Profesiones, estudios e idiomas permiten saber a quién invitar para ayudar a otros.</p>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
