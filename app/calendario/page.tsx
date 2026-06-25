import Link from "next/link";
import { Evento, Pendiente } from "@prisma/client";
import { CalendarDays, CalendarPlus, ChevronLeft, ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/page-header";
import { formatDate, formatDateTime } from "@/lib/format";
import { carryOverPendingTasks } from "@/lib/pendientes-rollover";

const weekDays = [
  { label: "Lun", value: 1 },
  { label: "Mar", value: 2 },
  { label: "Mie", value: 3 },
  { label: "Jue", value: 4 },
  { label: "Vie", value: 5 },
  { label: "Sab", value: 6 },
  { label: "Dom", value: 0 }
];

type Vista = "mes" | "semana" | "dia";
type CalendarTask = Pendiente & { area: { nombre: string; color: string | null } };
type CalendarEvent = Evento & { area: { nombre: string; color: string | null } | null; unidad: { nombre: string } | null; pendiente: Pendiente | null };

const fallbackColor = "#2f6f5e";

function calendarItemStyle(color?: string | null) {
  const base = color ?? fallbackColor;
  return {
    backgroundColor: `${base}18`,
    borderColor: `${base}33`,
    color: base
  };
}

function calendarDotStyle(color?: string | null) {
  return { backgroundColor: color ?? fallbackColor };
}

function areaCode(nombre?: string | null) {
  if (!nombre) return "GEN";
  const normalized = nombre.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (normalized.includes("instituto")) return "INST";
  if (normalized.includes("jas")) return "JAS";
  if (normalized.includes("escuela dominical")) return "ED";
  if (normalized.includes("templo") || normalized.includes("historia familiar")) return "TEMP";
  if (normalized.includes("actividades")) return "ACT";
  if (normalized.includes("primaria")) return "PRI";
  if (normalized.includes("sumo consejo")) return "SC";
  if (normalized.includes("presidencia")) return "PRES";
  if (normalized.includes("hogar")) return "HOG";
  if (normalized.includes("familia")) return "FAM";
  if (normalized.includes("salud")) return "SAL";
  if (normalized.includes("finanzas")) return "FIN";
  return nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase().slice(0, 4) || "GEN";
}

function AreaBadge({ area, color }: { area?: string | null; color?: string | null }) {
  const base = color ?? fallbackColor;
  return (
    <span
      className="inline-flex shrink-0 items-center rounded px-1.5 py-0.5 text-[10px] font-black leading-none"
      style={{ backgroundColor: `${base}22`, color: base }}
      title={area ?? "General"}
    >
      {areaCode(area)}
    </span>
  );
}

function CalendarItemText({ area, color, title }: { area?: string | null; color?: string | null; title: string }) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <AreaBadge area={area} color={color} />
      <span className="min-w-0 truncate">{title}</span>
    </span>
  );
}

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function endOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(23, 59, 59, 999);
  return next;
}

function startOfMonth(date: Date) {
  const next = startOfDay(date);
  next.setDate(1);
  return next;
}

function endOfMonth(date: Date) {
  return endOfDay(new Date(date.getFullYear(), date.getMonth() + 1, 0));
}

function addMonths(date: Date, months: number) {
  const next = new Date(date);
  next.setDate(1);
  next.setMonth(next.getMonth() + months);
  return next;
}

function monthLabel(date: Date) {
  return new Intl.DateTimeFormat("es-CL", { month: "long", year: "numeric" }).format(date);
}

function startOfWeek(date: Date) {
  const start = startOfDay(date);
  const daysFromMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - daysFromMonday);
  return start;
}

function monthDays(reference: Date, complete = false) {
  const start = complete ? startOfMonth(reference) : startOfDay(new Date());
  const last = new Date(reference.getFullYear(), reference.getMonth() + 1, 0);
  const totalDays = last.getDate() - start.getDate() + 1;
  return Array.from({ length: totalDays }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

function weekDates() {
  const start = startOfWeek(new Date());
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start);
    date.setDate(start.getDate() + index);
    return date;
  });
}

function eventsForDay(events: CalendarEvent[], day: Date) {
  return events
    .filter((evento) => evento.recurrencia === "SEMANAL" ? evento.diaSemana === day.getDay() : new Date(evento.inicio).toDateString() === day.toDateString())
    .sort((a, b) => +new Date(a.inicio) - +new Date(b.inicio));
}

function tasksForDay(tasks: CalendarTask[], day: Date) {
  return tasks.filter((pendiente) => pendiente.fechaVencimiento?.toDateString() === day.toDateString());
}

function eventLine(evento: CalendarEvent) {
  const time = evento.recurrencia === "NINGUNA" ? `${new Intl.DateTimeFormat("es-CL", { hour: "2-digit", minute: "2-digit" }).format(evento.inicio)} ` : "";
  return `${time}${evento.titulo}`;
}

function ViewTabs({ vista }: { vista: Vista }) {
  const tabs: Array<{ href: string; label: string; value: Vista }> = [
    { href: "/calendario?vista=mes", label: "Mensual", value: "mes" },
    { href: "/calendario?vista=semana", label: "Semanal", value: "semana" },
    { href: "/calendario?vista=dia", label: "Diario", value: "dia" }
  ];

  return (
    <div className="mb-4 inline-flex rounded-lg border border-stone-200 bg-white p-1 shadow-sm">
      {tabs.map((tab) => (
        <Link key={tab.value} href={tab.href} className={`rounded-md px-3 py-2 text-sm font-semibold ${vista === tab.value ? "bg-accent text-white" : "text-stone-600 hover:bg-stone-50"}`}>
          {tab.label}
        </Link>
      ))}
    </div>
  );
}

function MonthControls({ monthOffset, complete }: { monthOffset: number; complete: boolean }) {
  const baseHref = (offset: number, scope: "actual" | "completo") => `/calendario?vista=mes&mes=${offset}&rango=${scope}`;
  const buttons = [
    { href: baseHref(monthOffset, complete ? "actual" : "completo"), label: "Ver mes completo", icon: CalendarDays, active: complete },
    { href: baseHref(monthOffset - 1, "completo"), label: "Ver mes anterior", icon: ChevronLeft, active: false },
    { href: baseHref(monthOffset + 1, "completo"), label: "Ver próximo mes", icon: ChevronRight, active: false }
  ];

  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {buttons.map((button) => {
        const Icon = button.icon;
        return (
          <Link
            key={button.label}
            href={button.href}
            className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold shadow-sm transition ${button.active ? "border-accent bg-accent text-white" : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"}`}
          >
            <Icon size={16} />
            {button.label}
          </Link>
        );
      })}
    </div>
  );
}

function MonthPicker({ monthReference, monthOffset }: { monthReference: Date; monthOffset: number }) {
  const months = [
    "ENE",
    "FEB",
    "MAR",
    "ABR",
    "MAY",
    "JUN",
    "JUL",
    "AGO",
    "SEP",
    "OCT",
    "NOV",
    "DIC"
  ];

  return (
    <section className="mb-3 rounded-lg border border-stone-200 bg-white p-2 shadow-sm">
      <div className="mb-2 flex items-center justify-between gap-2 px-1">
        <h2 className="text-sm font-semibold capitalize">{monthLabel(monthReference)}</h2>
        <p className="text-[11px] font-medium text-stone-500">Mes actual</p>
      </div>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12">
        {months.map((label, index) => {
          const href = `/calendario?vista=mes&mes=${index - new Date().getMonth()}&rango=completo`;
          const active = index === monthReference.getMonth();
          return (
            <Link
              key={label}
              href={href}
              className={`inline-flex min-h-10 items-center justify-center rounded-md border px-2 text-[11px] font-black tracking-wide transition ${
                active ? "border-accent bg-accent text-white" : "border-stone-200 bg-stone-50 text-stone-600 hover:bg-white"
              }`}
            >
              {label}
            </Link>
          );
        })}
      </div>
      <p className="mt-2 px-1 text-[11px] font-medium text-stone-500">
        Estás viendo: <span className="font-semibold text-stone-700 capitalize">{monthLabel(monthReference)}</span>
      </p>
    </section>
  );
}

function MonthView({ days, eventos, pendientes }: { days: Date[]; eventos: CalendarEvent[]; pendientes: CalendarTask[] }) {
  const firstVisibleDay = days[0] ?? startOfDay(new Date());
  const leadingEmptyDays = (firstVisibleDay.getDay() + 6) % 7;

  return (
    <section className="rounded-lg border border-stone-200 bg-white p-3 shadow-sm">
      <div className="space-y-2 md:hidden">
        {days.map((day) => {
          const dayEvents = eventsForDay(eventos, day);
          const dayTasks = tasksForDay(pendientes, day);
          const hasItems = dayEvents.length + dayTasks.length > 0;
          const isToday = day.toDateString() === new Date().toDateString();
          return (
            <article key={day.toISOString()} className={`rounded-lg border p-3 ${isToday ? "border-accent bg-accent/5" : "border-stone-100 bg-white"}`}>
              <div className="flex items-start gap-3">
                <div className="w-12 shrink-0 text-center">
                  <p className="text-xs font-semibold uppercase text-stone-400">{weekDays.find((item) => item.value === day.getDay())?.label}</p>
                  <p className="text-xl font-bold">{day.getDate()}</p>
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  {dayEvents.map((evento) => (
                    <Link key={evento.id} href={`/calendario/${evento.id}`} className="block rounded-md border px-2 py-2 text-xs font-medium leading-snug" style={calendarItemStyle(evento.area?.color)}>
                      <CalendarItemText area={evento.area?.nombre} color={evento.area?.color} title={eventLine(evento)} />
                    </Link>
                  ))}
                  {dayTasks.map((pendiente) => (
                    <Link key={pendiente.id} href={`/pendientes/${pendiente.id}`} className="block rounded-md border px-2 py-2 text-xs font-medium leading-snug" style={calendarItemStyle(pendiente.area.color)}>
                      <CalendarItemText area={pendiente.area.nombre} color={pendiente.area.color} title={pendiente.titulo} />
                    </Link>
                  ))}
                  {!hasItems ? <p className="py-2 text-sm text-stone-400">Sin actividades</p> : null}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <div className="min-w-[720px]">
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-stone-500">
            {weekDays.map((day) => <div key={day.value} className="py-2">{day.label}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: leadingEmptyDays }, (_, index) => (
              <div key={`empty-${index}`} className="min-h-28 rounded-md border border-transparent bg-stone-50/40" aria-hidden="true" />
            ))}
            {days.map((day) => {
              const dayEvents = eventsForDay(eventos, day);
              const dayTasks = tasksForDay(pendientes, day);
              const isToday = day.toDateString() === new Date().toDateString();
              return (
                <div key={day.toISOString()} className={`min-h-28 rounded-md border p-2 ${isToday ? "border-accent bg-accent/5" : "border-stone-100 bg-white"}`}>
                  <p className="text-xs font-semibold">{day.getDate()}</p>
                  <div className="mt-2 space-y-1">
                    {dayEvents.slice(0, 3).map((evento) => (
                      <Link key={evento.id} href={`/calendario/${evento.id}`} className="block rounded border px-1.5 py-1 text-[11px]" style={calendarItemStyle(evento.area?.color)}>
                        <CalendarItemText area={evento.area?.nombre} color={evento.area?.color} title={eventLine(evento)} />
                      </Link>
                    ))}
                    {dayTasks.slice(0, Math.max(0, 3 - dayEvents.length)).map((pendiente) => (
                      <Link key={pendiente.id} href={`/pendientes/${pendiente.id}`} className="block rounded border px-1.5 py-1 text-[11px]" style={calendarItemStyle(pendiente.area.color)}>
                        <CalendarItemText area={pendiente.area.nombre} color={pendiente.area.color} title={pendiente.titulo} />
                      </Link>
                    ))}
                    {dayEvents.length + dayTasks.length > 3 ? <p className="text-[11px] font-medium text-stone-400">+{dayEvents.length + dayTasks.length - 3} más</p> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function WeekView({ days, eventos, pendientes }: { days: Date[]; eventos: CalendarEvent[]; pendientes: CalendarTask[] }) {
  return (
    <section className="grid gap-3 md:grid-cols-7">
      {days.map((day) => {
        const dayEvents = eventsForDay(eventos, day);
        const dayTasks = tasksForDay(pendientes, day);
        const isToday = day.toDateString() === new Date().toDateString();
        return (
          <article key={day.toISOString()} className={`rounded-lg border p-3 shadow-sm ${isToday ? "border-accent bg-accent/5" : "border-stone-200 bg-white"}`}>
            <p className="text-xs font-semibold uppercase text-stone-400">{weekDays.find((item) => item.value === day.getDay())?.label}</p>
            <p className="mt-1 text-xl font-bold">{day.getDate()}</p>
            <div className="mt-3 space-y-2">
              {dayEvents.map((evento) => (
                <Link key={evento.id} href={`/calendario/${evento.id}`} className="block rounded-md border px-2 py-2 text-xs leading-snug" style={calendarItemStyle(evento.area?.color)}>
                  <CalendarItemText area={evento.area?.nombre} color={evento.area?.color} title={eventLine(evento)} />
                </Link>
              ))}
              {dayTasks.map((pendiente) => (
                <Link key={pendiente.id} href={`/pendientes/${pendiente.id}`} className="block rounded-md border px-2 py-2 text-xs leading-snug" style={calendarItemStyle(pendiente.area.color)}>
                  <CalendarItemText area={pendiente.area.nombre} color={pendiente.area.color} title={pendiente.titulo} />
                </Link>
              ))}
              {dayEvents.length + dayTasks.length === 0 ? <p className="text-xs text-stone-400">Sin actividades</p> : null}
            </div>
          </article>
        );
      })}
    </section>
  );
}

function DayView({ eventos, pendientes }: { eventos: CalendarEvent[]; pendientes: CalendarTask[] }) {
  const today = new Date();
  const dayEvents = eventsForDay(eventos, today);
  const dayTasks = tasksForDay(pendientes, today);

  return (
    <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
      <h2 className="text-lg font-semibold">Hoy, {formatDate(today)}</h2>
      <div className="mt-4 space-y-3">
        {dayEvents.map((evento) => (
          <Link key={evento.id} href={`/calendario/${evento.id}`} className="block rounded-lg border p-3" style={calendarItemStyle(evento.area?.color)}>
            <p className="font-semibold leading-snug"><CalendarItemText area={evento.area?.nombre} color={evento.area?.color} title={eventLine(evento)} /></p>
            {evento.area ? <p className="mt-1 text-sm opacity-80">{evento.area.nombre}</p> : null}
            {evento.unidad ? <p className="mt-1 text-sm text-stone-500">{evento.unidad.nombre}</p> : null}
          </Link>
        ))}
        {dayTasks.map((pendiente) => (
          <Link key={pendiente.id} href={`/pendientes/${pendiente.id}`} className="block rounded-lg border p-3" style={calendarItemStyle(pendiente.area.color)}>
            <p className="font-semibold leading-snug"><CalendarItemText area={pendiente.area.nombre} color={pendiente.area.color} title={pendiente.titulo} /></p>
            <p className="mt-1 text-sm opacity-80">{pendiente.area.nombre}</p>
          </Link>
        ))}
        {dayEvents.length + dayTasks.length === 0 ? <p className="rounded-lg border border-stone-100 bg-stone-50 p-4 text-sm text-stone-500">No hay actividades para hoy.</p> : null}
      </div>
    </section>
  );
}

export default async function CalendarioPage({ searchParams }: { searchParams: { vista?: Vista; mes?: string; rango?: string } }) {
  await carryOverPendingTasks();
  const vista: Vista = searchParams.vista === "semana" || searchParams.vista === "dia" ? searchParams.vista : "mes";
  const monthOffset = Number.isFinite(Number(searchParams.mes)) ? Number(searchParams.mes) : 0;
  const monthReference = addMonths(new Date(), monthOffset);
  const monthComplete = searchParams.rango === "completo" || monthOffset !== 0;
  const days = monthDays(monthReference, monthComplete);
  const week = weekDates();
  const today = startOfDay(new Date());
  const monthStart = monthComplete ? startOfMonth(monthReference) : today;
  const monthEnd = endOfMonth(monthReference);
  const start = vista === "semana" ? week[0] : vista === "dia" ? today : monthStart;
  const end = vista === "semana" ? endOfDay(week[week.length - 1]) : vista === "dia" ? endOfDay(today) : monthEnd;
  const [eventos, pendientes] = await Promise.all([
    prisma.evento.findMany({ where: { OR: [{ inicio: { gte: start, lte: end } }, { recurrencia: { not: "NINGUNA" } }] }, include: { area: true, unidad: true, pendiente: true }, orderBy: { inicio: "asc" } }),
    prisma.pendiente.findMany({ where: { fechaVencimiento: { gte: start, lte: end } }, include: { area: true }, orderBy: { fechaVencimiento: "asc" } })
  ]);

  const upcoming = [
    ...eventos.map((evento) => ({ id: `e-${evento.id}`, href: `/calendario/${evento.id}`, type: "evento", title: evento.titulo, date: evento.inicio, recurrente: evento.recurrencia !== "NINGUNA", area: evento.area?.nombre, color: evento.area?.color })),
    ...pendientes.map((pendiente) => ({ id: `p-${pendiente.id}`, href: `/pendientes/${pendiente.id}`, type: "pendiente", title: pendiente.titulo, date: pendiente.fechaVencimiento!, recurrente: false, area: pendiente.area.nombre, color: pendiente.area.color }))
  ]
    .filter((item) => item.recurrente || new Date(item.date) >= today)
    .sort((a, b) => +new Date(a.date) - +new Date(b.date));

  return (
    <>
      <PageHeader title="Calendario" subtitle="Vista mensual, semanal o desglose diario." />
      <ViewTabs vista={vista} />
      {vista === "mes" ? <MonthControls monthOffset={monthOffset} complete={monthComplete} /> : null}
      <div className="app-grid pb-24 lg:pb-20">
        <div className="min-w-0">
          {vista === "mes" && monthComplete ? <MonthPicker monthReference={monthReference} monthOffset={monthOffset} /> : null}
          {vista === "mes" && !monthComplete ? <MonthView days={days} eventos={eventos} pendientes={pendientes} /> : null}
          {vista === "mes" && monthComplete ? <MonthView days={days} eventos={eventos} pendientes={pendientes} /> : null}
          {vista === "semana" ? <WeekView days={week} eventos={eventos} pendientes={pendientes} /> : null}
          {vista === "dia" ? <DayView eventos={eventos} pendientes={pendientes} /> : null}
        </div>

        <aside className="min-w-0 space-y-4">
          <section className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
            <h2 className="font-semibold">Agenda</h2>
            <div className="mt-3 space-y-3">
              {upcoming.map((item) => (
                <div key={item.id} className="border-b border-stone-100 pb-3 last:border-0 last:pb-0">
                  <Link href={item.href} className="flex min-w-0 gap-2 rounded-md -m-2 p-2 hover:bg-stone-50">
                    <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={calendarDotStyle(item.color)} />
                    <div className="min-w-0">
                      <p className="pr-14 font-medium sm:pr-0"><CalendarItemText area={item.area} color={item.color} title={item.title} /></p>
                      <p className="text-sm text-stone-500">{item.area ? `${item.area} · ` : ""}{item.recurrente ? "Recurrente semanal" : item.type === "pendiente" ? formatDate(item.date) : formatDateTime(item.date)}</p>
                    </div>
                  </Link>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>

      <Link
        href="/calendario/nuevo"
        className="fixed inset-x-4 bottom-24 z-20 inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-base font-black text-white shadow-lg shadow-accent/20 transition hover:bg-accent/90 lg:bottom-6 lg:left-auto lg:right-8 lg:w-72"
      >
        <CalendarPlus size={20} />
        Crear nuevo evento
      </Link>
    </>
  );
}
