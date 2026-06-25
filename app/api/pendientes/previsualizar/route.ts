import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { jsonError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { buildSmartPendienteDraft } from "@/lib/smart-pendiente";

const schema = z.object({
  texto: z.string().trim().min(1)
});

export async function POST(request: NextRequest) {
  try {
    const form = await request.formData().catch(() => null);
    const payload = form ? { texto: form.get("texto")?.toString() ?? "" } : await request.json();
    const data = schema.parse(payload);
    const areas = await prisma.area.findMany({ where: { activo: true }, select: { id: true, nombre: true, ambito: true }, orderBy: { orden: "asc" } });
    const draft = await buildSmartPendienteDraft(data.texto, areas);
    if (!draft) return NextResponse.json({ error: "No se pudo clasificar el pendiente." }, { status: 400 });
    return NextResponse.json(draft);
  } catch (error) {
    return jsonError(error);
  }
}
