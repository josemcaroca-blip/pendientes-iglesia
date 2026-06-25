import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api";

const pendienteSchema = z.object({
  seleccionado: z.boolean().default(true),
  titulo: z.string().trim().min(1),
  areaId: z.string().min(1),
  unidadId: z.string().optional().nullable(),
  responsableId: z.string().optional().nullable(),
  fechaVencimiento: z.string().optional().nullable(),
  prioridad: z.enum(["ALTA", "MEDIA", "BAJA"]).default("MEDIA")
});

const createSchema = z.object({
  titulo: z.string().optional().nullable(),
  texto: z.string().min(1),
  archivoUrl: z.string().optional().nullable(),
  archivoTipo: z.string().optional().nullable(),
  fechaReunion: z.string().min(1),
  horaReunion: z.string().optional().nullable(),
  areaId: z.string().min(1),
  unidadId: z.string().optional().nullable(),
  pendientes: z.array(pendienteSchema)
});

function fechaHoraReunion(fecha: string, hora?: string | null) {
  const normalizedTime = hora?.trim() || "12:00";
  return new Date(`${fecha}T${normalizedTime.length === 5 ? `${normalizedTime}:00` : normalizedTime}`);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();
  const area = searchParams.get("area") ?? undefined;
  const unidad = searchParams.get("unidad") ?? undefined;
  const desde = searchParams.get("desde");
  const hasta = searchParams.get("hasta");
  const informes = await prisma.informeReunion.findMany({
    where: {
      areaId: area,
      unidadId: unidad,
      fechaReunion: desde || hasta ? { gte: desde ? new Date(`${desde}T00:00:00`) : undefined, lte: hasta ? new Date(`${hasta}T23:59:59`) : undefined } : undefined,
      OR: q ? [{ titulo: { contains: q } }, { texto: { contains: q } }] : undefined
    },
    include: { area: true, unidad: true, pendientes: true },
    orderBy: { fechaReunion: "desc" }
  });
  return NextResponse.json(informes);
}

export async function POST(request: NextRequest) {
  try {
    const data = createSchema.parse(await request.json());
    const selected = data.pendientes.filter((pendiente) => pendiente.seleccionado);
    const informe = await prisma.$transaction(async (tx) => {
      const created = await tx.informeReunion.create({
        data: {
          titulo: data.titulo || undefined,
          texto: data.texto,
          archivoUrl: data.archivoUrl || undefined,
          archivoTipo: data.archivoTipo || undefined,
          fechaReunion: fechaHoraReunion(data.fechaReunion, data.horaReunion),
          areaId: data.areaId,
          unidadId: data.unidadId || undefined
        }
      });
      const orderByArea = new Map<string, number>();
      for (const pendiente of selected) {
        if (!orderByArea.has(pendiente.areaId)) {
          orderByArea.set(pendiente.areaId, await tx.pendiente.count({ where: { areaId: pendiente.areaId } }));
        }
        const orden = orderByArea.get(pendiente.areaId) ?? 0;
        orderByArea.set(pendiente.areaId, orden + 1);
        await tx.pendiente.create({
          data: {
            titulo: pendiente.titulo,
            areaId: pendiente.areaId,
            unidadId: pendiente.unidadId || undefined,
            responsableId: pendiente.responsableId || undefined,
            prioridad: pendiente.prioridad,
            orden,
            fechaVencimiento: pendiente.fechaVencimiento ? new Date(`${pendiente.fechaVencimiento}T12:00:00`) : undefined,
            origenInformeId: created.id
          }
        });
      }
      return created;
    });
    return NextResponse.json(informe, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
