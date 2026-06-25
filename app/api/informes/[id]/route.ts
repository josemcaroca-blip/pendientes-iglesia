import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_: NextRequest, { params }: { params: { id: string } }) {
  const informe = await prisma.informeReunion.findUnique({
    where: { id: params.id },
    include: { area: true, unidad: true, pendientes: { include: { area: true, responsable: true } } }
  });
  return informe ? NextResponse.json(informe) : NextResponse.json({ error: "No encontrado" }, { status: 404 });
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  await prisma.informeReunion.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
