"use client";

import { GripVertical } from "lucide-react";
import { PointerEvent, useEffect, useRef, useTransition } from "react";
import { movePendienteRelative } from "@/lib/actions";

type DragState = {
  startX: number;
  startY: number;
  moved: boolean;
};

export function ReorderPendienteControls({ id, className = "", iconSize = 20 }: { id: string; className?: string; iconSize?: number }) {
  const [isPending, startTransition] = useTransition();
  const dragState = useRef<DragState>({ startX: 0, startY: 0, moved: false });

  function cleanup() {
    document.body.style.cursor = "";
    document.body.style.userSelect = "";
    document.querySelectorAll('[data-pendiente-drag-preview="true"]').forEach((element) => element.remove());
    document.querySelectorAll("[data-pendiente-id]").forEach((element) => {
      element.classList.remove("ring-2", "ring-accent", "rounded-lg");
    });
  }

  useEffect(() => {
    cleanup();

    function handleGlobalCancel() {
      cleanup();
    }

    window.addEventListener("blur", handleGlobalCancel);
    document.addEventListener("visibilitychange", handleGlobalCancel);
    return () => {
      window.removeEventListener("blur", handleGlobalCancel);
      document.removeEventListener("visibilitychange", handleGlobalCancel);
      cleanup();
    };
  }, []);

  function getTargetAtPoint(clientX: number, clientY: number) {
    return document.elementFromPoint(clientX, clientY)?.closest("[data-pendiente-id]");
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    if (isPending) return;
    event.preventDefault();
    cleanup();
    dragState.current = {
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    };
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

    document.querySelectorAll("[data-pendiente-id]").forEach((element) => {
      element.classList.remove("ring-2", "ring-accent", "rounded-lg");
    });
    const target = getTargetAtPoint(event.clientX, event.clientY);
    if (target && target.getAttribute("data-pendiente-id") !== id) {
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

    const target = getTargetAtPoint(event.clientX, event.clientY);
    const targetId = target?.getAttribute("data-pendiente-id");
    const rect = target?.getBoundingClientRect();
    cleanup();
    if (!targetId || targetId === id || !rect || isPending) return;

    const position = event.clientY < rect.top + rect.height / 2 ? "before" : "after";
    startTransition(async () => {
      await movePendienteRelative(id, targetId, position);
    });
  }

  return (
    <button
      type="button"
      className={`flex h-10 w-10 touch-none cursor-grab items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-500 shadow-sm transition hover:border-accent/40 hover:bg-accent/5 active:cursor-grabbing ${isPending ? "opacity-60" : ""} ${className}`}
      aria-label="Tomar y arrastrar pendiente"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={cleanup}
      onLostPointerCapture={cleanup}
    >
      <GripVertical size={iconSize} />
    </button>
  );
}
