import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { recurrencias } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api";

const schema = z.object({
  titulo: z.string().min(1),
  descripcion: z.string().optional().nullable(),
  areaId: z.string().optional().nullable(),
  unidadId: z.string().optional().nullable(),
  pendienteId: z.string().optional().nullable(),
  inicio: z.string().datetime(),
  fin: z.string().datetime().optional().nullable(),
  todoElDia: z.boolean().optional(),
  recurrencia: z.enum(recurrencias).optional(),
  diaSemana: z.number().int().min(0).max(6).optional().nullable()
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const desde = searchParams.get("desde");
  const hasta = searchParams.get("hasta");
  return NextResponse.json(await prisma.evento.findMany({
    where: desde || hasta ? { inicio: { gte: desde ? new Date(desde) : undefined, lte: hasta ? new Date(hasta) : undefined } } : undefined,
    include: { area: true, unidad: true, pendiente: true },
    orderBy: { inicio: "asc" }
  }));
}

export async function POST(request: NextRequest) {
  try {
    const data = schema.parse(await request.json());
    return NextResponse.json(await prisma.evento.create({ data: { ...data, inicio: new Date(data.inicio), fin: data.fin ? new Date(data.fin) : undefined } }), { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
