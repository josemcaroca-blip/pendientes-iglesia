import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api";

const schema = z.object({ nombre: z.string().min(1), llamamiento: z.string().optional().nullable(), telefono: z.string().optional().nullable(), email: z.string().optional().nullable(), areaId: z.string().optional().nullable(), unidadId: z.string().optional().nullable(), global: z.boolean().optional(), activo: z.boolean().optional() });

export async function GET() {
  return NextResponse.json(await prisma.responsable.findMany({ include: { area: true, unidad: true }, orderBy: { nombre: "asc" } }));
}

export async function POST(request: NextRequest) {
  try {
    return NextResponse.json(await prisma.responsable.create({ data: schema.parse(await request.json()) }), { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
