"use client";

import { useMemo } from "react";
import {
  isCleanSheet,
  positionLabel,
  resultLabel,
  type Match,
} from "@/services/matches";
import { compareMatchDatesDesc } from "@/utils/dates";
import { IconChevronRight, IconPlus } from "./Icons";

type DashboardOverviewProps = {
  items: Match[];
  scopedItems: Match[];
  seasonFilter: number | "all";
  seasonYears: number[];
  onSeasonChange: (s: number | "all") => void;
  statsFilter: number | "all";
  onFormatChange: (f: number | "all") => void;
  onGoRegister: () => void;
  onGoHistory: () => void;
  onGoStats: () => void;
  onGoRival: (rival: string) => void;
  fmtDate: (d: string) => string;
  ratingColor: (score: number | null | undefined) => string;
};

function resultTextColor(result: number | null) {
  if (result === 1) return "text-emerald-400";
  if (result === -1) return "text-red-400";
  return "text-[#9eb0a5]";
}

export default function DashboardOverview({
  items,
  scopedItems,
  seasonFilter,
  seasonYears,
  onSeasonChange,
  statsFilter,
  onFormatChange,
  onGoRegister,
  onGoHistory,
  onGoStats,
  onGoRival,
  fmtDate,
  ratingColor,
}: DashboardOverviewProps) {
  const summary = useMemo(() => {
    const ordered = [...scopedItems].sort((a, b) => compareMatchDatesDesc(a.date, b.date));
    const played = ordered.length;
    const wins = ordered.filter((m) => m.result === 1).length;
    const draws = ordered.filter((m) => m.result === 0).length;
    const losses = ordered.filter((m) => m.result === -1).length;
    const goals = ordered.reduce((acc, m) => acc + (m.goals ?? 0), 0);
    const assists = ordered.reduce((acc, m) => acc + (m.assists ?? 0), 0);
    const mvps = ordered.filter((m) => m.isMvp).length;

    let streak = 0;
    for (const m of ordered) {
      if (m.result === 1) streak++;
      else break;
    }

    const recent5 = ordered.slice(0, 5);
    let r5Sum = 0;
    let r5Count = 0;
    for (const m of recent5) {
      const r = m.selfRating ?? m.self_rating;
      if (typeof r === "number" && !Number.isNaN(r)) {
        r5Sum += r;
        r5Count++;
      }
    }

    return {
      ordered,
      played,
      wins,
      draws,
      losses,
      winRate: played > 0 ? (wins / played) * 100 : 0,
      goals,
      assists,
      avgGoals: played > 0 ? goals / played : 0,
      avgAssists: played > 0 ? assists / played : 0,
      mvps,
      streak,
      recent5,
      recent5AvgRating: r5Count > 0 ? r5Sum / r5Count : null,
    };
  }, [scopedItems]);

  const hasScopeFilters = statsFilter !== "all" || seasonFilter !== "all";

  return (
    <div className="space-y-6">
      {/* Header & compact scope selector */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
            Inicio
          </h2>
          <p className="text-sm text-[#8fa196] mt-1">
            {statsFilter === "all" ? "Todos los formatos" : `Fútbol ${statsFilter}`}
            {" · "}
            {seasonFilter === "all" ? "Todas las temporadas" : `Temporada ${seasonFilter}`}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
          <div className="grid grid-cols-5 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[#06180c]/85 border border-white/[0.11] w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onFormatChange("all")}
              className={`px-2 sm:px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap text-center ${
                statsFilter === "all"
                  ? "bg-emerald-500 text-black"
                  : "text-[#9eb0a5] hover:text-white"
              }`}
            >
              Global
            </button>
            {[5, 7, 8, 11].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => onFormatChange(f)}
                className={`px-2 sm:px-2.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap text-center ${
                  statsFilter === f
                    ? "bg-emerald-500 text-black"
                    : "text-[#9eb0a5] hover:text-white"
                }`}
              >
                F{f}
              </button>
            ))}
          </div>

          {seasonYears.length > 0 && (
            <select
              aria-label="Filtrar por temporada"
              value={String(seasonFilter)}
              onChange={(e) =>
                onSeasonChange(e.target.value === "all" ? "all" : Number(e.target.value))
              }
              className="h-10 sm:h-9 px-3 rounded-xl text-xs font-semibold border border-white/[0.11] outline-none focus:border-emerald-500 w-full sm:w-auto"
            >
              <option value="all">Temporadas</option>
              {seasonYears.map((y) => (
                <option key={y} value={y}>
                  Temporada {y}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Empty state if user has zero matches overall */}
      {items.length === 0 ? (
        <div className="surface-card rounded-2xl p-8 sm:p-12 text-center">
          <h3 className="font-display text-2xl font-bold text-white">
            Registrá tu primer partido
          </h3>
          <p className="text-sm text-[#8fa196] max-w-md mx-auto mt-2">
            Cargá el resultado, tus goles, asistencias y posición para empezar a seguir tu evolución, desbloquear logros y comparar tus estadísticas con amigos.
          </p>
          <button
            type="button"
            onClick={onGoRegister}
            className="mt-6 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-sm transition-colors"
          >
            <IconPlus size={16} />
            <span>Registrar partido</span>
          </button>
        </div>
      ) : (
        <>
          {/* Card 1: Unified KPI Strip + Recent Form Footer */}
          <section className="surface-card rounded-2xl overflow-hidden">
            <div className="grid grid-cols-2 lg:grid-cols-4">
              <div className="p-3.5 sm:p-6 border-b border-r border-white/[0.08] lg:border-b-0 min-w-0">
                <p className="text-xs font-medium text-[#8fa196]">Partidos</p>
                <p className="font-mono-num text-2xl sm:text-4xl font-bold text-white mt-1.5 sm:mt-2">
                  {summary.played}
                </p>
                <p className="font-mono-num text-[11px] sm:text-xs text-[#7c8f84] mt-1">
                  {summary.wins}V · {summary.draws}E · {summary.losses}D
                </p>
              </div>

              <div className="p-3.5 sm:p-6 border-b border-white/[0.08] lg:border-b-0 lg:border-r min-w-0">
                <p className="text-xs font-medium text-[#8fa196]">Efectividad</p>
                <p className="font-mono-num text-2xl sm:text-4xl font-bold text-emerald-400 mt-1.5 sm:mt-2">
                  {summary.winRate.toFixed(0)}%
                </p>
                <p className="text-[11px] sm:text-xs text-[#7c8f84] mt-1">
                  {summary.streak > 0
                    ? `Racha: ${summary.streak} ${summary.streak === 1 ? "victoria" : "victorias"}`
                    : "Sin racha activa"}
                </p>
              </div>

              <div className="p-3.5 sm:p-6 border-r border-white/[0.08] min-w-0">
                <p className="text-xs font-medium text-[#8fa196]">Goles</p>
                <p className="font-mono-num text-2xl sm:text-4xl font-bold text-white mt-1.5 sm:mt-2">
                  {summary.goals}
                </p>
                <p className="font-mono-num text-[11px] sm:text-xs text-[#7c8f84] mt-1">
                  {summary.avgGoals.toFixed(2)} por partido
                </p>
              </div>

              <div className="p-3.5 sm:p-6 min-w-0">
                <p className="text-xs font-medium text-[#8fa196]">Asistencias</p>
                <p className="font-mono-num text-2xl sm:text-4xl font-bold text-white mt-1.5 sm:mt-2">
                  {summary.assists}
                </p>
                <p className="font-mono-num text-[11px] sm:text-xs text-[#7c8f84] mt-1">
                  {summary.avgAssists.toFixed(2)}/PJ
                  {summary.mvps > 0 ? ` · ${summary.mvps} MVP` : ""}
                </p>
              </div>
            </div>

            {summary.recent5.length > 0 && (
              <div className="px-4 sm:px-6 py-4 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-medium text-[#8fa196]">
                    Últimos {summary.recent5.length}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {summary.recent5.map((m) => {
                      const code = m.result === 1 ? "V" : m.result === 0 ? "E" : "D";
                      const cls =
                        m.result === 1
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                          : m.result === 0
                            ? "bg-white/5 text-[#c7d3cc] border-white/10"
                            : "bg-red-500/15 text-red-300 border-red-500/30";
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            if (m.opponent) onGoRival(m.opponent);
                          }}
                          title={`${m.opponent ?? "Partido"} · ${fmtDate(m.date)}`}
                          className={`w-8 h-8 rounded-lg border font-mono-num text-xs font-bold flex items-center justify-center transition-colors hover:border-white/30 ${cls}`}
                        >
                          {code}
                        </button>
                      );
                    })}
                  </div>
                  {summary.recent5AvgRating !== null && (
                    <span className="font-mono-num text-xs text-[#7c8f84]">
                      Rating{" "}
                      <strong
                        className="font-semibold"
                        style={{ color: ratingColor(summary.recent5AvgRating) }}
                      >
                        {summary.recent5AvgRating.toFixed(1)}/10
                      </strong>
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onGoStats}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors self-start sm:self-auto whitespace-nowrap"
                >
                  <span>Ver estadísticas</span>
                  <IconChevronRight size={14} />
                </button>
              </div>
            )}
          </section>

          {/* Card 2: Recent Matches (compact top 3) */}
          <section className="surface-card rounded-2xl overflow-hidden">
            <div className="px-4 sm:px-6 py-4 flex items-center justify-between border-b border-white/[0.08]">
              <h3 className="text-sm font-semibold text-white">Últimos partidos</h3>
              <button
                type="button"
                onClick={onGoHistory}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap"
              >
                <span>Ver historial</span>
                <IconChevronRight size={14} />
              </button>
            </div>

            {summary.ordered.length === 0 ? (
              <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm text-[#8fa196]">
                  No hay partidos para los filtros seleccionados.
                </p>
                {hasScopeFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      onFormatChange("all");
                      onSeasonChange("all");
                    }}
                    className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 self-start sm:self-auto"
                  >
                    Ver todos
                  </button>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {summary.ordered.slice(0, 3).map((m) => {
                  const gf = m.goalsScored ?? m.goals_scored;
                  const ga = m.goalsConceded ?? m.goals_conceded;
                  const hasScore = typeof gf === "number" && typeof ga === "number";
                  const r = m.selfRating ?? m.self_rating;
                  const clean = m.position === "gk" && isCleanSheet(m);

                  return (
                    <li
                      key={m.id}
                      className="px-4 sm:px-6 py-3.5 sm:py-4 flex items-start sm:items-center justify-between gap-3 sm:gap-4 hover:bg-white/[0.02] transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 min-w-0">
                          {m.opponent ? (
                            <button
                              type="button"
                              onClick={() => onGoRival(m.opponent!)}
                              className="text-sm sm:text-base font-semibold text-white hover:text-emerald-400 truncate transition-colors text-left"
                            >
                              {m.opponent}
                            </button>
                          ) : (
                            <span className="text-sm sm:text-base font-semibold text-white">
                              Sin rival
                            </span>
                          )}
                          {m.isMvp && (
                            <span className="text-xs font-semibold text-amber-400 shrink-0">
                              MVP
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#7c8f84] mt-1">
                          <span>{fmtDate(m.date)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{m.format ? `F${m.format}` : "Sin formato"}</span>
                          {m.position && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{positionLabel(m.position)}</span>
                            </>
                          )}
                          {clean && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-emerald-400">Valla invicta</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="flex items-baseline justify-end gap-2">
                          <span className={`text-xs font-semibold ${resultTextColor(m.result)}`}>
                            {resultLabel(m.result)}
                          </span>
                          {hasScore && (
                            <span className="font-mono-num text-base sm:text-lg font-bold text-white">
                              {gf}–{ga}
                            </span>
                          )}
                        </div>
                        <p className="font-mono-num text-xs text-[#8fa196] mt-0.5">
                          {m.goals ?? 0}G · {m.assists ?? 0}A
                          {typeof r === "number" ? ` · ${r}/10` : ""}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
