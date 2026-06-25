"use client";

import { GripVertical } from "lucide-react";
import { PointerEvent, useEffect, useRef, useTransition } from "react";
import { moveAreaRelative } from "@/lib/actions";

type DragState = {
  startX: number;
  startY: number;
  moved: boolean;
};

export function CategoryDragHandle({ id }: { id: string }) {
  const [isPending, startTransition] = useTransition();
  const dragState = useRef<DragState>({ startX: 0, startY: 0, moved: false });

  function cleanup() {
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
    document.querySelectorAll("[data-area-id]").forEach((element) => {
      element.classList.remove("ring-2", "ring-accent", "rounded-lg");
    });
  }

  useEffect(() => {
    cleanup();
    window.addEventListener("blur", cleanup);
    document.addEventListener("visibilitychange", cleanup);
    return () => {
      window.removeEventListener("blur", cleanup);
      document.removeEventListener("visibilitychange", cleanup);
      cleanup();
    };
  }, []);

  function targetAt(clientX: number, clientY: number) {
    return document.elementFromPoint(clientX, clientY)?.closest("[data-area-id]");
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (isPending) return;
    event.preventDefault();
    cleanup();
    dragState.current = { startX: event.clientX, startY: event.clientY, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
    document.body.style.cursor = "grabbing";
    document.body.style.userSelect = "none";
  }

  function handlePointerMove(event: PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    const dx = Math.abs(event.clientX - dragState.current.startX);
    const dy = Math.abs(event.clientY - dragState.current.startY);
    if (dx > 8 || dy > 8) dragState.current.moved = true;
    if (!dragState.current.moved) return;

    document.querySelectorAll("[data-area-id]").forEach((element) => {
      element.classList.remove("ring-2", "ring-accent", "rounded-lg");
    });
    const target = targetAt(event.clientX, event.clientY);
    if (target && target.getAttribute("data-area-id") !== id) {
      target.classList.add("ring-2", "ring-accent", "rounded-lg");
    }
  }

  function handlePointerUp(event: PointerEvent<HTMLButtonElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (!dragState.current.moved) {
      cleanup();
      return;
    }

    const target = targetAt(event.clientX, event.clientY);
    const targetId = target?.getAttribute("data-area-id");
    const rect = target?.getBoundingClientRect();
    cleanup();
    if (!targetId || targetId === id || !rect || isPending) return;

    const position = event.clientY < rect.top + rect.height / 2 ? "before" : "after";
    startTransition(async () => {
      await moveAreaRelative(id, targetId, position);
    });
  }

  return (
    <button
      type="button"
      className={`grid h-6 w-4 touch-none cursor-grab place-items-center rounded-md text-stone-300 transition hover:bg-stone-50 hover:text-stone-500 active:cursor-grabbing ${isPending ? "opacity-60" : ""}`}
      aria-label="Tomar y arrastrar categoría"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={cleanup}
      onLostPointerCapture={cleanup}
    >
      <GripVertical size={13} />
    </button>
  );
}
