import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/api";

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { nota } = z.object({ nota: z.string().trim().min(1) }).parse(await request.json());
    const seguimiento = await prisma.seguimiento.create({ data: { pendienteId: params.id, nota } });
    return NextResponse.json(seguimiento, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
