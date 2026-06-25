import { NextResponse } from "next/server";
import { z } from "zod";

const detectedInterviewSchema = z.object({
  nombre: z.string().min(1),
  fecha: z.string().nullable().optional(),
  hora: z.string().nullable().optional(),
  unidad: z.string().nullable().optional(),
  notas: z.string().nullable().optional()
});

const responseSchema = z.object({
  entrevistas: z.array(detectedInterviewSchema)
});

function cleanJson(text: string) {
  return text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
}

export async function POST(request: Request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Falta configurar GEMINI_API_KEY." }, { status: 400 });

  const formData = await request.formData();
  const file = formData.get("imagen");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Sube una imagen para analizar." }, { status: 400 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const mimeType = file.type || "image/jpeg";
  const schema = {
    type: "object",
    properties: {
      entrevistas: {
        type: "array",
        items: {
          type: "object",
          properties: {
            nombre: { type: "string" },
            fecha: { type: "string", nullable: true, description: "Fecha en formato YYYY-MM-DD si se puede determinar." },
            hora: { type: "string", nullable: true, description: "Hora en formato HH:mm si se puede determinar." },
            unidad: { type: "string", nullable: true },
            notas: { type: "string", nullable: true }
          },
          required: ["nombre"]
        }
      }
    },
    required: ["entrevistas"]
  };

  const prompt = [
    "Lee la imagen y extrae entrevistas agendadas.",
    "Devuelve sólo entrevistas reales que aparezcan en la imagen.",
    "Si la fecha u hora no se ve clara, usa null.",
    "Si una fecha no incluye año, usa 2026 como año de referencia.",
    "No inventes nombres, fechas ni unidades."
  ].join("\n");

  const model = process.env.GEMINI_MODEL ?? "gemini-3.1-flash-lite";
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            { inlineData: { mimeType, data: bytes.toString("base64") } }
          ]
        }
      ],
      generationConfig: {
        responseMimeType: "application/json",
        responseJsonSchema: schema
      }
    })
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    return NextResponse.json({ error: `No se pudo analizar la imagen.${errorText ? ` ${errorText.slice(0, 160)}` : ""}` }, { status: 502 });
  }

  const payload = await response.json();
  const content = payload.candidates?.flatMap((candidate: { content?: { parts?: { text?: string }[] } }) => candidate.content?.parts ?? []).map((part: { text?: string }) => part.text ?? "").join("") ?? "";
  const parsed = responseSchema.parse(JSON.parse(cleanJson(content)));
  return NextResponse.json(parsed);
}
