"use client";

import { useEffect, useState } from "react";
import { IconAlertTriangle, IconX } from "./Icons";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "danger" | "default";
  requireText?: string;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
};

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  variant = "default",
  requireText,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const [typed, setTyped] = useState("");

  function handleCancel() {
    setTyped("");
    onCancel();
  }

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) {
        setTyped("");
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  const canConfirm =
    !busy &&
    (!requireText || typed.trim().toUpperCase() === requireText.trim().toUpperCase());

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => {
        if (!busy) handleCancel();
      }}
    >
      <div
        className="w-full max-w-md surface-card rounded-2xl p-5 sm:p-6 max-h-[90dvh] overflow-y-auto space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {variant === "danger" && (
              <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 flex items-center justify-center shrink-0">
                <IconAlertTriangle size={18} />
              </div>
            )}
            <div className="min-w-0">
              <h3
                id="confirm-dialog-title"
                className="font-display text-2xl font-bold text-white leading-tight"
              >
                {title}
              </h3>
              <p className="text-sm text-[#9eb0a5] mt-1.5 leading-relaxed">{description}</p>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            aria-label="Cerrar"
            onClick={handleCancel}
            className="w-10 h-10 rounded-xl bg-white/5 text-[#9eb0a5] hover:text-white flex items-center justify-center shrink-0 disabled:opacity-40"
          >
            <IconX size={17} />
          </button>
        </div>

        {requireText && (
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#9eb0a5]">
              Escribí <strong className="text-white font-mono-num">{requireText}</strong> para confirmar:
            </label>
            <input
              type="text"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={requireText}
              disabled={busy}
              autoFocus
              className="w-full h-11 bg-[#111a15] border border-white/[0.1] rounded-xl px-3.5 text-sm text-white outline-none focus:border-red-500"
              style={{ fontSize: "16px" }}
            />
          </div>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={handleCancel}
            className="w-full sm:w-auto h-11 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#c7d3cc] hover:text-white transition-colors disabled:opacity-40"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={!canConfirm}
            onClick={() => {
              setTyped("");
              void onConfirm();
            }}
            className={`w-full sm:w-auto h-11 px-5 rounded-xl text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer ${
              variant === "danger"
                ? "bg-red-500 hover:bg-red-400 text-black"
                : "bg-emerald-500 hover:bg-emerald-400 text-black"
            }`}
          >
            {busy ? "Procesando..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
