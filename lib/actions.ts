"use server";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Estado, estados, prioridades, recurrencias, tiposUnidad } from "@/lib/format";
import { parseStoredMeetingSummary, summarizeMeetingWithGemini } from "@/lib/informes";
import type { MeetingSummary } from "@/lib/informes";
import { createMeetingSummaryPdf } from "@/lib/pdf";
import { prisma } from "@/lib/prisma";
import { buildSmartPendienteDraft } from "@/lib/smart-pendiente";

const optionalString = z.string().trim().optional().transform((value) => (value ? value : undefined));
const optionalDate = z.string().optional().transform((value) => {
  if (!value) return undefined;
  return new Date(value.includes("T") ? value : `${value}T12:00:00`);
});
const optionalNumber = z.preprocess((value) => (value === "" || value == null ? undefined : value), z.coerce.number().optional());
const areaColorPalette = {
  IGLESIA: ["#0f766e", "#2563eb", "#7c3aed", "#b45309", "#0891b2", "#dc2626", "#16a34a", "#4b5563", "#9333ea", "#c2410c", "#0369a1"],
  PERSONAL: ["#f97316", "#db2777", "#059669", "#ca8a04", "#6d28d9", "#0284c7", "#be123c", "#64748b", "#15803d"]
} as const;

function comparableText(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
}

function todayAtNoon() {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  return date;
}

function quickDateFromText(text: string) {
  const normalized = comparableText(text);
  const date = todayAtNoon();
  if (/\bmanana\b/.test(normalized)) date.setDate(date.getDate() + 1);
  return date;
}

function inferAreaFromText(text: string, areas: Array<{ id: string; nombre: string; ambito: string }>) {
  const normalized = comparableText(text);
  const direct = areas.find((area) => normalized.includes(comparableText(area.nombre)));
  if (direct) return direct;

  const keywordGroups: Array<{ words: string[]; match: (area: { nombre: string; ambito: string }) => boolean }> = [
    { words: ["jas", "jovenes adultos"], match: (area) => comparableText(area.nombre).includes("jas") },
    { words: ["instituto", "clase"], match: (area) => comparableText(area.nombre).includes("instituto") },
    { words: ["templo", "historia familiar", "recomendacion"], match: (area) => comparableText(area.nombre).includes("templo") || comparableText(area.nombre).includes("historia familiar") },
    { words: ["primaria", "ninos"], match: (area) => comparableText(area.nombre).includes("primaria") },
    { words: ["sumo consejo", "consejo"], match: (area) => comparableText(area.nombre).includes("sumo consejo") },
    { words: ["actividad", "servicio", "bautismo"], match: (area) => comparableText(area.nombre).includes("actividades") },
    { words: ["hogar", "casa", "lavadora", "pintura", "arreglar"], match: (area) => comparableText(area.nombre).includes("hogar") },
    { words: ["familia", "hijo", "hija"], match: (area) => comparableText(area.nombre).includes("familia") },
    { words: ["salud", "doctor", "dentista", "medico"], match: (area) => comparableText(area.nombre).includes("salud") },
    { words: ["finanzas", "pago", "pagar", "cuenta", "banco"], match: (area) => comparableText(area.nombre).includes("finanzas") }
  ];

  for (const group of keywordGroups) {
    if (group.words.some((word) => normalized.includes(word))) {
      const area = areas.find(group.match);
      if (area) return area;
    }
  }

  return areas.find((area) => area.ambito === "IGLESIA") ?? areas[0];
}

async function saveUploadedFile(file: File | null, folder: string) {
  if (!(file instanceof File) || file.size === 0) return null;
  const bytes = Buffer.from(await file.arrayBuffer());
  const safeExtension = extname(file.name).toLowerCase().replace(/[^.\w]/g, "") || "";
  const relativePath = `/uploads/${folder}/${randomUUID()}${safeExtension}`;
  const outputPath = join(process.cwd(), "public", relativePath);
  await mkdir(join(process.cwd(), "public", "uploads", folder), { recursive: true });
  await writeFile(outputPath, bytes);
  return {
    url: relativePath,
    tipo: file.name.split(".").pop()?.toLowerCase() || undefined,
    nombre: file.name
  };
}

async function saveGeneratedFile(buffer: Buffer, folder: string, filename: string) {
  const relativePath = `/uploads/${folder}/${randomUUID()}-${filename}`;
  const outputPath = join(process.cwd(), "public", relativePath);
  await mkdir(join(process.cwd(), "public", "uploads", folder), { recursive: true });
  await writeFile(outputPath, buffer);
  return relativePath;
}

const pendienteSchema = z.object({
  titulo: z.string().trim().min(1),
  descripcion: optionalString,
  areaId: z.string().min(1),
  unidadId: optionalString,
  responsableId: optionalString,
  estado: z.enum(estados).default("PENDIENTE"),
  prioridad: z.enum(prioridades).default("MEDIA"),
  fechaVencimiento: optionalDate,
  proximaRevision: optionalDate,
  recordatorio: z.coerce.boolean().optional().default(false)
});

export async function createPendiente(formData: FormData) {
  const raw = Object.fromEntries(formData);
  const volver = z.string().optional().parse(raw.volver);
  if (raw.responsableId === "__nuevo__") raw.responsableId = "";
  const fecha = typeof raw.fechaVencimientoFecha === "string" ? raw.fechaVencimientoFecha : "";
  const hora = typeof raw.fechaVencimientoHora === "string" ? raw.fechaVencimientoHora : "";
  const horaCompleta = /^\d{2}:\d{2}$/.test(hora) ? hora : "12:00";
  if (fecha) raw.fechaVencimiento = `${fecha}T${horaCompleta}`;
  const data = pendienteSchema.parse(raw);
  const nuevoResponsableNombre = z.string().trim().optional().parse(raw.nuevoResponsableNombre);
  if (!data.responsableId && nuevoResponsableNombre) {
    const responsable = await prisma.responsable.create({
      data: {
        nombre: nuevoResponsableNombre,
        areaId: data.areaId,
        unidadId: data.unidadId,
        activo: true
      }
    });
    data.responsableId = responsable.id;
  }
  const orden = await prisma.pendiente.count({ where: { areaId: data.areaId } });
  const pendiente = await prisma.pendiente.create({ data: { ...data, orden } });
  revalidatePath("/");
  revalidatePath("/pendientes");
  revalidatePath("/responsables");
  revalidatePath(`/areas/${data.areaId}`);
  const target = volver?.startsWith("/") ? volver : `/areas/${data.areaId}`;
  const separator = target.includes("?") ? "&" : "?";
  redirect(`${target}${separator}guardado=ok`);
}

export async function quickCreatePendiente(formData: FormData) {
  const data = pendienteSchema.pick({ titulo: true, areaId: true }).parse(Object.fromEntries(formData));
  await prisma.pendiente.create({ data });
  revalidatePath("/");
  revalidatePath("/pendientes");
}

export async function createSmartPendiente(formData: FormData) {
  const texto = z.string().trim().min(1).parse(formData.get("texto"));
  const areas = await prisma.area.findMany({ where: { activo: true }, select: { id: true, nombre: true, ambito: true }, orderBy: { orden: "asc" } });
  const draft = await buildSmartPendienteDraft(texto, areas);
  if (!draft) return;
  const orden = await prisma.pendiente.count({ where: { areaId: draft.areaId } });

  await prisma.pendiente.create({
    data: {
      titulo: draft.titulo,
      areaId: draft.areaId,
      prioridad: draft.prioridad,
      fechaVencimiento: new Date(draft.fechaVencimiento),
      orden
    }
  });

  revalidatePath("/");
  revalidatePath("/pendientes");
  revalidatePath("/calendario");
  revalidatePath(`/areas/${draft.areaId}`);
}

export async function updatePendiente(id: string, formData: FormData) {
  const raw = Object.fromEntries(formData);
  const fecha = typeof raw.fechaVencimientoFecha === "string" ? raw.fechaVencimientoFecha : "";
  const hora = typeof raw.fechaVencimientoHora === "string" ? raw.fechaVencimientoHora : "";
  const horaCompleta = /^\d{2}:\d{2}$/.test(hora) ? hora : "12:00";
  if (fecha) raw.fechaVencimiento = `${fecha}T${horaCompleta}`;
  const data = pendienteSchema.parse(raw);
  const current = await prisma.pendiente.findUnique({ where: { id }, select: { areaId: true } });
  const movingArea = current && current.areaId !== data.areaId;
  const nextOrden = movingArea ? await prisma.pendiente.count({ where: { areaId: data.areaId } }) : undefined;
  await prisma.pendiente.update({
    where: { id },
    data: {
      ...data,
      orden: nextOrden,
      completadoEn: data.estado === "COMPLETADO" ? new Date() : null
    }
  });
  revalidatePath("/");
  revalidatePath(`/pendientes/${id}`);
  revalidatePath("/pendientes");
  if (current?.areaId) revalidatePath(`/areas/${current.areaId}`);
  revalidatePath(`/areas/${data.areaId}`);
}

export async function setPendienteEstado(id: string, estado: Estado) {
  await prisma.pendiente.update({
    where: { id },
    data: { estado, completadoEn: estado === "COMPLETADO" ? new Date() : null }
  });
  revalidatePath("/");
  revalidatePath("/calendario");
  revalidatePath("/pendientes");
  revalidatePath("/tablero");
  revalidatePath(`/pendientes/${id}`);
}

export async function completePendienteFromHome(id: string) {
  await setPendienteEstado(id, "COMPLETADO");
  redirect("/");
}

export async function movePendiente(id: string, direction: "up" | "down") {
  const current = await prisma.pendiente.findUnique({ where: { id } });
  if (!current) return;

  const prioridadOrden: Record<string, number> = { ALTA: 0, MEDIA: 1, BAJA: 2 };
  const pendientes = (await prisma.pendiente.findMany({ where: { areaId: current.areaId } })).sort((a, b) => {
    const order = (a.orden ?? 0) - (b.orden ?? 0);
    if (order) return order;
    const priority = (prioridadOrden[a.prioridad] ?? 9) - (prioridadOrden[b.prioridad] ?? 9);
    if (priority) return priority;
    const aDate = a.fechaVencimiento ? +a.fechaVencimiento : Number.MAX_SAFE_INTEGER;
    const bDate = b.fechaVencimiento ? +b.fechaVencimiento : Number.MAX_SAFE_INTEGER;
    if (aDate !== bDate) return aDate - bDate;
    return +a.createdAt - +b.createdAt;
  });
  const currentIndex = pendientes.findIndex((pendiente) => pendiente.id === id);
  const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
  if (currentIndex < 0 || targetIndex < 0 || targetIndex >= pendientes.length) return;

  const reordered = [...pendientes];
  const [item] = reordered.splice(currentIndex, 1);
  reordered.splice(targetIndex, 0, item);
  await prisma.$transaction(
    reordered.map((pendiente, index) => prisma.pendiente.update({ where: { id: pendiente.id }, data: { orden: index } }))
  );
  revalidatePath("/");
  revalidatePath("/pendientes");
  revalidatePath(`/areas/${current.areaId}`);
}

export async function movePendienteRelative(id: string, targetId: string, position: "before" | "after") {
  if (id === targetId) return;
  const [current, target] = await Promise.all([
    prisma.pendiente.findUnique({ where: { id } }),
    prisma.pendiente.findUnique({ where: { id: targetId } })
  ]);
  if (!current || !target || current.areaId !== target.areaId) return;

  const prioridadOrden: Record<string, number> = { ALTA: 0, MEDIA: 1, BAJA: 2 };
  const pendientes = (await prisma.pendiente.findMany({ where: { areaId: current.areaId } })).sort((a, b) => {
    const order = (a.orden ?? 0) - (b.orden ?? 0);
    if (order) return order;
    const priority = (prioridadOrden[a.prioridad] ?? 9) - (prioridadOrden[b.prioridad] ?? 9);
    if (priority) return priority;
    const aDate = a.fechaVencimiento ? +a.fechaVencimiento : Number.MAX_SAFE_INTEGER;
    const bDate = b.fechaVencimiento ? +b.fechaVencimiento : Number.MAX_SAFE_INTEGER;
    if (aDate !== bDate) return aDate - bDate;
    return +a.createdAt - +b.createdAt;
  });

  const withoutCurrent = pendientes.filter((pendiente) => pendiente.id !== id);
  const targetIndex = withoutCurrent.findIndex((pendiente) => pendiente.id === targetId);
  if (targetIndex < 0) return;
  const insertIndex = position === "before" ? targetIndex : targetIndex + 1;
  withoutCurrent.splice(insertIndex, 0, current);

  await prisma.$transaction(
    withoutCurrent.map((pendiente, index) => prisma.pendiente.update({ where: { id: pendiente.id }, data: { orden: index } }))
  );
  revalidatePath("/");
  revalidatePath("/pendientes");
  revalidatePath(`/areas/${current.areaId}`);
}

export async function deletePendiente(id: string) {
  await prisma.evento.deleteMany({ where: { pendienteId: id } });
  await prisma.pendiente.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/pendientes");
  redirect("/pendientes");
}

export async function deletePendienteInline(id: string) {
  const pendiente = await prisma.pendiente.findUnique({ where: { id }, select: { areaId: true } });
  await prisma.evento.deleteMany({ where: { pendienteId: id } });
  await prisma.pendiente.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/pendientes");
  revalidatePath("/tablero");
  if (pendiente?.areaId) revalidatePath(`/areas/${pendiente.areaId}`);
}

export async function addSeguimiento(pendienteId: string, formData: FormData) {
  const nota = z.string().trim().min(1).parse(formData.get("nota"));
  await prisma.seguimiento.create({ data: { pendienteId, nota } });
  revalidatePath(`/pendientes/${pendienteId}`);
}

export async function createAreaMeeting(areaId: string, formData: FormData) {
  const raw = Object.fromEntries(formData);
  const area = await prisma.area.findUnique({ where: { id: areaId }, select: { nombre: true } });
  if (!area) return;
  const data = z.object({
    titulo: optionalString,
    texto: z.string().trim().min(1, "Pega el texto completo de la reunión para generar el resumen."),
    fechaReunion: z.string().min(1)
  }).parse(raw);
  const foto = await saveUploadedFile(formData.get("foto") instanceof File ? formData.get("foto") as File : null, "reuniones");
  const summary = await summarizeMeetingWithGemini(data.texto, area.nombre).catch(() => null) ?? {
    titulo: data.titulo || `Resumen reunión ${area.nombre}`,
    resumen: data.texto.slice(0, 900),
    puntos_clave: ["Resumen generado en modo simple porque la IA no respondió."],
    acuerdos: [],
    pendientes: []
  } satisfies MeetingSummary;
  const summaryPdf = createMeetingSummaryPdf(summary, area.nombre, data.fechaReunion);
  const summaryUrl = await saveGeneratedFile(summaryPdf, "reuniones", "resumen.pdf");

  await prisma.informeReunion.create({
    data: {
      titulo: data.titulo || summary.titulo,
      texto: data.texto,
      fechaReunion: new Date(`${data.fechaReunion}T12:00:00`),
      areaId,
      archivoUrl: summaryUrl,
      archivoTipo: "pdf",
      fotoUrl: foto?.url,
      fotoTipo: foto?.tipo
    }
  });
  revalidatePath(`/areas/${areaId}`);
  revalidatePath(`/areas/${areaId}/reuniones`);
  revalidatePath("/informes");
  redirect(`/areas/${areaId}/reuniones?resumen=ok`);
}

export async function generateInformePdf(id: string, formData: FormData) {
  const informe = await prisma.informeReunion.findUnique({ where: { id }, include: { area: true } });
  if (!informe) return;
  const summary = parseStoredMeetingSummary(informe.texto) ?? {
    titulo: informe.titulo || `Informe ${informe.area.nombre}`,
    resumen: informe.texto,
    puntos_clave: [],
    acuerdos: [],
    pendientes: []
  } satisfies MeetingSummary;
  const summaryPdf = createMeetingSummaryPdf(summary, informe.area.nombre, informe.fechaReunion.toISOString().slice(0, 10));
  const summaryUrl = await saveGeneratedFile(summaryPdf, "reuniones", "resumen.pdf");
  await prisma.informeReunion.update({
    where: { id },
    data: {
      archivoUrl: summaryUrl,
      archivoTipo: "pdf"
    }
  });
  const volver = z.string().optional().parse(formData.get("volver") ?? undefined);
  const suffix = volver?.startsWith("/") ? `?volver=${encodeURIComponent(volver)}&pdf=ok` : "?pdf=ok";
  revalidatePath(`/informes/${id}`);
  redirect(`/informes/${id}${suffix}`);
}

export async function addSubtarea(pendienteId: string, formData: FormData) {
  const raw = Object.fromEntries(formData);
  const fecha = typeof raw.fechaVencimientoFecha === "string" ? raw.fechaVencimientoFecha : "";
  const hora = typeof raw.fechaVencimientoHora === "string" ? raw.fechaVencimientoHora : "";
  const horaCompleta = /^\d{2}:\d{2}$/.test(hora) ? hora : "12:00";
  if (fecha) raw.fechaVencimiento = `${fecha}T${horaCompleta}`;
  const data = z.object({
    titulo: z.string().trim().min(1),
    responsableId: optionalString,
    prioridad: z.enum(prioridades).default("MEDIA"),
    fechaVencimiento: optionalDate
  }).parse(raw);
  const pendiente = await prisma.pendiente.findUnique({ where: { id: pendienteId }, select: { areaId: true } });
  const orden = await prisma.subtareaPendiente.count({ where: { pendienteId } });
  await prisma.subtareaPendiente.create({ data: { pendienteId, ...data, orden } });
  revalidatePath(`/pendientes/${pendienteId}`);
  if (pendiente?.areaId) revalidatePath(`/areas/${pendiente.areaId}`);
}

export async function setSubtareaCompletada(id: string, completada: boolean) {
  const subtarea = await prisma.subtareaPendiente.update({
    where: { id },
    data: { completada },
    include: { pendiente: { select: { areaId: true } } }
  });
  revalidatePath(`/pendientes/${subtarea.pendienteId}`);
  revalidatePath(`/areas/${subtarea.pendiente.areaId}`);
}

export async function deleteSubtarea(id: string) {
  const subtarea = await prisma.subtareaPendiente.findUnique({ where: { id }, include: { pendiente: { select: { areaId: true } } } });
  if (!subtarea) return;
  await prisma.subtareaPendiente.delete({ where: { id } });
  revalidatePath(`/pendientes/${subtarea.pendienteId}`);
  revalidatePath(`/areas/${subtarea.pendiente.areaId}`);
}

export async function agendarPendiente(pendienteId: string, formData?: FormData) {
  const pendiente = await prisma.pendiente.findUnique({ where: { id: pendienteId } });
  if (!pendiente) return;
  const inicio = formData?.get("inicio");
  const fechaAgendada = typeof inicio === "string" && inicio ? new Date(inicio) : pendiente.fechaVencimiento;
  if (!fechaAgendada) return;
  await prisma.evento.create({
    data: {
      titulo: pendiente.titulo,
      descripcion: pendiente.descripcion,
      areaId: pendiente.areaId,
      unidadId: pendiente.unidadId,
      pendienteId,
      inicio: fechaAgendada,
      todoElDia: !(typeof inicio === "string" && inicio)
    }
  });
  await prisma.pendiente.update({ where: { id: pendienteId }, data: { recordatorio: true } });
  revalidatePath("/calendario");
  revalidatePath(`/pendientes/${pendienteId}`);
}

async function createAreaData(formData: FormData) {
  const data = z.object({ nombre: z.string().trim().min(1), descripcion: optionalString, color: optionalString, ambito: z.enum(["IGLESIA", "PERSONAL"]).default("IGLESIA") }).parse(Object.fromEntries(formData));
  const existingAreas = await prisma.area.findMany({ where: { ambito: data.ambito, activo: true }, select: { id: true, nombre: true, color: true } });
  const existing = existingAreas.find((area) => comparableText(area.nombre) === comparableText(data.nombre));
  if (existing) {
    revalidatePath(`/ambitos/${data.ambito.toLowerCase()}`);
    return { status: "duplicate" as const, id: existing.id };
  }
  const orden = await prisma.area.count({ where: { ambito: data.ambito } });
  const palette = areaColorPalette[data.ambito];
  const usedColors = new Set(existingAreas.map((area) => area.color).filter(Boolean));
  const availableColor = palette.find((color) => !usedColors.has(color));
  const area = await prisma.area.create({ data: { ...data, color: data.color ?? availableColor ?? palette[orden % palette.length], orden } });
  revalidatePath("/");
  revalidatePath("/areas");
  revalidatePath(`/ambitos/${data.ambito.toLowerCase()}`);
  return { status: "created" as const, id: area.id };
}

export async function createArea(formData: FormData) {
  await createAreaData(formData);
}

export async function createAreaWithStatus(formData: FormData) {
  return createAreaData(formData);
}

export async function updateArea(id: string, formData: FormData) {
  const data = z.object({ nombre: z.string().trim().min(1), descripcion: optionalString, color: optionalString, ambito: z.enum(["IGLESIA", "PERSONAL"]).default("IGLESIA"), activo: z.coerce.boolean().optional().default(false) }).parse(Object.fromEntries(formData));
  await prisma.area.update({ where: { id }, data });
  revalidatePath("/areas");
}

export async function moveArea(id: string, direction: "up" | "down") {
  const current = await prisma.area.findUnique({ where: { id } });
  if (!current) return;

  const areas = await prisma.area.findMany({
    where: { ambito: current.ambito, activo: true },
    orderBy: [{ orden: "asc" }, { createdAt: "asc" }]
  });
  const currentIndex = areas.findIndex((area) => area.id === id);
  const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
  if (currentIndex < 0 || targetIndex < 0 || targetIndex >= areas.length) return;

  const reordered = [...areas];
  const [item] = reordered.splice(currentIndex, 1);
  reordered.splice(targetIndex, 0, item);

  await prisma.$transaction(
    reordered.map((area, index) => prisma.area.update({ where: { id: area.id }, data: { orden: index } }))
  );
  revalidatePath("/");
  revalidatePath("/areas");
  revalidatePath(`/ambitos/${current.ambito.toLowerCase()}`);
}

export async function moveAreaRelative(id: string, targetId: string, position: "before" | "after") {
  if (id === targetId) return;
  const [current, target] = await Promise.all([
    prisma.area.findUnique({ where: { id } }),
    prisma.area.findUnique({ where: { id: targetId } })
  ]);
  if (!current || !target || current.ambito !== target.ambito) return;

  const areas = await prisma.area.findMany({
    where: { ambito: current.ambito, activo: true },
    orderBy: [{ orden: "asc" }, { createdAt: "asc" }]
  });
  const withoutCurrent = areas.filter((area) => area.id !== id);
  const targetIndex = withoutCurrent.findIndex((area) => area.id === targetId);
  if (targetIndex < 0) return;

  const insertIndex = position === "before" ? targetIndex : targetIndex + 1;
  withoutCurrent.splice(insertIndex, 0, current);

  await prisma.$transaction(
    withoutCurrent.map((area, index) => prisma.area.update({ where: { id: area.id }, data: { orden: index } }))
  );
  revalidatePath("/");
  revalidatePath("/areas");
  revalidatePath(`/ambitos/${current.ambito.toLowerCase()}`);
}

export async function deleteAreaWithStatus(id: string) {
  const area = await prisma.area.findUnique({
    where: { id },
    include: {
      _count: { select: { pendientes: true, eventos: true, informes: true, responsables: true } }
    }
  });
  if (!area) return { status: "missing" as const };

  const associated = area._count.pendientes + area._count.eventos + area._count.informes + area._count.responsables;
  if (associated > 0) {
    return {
      status: "blocked" as const,
      pendientes: area._count.pendientes,
      eventos: area._count.eventos,
      informes: area._count.informes,
      responsables: area._count.responsables
    };
  }

  await prisma.area.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/areas");
  revalidatePath(`/ambitos/${area.ambito.toLowerCase()}`);
  return { status: "deleted" as const };
}

export async function createUnidad(formData: FormData) {
  const data = z.object({ nombre: z.string().trim().min(1), tipo: z.enum(tiposUnidad).default("BARRIO") }).parse(Object.fromEntries(formData));
  await prisma.unidad.create({ data });
  revalidatePath("/unidades");
}

export async function updateUnidad(id: string, formData: FormData) {
  const data = z.object({ nombre: z.string().trim().min(1), tipo: z.enum(tiposUnidad), activo: z.coerce.boolean().optional().default(false) }).parse(Object.fromEntries(formData));
  await prisma.unidad.update({ where: { id }, data });
  revalidatePath("/unidades");
}

export async function createResponsable(formData: FormData) {
  const data = z.object({
    nombre: z.string().trim().min(1),
    llamamiento: optionalString,
    telefono: optionalString,
    email: optionalString,
    areaId: optionalString,
    unidadId: optionalString,
    global: z.coerce.boolean().optional().default(false)
  }).parse(Object.fromEntries(formData));
  await prisma.responsable.create({ data });
  revalidatePath("/responsables");
  revalidatePath("/pendientes");
}

const entrevistadoSchema = z.object({
  nombre: z.string().trim().min(1),
  telefono: optionalString,
  unidadId: optionalString,
  trabajo: optionalString,
  habilidades: optionalString,
  llamamientosAnteriores: optionalString,
  estudios: optionalString,
  queEstudio: optionalString,
  hobbie: optionalString,
  idiomas: optionalString,
  cursoFinanzasPersonales: optionalString,
  planAutosuficienciaFamiliar: optionalString,
  estudioVenSigueme: optionalString,
  asistenciaTemplo: optionalString,
  preguntasPrevias: optionalString,
  notas: optionalString,
  proximaEntrevista: optionalDate
});

export async function createEntrevistado(formData: FormData) {
  const raw = Object.fromEntries(formData);
  const telefonoLocal = typeof raw.telefonoLocal === "string" ? raw.telefonoLocal.replace(/\D/g, "") : "";
  if ("telefonoLocal" in raw) raw.telefono = telefonoLocal ? `+569${telefonoLocal}` : "";
  const data = entrevistadoSchema.parse(raw);
  await prisma.entrevistado.create({ data });
  revalidatePath("/entrevistas");
}

export async function updateEntrevistado(id: string, formData: FormData) {
  const raw = Object.fromEntries(formData);
  const telefonoLocal = typeof raw.telefonoLocal === "string" ? raw.telefonoLocal.replace(/\D/g, "") : "";
  if ("telefonoLocal" in raw) raw.telefono = telefonoLocal ? `+569${telefonoLocal}` : "";
  const data = entrevistadoSchema.extend({ activo: z.coerce.boolean().optional().default(false) }).parse(raw);
  await prisma.entrevistado.update({ where: { id }, data });
  revalidatePath("/entrevistas");
}

export async function createEvento(formData: FormData) {
  const parsed = z.object({
    titulo: z.string().trim().min(1),
    descripcion: optionalString,
    areaId: z.string().min(1),
    unidadId: optionalString,
    inicio: z.string().min(1),
    fin: z.string().optional(),
    todoElDia: z.coerce.boolean().optional().default(false),
    recurrencia: z.enum(recurrencias).default("NINGUNA"),
    diaSemana: optionalNumber.pipe(z.number().int().min(0).max(6).optional())
  }).parse(Object.fromEntries(formData));
  await prisma.evento.create({
    data: {
      ...parsed,
      inicio: new Date(parsed.inicio),
      fin: parsed.fin ? new Date(parsed.fin) : undefined
    }
  });
  revalidatePath("/calendario");
}

export async function updateEvento(id: string, formData: FormData) {
  const parsed = z.object({
    titulo: z.string().trim().min(1),
    descripcion: optionalString,
    areaId: z.string().min(1),
    unidadId: optionalString,
    inicio: z.string().min(1),
    fin: z.string().optional(),
    recurrencia: z.enum(recurrencias).default("NINGUNA"),
    diaSemana: optionalNumber.pipe(z.number().int().min(0).max(6).optional())
  }).parse(Object.fromEntries(formData));
  await prisma.evento.update({
    where: { id },
    data: {
      ...parsed,
      inicio: new Date(parsed.inicio),
      fin: parsed.fin ? new Date(parsed.fin) : null,
      diaSemana: parsed.recurrencia === "SEMANAL" ? parsed.diaSemana : null
    }
  });
  revalidatePath("/calendario");
  revalidatePath(`/calendario/${id}`);
}

export async function deleteEvento(id: string) {
  await prisma.evento.delete({ where: { id } });
  revalidatePath("/calendario");
  redirect("/calendario");
}
