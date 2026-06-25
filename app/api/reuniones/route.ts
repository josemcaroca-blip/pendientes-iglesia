import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { jsonError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { meetingSummarySchema, serializeMeetingSummary } from "@/lib/informes";

const schema = z.object({
  areaId: z.string().min(1),
  titulo: z.string().trim().optional().nullable(),
  fechaReunion: z.string().min(1),
  texto: z.string().trim().min(1),
  summary: meetingSummarySchema
});

async function saveUploadedFile(file: File | null, folder: string) {
  if (!(file instanceof File) || file.size === 0) return null;
  const bytes = Buffer.from(await file.arrayBuffer());
  const safeExtension = extname(file.name).toLowerCase().replace(/[^.\w]/g, "") || "";
  const relativePath = `/uploads/${folder}/${randomUUID()}${safeExtension}`;
  const outputPath = join(process.cwd(), "public", relativePath);
  await mkdir(join(process.cwd(), "public", "uploads", folder), { recursive: true });
  await writeFile(outputPath, bytes);
  return {
    url: relativePath,
    tipo: file.name.split(".").pop()?.toLowerCase() || undefined
  };
}

export async function POST(request: NextRequest) {
  try {
    const form = await request.formData();
    const rawSummary = z.string().min(1).parse(form.get("summary"));
    const data = schema.parse({
      areaId: form.get("areaId"),
      titulo: form.get("titulo"),
      fechaReunion: form.get("fechaReunion"),
      texto: form.get("texto"),
      summary: JSON.parse(rawSummary)
    });
    const area = await prisma.area.findUnique({ where: { id: data.areaId }, select: { nombre: true } });
    if (!area) return NextResponse.json({ error: "No se encontró la categoría." }, { status: 404 });

    const foto = await saveUploadedFile(form.get("foto") instanceof File ? form.get("foto") as File : null, "reuniones");

    const informe = await prisma.informeReunion.create({
      data: {
        titulo: data.titulo || data.summary.titulo,
        texto: serializeMeetingSummary(data.summary),
        fechaReunion: new Date(`${data.fechaReunion}T12:00:00`),
        areaId: data.areaId,
        fotoUrl: foto?.url,
        fotoTipo: foto?.tipo
      }
    });

    return NextResponse.json(informe, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
