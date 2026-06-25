import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { tiposUnidad } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api";

const schema = z.object({ nombre: z.string().min(1), tipo: z.enum(tiposUnidad).optional(), activo: z.boolean().optional() });

export async function GET() {
  return NextResponse.json(await prisma.unidad.findMany({ orderBy: { nombre: "asc" } }));
}

export async function POST(request: NextRequest) {
  try {
    return NextResponse.json(await prisma.unidad.create({ data: schema.parse(await request.json()) }), { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
