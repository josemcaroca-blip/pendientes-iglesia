import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { recurrencias } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api";

const schema = z.object({
  titulo: z.string().min(1).optional(),
  descripcion: z.string().optional().nullable(),
  areaId: z.string().optional().nullable(),
  unidadId: z.string().optional().nullable(),
  pendienteId: z.string().optional().nullable(),
  inicio: z.string().datetime().optional(),
  fin: z.string().datetime().optional().nullable(),
  todoElDia: z.boolean().optional(),
  recurrencia: z.enum(recurrencias).optional(),
  diaSemana: z.number().int().min(0).max(6).optional().nullable()
});

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const data = schema.parse(await request.json());
    return NextResponse.json(await prisma.evento.update({
      where: { id: params.id },
      data: { ...data, inicio: data.inicio ? new Date(data.inicio) : undefined, fin: data.fin ? new Date(data.fin) : data.fin }
    }));
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  await prisma.evento.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
