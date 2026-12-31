"use client";

import { useMemo } from "react";
import {
  isCleanSheet,
  positionLabel,
  type Match,
  type PlayerPosition,
} from "@/services/matches";

type PositionVenueStatsProps = {
  matches: Match[];
  ratingColor: (score: number | null | undefined) => string;
};

const POSITION_ORDER: PlayerPosition[] = ["gk", "def", "mid", "fwd"];

function getRating(m: Match): number | null {
  const r = m.selfRating ?? m.self_rating;
  return typeof r === "number" && !Number.isNaN(r) ? r : null;
}

export default function PositionVenueStats({
  matches,
  ratingColor,
}: PositionVenueStatsProps) {
  const positionStats = useMemo(() => {
    return POSITION_ORDER.map((pos) => {
      const list = matches.filter((m) => m.position === pos);
      const played = list.length;
      const wins = list.filter((m) => m.result === 1).length;
      const draws = list.filter((m) => m.result === 0).length;
      const losses = list.filter((m) => m.result === -1).length;
      const goals = list.reduce((acc, m) => acc + (m.goals ?? 0), 0);
      const assists = list.reduce((acc, m) => acc + (m.assists ?? 0), 0);
      let rSum = 0;
      let rCount = 0;
      let saves = 0;
      let cleanSheets = 0;
      let concededSum = 0;
      let concededCount = 0;

      for (const m of list) {
        const r = getRating(m);
        if (r !== null) {
          rSum += r;
          rCount++;
        }
        saves += m.saves ?? 0;
        if (isCleanSheet(m)) cleanSheets++;
        const ga = m.goalsConceded ?? m.goals_conceded;
        const gf = m.goalsScored ?? m.goals_scored;
        if (typeof ga === "number" && typeof gf === "number") {
          concededSum += ga;
          concededCount++;
        }
      }

      return {
        position: pos,
        played,
        wins,
        draws,
        losses,
        winRate: played > 0 ? (wins / played) * 100 : 0,
        goals,
        assists,
        avgRating: rCount > 0 ? rSum / rCount : null,
        saves,
        avgSaves: played > 0 ? saves / played : 0,
        cleanSheets,
        cleanSheetRate: played > 0 ? (cleanSheets / played) * 100 : 0,
        avgConceded: concededCount > 0 ? concededSum / concededCount : null,
      };
    }).filter((row) => row.played > 0);
  }, [matches]);

  const gkRow = positionStats.find((p) => p.position === "gk") ?? null;

  return (
    <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
      <div>
        <h3 className="text-sm font-semibold text-white">Rendimiento por posición</h3>
        <p className="text-xs text-[#7c8f84] mt-0.5">
          Efectividad y producción según el puesto en cancha.
        </p>
      </div>

      {positionStats.length === 0 ? (
        <p className="text-sm text-[#8fa196] leading-relaxed">
          Todavía no cargaste tu posición en ningún partido. Elegí Arquero, Defensor, Mediocampista o Delantero al registrar o editar un partido para ver dónde rendís mejor.
        </p>
      ) : (
        <div className="space-y-5">
          {positionStats.map((row) => (
            <div key={row.position} className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-white">
                  {positionLabel(row.position)}
                </span>
                <div className="flex items-baseline gap-3 font-mono-num text-xs">
                  {row.avgRating !== null && (
                    <span
                      className="font-semibold"
                      style={{ color: ratingColor(row.avgRating) }}
                    >
                      {row.avgRating.toFixed(1)}/10
                    </span>
                  )}
                  <span className="font-bold text-emerald-400">
                    {row.winRate.toFixed(0)}% V
                  </span>
                </div>
              </div>

              <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${row.winRate}%` }}
                />
              </div>

              <p className="font-mono-num text-xs text-[#7c8f84]">
                {row.played} PJ · {row.wins}V-{row.draws}E-{row.losses}D · {row.goals}G ·{" "}
                {row.assists}A
                {row.position === "gk" &&
                  ` · ${row.saves} ataj. · ${row.cleanSheets} ${
                    row.cleanSheets === 1 ? "valla invicta" : "vallas invictas"
                  }`}
              </p>
            </div>
          ))}
        </div>
      )}

      {gkRow && (
        <div className="pt-5 border-t border-white/[0.08] space-y-3">
          <div className="flex items-baseline justify-between">
            <p className="text-xs font-semibold text-emerald-400">Panel de arquero</p>
            <span className="font-mono-num text-xs text-[#7c8f84]">{gkRow.played} PJ</span>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-3 pt-1">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs text-[#7c8f84] leading-tight">Vallas invictas</p>
              <p className="font-mono-num text-xl sm:text-2xl font-bold text-emerald-400 mt-0.5">
                {gkRow.cleanSheets}
              </p>
              <p className="font-mono-num text-xs text-[#7c8f84]">
                {gkRow.cleanSheetRate.toFixed(0)}%
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs text-[#7c8f84] leading-tight">Atajadas</p>
              <p className="font-mono-num text-xl sm:text-2xl font-bold text-white mt-0.5">
                {gkRow.saves}
              </p>
              <p className="font-mono-num text-xs text-[#7c8f84]">
                {gkRow.avgSaves.toFixed(1)}/PJ
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs text-[#7c8f84] leading-tight">Goles rec./PJ</p>
              <p className="font-mono-num text-xl sm:text-2xl font-bold text-white mt-0.5">
                {gkRow.avgConceded !== null ? gkRow.avgConceded.toFixed(1) : "—"}
              </p>
              <p className="text-[11px] sm:text-xs text-[#7c8f84]">promedio</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
