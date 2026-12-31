"use client";

import { useEffect, useState } from "react";
import type { FeedbackKind } from "@/services/feedback";
import { IconX } from "./Icons";

type FeedbackModalProps = {
  open: boolean;
  onClose: () => void;
  onSubmit: (kind: FeedbackKind, message: string) => Promise<void>;
};

export default function FeedbackModal({ open, onClose, onSubmit }: FeedbackModalProps) {
  const [kind, setKind] = useState<FeedbackKind>("ui");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !sending) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, sending, onClose]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim() || sending) return;
    try {
      setSending(true);
      await onSubmit(kind, message.trim());
      setMessage("");
      onClose();
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-modal-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => {
        if (!sending) onClose();
      }}
    >
      <div
        className="w-full max-w-md surface-card rounded-2xl p-5 sm:p-6 max-h-[90dvh] overflow-y-auto space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 id="feedback-modal-title" className="font-display text-2xl font-bold text-white">
              Enviar sugerencia
            </h3>
            <p className="text-xs text-[#8fa196] mt-0.5">
              Contanos qué te gustaría sumar o mejorar en FutStats.
            </p>
          </div>
          <button
            type="button"
            disabled={sending}
            aria-label="Cerrar"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/5 text-[#9eb0a5] hover:text-white flex items-center justify-center"
          >
            <IconX size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: "ui", label: "Diseño / Uso" },
                { id: "stats", label: "Estadísticas" },
                { id: "viz", label: "Gráficos" },
                { id: "achievement", label: "Logros" },
              ] as const
            ).map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setKind(k.id)}
                className={`h-10 rounded-xl text-xs font-semibold border transition-colors ${
                  kind === k.id
                    ? "bg-emerald-500 text-black border-emerald-500"
                    : "bg-[#111a15] text-[#c7d3cc] border-white/[0.08]"
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>

          <textarea
            rows={4}
            required
            maxLength={1000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Escribí tu idea o mejora..."
            className="w-full bg-[#111a15] border border-white/[0.08] rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-500 resize-none"
            style={{ fontSize: "16px" }}
          />

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button
              type="button"
              disabled={sending}
              onClick={onClose}
              className="w-full sm:w-auto h-11 px-4 rounded-xl bg-white/5 text-xs font-semibold text-[#c7d3cc]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={sending || !message.trim()}
              className="w-full sm:w-auto h-11 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold disabled:opacity-50"
            >
              {sending ? "Enviando..." : "Enviar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
