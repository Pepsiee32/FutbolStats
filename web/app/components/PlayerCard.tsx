"use client";

import { useRef, useState } from "react";
import type { PlayerPosition } from "@/services/matches";
import type { PreferredFoot } from "@/services/profile";
import {
  getCardThemeSpec,
  isRareCardTheme,
  positionShortCode,
  type PlayerAvatarConfig,
  type PlayerCardMetrics,
} from "@/utils/playerCard";
import PlayerAvatar from "./PlayerAvatar";

type PlayerCardProps = {
  displayName: string;
  jerseyNumber?: string | null;
  position?: PlayerPosition | null;
  preferredFoot?: PreferredFoot | null;
  avatar: PlayerAvatarConfig;
  metrics: PlayerCardMetrics;
  compact?: boolean;
};

function footShortCode(foot?: PreferredFoot | null): string | null {
  if (foot === "right") return "DER";
  if (foot === "left") return "ZUR";
  if (foot === "both") return "AMB";
  return null;
}

export default function PlayerCard({
  displayName,
  jerseyNumber,
  position,
  preferredFoot,
  avatar,
  metrics,
  compact = false,
}: PlayerCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [showLegend, setShowLegend] = useState(false);

  const theme = getCardThemeSpec(avatar.cardTheme);
  const isRare = isRareCardTheme(avatar.cardTheme);
  const posCode = positionShortCode(position);
  const footCode = footShortCode(preferredFoot);
  const cleanJersey = (jerseyNumber ?? "").replace(/\D/g, "").slice(0, 2);
  const cleanName = (displayName || "Jugador").trim();

  const selectedStat =
    selectedCode !== null
      ? metrics.stats.find((s) => s.code === selectedCode) ?? null
      : null;

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!isRare || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    cardRef.current.style.setProperty("--foil-x", `${x.toFixed(1)}%`);
    cardRef.current.style.setProperty("--foil-y", `${y.toFixed(1)}%`);
    cardRef.current.style.setProperty("--foil-o", "1");
  }

  function handlePointerLeave() {
    if (!cardRef.current) return;
    cardRef.current.style.setProperty("--foil-o", "0");
  }

  function toggleStatHint(code: string) {
    setShowLegend(false);
    setSelectedCode((prev) => (prev === code ? null : code));
  }

  function toggleFullLegend() {
    setSelectedCode(null);
    setShowLegend((prev) => !prev);
  }

  return (
    <div
      className={`w-full flex flex-col items-center ${compact ? "max-w-[238px]" : "max-w-[294px]"} mx-auto`}
    >
      {/* Clean Minimalist Collectible Shield Card */}
      <div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative w-full overflow-hidden select-none shadow-2xl"
        style={
          {
            borderRadius: compact
              ? "22px 22px 44% 44% / 22px 22px 11% 11%"
              : "26px 26px 45% 45% / 26px 26px 11% 11%",
            background: `linear-gradient(175deg, ${theme.bgTop} 0%, ${theme.bgMid} 54%, ${theme.bgBottom} 100%)`,
            border: `1.5px solid ${theme.borderOuter}`,
            boxShadow: isRare
              ? `0 22px 44px -18px rgba(0,0,0,0.84), 0 0 26px -14px ${theme.borderOuter}, inset 0 1px 0 0 rgba(255,255,255,0.28), inset 0 0 0 4px ${theme.bgBottom}, inset 0 0 0 5px ${theme.borderInner}`
              : `0 22px 44px -18px rgba(0,0,0,0.82), inset 0 1px 0 0 rgba(255,255,255,0.22), inset 0 0 0 4px ${theme.bgBottom}, inset 0 0 0 5px ${theme.borderInner}`,
            "--foil-x": "70%",
            "--foil-y": "25%",
            "--foil-o": "0",
          } as React.CSSProperties
        }
      >
        {/* Ultra-subtle diagonal foil texture (pure CSS — avoids SVG/GPU filter repaint artifacts) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: `repeating-linear-gradient(32deg, ${theme.accent} 0px, ${theme.accent} 1px, transparent 1px, transparent 14px)`,
          }}
        />

        {/* Soft top-right radial halo behind portrait (pure CSS radial-gradient, zero blur filter) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.24]"
          style={{
            background: `radial-gradient(circle ${compact ? "96px" : "124px"} at 76% 19%, ${theme.accent} 0%, transparent 74%)`,
          }}
        />

        {/* Rare card subtle metallic sheen (Gold, Epic, Legend only — pure CSS gradients, zero blur) */}
        {isRare && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
            >
              <div
                className="card-foil-sheen absolute inset-y-0 -left-1/3 w-2/3"
                style={{
                  background: `linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.06) 36%, rgba(255,255,255,0.16) 50%, ${theme.accent}24 58%, transparent 100%)`,
                }}
              />
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
              style={{
                opacity: "var(--foil-o)",
                background: `radial-gradient(circle ${compact ? "115px" : "148px"} at var(--foil-x) var(--foil-y), rgba(255,255,255,0.16) 0%, ${theme.accent}18 38%, transparent 72%)`,
              }}
            />
          </>
        )}

        {/* Top half: OVR / Position lockup left + Portrait right */}
        <div
          className={`relative z-10 flex items-end justify-between ${
            compact ? "px-4 pt-4" : "px-5 pt-5"
          }`}
        >
          <div
            className={`flex flex-col items-center text-center self-start ${
              compact ? "w-14 pt-0.5" : "w-[68px] pt-1"
            }`}
          >
            <span
              className={`font-display font-extrabold leading-none tracking-tight tabular-nums ${
                compact ? "text-[38px]" : "text-[52px]"
              }`}
              style={{ color: theme.accent }}
            >
              {metrics.ovr !== null ? metrics.ovr : "--"}
            </span>
            <span
              className={`font-display font-bold tracking-[0.12em] leading-tight mt-1 ${
                compact ? "text-xs" : "text-sm"
              }`}
              style={{ color: theme.textPrimary }}
            >
              {posCode}
            </span>
            <span
              className="w-7 h-px my-2 block"
              style={{ backgroundColor: theme.divider }}
              aria-hidden="true"
            />
            {cleanJersey && (
              <span
                className={`font-mono-num font-bold leading-none ${
                  compact ? "text-xs" : "text-sm"
                }`}
                style={{ color: theme.textMuted }}
              >
                #{cleanJersey}
              </span>
            )}
            {footCode && (
              <span
                className={`font-semibold tracking-[0.14em] mt-1 ${
                  compact ? "text-[9px]" : "text-[10px]"
                }`}
                style={{ color: theme.textMuted }}
              >
                {footCode}
              </span>
            )}
          </div>

          <div className="flex-1 flex justify-end -mb-1.5 relative">
            <PlayerAvatar
              config={avatar}
              variant="portrait"
              size={compact ? 128 : 164}
            />
          </div>
        </div>

        {/* Clean Name Banner */}
        <div
          className={`relative z-10 text-center ${compact ? "px-3 py-2" : "px-4 py-2.5"}`}
          style={{
            background:
              "linear-gradient(90deg, rgba(0,0,0,0.14) 0%, rgba(0,0,0,0.34) 20%, rgba(0,0,0,0.34) 80%, rgba(0,0,0,0.14) 100%)",
            borderTop: `1px solid ${theme.divider}`,
            borderBottom: `1px solid ${theme.divider}`,
          }}
        >
          <p
            className={`font-display font-bold uppercase tracking-[0.06em] truncate ${
              compact ? "text-lg" : "text-2xl"
            }`}
            style={{ color: theme.textPrimary }}
          >
            {cleanName}
          </p>
          <p
            className={`font-mono-num tracking-wide truncate mt-0.5 ${
              compact ? "text-[10px]" : "text-[11px]"
            }`}
            style={{ color: theme.textMuted }}
          >
            {metrics.played > 0
              ? `${metrics.played} PJ · ${Math.round(metrics.winRate)}% VIC · ${theme.label}`
              : `Sin partidos · ${theme.label}`}
          </p>
        </div>

        {/* 6 Real Attributes (2x3) — tap any stat or '?' to see meanings on mobile */}
        <div
          className={`relative z-30 flex flex-col justify-center ${
            compact ? "px-3.5 pt-2.5 pb-2 min-h-[88px]" : "px-5 pt-3 pb-2.5 min-h-[104px]"
          }`}
        >
          {showLegend ? (
            <button
              type="button"
              onClick={() => setShowLegend(false)}
              aria-label="Volver a los valores de la carta"
              className="w-full grid grid-cols-2 gap-x-3 gap-y-2 px-0.5 text-left cursor-pointer"
            >
              {[0, 1, 2].map((row) => {
                const left = metrics.stats[row];
                const right = metrics.stats[row + 3];
                return (
                  <div key={row} className="contents">
                    <div className="flex items-baseline gap-1.5 min-w-0 leading-tight">
                      <span
                        className={`font-display font-bold tracking-wider shrink-0 ${
                          compact ? "text-[10.5px]" : "text-xs"
                        }`}
                        style={{ color: theme.accent }}
                      >
                        {left.code}
                      </span>
                      <span
                        className={`truncate ${compact ? "text-[9px]" : "text-[10.5px]"}`}
                        style={{ color: theme.textPrimary }}
                      >
                        {left.shortHint}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1.5 min-w-0 leading-tight pl-1">
                      <span
                        className={`font-display font-bold tracking-wider shrink-0 ${
                          compact ? "text-[10.5px]" : "text-xs"
                        }`}
                        style={{ color: theme.accent }}
                      >
                        {right.code}
                      </span>
                      <span
                        className={`truncate ${compact ? "text-[9px]" : "text-[10.5px]"}`}
                        style={{ color: theme.textPrimary }}
                      >
                        {right.shortHint}
                      </span>
                    </div>
                  </div>
                );
              })}
            </button>
          ) : (
            <div className="relative grid grid-cols-2 gap-y-1">
              {/* Vertical center divider */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-0.5 bottom-0.5 w-px -translate-x-1/2"
                style={{ backgroundColor: theme.divider }}
              />

              {[0, 1, 2].map((row) => {
                const left = metrics.stats[row];
                const right = metrics.stats[row + 3];
                const leftElite = metrics.played > 0 && left.value >= 85;
                const rightElite = metrics.played > 0 && right.value >= 85;
                const leftSelected = selectedCode === left.code;
                const rightSelected = selectedCode === right.code;
                return (
                  <div key={row} className="contents">
                    <button
                      type="button"
                      onClick={() => toggleStatHint(left.code)}
                      title={left.label}
                      aria-pressed={leftSelected}
                      className={`flex items-baseline justify-center gap-1.5 pr-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                        leftSelected ? "bg-white/[0.11]" : "hover:bg-white/[0.06]"
                      }`}
                    >
                      <span
                        className={`font-mono-num font-bold tabular-nums ${
                          compact ? "text-sm" : "text-base"
                        }`}
                        style={{ color: leftElite ? theme.accent : theme.textPrimary }}
                      >
                        {metrics.played > 0 ? left.value : "--"}
                      </span>
                      <span
                        className={`font-display font-semibold tracking-wider ${
                          compact ? "text-xs" : "text-sm"
                        }`}
                        style={{ color: leftSelected ? theme.accent : theme.textMuted }}
                      >
                        {left.code}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleStatHint(right.code)}
                      title={right.label}
                      aria-pressed={rightSelected}
                      className={`flex items-baseline justify-center gap-1.5 pl-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                        rightSelected ? "bg-white/[0.11]" : "hover:bg-white/[0.06]"
                      }`}
                    >
                      <span
                        className={`font-mono-num font-bold tabular-nums ${
                          compact ? "text-sm" : "text-base"
                        }`}
                        style={{ color: rightElite ? theme.accent : theme.textPrimary }}
                      >
                        {metrics.played > 0 ? right.value : "--"}
                      </span>
                      <span
                        className={`font-display font-semibold tracking-wider ${
                          compact ? "text-xs" : "text-sm"
                        }`}
                        style={{ color: rightSelected ? theme.accent : theme.textMuted }}
                      >
                        {right.code}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Minimalist shield tip: single-stat hint when tapped, or FUTSTATS + discreet '?' toggle */}
        <div
          className={`relative z-30 flex items-center justify-center gap-1.5 px-4 ${
            compact ? "pb-2.5 min-h-[22px]" : "pb-3 min-h-[26px]"
          }`}
        >
          {selectedStat ? (
            <button
              type="button"
              onClick={() => setSelectedCode(null)}
              className="text-[10px] font-medium tracking-wide truncate max-w-full cursor-pointer"
              style={{ color: theme.accent }}
            >
              <span className="font-display font-bold tracking-wider mr-1">
                {selectedStat.code}
              </span>
              <span style={{ color: theme.textPrimary }}>{selectedStat.label}</span>
            </button>
          ) : (
            <>
              <span
                className="font-display font-bold tracking-[0.26em] text-[8px] opacity-55"
                style={{ color: theme.textMuted }}
              >
                {showLegend ? "TOCAR PARA VOLVER" : "FUTSTATS"}
              </span>
              <button
                type="button"
                onClick={toggleFullLegend}
                aria-label={showLegend ? "Ocultar referencias de siglas" : "Ver qué significa cada sigla"}
                aria-pressed={showLegend}
                title="Qué significa cada sigla"
                className="w-4 h-4 rounded-full border text-[9px] font-bold leading-none flex items-center justify-center transition-opacity opacity-60 hover:opacity-100 cursor-pointer"
                style={{
                  borderColor: theme.divider,
                  color: showLegend ? theme.accent : theme.textMuted,
                }}
              >
                {showLegend ? "×" : "?"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
