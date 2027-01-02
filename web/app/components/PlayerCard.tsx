"use client";

import { useId } from "react";
import type { PlayerPosition } from "@/services/matches";
import type { PreferredFoot } from "@/services/profile";
import {
  getCardThemeSpec,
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
  const patternId = `fs-card-pat-${useId().replace(/:/g, "")}`;
  const theme = getCardThemeSpec(avatar.cardTheme);
  const posCode = positionShortCode(position);
  const footCode = footShortCode(preferredFoot);
  const cleanJersey = (jerseyNumber ?? "").replace(/\D/g, "").slice(0, 2);
  const cleanName = (displayName || "Jugador").trim();

  return (
    <div
      className={`w-full flex flex-col items-center ${compact ? "max-w-[238px]" : "max-w-[294px]"} mx-auto`}
    >
      {/* Clean Minimalist Collectible Shield Card */}
      <div
        className="relative w-full overflow-hidden select-none shadow-2xl"
        style={{
          borderRadius: compact
            ? "22px 22px 44% 44% / 22px 22px 11% 11%"
            : "26px 26px 45% 45% / 26px 26px 11% 11%",
          background: `linear-gradient(175deg, ${theme.bgTop} 0%, ${theme.bgMid} 54%, ${theme.bgBottom} 100%)`,
          border: `1.5px solid ${theme.borderOuter}`,
          boxShadow: `0 22px 44px -18px rgba(0,0,0,0.82), inset 0 1px 0 0 rgba(255,255,255,0.22), inset 0 0 0 4px ${theme.bgBottom}, inset 0 0 0 5px ${theme.borderInner}`,
        }}
      >
        {/* Ultra-subtle diagonal foil texture */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.06]"
        >
          <defs>
            <pattern
              id={patternId}
              width="14"
              height="14"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(32)"
            >
              <line x1="0" y1="0" x2="0" y2="14" stroke={theme.accent} strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        </svg>

        {/* Soft top-right radial halo behind portrait */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-8 right-0 w-48 h-48 rounded-full opacity-[0.22] blur-2xl"
          style={{ background: theme.accent }}
        />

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

        {/* 6 Real Attributes (2x3) */}
        <div
          className={`relative z-10 grid grid-cols-2 ${
            compact ? "px-4 pt-3 pb-3 gap-y-1.5" : "px-6 pt-3.5 pb-4 gap-y-2"
          }`}
        >
          {/* Vertical center divider */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-3 bottom-4 w-px -translate-x-1/2"
            style={{ backgroundColor: theme.divider }}
          />

          {[0, 1, 2].map((row) => {
            const left = metrics.stats[row];
            const right = metrics.stats[row + 3];
            const leftElite = metrics.played > 0 && left.value >= 85;
            const rightElite = metrics.played > 0 && right.value >= 85;
            return (
              <div key={row} className="contents">
                <div
                  className="flex items-baseline justify-center gap-1.5 pr-2"
                  title={left.label}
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
                    style={{ color: theme.textMuted }}
                  >
                    {left.code}
                  </span>
                </div>
                <div
                  className="flex items-baseline justify-center gap-1.5 pl-2"
                  title={right.label}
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
                    style={{ color: theme.textMuted }}
                  >
                    {right.code}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Minimalist shield tip signature */}
        <div
          className={`relative z-10 text-center ${compact ? "pb-2.5" : "pb-3.5"}`}
          aria-hidden="true"
        >
          <span
            className="font-display font-bold tracking-[0.26em] text-[8px] opacity-55"
            style={{ color: theme.textMuted }}
          >
            FUTSTATS
          </span>
        </div>
      </div>
    </div>
  );
}
