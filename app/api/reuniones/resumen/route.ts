import { NextRequest, NextResponse } from "next/server";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { writeFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { z } from "zod";
import { jsonError } from "@/lib/api";
import { prisma } from "@/lib/prisma";
import { summarizeMeetingWithGemini } from "@/lib/informes";
import type { MeetingSummary } from "@/lib/informes";

export const runtime = "nodejs";

const execFileAsync = promisify(execFile);

const baseSchema = z.object({
  areaId: z.string().min(1),
  titulo: z.string().trim().optional().nullable(),
  fechaReunion: z.string().min(1)
});

async function extractPdfText(file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const path = join(tmpdir(), `reunion-${randomUUID()}.pdf`);
  await writeFile(path, buffer);
  try {
    const python = "/Users/jozzetti/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3";
    const script = "import sys; from pypdf import PdfReader; reader=PdfReader(sys.argv[1]); print('\\n'.join((page.extract_text() or '') for page in reader.pages))";
    const { stdout } = await execFileAsync(python, ["-c", script, path], { maxBuffer: 10 * 1024 * 1024 });
    return stdout;
  } finally {
    await unlink(path).catch(() => undefined);
  }
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") ?? "";
    let data: z.infer<typeof baseSchema> & { texto: string };

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const base = baseSchema.parse({
        areaId: form.get("areaId"),
        titulo: form.get("titulo"),
        fechaReunion: form.get("fechaReunion")
      });
      const file = form.get("archivo");
      const texto = file instanceof File && file.size > 0 ? await extractPdfText(file) : z.string().optional().parse(form.get("texto") ?? "") ?? "";
      data = { ...base, texto: texto.trim() };
    } else {
      data = baseSchema.extend({ texto: z.string().trim().min(1, "Pega el texto completo de la reunión.") }).parse(await request.json());
    }

    if (!data.texto.trim()) {
      return NextResponse.json({ error: "Pega una transcripción o sube un PDF con texto para analizar." }, { status: 400 });
    }

    const area = await prisma.area.findUnique({ where: { id: data.areaId }, select: { nombre: true } });
    if (!area) return NextResponse.json({ error: "No se encontró la categoría." }, { status: 404 });

    const summary = await summarizeMeetingWithGemini(data.texto, area.nombre).catch(() => null) ?? {
      titulo: data.titulo || `Resumen reunión ${area.nombre}`,
      resumen: data.texto.slice(0, 900),
      puntos_clave: ["Resumen generado en modo simple porque la IA no respondió."],
      acuerdos: [],
      pendientes: []
    } satisfies MeetingSummary;

    return NextResponse.json({
      areaId: data.areaId,
      areaNombre: area.nombre,
      titulo: data.titulo || summary.titulo,
      fechaReunion: data.fechaReunion,
      texto: data.texto,
      summary
    });
  } catch (error) {
    return jsonError(error);
  }
}
