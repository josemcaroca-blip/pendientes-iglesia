import { NextRequest, NextResponse } from "next/server";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { writeFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import mammoth from "mammoth";
import { z } from "zod";
import { analyzeWithClaude, analyzeWithGemini, analyzeWithOpenAI, heuristicExtract } from "@/lib/informes";
import { jsonError } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const execFileAsync = promisify(execFile);

async function extractFileText(file: File) {
  const buffer = Buffer.from(await file.arrayBuffer());
  const name = file.name.toLowerCase();
  if (name.endsWith(".txt")) return buffer.toString("utf8");
  if (name.endsWith(".docx")) return (await mammoth.extractRawText({ buffer })).value;
  if (name.endsWith(".pdf")) {
    const path = join(tmpdir(), `informe-${randomUUID()}.pdf`);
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
  throw new Error("Formato no soportado. Usa .txt, .docx o .pdf.");
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") ?? "";
    let texto = "";
    let archivoUrl: string | undefined;
    let archivoTipo: string | undefined;
    let areaId: string | undefined;
    let unidadId: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      texto = z.string().optional().parse(form.get("texto") ?? "") ?? "";
      areaId = z.string().optional().parse(form.get("areaId") ?? undefined);
      unidadId = z.string().optional().parse(form.get("unidadId") ?? undefined);
      const file = form.get("archivo");
      if (file instanceof File && file.size > 0) {
        texto = await extractFileText(file);
        archivoUrl = file.name;
        archivoTipo = file.name.split(".").pop()?.toLowerCase();
      }
    } else {
      const body = z.object({ texto: z.string().min(1), areaId: z.string().optional(), unidadId: z.string().optional().nullable() }).parse(await request.json());
      texto = body.texto;
      areaId = body.areaId;
      unidadId = body.unidadId ?? undefined;
    }

    if (!texto.trim()) {
      return NextResponse.json({ error: "El informe no tiene texto para analizar." }, { status: 400 });
    }

    const areas = await prisma.area.findMany({
      where: { activo: true },
      select: { id: true, nombre: true, ambito: true },
      orderBy: [{ ambito: "asc" }, { orden: "asc" }]
    });
    const selectedArea = areaId ? areas.find((area) => area.id === areaId) : null;
    const contextAreas = selectedArea ? [selectedArea, ...areas.filter((area) => area.id !== selectedArea.id)] : areas;
    const analysisContext = { areas: contextAreas.map((area) => ({ nombre: area.nombre, ambito: area.ambito })) };

    const geminiPendientes = await analyzeWithGemini(texto, analysisContext);
    const openAiPendientes = geminiPendientes ? null : await analyzeWithOpenAI(texto, analysisContext);
    const claudePendientes = geminiPendientes || openAiPendientes ? null : await analyzeWithClaude(texto, analysisContext);
    const pendientes = geminiPendientes ?? openAiPendientes ?? claudePendientes ?? heuristicExtract(texto, analysisContext);
    const modo = geminiPendientes ? "gemini" : openAiPendientes ? "openai" : claudePendientes ? "claude" : "heuristico";
    return NextResponse.json({ pendientes, texto, archivoUrl, archivoTipo, modo, areaId, unidadId });
  } catch (error) {
    return jsonError(error);
  }
}
