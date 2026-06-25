import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api";

const schema = z.object({ nombre: z.string().min(1), descripcion: z.string().optional().nullable(), color: z.string().optional().nullable(), orden: z.number().optional(), ambito: z.enum(["IGLESIA", "PERSONAL"]).optional(), activo: z.boolean().optional() });

export async function GET() {
  return NextResponse.json(await prisma.area.findMany({ orderBy: { orden: "asc" } }));
}

export async function POST(request: NextRequest) {
  try {
    const data = schema.parse(await request.json());
    return NextResponse.json(await prisma.area.create({ data }), { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
