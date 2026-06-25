import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api";

const schema = z.object({ nombre: z.string().min(1).optional(), descripcion: z.string().optional().nullable(), color: z.string().optional().nullable(), orden: z.number().optional(), ambito: z.enum(["IGLESIA", "PERSONAL"]).optional(), activo: z.boolean().optional() });

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    return NextResponse.json(await prisma.area.update({ where: { id: params.id }, data: schema.parse(await request.json()) }));
  } catch (error) {
    return jsonError(error);
  }
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  await prisma.area.update({ where: { id: params.id }, data: { activo: false } });
  return NextResponse.json({ ok: true });
}
