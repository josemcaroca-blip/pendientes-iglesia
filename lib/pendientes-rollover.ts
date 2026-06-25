import { prisma } from "@/lib/prisma";

function startOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function startsAsMeeting(title: string) {
  const normalized = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
  return normalized.startsWith("reunion");
}

function moveToTodayPreservingTime(date: Date, today: Date) {
  const next = new Date(date);
  next.setFullYear(today.getFullYear(), today.getMonth(), today.getDate());
  return next;
}

export async function carryOverPendingTasks() {
  const today = startOfToday();
  const overdue = await prisma.pendiente.findMany({
    where: {
      estado: { not: "COMPLETADO" },
      fechaVencimiento: { lt: today }
    },
    select: { id: true, titulo: true, fechaVencimiento: true }
  });

  const movable = overdue.filter((pendiente) => pendiente.fechaVencimiento && !startsAsMeeting(pendiente.titulo));
  await Promise.all(
    movable.map((pendiente) =>
      prisma.pendiente.update({
        where: { id: pendiente.id },
        data: { fechaVencimiento: moveToTodayPreservingTime(pendiente.fechaVencimiento!, today) }
      })
    )
  );
}
