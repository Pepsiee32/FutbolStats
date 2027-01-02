"use client";

import type { MatchType } from "@/services/matches";
import {
  MAX_TROPHY_NAME_LENGTH,
  TROPHY_STYLES,
  type TrophyStyleId,
} from "@/utils/trophies";
import TrophyArtwork from "./TrophyArtwork";
import { IconTrophy } from "./Icons";

type MatchChampionFieldsProps = {
  matchType: MatchType;
  isChampion: boolean;
  onToggleChampion: () => void;
  trophyName: string;
  onTrophyNameChange: (v: string) => void;
  trophyStyle: TrophyStyleId;
  onTrophyStyleChange: (s: TrophyStyleId) => void;
  trophySuggestions: string[];
  error?: string | null;
  inputId?: string;
  onFocusChange?: (focused: boolean) => void;
};

export default function MatchChampionFields({
  matchType,
  isChampion,
  onToggleChampion,
  trophyName,
  onTrophyNameChange,
  trophyStyle,
  onTrophyStyleChange,
  trophySuggestions,
  error,
  inputId = "match-trophy-name",
  onFocusChange,
}: MatchChampionFieldsProps) {
  if (matchType !== "tournament" && matchType !== "cup") {
    return null;
  }

  const competitionText = matchType === "cup" ? "la copa" : "el torneo";

  return (
    <div className="space-y-3">
      <button
        type="button"
        aria-pressed={isChampion}
        onClick={onToggleChampion}
        className={`w-full min-h-[44px] px-3 flex items-center justify-center gap-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
          isChampion
            ? "bg-amber-400/15 border-amber-400/60 text-amber-200"
            : "bg-[#111a15] border-white/[0.08] text-[#c7d3cc] hover:border-amber-400/35 hover:text-white"
        }`}
      >
        <IconTrophy size={15} className={isChampion ? "text-amber-300" : "text-[#8fa196]"} />
        <span>
          {isChampion ? "¡Salí campeón! Se suma a tu vitrina" : "Salí campeón en este partido"}
        </span>
      </button>

      {isChampion && (
        <div className="rounded-xl bg-[#0e1812] border border-amber-400/30 p-3.5 sm:p-4 space-y-3.5 animate-in">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor={inputId} className="text-xs font-semibold text-amber-200/90">
                Nombre de {competitionText} <span className="text-amber-300">*</span>
              </label>
              <span className="font-mono-num text-[11px] text-[#6d8075]">
                {trophyName.length}/{MAX_TROPHY_NAME_LENGTH}
              </span>
            </div>
            <input
              id={inputId}
              type="text"
              maxLength={MAX_TROPHY_NAME_LENGTH}
              placeholder={
                matchType === "cup"
                  ? "Ej: Copa Amigos, Copa Verano"
                  : "Ej: Liga Nocturna, Apertura F5"
              }
              value={trophyName}
              aria-invalid={Boolean(error)}
              onChange={(e) => onTrophyNameChange(e.target.value)}
              onFocus={() => onFocusChange?.(true)}
              onBlur={() => onFocusChange?.(false)}
              className={`w-full h-11 bg-[#111a15] border rounded-xl px-3.5 text-sm text-white outline-none focus:border-amber-400 transition-colors ${
                error ? "border-red-500/80 bg-red-500/[0.06]" : "border-white/[0.1]"
              }`}
              style={{ fontSize: "16px" }}
            />
            {error && (
              <p role="alert" className="text-xs text-red-300 mt-1.5">
                {error}
              </p>
            )}

            {trophySuggestions.length > 0 && (
              <div className="mt-2 space-y-1.5">
                <p className="text-[11px] text-[#7c8f84]">
                  Reutilizá un nombre para sumar al contador (×2, ×3):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {trophySuggestions.slice(0, 6).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => onTrophyNameChange(s)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                        trophyName.trim().toLowerCase() === s.toLowerCase()
                          ? "bg-amber-400/15 border-amber-400/60 text-amber-200"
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

          <div>
            <span className="block text-xs font-semibold text-[#9eb0a5] mb-2">
              Modelo de copa para tu vitrina
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TROPHY_STYLES.map((opt) => {
                const active = trophyStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onTrophyStyleChange(opt.id)}
                    className={`flex flex-col items-center justify-center rounded-xl py-2 px-1.5 border transition-all cursor-pointer ${
                      active
                        ? "bg-amber-400/15 border-amber-400/70"
                        : "bg-[#111a15] border-white/[0.08] hover:border-white/20"
                    }`}
                  >
                    <TrophyArtwork style={opt.id} size={38} />
                    <span
                      className={`text-[11px] font-semibold mt-1 ${
                        active ? "text-amber-200" : "text-[#c7d3cc]"
                      }`}
                    >
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
