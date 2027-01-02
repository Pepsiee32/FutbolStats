"use client";

import { useEffect, useMemo, useState } from "react";
import type { Trophy, TrophyInput } from "@/services/trophies";
import {
  defaultTrophyStyleForCompetition,
  extractTrophyNameSuggestions,
  groupTrophiesForCabinet,
  MAX_TROPHY_NAME_LENGTH,
  TROPHY_STYLES,
  type TrophyCompetitionType,
  type TrophyStyleId,
} from "@/utils/trophies";
import ConfirmDialog from "./ConfirmDialog";
import TrophyArtwork from "./TrophyArtwork";
import { IconCheck, IconEdit, IconPlus, IconTrash, IconX } from "./Icons";

type TrophyCabinetProps = {
  trophies: Trophy[];
  knownRivals: string[];
  fmtDate: (iso: string) => string;
  onCreateTrophy: (input: TrophyInput) => Promise<void>;
  onUpdateTrophy: (id: string, input: TrophyInput) => Promise<void>;
  onDeleteTrophy: (id: string) => Promise<void>;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
};

type TrophyFormModalProps = {
  open: boolean;
  editing: Trophy | null;
  suggestions: string[];
  knownRivals: string[];
  onClose: () => void;
  onSave: (input: TrophyInput, existingId: string | null) => Promise<void>;
};

function competitionLabel(c: TrophyCompetitionType) {
  return c === "cup" ? "Copa" : "Torneo";
}

function TrophyFormModal({
  open,
  editing,
  suggestions,
  knownRivals,
  onClose,
  onSave,
}: TrophyFormModalProps) {
  const currentYear = new Date().getFullYear();
  const [name, setName] = useState(() => editing?.name ?? "");
  const [year, setYear] = useState(() => String(editing?.year ?? currentYear));
  const [competitionType, setCompetitionType] = useState<TrophyCompetitionType>(
    () => editing?.competition_type ?? "tournament",
  );
  const [style, setStyle] = useState<TrophyStyleId>(
    () => editing?.style ?? defaultTrophyStyleForCompetition("tournament"),
  );
  const [styleTouched, setStyleTouched] = useState(() => Boolean(editing));
  const [opponent, setOpponent] = useState(() => editing?.opponent ?? "");
  const [notes, setNotes] = useState(() => editing?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, saving, onClose]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;

    const cleanName = name.replace(/\s+/g, " ").trim();
    if (cleanName.length < 2) {
      setError("Ingresá un nombre para el trofeo (mínimo 2 caracteres)");
      return;
    }

    const parsedYear = Number(year);
    if (!Number.isInteger(parsedYear) || parsedYear < 1990 || parsedYear > currentYear) {
      setError(`Ingresá un año válido entre 1990 y ${currentYear}`);
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave(
        {
          match_id: editing?.match_id ?? null,
          name: cleanName,
          style,
          year: parsedYear,
          competition_type: competitionType,
          opponent: opponent.trim() || null,
          score_label: editing?.score_label ?? null,
          match_date: editing?.match_date ?? null,
          notes: notes.trim() || null,
        },
        editing?.id ?? null,
      );
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error && err.message ? err.message : "No se pudo guardar el trofeo");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="trophy-modal-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="w-full max-w-lg surface-card rounded-2xl p-5 sm:p-6 my-4 max-h-[90dvh] overflow-y-auto space-y-5 animate-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 id="trophy-modal-title" className="font-display text-2xl font-bold text-white">
              {editing ? "Editar trofeo" : "Agregar trofeo a tu vitrina"}
            </h3>
            <p className="text-xs text-[#8fa196] mt-0.5">
              {editing
                ? "Actualizá el nombre, modelo de copa o detalles de este título."
                : "Cargá títulos históricos que ganaste antes de usar FutStats."}
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            aria-label="Cerrar"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/5 text-[#9eb0a5] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <IconX size={18} />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          {/* Name + suggestions */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="trophy-name-input" className="text-xs font-semibold text-[#8fa196]">
                Nombre del torneo o copa <span className="text-emerald-400">*</span>
              </label>
              <span className="font-mono-num text-[11px] text-[#5e7066]">
                {name.length}/{MAX_TROPHY_NAME_LENGTH}
              </span>
            </div>
            <input
              id="trophy-name-input"
              type="text"
              maxLength={MAX_TROPHY_NAME_LENGTH}
              placeholder="Ej: Liga Nocturna, Copa Amigos, Apertura F5"
              value={name}
              onChange={(e) => {
                setError(null);
                setName(e.target.value);
              }}
              className="w-full h-11 bg-[#111a15] border border-white/[0.08] rounded-xl px-3.5 text-sm text-white outline-none focus:border-emerald-500"
              style={{ fontSize: "16px" }}
            />
            {suggestions.length > 0 && (
              <div className="mt-2 space-y-1.5">
                <p className="text-[11px] text-[#7c8f84]">
                  Usá el mismo nombre para agrupar títulos repetidos (×2, ×3):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {suggestions.slice(0, 6).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setError(null);
                        setName(s);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        name.trim().toLowerCase() === s.toLowerCase()
                          ? "bg-emerald-500/15 border-emerald-500/60 text-emerald-300"
                          : "bg-[#111a15] border-white/[0.08] text-[#c7d3cc] hover:border-white/20 hover:text-white"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Year & Competition Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="trophy-year-input"
                className="block text-xs font-semibold text-[#8fa196] mb-1.5"
              >
                Año <span className="text-emerald-400">*</span>
              </label>
              <input
                id="trophy-year-input"
                type="number"
                inputMode="numeric"
                min={1990}
                max={currentYear}
                value={year}
                onChange={(e) => {
                  setError(null);
                  setYear(e.target.value);
                }}
                className="w-full h-11 bg-[#111a15] border border-white/[0.08] rounded-xl px-3.5 text-sm font-mono-num text-white outline-none focus:border-emerald-500"
                style={{ fontSize: "16px" }}
              />
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#8fa196] mb-1.5">Competencia</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { value: "tournament", label: "Torneo" },
                    { value: "cup", label: "Copa" },
                  ] as const
                ).map((c) => {
                  const active = competitionType === c.value;
                  return (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => {
                        setCompetitionType(c.value);
                        if (!styleTouched) {
                          setStyle(defaultTrophyStyleForCompetition(c.value));
                        }
                      }}
                      className={`h-11 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? "bg-emerald-500 text-black border-emerald-500"
                          : "bg-[#111a15] text-[#c7d3cc] border-white/[0.08] hover:border-white/20"
                      }`}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 4 Trophy Models Picker */}
          <div>
            <span className="block text-xs font-semibold text-[#8fa196] mb-2">
              Elegí el modelo de copa
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TROPHY_STYLES.map((opt) => {
                const active = style === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setStyle(opt.id);
                      setStyleTouched(true);
                    }}
                    className={`flex flex-col items-center justify-center rounded-xl p-2.5 border transition-all cursor-pointer ${
                      active
                        ? "bg-amber-400/12 border-amber-400/70 shadow-[0_0_20px_rgba(251,191,36,0.12)]"
                        : "bg-[#0c1612] border-white/[0.08] hover:border-white/20"
                    }`}
                  >
                    <TrophyArtwork style={opt.id} size={46} />
                    <span
                      className={`text-xs font-semibold mt-1.5 ${
                        active ? "text-amber-200" : "text-[#d5e0d9]"
                      }`}
                    >
                      {opt.label}
                    </span>
                    <span className="text-[10px] text-[#7c8f84] leading-tight mt-0.5 text-center">
                      {opt.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Opponent & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label
                htmlFor="trophy-opponent-input"
                className="block text-xs font-semibold text-[#8fa196] mb-1.5"
              >
                Rival de la final <span className="font-normal text-[#5e7066]">(opcional)</span>
              </label>
              <input
                id="trophy-opponent-input"
                type="text"
                list="trophy-rivals-datalist"
                maxLength={50}
                placeholder="Ej: Los Pibes FC"
                value={opponent}
                onChange={(e) => setOpponent(e.target.value)}
                className="w-full h-11 bg-[#111a15] border border-white/[0.08] rounded-xl px-3.5 text-sm text-white outline-none focus:border-emerald-500"
                style={{ fontSize: "16px" }}
              />
              {knownRivals.length > 0 && (
                <datalist id="trophy-rivals-datalist">
                  {knownRivals.map((r) => (
                    <option key={r} value={r} />
                  ))}
                </datalist>
              )}
            </div>

            <div>
              <label
                htmlFor="trophy-notes-input"
                className="block text-xs font-semibold text-[#8fa196] mb-1.5"
              >
                Nota <span className="font-normal text-[#5e7066]">(opcional)</span>
              </label>
              <input
                id="trophy-notes-input"
                type="text"
                maxLength={100}
                placeholder="Ej: Ganamos por penales 4-3"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full h-11 bg-[#111a15] border border-white/[0.08] rounded-xl px-3.5 text-sm text-white outline-none focus:border-emerald-500"
                style={{ fontSize: "16px" }}
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl px-3.5 py-2.5 bg-red-500/10 border border-red-500/35 text-xs text-red-200"
            >
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="w-full sm:w-auto h-11 px-4 rounded-xl bg-white/5 text-xs font-semibold text-[#c7d3cc] hover:text-white disabled:opacity-40 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto h-11 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <IconCheck size={15} />
              <span>{saving ? "Guardando..." : editing ? "Guardar cambios" : "Agregar trofeo"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function TrophyCabinet({
  trophies,
  knownRivals,
  fmtDate,
  onCreateTrophy,
  onUpdateTrophy,
  onDeleteTrophy,
  onToast,
}: TrophyCabinetProps) {
  const [selectedGroupKey, setSelectedGroupKey] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTrophy, setEditingTrophy] = useState<Trophy | null>(null);
  const [deletingTrophy, setDeletingTrophy] = useState<Trophy | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const groups = useMemo(() => groupTrophiesForCabinet(trophies), [trophies]);
  const suggestions = useMemo(() => extractTrophyNameSuggestions(trophies), [trophies]);

  const activeGroup = useMemo(
    () => groups.find((g) => g.key === selectedGroupKey) ?? null,
    [groups, selectedGroupKey],
  );

  function openAddModal() {
    setEditingTrophy(null);
    setModalOpen(true);
  }

  function openEditModal(trophy: Trophy) {
    setEditingTrophy(trophy);
    setModalOpen(true);
  }

  async function handleSaveTrophy(input: TrophyInput, existingId: string | null) {
    if (existingId) {
      await onUpdateTrophy(existingId, input);
      onToast("success", "Trofeo actualizado");
    } else {
      await onCreateTrophy(input);
      onToast("success", `«${input.name}» agregado a tu vitrina`);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingTrophy || deleteBusy) return;
    setDeleteBusy(true);
    try {
      await onDeleteTrophy(deletingTrophy.id);
      setDeletingTrophy(null);
      onToast("info", "Trofeo quitado de tu vitrina");
    } catch (err: unknown) {
      onToast("error", err instanceof Error ? err.message : "No se pudo eliminar el trofeo");
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <section
      aria-labelledby="trophy-cabinet-heading"
      className="surface-card rounded-2xl p-5 sm:p-6 space-y-4"
    >
      {/* Cabinet Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-2 min-w-0">
          <h3
            id="trophy-cabinet-heading"
            className="font-display italic uppercase text-xl sm:text-2xl font-bold tracking-wide text-white pr-1.5"
          >
            Vitrina
          </h3>
          <span
            className="font-display italic font-bold text-xl sm:text-2xl tabular-nums text-[#c6ff33] shrink-0 pr-1"
            aria-label={`${trophies.length} ${trophies.length === 1 ? "trofeo" : "trofeos"}`}
          >
            {trophies.length}
          </span>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="h-9 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <IconPlus size={14} />
          <span>Agregar</span>
        </button>
      </div>

      {/* Showcase Shelf */}
      {groups.length === 0 ? (
        <div className="rounded-2xl overflow-hidden border border-white/[0.08] bg-white/[0.02]">
          <div className="px-5 py-7 sm:py-8 flex flex-col items-center text-center">
            <div className="relative flex items-center justify-center">
              <div
                aria-hidden="true"
                className="absolute -inset-6 rounded-full bg-[radial-gradient(circle,rgba(198,255,51,0.08)_0%,transparent_70%)]"
              />
              <TrophyArtwork style="gold" size={64} className="opacity-30 grayscale-[35%]" />
            </div>
            <p className="text-sm font-semibold text-white mt-3">
              Todavía no tenés copas en tu vitrina
            </p>
            <p className="text-xs text-[#8fa196] max-w-md mt-1 leading-relaxed">
              Cuando ganes un Torneo o una Copa podés marcar «Salí campeón» al cargar el partido, o
              sumar tus títulos anteriores desde acá.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="mt-4 h-10 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.1] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <IconPlus size={14} className="text-emerald-400" />
              <span>Agregar primer título</span>
            </button>
          </div>
          <div
            aria-hidden="true"
            className="h-[5px] w-full bg-gradient-to-b from-white/[0.16] via-white/[0.05] to-transparent border-t border-white/[0.14]"
          />
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-2xl overflow-hidden border border-white/[0.09] bg-white/[0.02]">
            <div className="flex overflow-x-auto">
              {groups.map((group) => {
                const isSelected = activeGroup?.key === group.key;
                return (
                  <button
                    key={group.key}
                    type="button"
                    aria-expanded={isSelected}
                    onClick={() =>
                      setSelectedGroupKey((prev) => (prev === group.key ? null : group.key))
                    }
                    className={`group/slot relative shrink-0 w-[150px] sm:w-[166px] flex flex-col items-center text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400 transition-colors cursor-pointer ${
                      isSelected ? "bg-white/[0.05]" : "hover:bg-white/[0.03]"
                    }`}
                  >
                    {/* Lit alcove + trophy artwork */}
                    <div className="relative w-full pt-5 pb-2 px-3 flex items-end justify-center min-h-[112px]">
                      {/* Subtle overhead cabinet spotlight */}
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute inset-0 transition-opacity duration-200 ${
                          isSelected
                            ? "opacity-100 bg-[radial-gradient(ellipse_at_top,rgba(198,255,51,0.12)_0%,rgba(255,255,255,0.05)_38%,transparent_72%)]"
                            : "opacity-80 group-hover/slot:opacity-100 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.08)_0%,rgba(16,185,129,0.02)_40%,transparent_72%)]"
                        }`}
                      />

                      <div className="relative z-10 inline-flex items-end justify-center">
                        <TrophyArtwork
                          style={group.style}
                          size={82}
                          className="drop-shadow-[0_10px_14px_rgba(0,0,0,0.55)] transition-transform duration-200 group-hover/slot:-translate-y-0.5"
                        />

                        {group.count > 1 && (
                          <span
                            className="absolute -right-2.5 bottom-1.5 px-2 py-0.5 rounded-lg bg-[#c6ff33] text-[#05120a] font-display italic font-bold text-sm leading-tight tabular-nums shadow-[0_4px_12px_rgba(198,255,51,0.35)]"
                            aria-label={`Ganado ${group.count} veces`}
                          >
                            ×{group.count}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Continuous translucent shelf rail */}
                    <div
                      aria-hidden="true"
                      className={`w-full h-[5px] border-t transition-colors ${
                        isSelected
                          ? "bg-gradient-to-b from-emerald-400/35 via-emerald-500/10 to-transparent border-emerald-400/55"
                          : "bg-gradient-to-b from-white/[0.16] via-white/[0.05] to-transparent border-white/[0.15]"
                      }`}
                    />

                    {/* Engraved title & compact years */}
                    <div className="w-full px-3 pt-3 pb-3.5 flex flex-col items-center">
                      <div className="min-h-[2.4em] w-full flex items-center justify-center">
                        <span className="font-display italic uppercase font-bold text-[15px] leading-[1.2] tracking-wide text-white text-center break-words px-1.5">
                          {group.name}
                        </span>
                      </div>
                      <span className="font-mono-num text-xs font-medium text-[#9eb0a5] mt-1 px-1 text-center break-words">
                        {group.yearsLabel}
                      </span>
                    </div>
                  </button>
                );
              })}

              {/* Filler to keep continuous shelf rail across full width when few trophies */}
              <div className="flex-1 min-w-0 flex flex-col" aria-hidden="true">
                <div className="min-h-[112px] pt-5 pb-2" />
                <div className="w-full h-[5px] bg-gradient-to-b from-white/[0.16] via-white/[0.05] to-transparent border-t border-white/[0.15]" />
                <div className="flex-1" />
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[#7c8f84] px-0.5">
            Tocá cualquier copa para ver los detalles, editarla o quitarla.
          </p>

          {/* Expanded Trophy Group Details */}
          {activeGroup && (
            <div className="rounded-xl bg-white/[0.03] border border-white/[0.09] p-4 space-y-3 animate-in">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <TrophyArtwork style={activeGroup.style} size={34} className="shrink-0" />
                  <div className="min-w-0">
                    <h4 className="font-display italic uppercase text-lg font-bold text-white truncate pr-1.5">
                      {activeGroup.name}
                    </h4>
                    <p className="text-xs text-[#8fa196]">
                      {activeGroup.count}{" "}
                      {activeGroup.count === 1 ? "título ganado" : "títulos ganados"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Cerrar detalle de trofeo"
                  onClick={() => setSelectedGroupKey(null)}
                  className="w-8 h-8 rounded-lg bg-white/[0.05] text-[#8fa196] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <IconX size={15} />
                </button>
              </div>

              <ul className="divide-y divide-white/[0.06] border-t border-white/[0.07]">
                {activeGroup.items.map((t) => (
                  <li
                    key={t.id}
                    className="py-2.5 first:pt-3 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                        <span className="font-mono-num font-bold text-white">{t.year}</span>
                        <span className="text-[#5e7066]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#c7d3cc]">
                          {competitionLabel(t.competition_type)}
                        </span>
                        {t.opponent && (
                          <>
                            <span className="text-[#5e7066]" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-[#c7d3cc]">vs {t.opponent}</span>
                          </>
                        )}
                        {t.score_label && (
                          <span className="font-mono-num font-semibold text-emerald-400">
                            ({t.score_label})
                          </span>
                        )}
                        {t.match_date && (
                          <>
                            <span className="text-[#5e7066]" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-[#7c8f84]">{fmtDate(t.match_date)}</span>
                          </>
                        )}
                        {t.match_id && (
                          <>
                            <span className="text-[#5e7066]" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-[11px] font-medium text-emerald-400/90">
                              Partido registrado
                            </span>
                          </>
                        )}
                      </div>
                      {t.notes && (
                        <p className="text-xs text-[#8fa196] leading-relaxed">{t.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        aria-label={`Editar ${t.name} ${t.year}`}
                        onClick={() => openEditModal(t)}
                        className="w-8 h-8 rounded-lg text-[#8fa196] hover:text-white hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <IconEdit size={14} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Eliminar ${t.name} ${t.year}`}
                        onClick={() => setDeletingTrophy(t)}
                        className="w-8 h-8 rounded-lg text-[#8fa196] hover:text-red-400 hover:bg-red-500/10 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <IconTrash size={14} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <TrophyFormModal
        key={modalOpen ? (editingTrophy?.id ?? "new") : "closed"}
        open={modalOpen}
        editing={editingTrophy}
        suggestions={suggestions}
        knownRivals={knownRivals}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTrophy}
      />

      <ConfirmDialog
        open={Boolean(deletingTrophy)}
        title="Quitar trofeo de tu vitrina"
        description={
          deletingTrophy
            ? `¿Seguro que querés quitar «${deletingTrophy.name} (${deletingTrophy.year})» de tu vitrina?${
                deletingTrophy.match_id ? " El partido registrado no se va a borrar." : ""
              }`
            : ""
        }
        confirmLabel="Quitar trofeo"
        variant="danger"
        busy={deleteBusy}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingTrophy(null)}
      />
    </section>
  );
}
