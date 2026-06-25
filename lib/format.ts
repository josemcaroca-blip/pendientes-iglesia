export const estados = ["PENDIENTE", "EN_PROGRESO", "EN_ESPERA", "COMPLETADO"] as const;
export const prioridades = ["ALTA", "MEDIA", "BAJA"] as const;
export const tiposUnidad = ["BARRIO", "RAMA", "ESTACA"] as const;
export const recurrencias = ["NINGUNA", "SEMANAL", "MENSUAL"] as const;
export const ambitos = ["IGLESIA", "PERSONAL"] as const;

export type Estado = (typeof estados)[number];
export type Prioridad = (typeof prioridades)[number];
export type TipoUnidad = (typeof tiposUnidad)[number];
export type Recurrencia = (typeof recurrencias)[number];
export type Ambito = (typeof ambitos)[number];

export const estadoLabels: Record<Estado, string> = {
  PENDIENTE: "Pendiente",
  EN_PROGRESO: "En progreso",
  EN_ESPERA: "En espera",
  COMPLETADO: "Completado"
};

export const prioridadLabels: Record<Prioridad, string> = {
  ALTA: "Alta",
  MEDIA: "Media",
  BAJA: "Baja"
};

export function estadoLabel(value: string) {
  return estadoLabels[value as Estado] ?? value;
}

export function prioridadLabel(value: string) {
  return prioridadLabels[value as Prioridad] ?? value;
}

export function formatDate(date?: Date | string | null) {
  if (!date) return "";
  return new Intl.DateTimeFormat("es-CL", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(date));
}

export function formatDateTime(date?: Date | string | null) {
  if (!date) return "";
  return new Intl.DateTimeFormat("es-CL", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(date));
}

export function inputDateValue(date?: Date | null) {
  if (!date) return "";
  return new Date(date).toISOString().slice(0, 10);
}

export function isOverdue(date?: Date | null) {
  if (!date) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(date) < today;
}
