import { z } from "zod";

export const informeSuggestionSchema = z.object({
  descripcion: z.string().min(1),
  area_sugerida: z.string().nullable().optional(),
  responsable_sugerido: z.string().nullable().optional(),
  fecha_sugerida: z.string().nullable().optional(),
  prioridad_sugerida: z.enum(["ALTA", "MEDIA", "BAJA"]).default("MEDIA"),
  contexto: z.string().nullable().optional()
});

export const informeAnalysisSchema = z.object({
  pendientes: z.array(informeSuggestionSchema)
});

export type InformeSuggestion = z.infer<typeof informeSuggestionSchema>;

export type InformeAnalysisContext = {
  areas?: Array<{ nombre: string; ambito?: string | null }>;
};

export type MeetingSummary = {
  titulo: string;
  resumen: string;
  puntos_clave: string[];
  acuerdos: string[];
  pendientes: string[];
};

export const meetingSummarySchema = z.object({
  titulo: z.string().min(1),
  resumen: z.string().min(1),
  puntos_clave: z.array(z.string()).default([]),
  acuerdos: z.array(z.string()).default([]),
  pendientes: z.array(z.string()).default([])
});

export function serializeMeetingSummary(summary: MeetingSummary) {
  return JSON.stringify({ tipo: "meeting-summary-v1", summary });
}

export function parseStoredMeetingSummary(text: string): MeetingSummary | null {
  try {
    const parsed = JSON.parse(text) as { tipo?: string; summary?: unknown };
    if (parsed.tipo !== "meeting-summary-v1") return null;
    return meetingSummarySchema.parse(parsed.summary);
  } catch {
    return null;
  }
}

const informeExtractionInstructions = [
  "Actúa como un asistente especializado en informes de reunión y seguimiento de pendientes.",
  "Lee el documento completo antes de responder.",
  "Extrae todos los pendientes posibles que estén respaldados por el texto: acuerdos, compromisos, tareas, seguimientos, llamados, coordinaciones, confirmaciones, revisiones, compras, reservas, visitas, mensajes, pagos o preparativos.",
  "Si una frase contiene varias acciones, divídela en pendientes separados.",
  "No agregues resúmenes, opiniones, anuncios generales ni información que no implique una acción futura.",
  "No inventes responsables, fechas ni prioridades.",
  "Clasifica cada pendiente en una de las categorías disponibles sólo cuando el texto lo indique o sea muy evidente. Usa exactamente el nombre de la categoría disponible; si no puedes determinarla con seguridad, usa null.",
  "Cada pendiente debe estar redactado como acción y empezar con verbo en infinitivo cuando sea posible, por ejemplo: Coordinar, Llamar, Revisar, Confirmar, Preparar, Enviar.",
  "La prioridad ALTA se usa sólo si el texto indica urgencia, vencimiento cercano, hoy, mañana, esta semana o dependencia crítica. Si no, usa MEDIA. Usa BAJA sólo para tareas claramente no urgentes.",
  "En contexto incluye una frase corta del informe que respalde el pendiente.",
  "Si no hay pendientes claros, devuelve una lista vacía."
].join("\n");

function contextPrompt(context?: InformeAnalysisContext) {
  const areas = context?.areas?.filter((area) => area.nombre.trim());
  if (!areas?.length) return "";
  return [
    "Categorías disponibles para clasificar cada pendiente:",
    ...areas.map((area) => `- ${area.nombre}`),
    "En area_sugerida responde sólo con uno de esos nombres exactos, sin agregar ámbito, paréntesis ni texto extra. Si no corresponde claramente a ninguna, responde null."
  ].join("\n");
}

export function cleanJson(text: string) {
  return text
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();
}

export function heuristicExtract(text: string, context?: InformeAnalysisContext): InformeSuggestion[] {
  const actionWords = /(acord[oó]|pendiente|coordinar|llamar|revisar|confirmar|preparar|enviar|renovar|visitar|reservar|pagar|hacer|organizar|contactar)/i;
  return splitInformeLines(text)
    .map((line) => line.trim().replace(/^[-*•]\s*/, ""))
    .filter((line) => line.length > 12 && actionWords.test(line))
    .slice(0, 8)
    .map((line) => ({
      descripcion: normalizeTask(line),
      area_sugerida: inferArea(line, context),
      responsable_sugerido: inferResponsable(line),
      fecha_sugerida: null,
      prioridad_sugerida: /urgente|alta|hoy|mañana/i.test(line) ? "ALTA" : "MEDIA",
      contexto: line
    }));
}

function splitInformeLines(text: string) {
  const initialPlaceholder = "__INICIAL_PUNTO__";
  return text
    .replace(/\b([A-ZÁÉÍÓÚÑ])\.\s*(?=[A-ZÁÉÍÓÚÑ][a-záéíóúñ])/g, `$1${initialPlaceholder} `)
    .split(/\n+|(?<=[.!?])\s+/u)
    .map((line) => line.replaceAll(initialPlaceholder, "."));
}

function normalizeTask(line: string) {
  const trimmed = line
    .replace(/\s+/g, " ")
    .replace(/^en la reunión se acordó\s+/i, "")
    .replace(/^se acordó\s+/i, "")
    .replace(/^también\s+/i, "")
    .trim();
  if (/^(llamar|coordinar|revisar|confirmar|preparar|enviar|renovar|visitar|reservar|pagar|organizar|contactar)\b/i.test(trimmed)) {
    return trimmed;
  }
  return `Revisar ${trimmed.charAt(0).toLowerCase()}${trimmed.slice(1)}`;
}

function inferResponsable(line: string) {
  const match = line.match(/\b(?:con|responsable|encargad[ao]|a cargo de)\s+([A-ZÁÉÍÓÚÑ](?:\.|\p{L}+)(?:\s+[A-ZÁÉÍÓÚÑ][\p{L}.]+){0,3})/u);
  return match?.[1]?.replace(/[,.]$/, "").trim() ?? null;
}

function normalizeArea(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function inferArea(line: string, context?: InformeAnalysisContext) {
  const normalizedLine = normalizeArea(line);
  const area = context?.areas?.find((item) => {
    const normalizedName = normalizeArea(item.nombre);
    return normalizedName && normalizedLine.includes(normalizedName);
  });
  return area?.nombre ?? null;
}

export async function analyzeWithClaude(text: string, context?: InformeAnalysisContext) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return null;

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL ?? "claude-sonnet-4-6",
      max_tokens: 1800,
      system: `${informeExtractionInstructions}\n${contextPrompt(context)}\nResponde únicamente JSON válido con la forma {"pendientes":[{"descripcion":"string","area_sugerida":"nombre exacto de categoría o null","responsable_sugerido":"string o null","fecha_sugerida":"YYYY-MM-DD o null","prioridad_sugerida":"ALTA | MEDIA | BAJA","contexto":"frase breve"}]}`,
      messages: [{ role: "user", content: text }]
    })
  });

  if (!response.ok) {
    throw new Error(`Claude respondió ${response.status}`);
  }
  const payload = await response.json();
  const content = payload.content?.map((part: { text?: string }) => part.text ?? "").join("") ?? "";
  return informeAnalysisSchema.parse(JSON.parse(cleanJson(content))).pendientes;
}

export async function analyzeWithOpenAI(text: string, context?: InformeAnalysisContext) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const schema = {
    type: "object",
    additionalProperties: false,
    properties: {
      pendientes: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            descripcion: { type: "string" },
            area_sugerida: { type: ["string", "null"] },
            responsable_sugerido: { type: ["string", "null"] },
            fecha_sugerida: { type: ["string", "null"] },
            prioridad_sugerida: { type: "string", enum: ["ALTA", "MEDIA", "BAJA"] },
            contexto: { type: ["string", "null"] }
          },
          required: ["descripcion", "area_sugerida", "responsable_sugerido", "fecha_sugerida", "prioridad_sugerida", "contexto"]
        }
      }
    },
    required: ["pendientes"]
  };

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? "gpt-5.5",
      input: [
        {
          role: "system",
          content: `${informeExtractionInstructions}\n${contextPrompt(context)}`
        },
        {
          role: "user",
          content: text
        }
      ],
      text: {
        format: {
          type: "json_schema",
          name: "pendientes_informe",
          strict: true,
          schema
        }
      }
    })
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(`OpenAI respondió ${response.status}${errorText ? `: ${errorText.slice(0, 200)}` : ""}`);
  }

  const payload = await response.json();
  const content = payload.output_text ?? payload.output?.flatMap((item: { content?: { text?: string }[] }) => item.content ?? []).map((part: { text?: string }) => part.text ?? "").join("") ?? "";
  return informeAnalysisSchema.parse(JSON.parse(cleanJson(content))).pendientes;
}

export async function analyzeWithGemini(text: string, context?: InformeAnalysisContext) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  const referenceDate = new Date().toISOString().slice(0, 10);

  const schema = {
    type: "object",
    properties: {
      pendientes: {
        type: "array",
        items: {
          type: "object",
          properties: {
            descripcion: { type: "string", description: "Pendiente redactado como acción, idealmente comenzando con verbo." },
            area_sugerida: { type: "string", nullable: true, description: "Nombre exacto de una categoría disponible si el texto permite clasificarla; si no, null." },
            responsable_sugerido: { type: "string", nullable: true },
            fecha_sugerida: { type: "string", nullable: true, description: "Fecha en formato YYYY-MM-DD si aparece explícitamente." },
            prioridad_sugerida: { type: "string", enum: ["ALTA", "MEDIA", "BAJA"] },
            contexto: { type: "string", nullable: true }
          },
          required: ["descripcion", "prioridad_sugerida"]
        }
      }
    },
    required: ["pendientes"]
  };

  const prompt = [
    informeExtractionInstructions,
    contextPrompt(context),
    `Fecha actual de referencia: ${referenceDate}.`,
    "Si una fecha menciona día y mes pero no año, usa el año de referencia o el siguiente si esa fecha ya pasó.",
    "Si no puedes determinar una fecha con seguridad, usa null.",
    "",
    "Informe:",
    text
  ].join("\n");

  const model = process.env.GEMINI_MODEL ?? "gemini-3.1-flash-lite";
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseJsonSchema: schema
      }
    })
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(`Gemini respondió ${response.status}${errorText ? `: ${errorText.slice(0, 200)}` : ""}`);
  }

  const payload = await response.json();
  const content = payload.candidates?.flatMap((candidate: { content?: { parts?: { text?: string }[] } }) => candidate.content?.parts ?? []).map((part: { text?: string }) => part.text ?? "").join("") ?? "";
  return informeAnalysisSchema.parse(JSON.parse(cleanJson(content))).pendientes;
}

export async function summarizeMeetingWithGemini(text: string, areaName: string): Promise<MeetingSummary | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const schema = {
    type: "object",
    properties: {
      titulo: { type: "string" },
      resumen: { type: "string" },
      puntos_clave: { type: "array", items: { type: "string" } },
      acuerdos: { type: "array", items: { type: "string" } },
      pendientes: { type: "array", items: { type: "string" } }
    },
    required: ["titulo", "resumen", "puntos_clave", "acuerdos", "pendientes"]
  };

  const prompt = [
    "Actúa como secretario ejecutivo y resume una transcripción completa de reunión.",
    "Lee todo el texto y genera un resumen claro, útil y fiel al contenido.",
    "No inventes acuerdos, nombres ni fechas. Si algo no aparece claro, omítelo.",
    "Devuelve puntos clave concretos, acuerdos y pendientes posibles.",
    `Área o categoría: ${areaName}.`,
    "",
    "Transcripción:",
    text
  ].join("\n");

  const model = process.env.GEMINI_MODEL ?? "gemini-3.1-flash-lite";
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseJsonSchema: schema
      }
    })
  });

  if (!response.ok) return null;
  const payload = await response.json();
  const content = payload.candidates?.flatMap((candidate: { content?: { parts?: { text?: string }[] } }) => candidate.content?.parts ?? []).map((part: { text?: string }) => part.text ?? "").join("") ?? "";
  return meetingSummarySchema.parse(JSON.parse(cleanJson(content)));
}
