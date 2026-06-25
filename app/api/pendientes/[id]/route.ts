import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { estados, prioridades } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api";

const schema = z.object({
  titulo: z.string().min(1).optional(),
  descripcion: z.string().optional().nullable(),
  areaId: z.string().optional(),
  unidadId: z.string().optional().nullable(),
  responsableId: z.string().optional().nullable(),
  estado: z.enum(estados).optional(),
  prioridad: z.enum(prioridades).optional(),
  fechaVencimiento: z.string().datetime().optional().nullable(),
  proximaRevision: z.string().datetime().optional().nullable(),
  recordatorio: z.boolean().optional()
});

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const pendiente = await prisma.pendiente.findUnique({ where: { id: params.id }, include: { area: true, unidad: true, responsable: true, seguimientos: true, eventos: true } });
  return pendiente ? NextResponse.json(pendiente) : NextResponse.json({ error: "No encontrado" }, { status: 404 });
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const data = schema.parse(await request.json());
    const pendiente = await prisma.pendiente.update({
      where: { id: params.id },
      data: {
        ...data,
        fechaVencimiento: data.fechaVencimiento ? new Date(data.fechaVencimiento) : data.fechaVencimiento,
        proximaRevision: data.proximaRevision ? new Date(data.proximaRevision) : data.proximaRevision,
        completadoEn: data.estado === "COMPLETADO" ? new Date() : data.estado ? null : undefined
      }
    });
    return NextResponse.json(pendiente);
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  await prisma.pendiente.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
