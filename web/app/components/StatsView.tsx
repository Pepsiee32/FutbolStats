"use client";

import { useMemo, useState } from "react";
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
} from "chart.js";
import { Line, Radar } from "react-chartjs-2";
import {
  positionLabel,
  type Match,
  type MatchType,
  type PlayerPosition,
} from "@/services/matches";
import { compareMatchDatesDesc, getMatchYear } from "@/utils/dates";
import ActivityHeatmap from "./ActivityHeatmap";
import PositionVenueStats from "./PositionVenueStats";
import { IconFilter } from "./Icons";

ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
);

type StatsViewProps = {
  items: Match[];
  statsFilter: number | "all";
  onFormatChange: (f: number | "all") => void;
  typeFilter: "all" | MatchType;
  onTypeChange: (t: "all" | MatchType) => void;
  seasonFilter: number | "all";
  seasonYears: number[];
  onSeasonChange: (s: number | "all") => void;
  rivalFilter: string;
  knownRivals: string[];
  onRivalChange: (r: string) => void;
  fmtDate: (d: string) => string;
  ratingColor: (score: number | null | undefined) => string;
};

type StatsSubTab = "resumen" | "evolucion" | "posiciones";

function competitionLabel(t: MatchType) {
  if (t === "tournament") return "Torneo";
  if (t === "cup") return "Copa";
  return "Amistoso";
}

export default function StatsView({
  items,
  statsFilter,
  onFormatChange,
  typeFilter,
  onTypeChange,
  seasonFilter,
  seasonYears,
  onSeasonChange,
  rivalFilter,
  knownRivals,
  onRivalChange,
  fmtDate,
  ratingColor,
}: StatsViewProps) {
  const [subTab, setSubTab] = useState<StatsSubTab>("resumen");
  const [positionFilter, setPositionFilter] = useState<"all" | PlayerPosition>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filtered = useMemo(() => {
    return items.filter((m) => {
      if (statsFilter !== "all" && m.format !== statsFilter) return false;
      if (typeFilter !== "all" && (m.matchType ?? m.match_type ?? "friendly") !== typeFilter) {
        return false;
      }
      if (seasonFilter !== "all") {
        if (getMatchYear(m.date) !== seasonFilter) return false;
      }
      if (rivalFilter !== "all") {
        if ((m.opponent ?? "").trim().toLowerCase() !== rivalFilter.trim().toLowerCase()) {
          return false;
        }
      }
      if (positionFilter !== "all" && m.position !== positionFilter) return false;
      return true;
    });
  }, [items, statsFilter, typeFilter, seasonFilter, rivalFilter, positionFilter]);

  const orderedDesc = useMemo(
    () => [...filtered].sort((a, b) => compareMatchDatesDesc(a.date, b.date)),
    [filtered],
  );

  const orderedAsc = useMemo(() => [...orderedDesc].reverse(), [orderedDesc]);

  const metrics = useMemo(() => {
    const played = orderedDesc.length;
    const wins = orderedDesc.filter((m) => m.result === 1).length;
    const draws = orderedDesc.filter((m) => m.result === 0).length;
    const losses = orderedDesc.filter((m) => m.result === -1).length;
    const goals = orderedDesc.reduce((acc, m) => acc + (m.goals ?? 0), 0);
    const assists = orderedDesc.reduce((acc, m) => acc + (m.assists ?? 0), 0);
    const mvps = orderedDesc.filter((m) => m.isMvp).length;

    let ratingSum = 0;
    let ratingCount = 0;
    let gfSum = 0;
    let gaSum = 0;
    let scoredCount = 0;
    let participationSum = 0;
    let participationCount = 0;
    let scoringMatches = 0;

    for (const m of orderedDesc) {
      const r = m.selfRating ?? m.self_rating;
      if (typeof r === "number" && !Number.isNaN(r)) {
        ratingSum += r;
        ratingCount++;
      }
      const gf = m.goalsScored ?? m.goals_scored;
      const ga = m.goalsConceded ?? m.goals_conceded;
      if (typeof gf === "number" && typeof ga === "number") {
        gfSum += gf;
        gaSum += ga;
        scoredCount++;
        if (gf > 0) {
          const share = Math.min(100, (((m.goals ?? 0) + (m.assists ?? 0)) / gf) * 100);
          participationSum += share;
          participationCount++;
        }
      }
      if ((m.goals ?? 0) > 0 || (m.assists ?? 0) > 0) scoringMatches++;
    }

    let currentWinStreak = 0;
    for (const m of orderedDesc) {
      if (m.result === 1) currentWinStreak++;
      else break;
    }

    let currentUnbeaten = 0;
    for (const m of orderedDesc) {
      if (m.result !== -1) currentUnbeaten++;
      else break;
    }

    let bestWinStreak = 0;
    let tmpWin = 0;
    let bestUnbeaten = 0;
    let tmpUnb = 0;
    for (const m of orderedAsc) {
      if (m.result === 1) {
        tmpWin++;
        bestWinStreak = Math.max(bestWinStreak, tmpWin);
      } else {
        tmpWin = 0;
      }
      if (m.result !== -1) {
        tmpUnb++;
        bestUnbeaten = Math.max(bestUnbeaten, tmpUnb);
      } else {
        tmpUnb = 0;
      }
    }

    return {
      played,
      wins,
      draws,
      losses,
      winRate: played > 0 ? (wins / played) * 100 : 0,
      drawRate: played > 0 ? (draws / played) * 100 : 0,
      lossRate: played > 0 ? (losses / played) * 100 : 0,
      goals,
      assists,
      avgGoals: played > 0 ? goals / played : 0,
      avgAssists: played > 0 ? assists / played : 0,
      mvps,
      mvpRate: played > 0 ? (mvps / played) * 100 : 0,
      avgRating: ratingCount > 0 ? ratingSum / ratingCount : null,
      gfSum,
      gaSum,
      scoredCount,
      goalParticipation: participationCount > 0 ? participationSum / participationCount : null,
      scoringMatchesPct: played > 0 ? (scoringMatches / played) * 100 : 0,
      currentWinStreak,
      currentUnbeaten,
      bestWinStreak,
      bestUnbeaten,
    };
  }, [orderedDesc, orderedAsc]);

  const formatBreakdown = useMemo(() => {
    return [5, 7, 8, 11]
      .map((f) => {
        const list = filtered.filter((m) => m.format === f);
        const played = list.length;
        const wins = list.filter((m) => m.result === 1).length;
        const draws = list.filter((m) => m.result === 0).length;
        const losses = list.filter((m) => m.result === -1).length;
        const goals = list.reduce((acc, m) => acc + (m.goals ?? 0), 0);
        const assists = list.reduce((acc, m) => acc + (m.assists ?? 0), 0);
        return {
          format: f,
          played,
          wins,
          draws,
          losses,
          winRate: played > 0 ? (wins / played) * 100 : 0,
          goals,
          assists,
        };
      })
      .filter((row) => row.played > 0);
  }, [filtered]);

  const radarData = useMemo(() => {
    const goalScore = Math.min(100, (metrics.avgGoals / 2.2) * 100);
    const assistScore = Math.min(100, (metrics.avgAssists / 1.5) * 100);
    const winScore = metrics.winRate;
    const mvpScore = Math.min(100, metrics.mvpRate * 2.2);
    const ratingScore = metrics.avgRating !== null ? (metrics.avgRating / 10) * 100 : 50;
    const consistencyScore = metrics.scoringMatchesPct;

    return {
      labels: ["Goleo", "Asistencias", "Efectividad", "MVP", "Rating", "Impacto"],
      datasets: [
        {
          label: "Perfil",
          data: [goalScore, assistScore, winScore, mvpScore, ratingScore, consistencyScore],
          backgroundColor: "rgba(34, 197, 94, 0.16)",
          borderColor: "#22c55e",
          borderWidth: 2,
          pointBackgroundColor: "#22c55e",
          pointRadius: 3,
        },
      ],
    };
  }, [metrics]);

  const recent12 = useMemo(() => orderedAsc.slice(-12), [orderedAsc]);

  const contributionLineData = useMemo(
    () => ({
      labels: recent12.map((m) => fmtDate(m.date).slice(0, 5)),
      datasets: [
        {
          label: "Goles",
          data: recent12.map((m) => m.goals ?? 0),
          borderColor: "#22c55e",
          backgroundColor: "rgba(34, 197, 94, 0.10)",
          fill: true,
          tension: 0.35,
          pointRadius: 3,
        },
        {
          label: "Asistencias",
          data: recent12.map((m) => m.assists ?? 0),
          borderColor: "#38bdf8",
          backgroundColor: "rgba(56, 189, 248, 0.08)",
          fill: true,
          tension: 0.35,
          pointRadius: 3,
        },
      ],
    }),
    [recent12, fmtDate],
  );

  const ratingLineData = useMemo(() => {
    const withRating = recent12.filter(
      (m) => typeof (m.selfRating ?? m.self_rating) === "number",
    );
    return {
      hasData: withRating.length > 0,
      data: {
        labels: withRating.map((m) => fmtDate(m.date).slice(0, 5)),
        datasets: [
          {
            label: "Calificación",
            data: withRating.map((m) => Number(m.selfRating ?? m.self_rating ?? 0)),
            borderColor: "#fbbf24",
            backgroundColor: "rgba(251, 191, 36, 0.10)",
            fill: true,
            tension: 0.35,
            pointRadius: 3.5,
          },
        ],
      },
    };
  }, [recent12, fmtDate]);

  const secondaryFilterLabels = useMemo(() => {
    const labels: string[] = [];
    if (typeFilter !== "all") labels.push(competitionLabel(typeFilter));
    if (seasonFilter !== "all") labels.push(`Temporada ${seasonFilter}`);
    if (positionFilter !== "all") labels.push(positionLabel(positionFilter));
    if (rivalFilter !== "all") labels.push(`vs ${rivalFilter}`);
    return labels;
  }, [typeFilter, seasonFilter, positionFilter, rivalFilter]);

  const secondaryActiveCount = secondaryFilterLabels.length;
  const hasAnyFilter = statsFilter !== "all" || secondaryActiveCount > 0;

  function clearFilters() {
    onFormatChange("all");
    onTypeChange("all");
    onSeasonChange("all");
    onRivalChange("all");
    setPositionFilter("all");
  }

  return (
    <div className="space-y-6">
      {/* Header & Sub-tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
            Estadísticas
          </h2>
          <p className="font-mono-num text-xs text-[#8fa196] mt-1">
            {filtered.length} {filtered.length === 1 ? "partido" : "partidos"}
            {statsFilter !== "all" ? ` · F${statsFilter}` : ""}
            {secondaryFilterLabels.length > 0 ? ` · ${secondaryFilterLabels.join(" · ")}` : ""}
          </p>
        </div>

        <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[#06180c]/85 border border-white/[0.11] w-full sm:w-auto">
          {(
            [
              { id: "resumen", label: "Resumen" },
              { id: "evolucion", label: "Evolución" },
              { id: "posiciones", label: "Posiciones" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-2.5 sm:px-3.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap text-center ${
                subTab === t.id
                  ? "bg-emerald-500 text-black"
                  : "text-[#9eb0a5] hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Streamlined Filter Row */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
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

          <div className="flex items-center justify-between sm:justify-end gap-2">
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              aria-expanded={filtersOpen}
              className={`h-10 sm:h-9 px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                filtersOpen || secondaryActiveCount > 0
                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                  : "bg-[#06180c]/85 border-white/[0.11] text-[#c7d3cc] hover:text-white"
              }`}
            >
              <IconFilter size={14} />
              <span>
                {secondaryActiveCount > 0 ? `Filtros (${secondaryActiveCount})` : "Filtros"}
              </span>
            </button>

            {hasAnyFilter && (
              <button
                type="button"
                onClick={clearFilters}
                className="h-10 sm:h-9 px-2.5 text-xs font-semibold text-[#9eb0a5] hover:text-white transition-colors whitespace-nowrap"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Secondary Filters */}
        {filtersOpen && (
          <div className="surface-card rounded-2xl p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#8fa196] mb-1.5">
                Competencia
              </label>
              <select
                aria-label="Competencia"
                value={typeFilter}
                onChange={(e) => onTypeChange(e.target.value as "all" | MatchType)}
                className="h-10 w-full px-3 rounded-xl text-xs font-semibold border border-white/[0.1] outline-none focus:border-emerald-500"
              >
                <option value="all">Todas</option>
                <option value="friendly">Amistoso</option>
                <option value="tournament">Torneo</option>
                <option value="cup">Copa</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#8fa196] mb-1.5">
                Temporada
              </label>
              <select
                aria-label="Temporada"
                value={String(seasonFilter)}
                onChange={(e) =>
                  onSeasonChange(e.target.value === "all" ? "all" : Number(e.target.value))
                }
                className="h-10 w-full px-3 rounded-xl text-xs font-semibold border border-white/[0.1] outline-none focus:border-emerald-500"
              >
                <option value="all">Todas</option>
                {seasonYears.map((y) => (
                  <option key={y} value={y}>
                    Temporada {y}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#8fa196] mb-1.5">
                Posición
              </label>
              <select
                aria-label="Posición"
                value={positionFilter}
                onChange={(e) => setPositionFilter(e.target.value as "all" | PlayerPosition)}
                className="h-10 w-full px-3 rounded-xl text-xs font-semibold border border-white/[0.1] outline-none focus:border-emerald-500"
              >
                <option value="all">Todas</option>
                <option value="gk">Arquero</option>
                <option value="def">Defensor</option>
                <option value="mid">Mediocampista</option>
                <option value="fwd">Delantero</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#8fa196] mb-1.5">
                Rival
              </label>
              <select
                aria-label="Rival"
                value={rivalFilter}
                onChange={(e) => onRivalChange(e.target.value)}
                disabled={knownRivals.length === 0}
                className="h-10 w-full px-3 rounded-xl text-xs font-semibold border border-white/[0.1] outline-none focus:border-emerald-500 disabled:opacity-50"
              >
                <option value="all">Todos</option>
                {knownRivals.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm text-[#8fa196]">
            No hay partidos que coincidan con estos filtros.
          </p>
          {hasAnyFilter && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Compact KPI Strip */}
          <div className="surface-card rounded-2xl grid grid-cols-2 lg:grid-cols-4 overflow-hidden">
            <div className="p-3.5 sm:p-5 border-b border-r border-white/[0.08] lg:border-b-0 min-w-0">
              <p className="text-xs font-medium text-[#8fa196]">Partidos</p>
              <p className="font-mono-num text-xl sm:text-3xl font-bold text-white mt-1.5 whitespace-nowrap">
                {metrics.played}
              </p>
              <p className="font-mono-num text-[11px] sm:text-xs text-[#7c8f84] mt-1">
                {metrics.wins}V · {metrics.draws}E · {metrics.losses}D
              </p>
            </div>

            <div className="p-3.5 sm:p-5 border-b border-white/[0.08] lg:border-b-0 lg:border-r min-w-0">
              <p className="text-xs font-medium text-[#8fa196]">Efectividad</p>
              <p className="font-mono-num text-xl sm:text-3xl font-bold text-emerald-400 mt-1.5 whitespace-nowrap">
                {metrics.winRate.toFixed(0)}%
              </p>
              <p className="font-mono-num text-[11px] sm:text-xs text-[#7c8f84] mt-1">
                {metrics.mvps} MVP ({metrics.mvpRate.toFixed(0)}%)
              </p>
            </div>

            <div className="p-3.5 sm:p-5 border-r border-white/[0.08] min-w-0">
              <p className="text-xs font-medium text-[#8fa196]">Goles y asistencias</p>
              <p className="font-mono-num text-xl sm:text-3xl font-bold text-white mt-1.5 whitespace-nowrap">
                {metrics.goals}G · {metrics.assists}A
              </p>
              <p className="font-mono-num text-[11px] sm:text-xs text-[#7c8f84] mt-1">
                {metrics.avgGoals.toFixed(2)} G/PJ · {metrics.avgAssists.toFixed(2)} A/PJ
              </p>
            </div>

            <div className="p-3.5 sm:p-5 min-w-0">
              <p className="text-xs font-medium text-[#8fa196]">Calificación media</p>
              <p
                className="font-mono-num text-xl sm:text-3xl font-bold mt-1.5 whitespace-nowrap"
                style={{
                  color:
                    metrics.avgRating !== null ? ratingColor(metrics.avgRating) : "#f1f5f2",
                }}
              >
                {metrics.avgRating !== null ? `${metrics.avgRating.toFixed(1)} / 10` : "—"}
              </p>
              <p className="font-mono-num text-[11px] sm:text-xs text-[#7c8f84] mt-1">
                {metrics.goalParticipation !== null
                  ? `${metrics.goalParticipation.toFixed(0)}% particip. gol`
                  : `${metrics.scoringMatchesPct.toFixed(0)}% aportando`}
              </p>
            </div>
          </div>

          {/* SUBTAB 1: RESUMEN (2 balanced cards instead of 5) */}
          {subTab === "resumen" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              {/* Left: Player Radar */}
              <div className="surface-card rounded-2xl p-4 sm:p-6 flex flex-col">
                <div>
                  <h3 className="text-sm font-semibold text-white">Perfil de jugador</h3>
                  <p className="text-xs text-[#7c8f84] mt-0.5">
                    Equilibrio entre goleo, creación, resultados y constancia.
                  </p>
                </div>
                <div className="relative w-full min-w-0 h-[240px] sm:h-[280px] flex-1 flex items-center justify-center mt-4">
                  <Radar
                    data={radarData}
                    options={{
                      responsive: true,
                      maintainAspectRatio: false,
                      scales: {
                        r: {
                          min: 0,
                          max: 100,
                          ticks: { display: false, stepSize: 25 },
                          grid: { color: "rgba(255,255,255,0.08)" },
                          angleLines: { color: "rgba(255,255,255,0.08)" },
                          pointLabels: {
                            color: "#c7d3cc",
                            font: { size: 11, weight: 600 },
                          },
                        },
                      },
                      plugins: { legend: { display: false } },
                    }}
                  />
                </div>
              </div>

              {/* Right: Consolidated Balance, Streaks & Team Impact */}
              <div className="surface-card rounded-2xl p-4 sm:p-6 flex flex-col justify-between gap-6">
                {/* Results bar */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-white">Balance de resultados</h3>

                  <div className="h-2.5 w-full rounded-full bg-white/[0.06] overflow-hidden flex">
                    {metrics.wins > 0 && (
                      <div
                        className="h-full bg-emerald-500"
                        style={{ width: `${metrics.winRate}%` }}
                      />
                    )}
                    {metrics.draws > 0 && (
                      <div
                        className="h-full bg-[#64746b]"
                        style={{ width: `${metrics.drawRate}%` }}
                      />
                    )}
                    {metrics.losses > 0 && (
                      <div
                        className="h-full bg-red-500"
                        style={{ width: `${metrics.lossRate}%` }}
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 font-mono-num">
                    <div>
                      <p className="text-xs text-[#7c8f84]">Victorias</p>
                      <p className="text-base font-bold text-emerald-400 mt-0.5">
                        {metrics.wins}{" "}
                        <span className="block sm:inline text-xs font-normal text-[#7c8f84]">
                          ({metrics.winRate.toFixed(0)}%)
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#7c8f84]">Empates</p>
                      <p className="text-base font-bold text-[#c7d3cc] mt-0.5">
                        {metrics.draws}{" "}
                        <span className="block sm:inline text-xs font-normal text-[#7c8f84]">
                          ({metrics.drawRate.toFixed(0)}%)
                        </span>
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#7c8f84]">Derrotas</p>
                      <p className="text-base font-bold text-red-400 mt-0.5">
                        {metrics.losses}{" "}
                        <span className="block sm:inline text-xs font-normal text-[#7c8f84]">
                          ({metrics.lossRate.toFixed(0)}%)
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Streaks */}
                <div className="pt-5 border-t border-white/[0.08] space-y-3">
                  <h3 className="text-sm font-semibold text-white">Rachas</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-[#7c8f84]">Mejor racha de victorias</p>
                      <p className="font-mono-num text-2xl font-bold text-emerald-400 mt-1">
                        {metrics.bestWinStreak}
                      </p>
                      <p className="font-mono-num text-xs text-[#7c8f84]">
                        Actual: {metrics.currentWinStreak}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#7c8f84]">Mejor invicto</p>
                      <p className="font-mono-num text-2xl font-bold text-white mt-1">
                        {metrics.bestUnbeaten}
                      </p>
                      <p className="font-mono-num text-xs text-[#7c8f84]">
                        Actual: {metrics.currentUnbeaten}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Team impact */}
                <div className="pt-5 border-t border-white/[0.08] space-y-3">
                  <h3 className="text-sm font-semibold text-white">Impacto en equipo</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-[#7c8f84]">Participación en gol</p>
                      <p className="font-mono-num text-2xl font-bold text-white mt-1">
                        {metrics.goalParticipation !== null
                          ? `${metrics.goalParticipation.toFixed(0)}%`
                          : "—"}
                      </p>
                      <p className="font-mono-num text-xs text-[#7c8f84]">
                        Aportás en {metrics.scoringMatchesPct.toFixed(0)}% PJ
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#7c8f84]">Marcador global</p>
                      <p className="font-mono-num text-2xl font-bold text-white mt-1">
                        {metrics.scoredCount > 0 ? `${metrics.gfSum}–${metrics.gaSum}` : "—"}
                      </p>
                      <p className="font-mono-num text-xs text-[#7c8f84]">
                        {metrics.scoredCount > 0
                          ? `Dif ${metrics.gfSum - metrics.gaSum >= 0 ? "+" : ""}${
                              metrics.gfSum - metrics.gaSum
                            }`
                          : "Sin marcador"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUBTAB 2: EVOLUCION (2 clean charts + annual activity heatmap) */}
          {subTab === "evolucion" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                <div className="surface-card rounded-2xl p-4 sm:p-6 flex flex-col">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        Goles y asistencias
                      </h3>
                      <p className="text-xs text-[#7c8f84] mt-0.5">
                        Últimos {recent12.length} partidos registrados.
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs font-semibold">
                      <span className="text-emerald-400">Goles</span>
                      <span className="text-sky-400">Asistencias</span>
                    </div>
                  </div>

                  <div className="relative w-full min-w-0 h-[220px] sm:h-[240px] flex-1">
                    <Line
                      data={contributionLineData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false } },
                        scales: {
                          x: {
                            grid: { display: false },
                            ticks: { color: "#7c8f84", font: { size: 11 } },
                          },
                          y: {
                            beginAtZero: true,
                            ticks: { stepSize: 1, color: "#7c8f84", font: { size: 11 } },
                            grid: { color: "rgba(255,255,255,0.06)" },
                          },
                        },
                      }}
                    />
                  </div>
                </div>

                <div className="surface-card rounded-2xl p-4 sm:p-6 flex flex-col">
                  <div className="mb-4">
                    <h3 className="text-sm font-semibold text-white">Calificación partido a partido</h3>
                    <p className="text-xs text-[#7c8f84] mt-0.5">
                      Tu puntuación personal (1–10) en los últimos encuentros.
                    </p>
                  </div>

                  {!ratingLineData.hasData ? (
                    <p className="text-sm text-[#8fa196] py-8">
                      Todavía no tenés calificaciones registradas en este filtro.
                    </p>
                  ) : (
                    <div className="relative w-full min-w-0 h-[220px] sm:h-[240px] flex-1">
                      <Line
                        data={ratingLineData.data}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: { legend: { display: false } },
                          scales: {
                            x: {
                              grid: { display: false },
                              ticks: { color: "#7c8f84", font: { size: 11 } },
                            },
                            y: {
                              min: 1,
                              max: 10,
                              ticks: { stepSize: 1, color: "#7c8f84", font: { size: 11 } },
                              grid: { color: "rgba(255,255,255,0.06)" },
                            },
                          },
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>

              <ActivityHeatmap
                matches={filtered}
                seasonFilter={seasonFilter}
                seasonYears={seasonYears}
                fmtDate={fmtDate}
                ratingColor={ratingColor}
              />
            </div>
          )}

          {/* SUBTAB 3: POSICIONES Y FORMATOS */}
          {subTab === "posiciones" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              <PositionVenueStats matches={filtered} ratingColor={ratingColor} />

              <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
                <div>
                  <h3 className="text-sm font-semibold text-white">Rendimiento por formato</h3>
                  <p className="text-xs text-[#7c8f84] mt-0.5">
                    Comparativa entre Fútbol 5, 7, 8 y 11.
                  </p>
                </div>

                {formatBreakdown.length === 0 ? (
                  <p className="text-sm text-[#8fa196]">No hay datos por formato todavía.</p>
                ) : (
                  <div className="space-y-5">
                    {formatBreakdown.map((row) => (
                      <div key={row.format} className="space-y-2">
                        <div className="flex items-baseline justify-between">
                          <span className="text-sm font-semibold text-white">
                            Fútbol {row.format}
                          </span>
                          <span className="font-mono-num text-xs font-bold text-emerald-400">
                            {row.winRate.toFixed(0)}% V
                          </span>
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
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
