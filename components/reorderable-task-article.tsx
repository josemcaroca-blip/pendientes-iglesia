"use client";

import { ReactNode, useTransition } from "react";
import { movePendienteRelative } from "@/lib/actions";

export function ReorderableTaskArticle({ id, className, children }: { id: string; className: string; children: ReactNode }) {
  const [isPending, startTransition] = useTransition();

  function clearTargets() {
    document.querySelectorAll("[data-pendiente-id]").forEach((element) => {
      element.classList.remove("ring-2", "ring-accent", "rounded-lg", "opacity-70");
    });
  }

  return (
    <article
      data-pendiente-id={id}
      className={`${className} ${isPending ? "opacity-70" : ""}`}
      onDragOver={(event) => {
        event.preventDefault();
        event.currentTarget.classList.add("ring-2", "ring-accent", "rounded-lg");
      }}
      onDragLeave={(event) => {
        event.currentTarget.classList.remove("ring-2", "ring-accent", "rounded-lg");
      }}
      onDrop={(event) => {
        event.preventDefault();
        const draggedId = event.dataTransfer.getData("text/plain");
        const rect = event.currentTarget.getBoundingClientRect();
        const position = event.clientY < rect.top + rect.height / 2 ? "before" : "after";
        clearTargets();
        if (!draggedId || draggedId === id || isPending) return;
        startTransition(async () => {
          await movePendienteRelative(draggedId, id, position);
        });
      }}
    >
      {children}
    </article>
  );
}
