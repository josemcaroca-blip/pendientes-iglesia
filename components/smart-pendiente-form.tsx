"use client";

import { Bot, CheckCircle2, Clock3, Compass, Mic, Send } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import type { SmartPendienteDraft } from "@/lib/smart-pendiente";
import { formatDate } from "@/lib/format";

type SpeechRecognitionConstructor = new () => {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { resultIndex: number; results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export function SmartPendienteForm({ action }: { action: (formData: FormData) => Promise<void> | void }) {
  const formRef = useRef<HTMLFormElement>(null);
  const recognitionRef = useRef<InstanceType<SpeechRecognitionConstructor> | null>(null);
  const committedSpeechRef = useRef("");
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<SmartPendienteDraft | null>(null);
  const [supportsVoice, setSupportsVoice] = useState(false);
  const [listening, setListening] = useState(false);
  const [status, setStatus] = useState<"idle" | "preview" | "saved" | "error">("idle");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setSupportsVoice(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition));
  }, []);

  const toggleVoice = () => {
    if (!supportsVoice) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.lang = "es-CL";
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.onresult = (event) => {
      let interim = "";
      let finalText = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const transcript = event.results[index]?.[0]?.transcript ?? "";
        if (event.results[index]?.isFinal) finalText += transcript;
        else interim += transcript;
      }
      if (finalText.trim()) {
        committedSpeechRef.current = [committedSpeechRef.current, finalText.trim()].filter(Boolean).join(" ");
      }
      setText([committedSpeechRef.current, interim.trim()].filter(Boolean).join(" "));
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true);
    recognition.start();
  };

  const resetDraft = () => {
    setDraft(null);
    setStatus("idle");
  };

  return (
    <section className="dark-surface fixed inset-x-0 bottom-20 z-20 mx-auto max-w-2xl rounded-t-lg border border-accent/20 bg-white/95 p-3 shadow-lg backdrop-blur sm:inset-x-4 sm:rounded-lg lg:sticky lg:inset-x-auto lg:bottom-4 lg:mt-4 lg:max-w-none">
      <div className="mb-2 flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-md bg-accent/10 text-accent"><Bot size={19} /></span>
        <div>
          <h2 className="text-sm font-bold leading-tight">Agregar con IA</h2>
          <p className="text-xs text-stone-500">Escribe o dicta un pendiente y se clasifica solo.</p>
        </div>
      </div>
      <form
        ref={formRef}
        className="grid grid-cols-[minmax(0,1fr)_44px] gap-2 sm:grid-cols-[minmax(0,1fr)_44px_auto]"
        onSubmit={(event) => {
          event.preventDefault();
          if (isPending) return;
          if (draft) {
            const formData = new FormData(event.currentTarget);
            setStatus("idle");
            startTransition(async () => {
              try {
                await action(formData);
                setText("");
                committedSpeechRef.current = "";
                formRef.current?.reset();
                setDraft(null);
                setStatus("saved");
              } catch {
                setStatus("error");
              }
            });
            return;
          }
          const formData = new FormData(event.currentTarget);
          startTransition(async () => {
            try {
              const response = await fetch("/api/pendientes/previsualizar", {
                method: "POST",
                body: formData
              });
              const payload = await response.json();
              if (!response.ok) {
                setStatus("error");
                return;
              }
              setDraft(payload);
              setStatus("preview");
            } catch {
              setStatus("error");
            }
          });
        }}
      >
        <input
          name="texto"
          className="control"
          placeholder="Ej: Agendar dentista, comprar pintura, coordinar JAS..."
          value={text}
          onChange={(event) => {
            committedSpeechRef.current = event.target.value;
            setText(event.target.value);
            if (draft) resetDraft();
          }}
          required
        />
        <button
          type="button"
          className={`flex min-h-11 items-center justify-center rounded-md border text-accent transition ${listening ? "border-red-200 bg-red-50 text-red-600" : "border-accent/20 bg-accent/10 hover:bg-accent hover:text-white"} disabled:border-stone-200 disabled:bg-stone-50 disabled:text-stone-300`}
          onClick={toggleVoice}
          disabled={!supportsVoice || isPending}
          aria-label="Dictar pendiente"
          title={supportsVoice ? "Dictar pendiente" : "Dictado no disponible en este navegador"}
        >
          <Mic size={19} />
        </button>
        <button className="btn btn-primary min-h-11 px-5 sm:min-w-28" disabled={isPending}>
          <Send size={16} />
          <span>{draft ? (isPending ? "Guardando" : "Confirmar") : isPending ? "Revisando" : "Revisar"}</span>
        </button>
      </form>
      {draft ? (
        <div className="dark-soft-surface mt-3 rounded-lg border border-accent/20 bg-accent/5 p-3 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-accent">Borrador listo</p>
              <h3 className="mt-1 text-sm font-bold text-ink">La IA propone crear esto</h3>
            </div>
            <button type="button" className="text-xs font-semibold text-stone-500 underline-offset-4 hover:underline" onClick={resetDraft}>
              Editar texto
            </button>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="dark-soft-surface rounded-md bg-white px-3 py-2">
              <p className="text-[11px] font-bold uppercase text-stone-400">Pendiente</p>
              <p className="mt-1 text-sm font-semibold text-ink">{draft.titulo}</p>
            </div>
            <div className="dark-soft-surface rounded-md bg-white px-3 py-2">
              <p className="text-[11px] font-bold uppercase text-stone-400">Categoría</p>
              <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-ink"><Compass size={14} className="text-accent" /> {draft.areaNombre}</p>
            </div>
            <div className="dark-soft-surface rounded-md bg-white px-3 py-2">
              <p className="text-[11px] font-bold uppercase text-stone-400">Prioridad</p>
              <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-ink"><CheckCircle2 size={14} className="text-accent" /> {draft.prioridad === "ALTA" ? "Alta" : draft.prioridad === "MEDIA" ? "Media" : "Baja"}</p>
            </div>
            <div className="dark-soft-surface rounded-md bg-white px-3 py-2">
              <p className="text-[11px] font-bold uppercase text-stone-400">Fecha sugerida</p>
              <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-ink"><Clock3 size={14} className="text-accent" /> {formatDate(draft.fechaVencimiento)}</p>
            </div>
          </div>
          {draft.contexto ? <p className="dark-soft-surface mt-2 rounded-md bg-white px-3 py-2 text-xs text-stone-500">Contexto: {draft.contexto}</p> : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn btn-muted min-h-10 px-4" onClick={resetDraft} disabled={isPending}>
              Corregir
            </button>
            <button
              type="button"
              className="btn btn-primary min-h-10 px-4"
              disabled={isPending}
              onClick={() => {
                const form = formRef.current;
                if (!form) return;
                const formData = new FormData(form);
                setStatus("idle");
                startTransition(async () => {
                  try {
                    await action(formData);
                    setText("");
                    committedSpeechRef.current = "";
                    form.reset();
                    setDraft(null);
                    setStatus("saved");
                  } catch {
                    setStatus("error");
                  }
                });
              }}
            >
              Confirmar y agregar
            </button>
          </div>
        </div>
      ) : null}
      {status === "saved" ? (
        <div className="mt-3 flex items-center justify-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
          <CheckCircle2 size={16} />
          Pendiente agregado y clasificado
        </div>
      ) : null}
      {status === "error" ? (
        <div className="mt-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
          No se pudo revisar o agregar. Inténtalo de nuevo.
        </div>
      ) : null}
    </section>
  );
}
