import { analyzeWithGemini } from "@/lib/informes";

export type SmartPendienteDraft = {
  titulo: string;
  areaId: string;
  areaNombre: string;
  prioridad: "ALTA" | "MEDIA" | "BAJA";
  fechaVencimiento: string;
  contexto?: string | null;
  fuente: "IA" | "heurística";
};

type AreaLite = { id: string; nombre: string; ambito: string };

function comparableText(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
}

function todayAtNoon() {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  return date;
}

function quickDateFromText(text: string) {
  const normalized = comparableText(text);
  const date = todayAtNoon();
  if (/\bmanana\b/.test(normalized)) date.setDate(date.getDate() + 1);
  return date;
}

function inferAreaFromText(text: string, areas: AreaLite[]) {
  const normalized = comparableText(text);
  const direct = areas.find((area) => normalized.includes(comparableText(area.nombre)));
  if (direct) return direct;

  const keywordGroups: Array<{ words: string[]; match: (area: AreaLite) => boolean }> = [
    { words: ["jas", "jovenes adultos"], match: (area) => comparableText(area.nombre).includes("jas") },
    { words: ["instituto", "clase"], match: (area) => comparableText(area.nombre).includes("instituto") },
    { words: ["templo", "historia familiar", "recomendacion"], match: (area) => comparableText(area.nombre).includes("templo") || comparableText(area.nombre).includes("historia familiar") },
    { words: ["primaria", "ninos"], match: (area) => comparableText(area.nombre).includes("primaria") },
    { words: ["sumo consejo", "consejo"], match: (area) => comparableText(area.nombre).includes("sumo consejo") },
    { words: ["actividad", "servicio", "bautismo"], match: (area) => comparableText(area.nombre).includes("actividades") },
    { words: ["hogar", "casa", "lavadora", "pintura", "arreglar"], match: (area) => comparableText(area.nombre).includes("hogar") },
    { words: ["familia", "hijo", "hija"], match: (area) => comparableText(area.nombre).includes("familia") },
    { words: ["salud", "doctor", "dentista", "medico"], match: (area) => comparableText(area.nombre).includes("salud") },
    { words: ["finanzas", "pago", "pagar", "cuenta", "banco"], match: (area) => comparableText(area.nombre).includes("finanzas") }
  ];

  for (const group of keywordGroups) {
    if (group.words.some((word) => normalized.includes(word))) {
      const area = areas.find(group.match);
      if (area) return area;
    }
  }

  return areas.find((area) => area.ambito === "IGLESIA") ?? areas[0];
}

export async function buildSmartPendienteDraft(texto: string, areas: AreaLite[]): Promise<SmartPendienteDraft | null> {
  const aiSuggestion = await analyzeWithGemini(texto, { areas })
    .then((items) => items?.[0] ?? null)
    .catch(() => null);

  const area = aiSuggestion?.area_sugerida ? areas.find((item) => comparableText(item.nombre) === comparableText(aiSuggestion.area_sugerida ?? "")) : null;
  const resolvedArea = area ?? inferAreaFromText(texto, areas);
  if (!resolvedArea) return null;

  const fecha = aiSuggestion?.fecha_sugerida ? new Date(`${aiSuggestion.fecha_sugerida}T12:00:00`) : quickDateFromText(texto);

  return {
    titulo: aiSuggestion?.descripcion ?? texto,
    areaId: resolvedArea.id,
    areaNombre: resolvedArea.nombre,
    prioridad: aiSuggestion?.prioridad_sugerida ?? "MEDIA",
    fechaVencimiento: fecha.toISOString(),
    contexto: aiSuggestion?.contexto ?? null,
    fuente: aiSuggestion ? "IA" : "heurística"
  };
}
