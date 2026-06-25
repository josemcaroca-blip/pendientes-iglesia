"use client";

import { CheckCircle2 } from "lucide-react";
import { ReactNode, useRef, useState, useTransition } from "react";

export function SaveActionForm({
  action,
  children,
  className,
  buttonText = "Guardar",
  pendingText = "Guardando...",
  successText = "Cambios guardados correctamente",
  errorText = "No se pudo guardar. Inténtalo de nuevo.",
  buttonClassName = "btn btn-primary w-full",
  resetOnSuccess = false
}: {
  action: (formData: FormData) => Promise<void> | void;
  children: ReactNode;
  className?: string;
  buttonText?: string;
  pendingText?: string;
  successText?: string;
  errorText?: string;
  buttonClassName?: string;
  resetOnSuccess?: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [isPending, startTransition] = useTransition();
  const statusLayoutClass = className?.includes("grid") ? "sm:col-span-2" : "";

  return (
    <form
      ref={formRef}
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        if (isPending) return;
        const formData = new FormData(event.currentTarget);
        setStatus("idle");
        startTransition(async () => {
          try {
            await action(formData);
            if (resetOnSuccess) formRef.current?.reset();
            setStatus("saved");
          } catch {
            setStatus("error");
          }
        });
      }}
    >
      <fieldset disabled={isPending} className="contents">
        {children}
      </fieldset>
      <button className={buttonClassName} disabled={isPending}>
        {isPending ? pendingText : buttonText}
      </button>
      {status === "saved" ? (
        <div role="status" className={`flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800 shadow-sm ${statusLayoutClass}`}>
          <CheckCircle2 size={20} />
          {successText}
        </div>
      ) : null}
      {status === "error" ? (
        <div role="alert" className={`rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700 shadow-sm ${statusLayoutClass}`}>
          {errorText}
        </div>
      ) : null}
    </form>
  );
}
