"use client";

import { useEffect, useRef, useState } from "react";
import type { Match, MatchType, PlayerPosition, UpdateMatchRequest } from "@/services/matches";
import type { Trophy } from "@/services/trophies";
import { extractDatePart, todayLocalIso, toStableIsoDate } from "@/utils/dates";
import { validateMatchConsistency, type MatchValidationField } from "@/utils/stats";
import {
  defaultTrophyStyleForCompetition,
  type TrophyCompetitionType,
  type TrophyStyleId,
} from "@/utils/trophies";
import MatchPositionVenueFields from "./MatchPositionVenueFields";
import MatchChampionFields from "./MatchChampionFields";
import { IconAlertTriangle, IconStar, IconX } from "./Icons";

export type MatchTrophyEditPayload = {
  name: string;
  style: TrophyStyleId;
  competition_type: TrophyCompetitionType;
};

type EditMatchModalProps = {
  match: Match | null;
  existingTrophy: Trophy | null;
  trophySuggestions: string[];
  ratingColor: (score: number | null | undefined) => string;
  onClose: () => void;
  onSave: (
    id: string,
    payload: UpdateMatchRequest,
    trophyPayload: MatchTrophyEditPayload | null,
  ) => Promise<void>;
  onError: (msg: string) => void;
};

export default function EditMatchModal({
  match,
  existingTrophy,
  trophySuggestions,
  ratingColor,
  onClose,
  onSave,
  onError,
}: EditMatchModalProps) {
  const [date, setDate] = useState(() =>
    match ? (extractDatePart(match.date) ?? todayLocalIso()) : todayLocalIso(),
  );
  const [opponent, setOpponent] = useState(() => match?.opponent ?? "");
  const [format, setFormat] = useState(() => match?.format ?? 5);
  const [matchType, setMatchType] = useState<MatchType>(
    () => (match?.matchType ?? match?.match_type ?? "friendly") as MatchType,
  );
  const [goalsScored, setGoalsScored] = useState(
    () => match?.goalsScored ?? match?.goals_scored ?? 0,
  );
  const [goalsConceded, setGoalsConceded] = useState(
    () => match?.goalsConceded ?? match?.goals_conceded ?? 0,
  );
  const [goals, setGoals] = useState(() => match?.goals ?? 0);
  const [assists, setAssists] = useState(() => match?.assists ?? 0);
  const [position, setPosition] = useState<PlayerPosition>(() => match?.position ?? "mid");
  const [saves, setSaves] = useState(() => match?.saves ?? 0);
  const [selfRating, setSelfRating] = useState(
    () => match?.selfRating ?? match?.self_rating ?? 7,
  );
  const [isMvp, setIsMvp] = useState(() => Boolean(match?.isMvp ?? match?.is_mvp));
  const [isChampion, setIsChampion] = useState(() => Boolean(existingTrophy));
  const [trophyName, setTrophyName] = useState(() => existingTrophy?.name ?? "");
  const [trophyStyle, setTrophyStyle] = useState<TrophyStyleId>(() => {
    if (existingTrophy) return existingTrophy.style;
    const mt = (match?.matchType ?? match?.match_type ?? "friendly") as MatchType;
    return defaultTrophyStyleForCompetition(mt === "cup" ? "cup" : "tournament");
  });
  const [trophyStyleTouched, setTrophyStyleTouched] = useState(() => Boolean(existingTrophy));
  const [trophyError, setTrophyError] = useState<string | null>(null);
  const [notes, setNotes] = useState(() => match?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [validationError, setValidationError] = useState<{
    field: MatchValidationField;
    message: string;
  } | null>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);
  const opponentInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!match) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [match, saving, onClose]);

  if (!match) return null;

  function handleTeamGoalsDelta(delta: number) {
    setGoalsScored((prev) => {
      const next = Math.max(0, Math.min(99, prev + delta));
      if (goals > next) {
        setGoals(next);
      }
      if (goals + assists > next) {
        setAssists(Math.max(0, next - Math.min(goals, next)));
      }
      return next;
    });
  }

  function handleMyGoalsDelta(delta: number) {
    setGoals((prev) => {
      const next = Math.max(0, Math.min(50, prev + delta));
      if (next + assists > goalsScored) {
        setGoalsScored(Math.min(99, next + assists));
      }
      return next;
    });
  }

  function handleAssistsDelta(delta: number) {
    setAssists((prev) => {
      const next = Math.max(0, Math.min(50, prev + delta));
      if (goals + next > goalsScored) {
        setGoalsScored(Math.min(99, goals + next));
      }
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!match || saving) return;

    const check = validateMatchConsistency({
      date,
      opponent,
      goalsScored,
      goalsConceded,
      goals,
      assists,
    });
    if (!check.ok) {
      setValidationError({ field: check.field, message: check.error });
      onError(check.error);
      const targetRef =
        check.field === "date"
          ? dateInputRef.current
          : check.field === "opponent"
            ? opponentInputRef.current
            : null;
      if (targetRef) {
        targetRef.scrollIntoView({ behavior: "smooth", block: "center" });
        targetRef.focus({ preventScroll: true });
      }
      return;
    }

    const canHaveTrophy = matchType === "tournament" || matchType === "cup";
    let trophyPayload: MatchTrophyEditPayload | null = null;
    if (canHaveTrophy && isChampion) {
      const cleanName = trophyName.replace(/\s+/g, " ").trim();
      if (cleanName.length < 2) {
        const msg = "Ingresá el nombre del torneo o copa (mínimo 2 caracteres)";
        setValidationError(null);
        setTrophyError(msg);
        onError(msg);
        return;
      }
      trophyPayload = {
        name: cleanName,
        style: trophyStyle,
        competition_type: matchType,
      };
    }

    setValidationError(null);
    setTrophyError(null);

    const result = goalsScored > goalsConceded ? 1 : goalsScored < goalsConceded ? -1 : 0;

    try {
      setSaving(true);
      await onSave(
        match.id,
        {
          date: toStableIsoDate(date),
          opponent: opponent.trim(),
          format,
          matchType,
          goalsScored,
          goalsConceded,
          goals,
          assists,
          result,
          isMvp,
          is_mvp: isMvp,
          selfRating,
          position,
          saves: position === "gk" ? saves : null,
          notes: notes.trim() || null,
        },
        trophyPayload,
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-match-title"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="w-full max-w-lg surface-card rounded-2xl p-4 sm:p-6 my-4 sm:my-8 max-h-[90dvh] overflow-y-auto space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 id="edit-match-title" className="font-display text-2xl font-bold text-white">
            Editar partido
          </h3>
          <button
            type="button"
            disabled={saving}
            aria-label="Cerrar"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/5 text-[#9eb0a5] hover:text-white flex items-center justify-center"
          >
            <IconX size={18} />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="min-w-0">
              <label
                htmlFor="edit-match-date"
                className="block text-xs font-semibold text-[#8fa196] mb-1.5"
              >
                Fecha <span className="text-emerald-400/80">*</span>
              </label>
              <div
                className={`w-full min-w-0 max-w-full overflow-hidden rounded-xl bg-[#111a15] border transition-colors focus-within:border-emerald-500 ${
                  validationError?.field === "date"
                    ? "border-red-500/80 bg-red-500/[0.06]"
                    : "border-white/[0.08]"
                }`}
              >
                <input
                  id="edit-match-date"
                  ref={dateInputRef}
                  type="date"
                  value={date}
                  max={todayLocalIso()}
                  aria-invalid={validationError?.field === "date"}
                  onChange={(e) => {
                    setDate(e.target.value);
                    if (validationError?.field === "date") setValidationError(null);
                  }}
                  className="w-full min-w-0 max-w-full h-11 bg-transparent border-0 px-3 text-sm text-white outline-none appearance-none"
                  style={{ fontSize: "16px" }}
                />
              </div>
              {validationError?.field === "date" && (
                <p role="alert" className="text-xs text-red-300 mt-1">
                  {validationError.message}
                </p>
              )}
            </div>
            <div className="min-w-0">
              <label
                htmlFor="edit-match-opponent"
                className="block text-xs font-semibold text-[#8fa196] mb-1.5"
              >
                Rival <span className="text-emerald-400/80">*</span>
              </label>
              <input
                id="edit-match-opponent"
                ref={opponentInputRef}
                type="text"
                value={opponent}
                maxLength={50}
                aria-invalid={validationError?.field === "opponent"}
                onChange={(e) => {
                  setOpponent(e.target.value);
                  if (validationError?.field === "opponent") setValidationError(null);
                }}
                className={`w-full min-w-0 h-11 bg-[#111a15] border rounded-xl px-3 text-sm text-white outline-none focus:border-emerald-500 ${
                  validationError?.field === "opponent"
                    ? "border-red-500/80 bg-red-500/[0.06]"
                    : "border-white/[0.08]"
                }`}
                style={{ fontSize: "16px" }}
              />
              {validationError?.field === "opponent" && (
                <p role="alert" className="text-xs text-red-300 mt-1">
                  {validationError.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#8fa196] mb-1.5">Formato</label>
              <div className="grid grid-cols-4 gap-1.5">
                {[5, 7, 8, 11].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFormat(f)}
                    className={`h-11 rounded-lg text-xs font-semibold border ${
                      format === f
                        ? "bg-emerald-500 text-black border-emerald-500"
                        : "bg-[#111a15] text-[#c7d3cc] border-white/[0.08]"
                    }`}
                  >
                    F{f}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#8fa196] mb-1.5">
                Competencia
              </label>
              <select
                value={matchType}
                onChange={(e) => {
                  const next = e.target.value as MatchType;
                  setMatchType(next);
                  setTrophyError(null);
                  if (next === "friendly") {
                    setIsChampion(false);
                  } else if (!trophyStyleTouched) {
                    setTrophyStyle(defaultTrophyStyleForCompetition(next));
                  }
                }}
                className="w-full h-11 px-3 rounded-lg text-xs font-semibold border border-white/[0.08] outline-none focus:border-emerald-500"
              >
                <option value="friendly">Amistoso</option>
                <option value="tournament">Torneo</option>
                <option value="cup">Copa</option>
              </select>
            </div>
          </div>

          {/* Marcador */}
          <div className="flex flex-col gap-3 sm:grid sm:grid-cols-2 sm:gap-4 pt-3 border-t border-white/[0.08]">
            <div className="flex items-center justify-between gap-3 sm:flex-col sm:justify-center sm:gap-1.5">
              <span className="text-sm sm:text-xs text-[#c7d3cc] sm:text-[#7c8f84]">Tu equipo</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  aria-label="Restar gol a tu equipo"
                  onClick={() => handleTeamGoalsDelta(-1)}
                  className="w-11 h-11 rounded-xl bg-[#111a15] border border-white/[0.08]"
                >
                  –
                </button>
                <span className="font-mono-num text-2xl font-bold w-9 text-center text-emerald-400">
                  {goalsScored}
                </span>
                <button
                  type="button"
                  aria-label="Sumar gol a tu equipo"
                  onClick={() => handleTeamGoalsDelta(1)}
                  className="w-11 h-11 rounded-xl bg-[#111a15] border border-white/[0.08]"
                >
                  +
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 sm:flex-col sm:justify-center sm:gap-1.5">
              <span className="text-sm sm:text-xs text-[#c7d3cc] sm:text-[#7c8f84]">Rival</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  aria-label="Restar gol al rival"
                  onClick={() => setGoalsConceded((v) => Math.max(0, v - 1))}
                  className="w-11 h-11 rounded-xl bg-[#111a15] border border-white/[0.08]"
                >
                  –
                </button>
                <span className="font-mono-num text-2xl font-bold w-9 text-center text-white">
                  {goalsConceded}
                </span>
                <button
                  type="button"
                  aria-label="Sumar gol al rival"
                  onClick={() => setGoalsConceded((v) => Math.min(99, v + 1))}
                  className="w-11 h-11 rounded-xl bg-[#111a15] border border-white/[0.08]"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Goles & Asistencias */}
          <div className="flex flex-col gap-3 sm:grid sm:grid-cols-2 sm:gap-4 pt-3 border-t border-white/[0.08]">
            <div className="flex items-center justify-between gap-3 sm:flex-col sm:justify-center sm:gap-1.5">
              <span className="text-sm sm:text-xs text-[#c7d3cc] sm:text-[#7c8f84]">Tus goles</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  aria-label="Restar gol personal"
                  onClick={() => handleMyGoalsDelta(-1)}
                  className="w-11 h-11 rounded-xl bg-[#111a15] border border-white/[0.08]"
                >
                  –
                </button>
                <span className="font-mono-num text-xl font-bold w-9 text-center text-emerald-400">
                  {goals}
                </span>
                <button
                  type="button"
                  aria-label="Sumar gol personal"
                  onClick={() => handleMyGoalsDelta(1)}
                  className="w-11 h-11 rounded-xl bg-[#111a15] border border-white/[0.08]"
                >
                  +
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 sm:flex-col sm:justify-center sm:gap-1.5">
              <span className="text-sm sm:text-xs text-[#c7d3cc] sm:text-[#7c8f84]">
                Asistencias
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  aria-label="Restar asistencia"
                  onClick={() => handleAssistsDelta(-1)}
                  className="w-11 h-11 rounded-xl bg-[#111a15] border border-white/[0.08]"
                >
                  –
                </button>
                <span className="font-mono-num text-xl font-bold w-9 text-center text-sky-400">
                  {assists}
                </span>
                <button
                  type="button"
                  aria-label="Sumar asistencia"
                  onClick={() => handleAssistsDelta(1)}
                  className="w-11 h-11 rounded-xl bg-[#111a15] border border-white/[0.08]"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-white/[0.08]">
            <MatchPositionVenueFields
              position={position}
              onPositionChange={setPosition}
              saves={saves}
              onSavesChange={setSaves}
              goalsConceded={goalsConceded}
            />
          </div>

          <div className="pt-3 border-t border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#8fa196]">Calificación</span>
              <span
                className="font-mono-num text-base font-bold"
                style={{ color: ratingColor(selfRating) }}
              >
                {selfRating} / 10
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={selfRating}
              onChange={(e) => setSelfRating(Number(e.target.value))}
              className="w-full h-2 rounded-full bg-white/10 appearance-none cursor-pointer"
              style={{ accentColor: ratingColor(selfRating) }}
            />

            <button
              type="button"
              onClick={() => setIsMvp((v) => !v)}
              className={`w-full h-11 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${
                isMvp
                  ? "bg-amber-400/15 border-amber-400/60 text-amber-300"
                  : "bg-[#111a15] border-white/[0.08] text-[#c7d3cc]"
              }`}
            >
              <IconStar size={14} filled={isMvp} />
              <span>{isMvp ? "MVP del partido" : "Marcar como MVP"}</span>
            </button>

            <MatchChampionFields
              matchType={matchType}
              isChampion={isChampion}
              onToggleChampion={() => {
                setTrophyError(null);
                setIsChampion((v) => !v);
              }}
              trophyName={trophyName}
              onTrophyNameChange={(v) => {
                setTrophyError(null);
                setTrophyName(v);
              }}
              trophyStyle={trophyStyle}
              onTrophyStyleChange={(s) => {
                setTrophyStyleTouched(true);
                setTrophyStyle(s);
              }}
              trophySuggestions={trophySuggestions}
              error={trophyError}
              inputId="edit-match-trophy-name"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#8fa196] mb-1.5">Notas</label>
            <textarea
              value={notes}
              maxLength={100}
              rows={2}
              onChange={(e) => setNotes(e.target.value.slice(0, 100))}
              className="w-full bg-[#111a15] border border-white/[0.08] rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-500 resize-none"
              style={{ fontSize: "16px" }}
            />
          </div>

          {validationError && (
            <div
              role="alert"
              className="rounded-xl px-3.5 py-2.5 bg-red-500/12 border border-red-500/40 text-xs text-red-200 flex items-center gap-2"
            >
              <IconAlertTriangle size={15} className="text-red-400 shrink-0" />
              <span>{validationError.message}</span>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="w-full sm:w-auto h-11 px-4 rounded-xl bg-white/5 text-xs font-semibold text-[#c7d3cc] hover:text-white disabled:opacity-40"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto h-11 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold disabled:opacity-50"
            >
              {saving ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
