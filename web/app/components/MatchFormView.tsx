"use client";

import { useRef, useState } from "react";
import {
  positionLabel,
  type MatchType,
  type PlayerPosition,
} from "@/services/matches";
import { validateMatchConsistency, type MatchValidationField } from "@/utils/stats";
import type { TrophyStyleId } from "@/utils/trophies";
import MatchPositionVenueFields from "./MatchPositionVenueFields";
import MatchChampionFields from "./MatchChampionFields";
import TrophyArtwork from "./TrophyArtwork";
import { IconAlertTriangle, IconStar } from "./Icons";

type MatchFormViewProps = {
  date: string;
  onDateChange: (v: string) => void;
  maxDate: string;
  opponent: string;
  onOpponentChange: (v: string) => void;
  knownRivals: string[];
  frequentRivals: string[];
  format: number;
  onFormatChange: (f: number) => void;
  matchType: MatchType;
  onMatchTypeChange: (t: MatchType) => void;
  goalsScored: number;
  onGoalsScoredChange: (fn: (v: number) => number) => void;
  goalsConceded: number;
  onGoalsConcededChange: (fn: (v: number) => number) => void;
  goals: number;
  onGoalsChange: (fn: (v: number) => number) => void;
  assists: number;
  onAssistsChange: (fn: (v: number) => number) => void;
  position: PlayerPosition;
  onPositionChange: (p: PlayerPosition) => void;
  saves: number;
  onSavesChange: (n: number) => void;
  selfRating: number;
  onSelfRatingChange: (n: number) => void;
  isMvp: boolean;
  onToggleMvp: () => void;
  isChampion: boolean;
  onToggleChampion: () => void;
  trophyName: string;
  onTrophyNameChange: (v: string) => void;
  trophyStyle: TrophyStyleId;
  onTrophyStyleChange: (s: TrophyStyleId) => void;
  trophySuggestions: string[];
  notes: string;
  onNotesChange: (v: string) => void;
  saving: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onFocusChange: (focused: boolean) => void;
  onToastInfo: (msg: string) => void;
  onToastError: (msg: string) => void;
  ratingColor: (score: number) => string;
  fmtDate: (iso: string) => string;
};

const MATCH_TYPES: Array<{ value: MatchType; label: string }> = [
  { value: "friendly", label: "Amistoso" },
  { value: "tournament", label: "Torneo" },
  { value: "cup", label: "Copa" },
];

export default function MatchFormView({
  date,
  onDateChange,
  maxDate,
  opponent,
  onOpponentChange,
  knownRivals,
  frequentRivals,
  format,
  onFormatChange,
  matchType,
  onMatchTypeChange,
  goalsScored,
  onGoalsScoredChange,
  goalsConceded,
  onGoalsConcededChange,
  goals,
  onGoalsChange,
  assists,
  onAssistsChange,
  position,
  onPositionChange,
  saves,
  onSavesChange,
  selfRating,
  onSelfRatingChange,
  isMvp,
  onToggleMvp,
  isChampion,
  onToggleChampion,
  trophyName,
  onTrophyNameChange,
  trophyStyle,
  onTrophyStyleChange,
  trophySuggestions,
  notes,
  onNotesChange,
  saving,
  onSubmit,
  onFocusChange,
  onToastInfo,
  onToastError,
  ratingColor,
  fmtDate,
}: MatchFormViewProps) {
  const [rivalMenuOpen, setRivalMenuOpen] = useState(false);
  const [validationError, setValidationError] = useState<{
    field: MatchValidationField;
    message: string;
  } | null>(null);
  const [trophyError, setTrophyError] = useState<string | null>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);
  const opponentInputRef = useRef<HTMLInputElement>(null);

  function handleFormSubmit(e: React.FormEvent) {
    const check = validateMatchConsistency({
      date,
      opponent,
      goalsScored,
      goalsConceded,
      goals,
      assists,
    });

    if (!check.ok) {
      e.preventDefault();
      setValidationError({ field: check.field, message: check.error });
      onToastError(check.error);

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

    if ((matchType === "tournament" || matchType === "cup") && isChampion) {
      if (trophyName.replace(/\s+/g, " ").trim().length < 2) {
        e.preventDefault();
        const msg = "Ingresá el nombre del torneo o copa (mínimo 2 caracteres)";
        setValidationError(null);
        setTrophyError(msg);
        onToastError(msg);
        const el = document.getElementById("match-trophy-name");
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.focus({ preventScroll: true });
        }
        return;
      }
    }

    setValidationError(null);
    setTrophyError(null);
    onSubmit(e);
  }

  function handleTeamGoalsDelta(delta: number) {
    const nextTeam = Math.max(0, Math.min(99, goalsScored + delta));
    onGoalsScoredChange(() => nextTeam);
    if (goals > nextTeam) {
      onGoalsChange(() => nextTeam);
    }
    const effectiveGoals = Math.min(goals, nextTeam);
    if (effectiveGoals + assists > nextTeam) {
      onAssistsChange(() => Math.max(0, nextTeam - effectiveGoals));
    }
  }

  function handleMyGoalsDelta(delta: number) {
    const nextGoals = Math.max(0, Math.min(50, goals + delta));
    onGoalsChange(() => nextGoals);
    if (nextGoals + assists > goalsScored) {
      onGoalsScoredChange(() => Math.min(99, nextGoals + assists));
    }
  }

  function handleAssistsDelta(delta: number) {
    const nextAssists = Math.max(0, Math.min(50, assists + delta));
    onAssistsChange(() => nextAssists);
    if (goals + nextAssists > goalsScored) {
      onGoalsScoredChange(() => Math.min(99, goals + nextAssists));
    }
  }

  const query = opponent.trim().toLowerCase();
  const filteredRivals = query
    ? knownRivals.filter((r) => r.toLowerCase().includes(query))
    : knownRivals;

  const outcome =
    goalsScored > goalsConceded
      ? { label: "Victoria", cls: "text-emerald-400" }
      : goalsScored < goalsConceded
        ? { label: "Derrota", cls: "text-red-400" }
        : { label: "Empate", cls: "text-[#9eb0a5]" };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
          Registrar partido
        </h2>
        <p className="text-sm text-[#8fa196] mt-1">
          Cargá el resultado y tu actuación individual para actualizar tus estadísticas y logros.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Column */}
        <form
          noValidate
          onSubmit={handleFormSubmit}
          className="lg:col-span-7 surface-card rounded-2xl p-4 sm:p-7 space-y-6 min-w-0"
        >
          {/* Fecha y Rival */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="min-w-0">
              <label htmlFor="match-date" className="block text-xs font-semibold text-[#8fa196] mb-2">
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
                  id="match-date"
                  ref={dateInputRef}
                  type="date"
                  value={date}
                  max={maxDate}
                  aria-invalid={validationError?.field === "date"}
                  onChange={(e) => {
                    onDateChange(e.target.value);
                    if (validationError?.field === "date") setValidationError(null);
                  }}
                  onFocus={() => onFocusChange(true)}
                  onBlur={() => onFocusChange(false)}
                  className="w-full min-w-0 max-w-full h-11 bg-transparent border-0 px-3.5 text-sm text-white outline-none appearance-none"
                  style={{ fontSize: "16px" }}
                />
              </div>
              {validationError?.field === "date" && (
                <p role="alert" className="text-xs text-red-300 mt-1.5">
                  {validationError.message}
                </p>
              )}
            </div>

            <div className="relative min-w-0">
              <label
                htmlFor="match-opponent"
                className="block text-xs font-semibold text-[#8fa196] mb-2"
              >
                Rival <span className="text-emerald-400/80">*</span>
              </label>
              <div className="flex gap-2">
                <input
                  id="match-opponent"
                  ref={opponentInputRef}
                  type="text"
                  placeholder="Nombre del rival o grupo"
                  value={opponent}
                  autoComplete="off"
                  maxLength={50}
                  aria-invalid={validationError?.field === "opponent"}
                  onChange={(e) => {
                    if (e.target.value.length <= 50) {
                      onOpponentChange(e.target.value);
                      setRivalMenuOpen(true);
                      if (validationError?.field === "opponent") setValidationError(null);
                    } else {
                      onToastInfo("El nombre del rival no puede exceder 50 caracteres");
                    }
                  }}
                  onFocus={() => {
                    onFocusChange(true);
                    if (knownRivals.length > 0) setRivalMenuOpen(true);
                  }}
                  onBlur={() => {
                    onFocusChange(false);
                    setTimeout(() => setRivalMenuOpen(false), 150);
                  }}
                  className={`flex-1 min-w-0 h-11 bg-[#111a15] border rounded-xl px-3.5 text-sm text-white outline-none focus:border-emerald-500 transition-colors ${
                    validationError?.field === "opponent"
                      ? "border-red-500/80 bg-red-500/[0.06]"
                      : "border-white/[0.08]"
                  }`}
                  style={{ fontSize: "16px" }}
                />
                {knownRivals.length > 0 && (
                  <button
                    type="button"
                    aria-label="Ver rivales guardados"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setRivalMenuOpen((v) => !v);
                    }}
                    className="w-11 h-11 shrink-0 rounded-xl bg-[#111a15] border border-white/[0.08] text-xs text-[#9eb0a5] hover:text-white"
                  >
                    {rivalMenuOpen ? "▲" : "▼"}
                  </button>
                )}
              </div>
              {validationError?.field === "opponent" && (
                <p role="alert" className="text-xs text-red-300 mt-1.5">
                  {validationError.message}
                </p>
              )}

              {rivalMenuOpen && knownRivals.length > 0 && (
                <ul className="absolute left-0 right-0 z-30 mt-1.5 max-h-48 overflow-y-auto rounded-xl bg-[#0e1511] border border-white/15 shadow-xl">
                  {filteredRivals.length === 0 ? (
                    <li className="px-3.5 py-3 text-xs text-[#8fa196]">
                      Nuevo rival: «{opponent.trim()}»
                    </li>
                  ) : (
                    filteredRivals.map((r) => (
                      <li key={r}>
                        <button
                          type="button"
                          className="w-full text-left px-3.5 py-2.5 text-sm font-medium text-white hover:bg-white/[0.06]"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            onOpponentChange(r);
                            setRivalMenuOpen(false);
                            if (validationError?.field === "opponent") setValidationError(null);
                          }}
                        >
                          {r}
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              )}
            </div>
          </div>

          {/* Formato y Tipo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#8fa196] mb-2">
                Formato
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[5, 7, 8, 11].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => onFormatChange(f)}
                    className={`min-h-[44px] rounded-xl text-xs font-semibold border transition-colors ${
                      format === f
                        ? "bg-emerald-500 text-black border-emerald-500"
                        : "bg-[#111a15] text-[#c7d3cc] border-white/[0.08] hover:border-white/20"
                    }`}
                  >
                    F{f}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8fa196] mb-2">
                Competencia
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {MATCH_TYPES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => {
                      setTrophyError(null);
                      onMatchTypeChange(t.value);
                    }}
                    className={`min-h-[44px] px-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                      matchType === t.value
                        ? "bg-emerald-500 text-black border-emerald-500"
                        : "bg-[#111a15] text-[#c7d3cc] border-white/[0.08] hover:border-white/20"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Marcador */}
          <div className="pt-5 border-t border-white/[0.08]">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold text-[#8fa196]">Marcador final</span>
              <span className={`text-xs font-semibold ${outcome.cls}`}>{outcome.label}</span>
            </div>

            <div className="flex flex-col gap-3 sm:grid sm:grid-cols-[1fr_auto_1fr] sm:items-center sm:gap-5">
              <div className="flex items-center justify-between gap-3 sm:flex-col sm:justify-center sm:gap-2">
                <span className="text-sm sm:text-xs font-medium text-[#c7d3cc] sm:text-[#7c8f84]">
                  Tu equipo
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    aria-label="Restar gol a tu equipo"
                    onClick={(e) => {
                      handleTeamGoalsDelta(-1);
                      e.currentTarget.blur();
                    }}
                    className="w-11 h-11 rounded-xl bg-[#111a15] border border-white/[0.08] hover:border-white/20 text-lg font-semibold transition-colors"
                  >
                    –
                  </button>
                  <span className="font-mono-num text-3xl sm:text-4xl font-bold w-10 text-center text-emerald-400">
                    {goalsScored}
                  </span>
                  <button
                    type="button"
                    aria-label="Sumar gol a tu equipo"
                    onClick={(e) => {
                      handleTeamGoalsDelta(1);
                      e.currentTarget.blur();
                    }}
                    className="w-11 h-11 rounded-xl bg-[#111a15] border border-white/[0.08] hover:border-white/20 text-lg font-semibold transition-colors"
                  >
                    +
                  </button>
                </div>
              </div>

              <span className="hidden sm:block font-mono-num text-2xl font-bold text-[#5e7066] sm:mt-5 text-center">
                –
              </span>

              <div className="flex items-center justify-between gap-3 sm:flex-col sm:justify-center sm:gap-2">
                <span className="text-sm sm:text-xs font-medium text-[#c7d3cc] sm:text-[#7c8f84]">
                  Rival
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    aria-label="Restar gol al rival"
                    onClick={(e) => {
                      onGoalsConcededChange((v) => Math.max(0, v - 1));
                      e.currentTarget.blur();
                    }}
                    className="w-11 h-11 rounded-xl bg-[#111a15] border border-white/[0.08] hover:border-white/20 text-lg font-semibold transition-colors"
                  >
                    –
                  </button>
                  <span className="font-mono-num text-3xl sm:text-4xl font-bold w-10 text-center text-white">
                    {goalsConceded}
                  </span>
                  <button
                    type="button"
                    aria-label="Sumar gol al rival"
                    onClick={(e) => {
                      onGoalsConcededChange((v) => Math.min(99, v + 1));
                      e.currentTarget.blur();
                    }}
                    className="w-11 h-11 rounded-xl bg-[#111a15] border border-white/[0.08] hover:border-white/20 text-lg font-semibold transition-colors"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Goles y Asistencias personales */}
          <div className="pt-5 border-t border-white/[0.08] flex flex-col gap-3 sm:grid sm:grid-cols-2 sm:gap-4">
            <div className="flex items-center justify-between gap-3 sm:flex-col sm:justify-center sm:gap-2.5">
              <p className="text-sm sm:text-xs font-medium sm:font-semibold text-[#c7d3cc] sm:text-[#8fa196]">
                Tus goles
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  aria-label="Restar gol personal"
                  onClick={(e) => {
                    handleMyGoalsDelta(-1);
                    e.currentTarget.blur();
                  }}
                  className="w-11 h-11 rounded-xl bg-[#111a15] border border-white/[0.08] hover:border-white/20 text-lg font-semibold transition-colors"
                >
                  –
                </button>
                <span className="font-mono-num text-2xl font-bold w-10 text-center text-emerald-400">
                  {goals}
                </span>
                <button
                  type="button"
                  aria-label="Sumar gol personal"
                  onClick={(e) => {
                    handleMyGoalsDelta(1);
                    e.currentTarget.blur();
                  }}
                  className="w-11 h-11 rounded-xl bg-[#111a15] border border-white/[0.08] hover:border-white/20 text-lg font-semibold transition-colors"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 sm:flex-col sm:justify-center sm:gap-2.5">
              <p className="text-sm sm:text-xs font-medium sm:font-semibold text-[#c7d3cc] sm:text-[#8fa196]">
                Asistencias
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  aria-label="Restar asistencia"
                  onClick={(e) => {
                    handleAssistsDelta(-1);
                    e.currentTarget.blur();
                  }}
                  className="w-11 h-11 rounded-xl bg-[#111a15] border border-white/[0.08] hover:border-white/20 text-lg font-semibold transition-colors"
                >
                  –
                </button>
                <span className="font-mono-num text-2xl font-bold w-10 text-center text-sky-400">
                  {assists}
                </span>
                <button
                  type="button"
                  aria-label="Sumar asistencia"
                  onClick={(e) => {
                    handleAssistsDelta(1);
                    e.currentTarget.blur();
                  }}
                  className="w-11 h-11 rounded-xl bg-[#111a15] border border-white/[0.08] hover:border-white/20 text-lg font-semibold transition-colors"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Posición */}
          <div className="pt-5 border-t border-white/[0.08]">
            <MatchPositionVenueFields
              position={position}
              onPositionChange={onPositionChange}
              saves={saves}
              onSavesChange={onSavesChange}
              goalsConceded={goalsConceded}
            />
          </div>

          {/* Calificación y MVP */}
          <div className="pt-5 border-t border-white/[0.08] space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-[#8fa196]">
                  Tu calificación (1–10)
                </label>
                <span
                  className="font-mono-num text-lg font-bold"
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
                onChange={(e) => onSelfRatingChange(Number(e.target.value))}
                className="w-full h-2 rounded-full bg-white/10 appearance-none cursor-pointer"
                style={{ accentColor: ratingColor(selfRating) }}
              />
            </div>

            <button
              type="button"
              onClick={onToggleMvp}
              className={`w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                isMvp
                  ? "bg-amber-400/15 border-amber-400/60 text-amber-300"
                  : "bg-[#111a15] border-white/[0.08] text-[#c7d3cc] hover:border-white/20"
              }`}
            >
              <IconStar size={15} filled={isMvp} />
              <span>{isMvp ? "Elegido MVP del partido" : "Marcar como MVP del partido"}</span>
            </button>

            <MatchChampionFields
              matchType={matchType}
              isChampion={isChampion}
              onToggleChampion={() => {
                setTrophyError(null);
                onToggleChampion();
              }}
              trophyName={trophyName}
              onTrophyNameChange={(v) => {
                setTrophyError(null);
                onTrophyNameChange(v);
              }}
              trophyStyle={trophyStyle}
              onTrophyStyleChange={onTrophyStyleChange}
              trophySuggestions={trophySuggestions}
              error={trophyError}
              onFocusChange={onFocusChange}
            />
          </div>

          {/* Notas */}
          <div className="pt-5 border-t border-white/[0.08]">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-[#8fa196]">
                Notas <span className="font-normal text-[#5e7066]">(opcional)</span>
              </label>
              <span
                className={`font-mono-num text-xs ${
                  notes.length >= 100
                    ? "text-red-400"
                    : notes.length >= 85
                      ? "text-amber-400"
                      : "text-[#5e7066]"
                }`}
              >
                {notes.length}/100
              </span>
            </div>
            <textarea
              placeholder="¿Cómo jugaste? ¿Alguna jugada destacada o link del partido?"
              value={notes}
              maxLength={100}
              rows={3}
              onChange={(e) => onNotesChange(e.target.value.slice(0, 100))}
              onFocus={() => onFocusChange(true)}
              onBlur={() => onFocusChange(false)}
              className="w-full bg-[#111a15] border border-white/[0.08] rounded-xl p-3 text-sm text-white outline-none focus:border-emerald-500 resize-none"
              style={{ fontSize: "16px" }}
            />
          </div>

          {validationError && (
            <div
              role="alert"
              className="rounded-xl px-3.5 py-3 bg-red-500/12 border border-red-500/40 text-xs text-red-200 flex items-center gap-2.5"
            >
              <IconAlertTriangle size={16} className="text-red-400 shrink-0" />
              <span>{validationError.message}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-sm transition-colors disabled:opacity-50 cursor-pointer"
          >
            {saving ? "Guardando partido..." : "Guardar partido"}
          </button>
        </form>

        {/* Right Column: Live Matchday Preview & Quick Rival Shortcuts */}
        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-6">
          <div className="surface-card rounded-2xl p-6 space-y-5">
            <p className="text-xs font-semibold text-[#8fa196]">Vista previa del partido</p>

            <div>
              <p className="text-xs text-[#7c8f84]">
                {date ? fmtDate(`${date}T00:00:00.000Z`) : "Hoy"} · Fútbol {format} ·{" "}
                {MATCH_TYPES.find((t) => t.value === matchType)?.label}
              </p>
              <h3 className="font-display text-2xl font-bold text-white mt-1 truncate">
                vs {opponent.trim() || "Rival"}
              </h3>
            </div>

            <div className="py-4 border-y border-white/[0.08] flex items-center justify-between">
              <div>
                <p className="text-xs text-[#7c8f84]">Resultado</p>
                <p className={`text-sm font-semibold mt-0.5 ${outcome.cls}`}>{outcome.label}</p>
              </div>
              <p className="font-mono-num text-3xl font-bold text-white">
                {goalsScored} – {goalsConceded}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-xs text-[#7c8f84]">Goles</p>
                <p className="font-mono-num text-xl font-bold text-emerald-400 mt-0.5">{goals}</p>
              </div>
              <div>
                <p className="text-xs text-[#7c8f84]">Asistencias</p>
                <p className="font-mono-num text-xl font-bold text-sky-400 mt-0.5">{assists}</p>
              </div>
              <div>
                <p className="text-xs text-[#7c8f84]">Rating</p>
                <p
                  className="font-mono-num text-xl font-bold mt-0.5"
                  style={{ color: ratingColor(selfRating) }}
                >
                  {selfRating}/10
                </p>
              </div>
            </div>

            {(position || isMvp) && (
              <p className="text-xs text-[#9eb0a5] pt-3 border-t border-white/[0.08]">
                {[
                  position ? positionLabel(position) : "",
                  position === "gk" && saves > 0 ? `${saves} atajadas` : "",
                  position === "gk" && goalsConceded === 0 ? "Valla invicta" : "",
                  isMvp ? "MVP del partido" : "",
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}

            {isChampion && (matchType === "tournament" || matchType === "cup") && (
              <div className="pt-3 border-t border-white/[0.08]">
                <div className="flex items-center gap-2.5 rounded-xl bg-amber-400/10 border border-amber-400/30 px-3 py-2.5">
                  <TrophyArtwork style={trophyStyle} size={32} className="shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                      Campeón
                    </p>
                    <p className="text-xs font-semibold text-white truncate">
                      {trophyName.trim() || (matchType === "cup" ? "Copa sin nombre" : "Torneo sin nombre")}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {frequentRivals.length > 0 && (
            <div className="surface-card rounded-2xl p-6">
              <p className="text-xs font-semibold text-[#8fa196] mb-3">
                Atajo: rivales frecuentes
              </p>
              <div className="flex flex-wrap gap-2">
                {frequentRivals.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      onOpponentChange(r);
                      if (validationError?.field === "opponent") setValidationError(null);
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      opponent.trim().toLowerCase() === r.toLowerCase()
                        ? "bg-emerald-500/15 border-emerald-500/60 text-emerald-300"
                        : "bg-[#111a15] border-white/[0.08] text-[#c7d3cc] hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
