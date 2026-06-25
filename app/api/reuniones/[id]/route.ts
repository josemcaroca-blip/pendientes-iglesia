import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { jsonError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { meetingSummarySchema, serializeMeetingSummary } from "@/lib/informes";
import { revalidatePath } from "next/cache";

const schema = z.object({
  titulo: z.string().trim().min(1),
  areaId: z.string().trim().min(1),
  summary: meetingSummarySchema
});

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const data = schema.parse(await request.json());
    const current = await prisma.informeReunion.findUnique({ where: { id: params.id }, select: { areaId: true } });
    const informe = await prisma.informeReunion.update({
      where: { id: params.id },
      data: {
        titulo: data.titulo,
        areaId: data.areaId,
        texto: serializeMeetingSummary(data.summary),
        archivoUrl: null,
        archivoTipo: null
      }
    });
    if (current?.areaId && current.areaId !== data.areaId) {
      revalidatePath(`/areas/${current.areaId}`);
      revalidatePath(`/areas/${data.areaId}`);
    }
    revalidatePath(`/informes`);
    revalidatePath(`/informes/${params.id}`);
    return NextResponse.json(informe);
  } catch (error) {
    return jsonError(error);
  }
}
