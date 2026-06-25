import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api";

const schema = z.object({ nombre: z.string().min(1).optional(), llamamiento: z.string().optional().nullable(), telefono: z.string().optional().nullable(), email: z.string().optional().nullable(), areaId: z.string().optional().nullable(), unidadId: z.string().optional().nullable(), global: z.boolean().optional(), activo: z.boolean().optional() });

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    return NextResponse.json(await prisma.responsable.update({ where: { id: params.id }, data: schema.parse(await request.json()) }));
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  await prisma.responsable.update({ where: { id: params.id }, data: { activo: false } });
  return NextResponse.json({ ok: true });
}
