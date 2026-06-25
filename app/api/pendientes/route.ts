import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Estado, estados, prioridades } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api";

const schema = z.object({
  titulo: z.string().min(1),
  descripcion: z.string().optional().nullable(),
  areaId: z.string().min(1),
  unidadId: z.string().optional().nullable(),
  responsableId: z.string().optional().nullable(),
  estado: z.enum(estados).optional(),
  prioridad: z.enum(prioridades).optional(),
  fechaVencimiento: z.string().datetime().optional().nullable(),
  proximaRevision: z.string().datetime().optional().nullable(),
  recordatorio: z.boolean().optional()
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const pendientes = await prisma.pendiente.findMany({
    where: {
      areaId: searchParams.get("area") ?? undefined,
      unidadId: searchParams.get("unidad") ?? undefined,
      estado: (searchParams.get("estado") as Estado | null) ?? undefined,
      responsableId: searchParams.get("responsable") ?? undefined
    },
    include: { area: true, unidad: true, responsable: true, seguimientos: true, eventos: true },
    orderBy: { createdAt: "desc" }
  });
  return NextResponse.json(pendientes);
}

export async function POST(request: NextRequest) {
  try {
    const data = schema.parse(await request.json());
    const pendiente = await prisma.pendiente.create({
      data: {
        ...data,
        fechaVencimiento: data.fechaVencimiento ? new Date(data.fechaVencimiento) : undefined,
        proximaRevision: data.proximaRevision ? new Date(data.proximaRevision) : undefined
      }
    });
    return NextResponse.json(pendiente, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
