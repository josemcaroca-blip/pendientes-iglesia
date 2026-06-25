import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const areas = [
  ["JAS", "Jovenes Adultos Solteros", "#2563eb", "IGLESIA"],
  ["Instituto", "Clases y coordinacion de Instituto", "#7c3aed", "IGLESIA"],
  ["Escuela Dominical de Estaca", "Seguimiento de Escuela Dominical", "#b45309", "IGLESIA"],
  ["Templo e Historia Familiar", "Obra del templo e historia familiar", "#0891b2", "IGLESIA"],
  ["Actividades", "Actividades de estaca", "#dc2626", "IGLESIA"],
  ["Primaria", "Llamamiento y seguimiento de Primaria", "#16a34a", "IGLESIA"],
  ["Sumo Consejo", "Reuniones y asignaciones del sumo consejo", "#4b5563", "IGLESIA"],
  ["Hogar", "Pendientes del hogar", "#f97316", "PERSONAL"],
  ["Familia", "Seguimiento familiar", "#db2777", "PERSONAL"],
  ["Salud", "Cuidado personal y salud", "#059669", "PERSONAL"],
  ["Finanzas", "Pagos, cuentas y finanzas", "#ca8a04", "PERSONAL"]
] as const;

const unidades = [
  ["Estaca", "ESTACA"],
  ["Batuco", "BARRIO"],
  ["Colina", "BARRIO"],
  ["Lampa", "BARRIO"],
  ["San Martín", "BARRIO"],
  ["Til Til", "BARRIO"],
  ["Valle Grande", "BARRIO"]
] as const;

function slug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function main() {
  for (const [index, area] of areas.entries()) {
    await prisma.area.upsert({
      where: { id: `seed-area-${index}` },
      update: { nombre: area[0], descripcion: area[1], color: area[2], ambito: area[3], orden: index, activo: true },
      create: { id: `seed-area-${index}`, nombre: area[0], descripcion: area[1], color: area[2], ambito: area[3], orden: index }
    });
  }

  for (const [nombre, tipo] of unidades) {
    await prisma.unidad.upsert({
      where: { id: `seed-unidad-${slug(nombre)}` },
      update: { nombre, tipo, activo: true },
      create: { id: `seed-unidad-${slug(nombre)}`, nombre, tipo }
    });
  }

  await prisma.unidad.updateMany({
    where: { nombre: "San Martin" },
    data: { nombre: "San Martín", tipo: "BARRIO", activo: true }
  });

  await prisma.unidad.updateMany({
    where: { nombre: { notIn: unidades.map(([nombre]) => nombre) } },
    data: { activo: false }
  });

  await prisma.responsable.upsert({
    where: { id: "seed-responsable-yo" },
    update: { nombre: "Jose Caroca", llamamiento: "Responsable principal", global: true, areaId: null, activo: true },
    create: { id: "seed-responsable-yo", nombre: "Jose Caroca", llamamiento: "Responsable principal", global: true }
  });

  const now = new Date();
  const nextWeekday = (weekday: number, hour: number) => {
    const date = new Date(now);
    const diff = (weekday + 7 - date.getDay()) % 7;
    date.setDate(date.getDate() + diff);
    date.setHours(hour, 0, 0, 0);
    return date;
  };

  await prisma.evento.upsert({
    where: { id: "seed-evento-entrevistas" },
    update: {
      titulo: "Entrevistas de Estaca - renovacion de recomendaciones del templo",
      recurrencia: "SEMANAL",
      diaSemana: 3,
      areaId: "seed-area-3",
      inicio: nextWeekday(3, 19)
    },
    create: {
      id: "seed-evento-entrevistas",
      titulo: "Entrevistas de Estaca - renovacion de recomendaciones del templo",
      descripcion: "Renovar recomendaciones para el templo.",
      areaId: "seed-area-3",
      recurrencia: "SEMANAL",
      diaSemana: 3,
      inicio: nextWeekday(3, 19)
    }
  });

  await prisma.evento.upsert({
    where: { id: "seed-evento-presidencia" },
    update: {
      titulo: "Reunion de Presidencia",
      recurrencia: "SEMANAL",
      diaSemana: 0,
      areaId: "seed-area-6",
      inicio: nextWeekday(0, 8)
    },
    create: {
      id: "seed-evento-presidencia",
      titulo: "Reunion de Presidencia",
      areaId: "seed-area-6",
      recurrencia: "SEMANAL",
      diaSemana: 0,
      inicio: nextWeekday(0, 8)
    }
  });
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
