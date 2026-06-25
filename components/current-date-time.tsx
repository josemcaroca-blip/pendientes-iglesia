"use client";

import { useEffect, useState } from "react";

function formatCurrentDateTime(date: Date) {
  const formatted = new Intl.DateTimeFormat("es-CL", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
  return `${formatted.charAt(0).toUpperCase()}${formatted.slice(1)}`;
}

export function CurrentDateTime() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="dark-soft-surface rounded-lg border border-stone-200 bg-white px-4 py-3 text-sm font-medium text-stone-700 shadow-sm">
      <span className="block text-xs font-semibold uppercase text-stone-400">Fecha y hora actual</span>
      <span className="mt-1 block">{formatCurrentDateTime(now)}</span>
    </div>
  );
}
