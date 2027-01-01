"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { positionLabel, resultLabel, type Match } from "@/services/matches";
import {
  buildActivityHeatmap,
  formatWeekdayEs,
  type ActivityDayCell,
  type HeatmapColorMode,
} from "@/utils/activityHeatmap";
import { todayLocalIso } from "@/utils/dates";

type ActivityHeatmapProps = {
  matches: Match[];
  seasonFilter: number | "all";
  seasonYears: number[];
  fmtDate: (d: string) => string;
  ratingColor: (score: number | null | undefined) => string;
};

const WEEK_COL_PITCH_PX = 16; // 13px cell + 3px gap

const DAY_AXIS_LABELS: Array<{ row: number; label: string }> = [
  { row: 0, label: "Lun" },
  { row: 2, label: "Mié" },
  { row: 4, label: "Vie" },
  { row: 6, label: "Dom" },
];

function resultTextClass(result: number | null) {
  if (result === 1) return "text-emerald-400";
  if (result === -1) return "text-red-400";
  return "text-[#9eb0a5]";
}

function cellFillClass(cell: ActivityDayCell, mode: HeatmapColorMode): string {
  if (!cell.inRange) return "bg-transparent pointer-events-none";
  if (cell.count === 0) {
    return cell.isFuture
      ? "bg-white/[0.025] border border-white/[0.03]"
      : "bg-white/[0.06] border border-white/[0.05] hover:border-white/20";
  }

  if (mode === "result") {
    switch (cell.resultTone) {
      case "win":
        return "bg-emerald-500 border border-emerald-400/70 hover:brightness-110";
      case "draw":
        return "bg-[#7b8f83] border border-[#9db3a6]/60 hover:brightness-110";
      case "loss":
        return "bg-red-500/80 border border-red-400/60 hover:brightness-110";
      case "mixed":
        return "bg-amber-400/85 border border-amber-300/70 hover:brightness-110";
      default:
        return "bg-white/[0.06]";
    }
  }

  // Intensity mode (activity + goals/assists)
  switch (cell.intensityLevel) {
    case 1:
      return "bg-emerald-950 border border-emerald-700/60 hover:border-emerald-400";
    case 2:
      return "bg-emerald-700/85 border border-emerald-500/60 hover:brightness-110";
    case 3:
      return "bg-emerald-500 border border-emerald-300/70 hover:brightness-110";
    case 4:
      return "bg-emerald-300 border border-emerald-100/80 hover:brightness-110";
    default:
      return "bg-white/[0.06]";
  }
}

function buildCellAriaLabel(cell: ActivityDayCell, fmtDate: (d: string) => string): string {
  const formatted = fmtDate(cell.dateYmd);
  if (cell.count === 0) {
    return `${formatted}: sin partidos`;
  }
  const summaryParts = [
    `${cell.count} ${cell.count === 1 ? "partido" : "partidos"}`,
    cell.wins > 0 ? `${cell.wins}V` : null,
    cell.draws > 0 ? `${cell.draws}E` : null,
    cell.losses > 0 ? `${cell.losses}D` : null,
    `${cell.goals}G`,
    `${cell.assists}A`,
    cell.hasMvp ? "MVP" : null,
  ].filter(Boolean);
  return `${formatted}: ${summaryParts.join(", ")}`;
}

export default function ActivityHeatmap({
  matches,
  seasonFilter,
  seasonYears,
  fmtDate,
  ratingColor,
}: ActivityHeatmapProps) {
  const todayYmd = useMemo(() => todayLocalIso(), []);
  const currentYear = Number(todayYmd.slice(0, 4));

  const [colorMode, setColorMode] = useState<HeatmapColorMode>("result");
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const effectiveYear: number = seasonFilter !== "all" ? seasonFilter : selectedYear;

  const availableYears = useMemo(() => {
    const set = new Set<number>(seasonYears);
    set.add(currentYear);
    return [...set].sort((a, b) => b - a);
  }, [seasonYears, currentYear]);

  const heatmap = useMemo(
    () => buildActivityHeatmap(matches, effectiveYear, todayYmd),
    [matches, effectiveYear, todayYmd],
  );

  // Build quick lookup map for cell details
  const cellByDate = useMemo(() => {
    const map = new Map<string, ActivityDayCell>();
    for (const week of heatmap.weeks) {
      for (const day of week) {
        if (day.inRange) map.set(day.dateYmd, day);
      }
    }
    return map;
  }, [heatmap.weeks]);

  // Auto-scroll horizontal track on mobile: focus current month for the active year, Jan 1 for past years
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    if (effectiveYear === currentYear && heatmap.todayWeekIndex !== null) {
      const targetRightPx = (heatmap.todayWeekIndex + 2) * WEEK_COL_PITCH_PX + 34;
      el.scrollLeft = Math.max(0, targetRightPx - el.clientWidth);
    } else {
      el.scrollLeft = 0;
    }
  }, [effectiveYear, currentYear, heatmap.todayWeekIndex]);

  const validHovered = hoveredDate && (cellByDate.get(hoveredDate)?.count ?? 0) > 0 ? hoveredDate : null;
  const validSelected = selectedDate && (cellByDate.get(selectedDate)?.count ?? 0) > 0 ? selectedDate : null;
  const activeDate = validHovered ?? validSelected ?? heatmap.summary.latestActiveDate;
  const activeCell = activeDate ? (cellByDate.get(activeDate) ?? null) : null;
  const isDefaultLatest =
    !validHovered && !validSelected && Boolean(heatmap.summary.latestActiveDate);

  const yearLabel = `Temporada ${effectiveYear}`;

  return (
    <section className="surface-card rounded-2xl p-4 sm:p-6 space-y-5 min-w-0">
      {/* Header & controls */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-white">Mapa de actividad anual</h3>
          <p className="font-mono-num text-xs text-[#7c8f84] mt-0.5">
            {heatmap.summary.totalMatches}{" "}
            {heatmap.summary.totalMatches === 1 ? "partido" : "partidos"} en{" "}
            {heatmap.summary.activeDays}{" "}
            {heatmap.summary.activeDays === 1 ? "día" : "días"} · {yearLabel}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Color mode segmented toggle */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#06180c]/85 border border-white/[0.11]">
            <button
              type="button"
              onClick={() => setColorMode("result")}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                colorMode === "result"
                  ? "bg-emerald-500 text-black"
                  : "text-[#9eb0a5] hover:text-white"
              }`}
            >
              Resultado
            </button>
            <button
              type="button"
              onClick={() => setColorMode("intensity")}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                colorMode === "intensity"
                  ? "bg-emerald-500 text-black"
                  : "text-[#9eb0a5] hover:text-white"
              }`}
            >
              Goles
            </button>
          </div>

          {seasonFilter === "all" && availableYears.length > 1 && (
            availableYears.length <= 4 ? (
              <div
                className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#06180c]/85 border border-white/[0.11]"
                role="group"
                aria-label="Año del mapa de actividad"
              >
                {availableYears.map((y) => (
                  <button
                    key={y}
                    type="button"
                    aria-pressed={selectedYear === y}
                    onClick={() => {
                      setSelectedDate(null);
                      setHoveredDate(null);
                      setSelectedYear(y);
                    }}
                    className={`font-mono-num px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedYear === y
                        ? "bg-emerald-500 text-black"
                        : "text-[#9eb0a5] hover:text-white"
                    }`}
                  >
                    {y}
                  </button>
                ))}
              </div>
            ) : (
              <select
                aria-label="Año del mapa de actividad"
                value={selectedYear}
                onChange={(e) => {
                  setSelectedDate(null);
                  setHoveredDate(null);
                  setSelectedYear(Number(e.target.value));
                }}
                className="h-9 px-3 rounded-xl font-mono-num text-xs font-semibold border border-white/[0.11] outline-none focus:border-emerald-500"
              >
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            )
          )}
        </div>
      </div>

      {/* Scrollable Heatmap Grid */}
      <div className="min-w-0 space-y-3">
        <div
          ref={scrollContainerRef}
          className="overflow-x-auto pb-2 -mx-1 px-1"
          onMouseLeave={() => setHoveredDate(null)}
        >
          <div className="inline-flex flex-col select-none">
            {/* Month Labels */}
            <div
              className="relative h-4 mb-1.5 ml-[34px]"
              style={{ width: `${heatmap.weeks.length * WEEK_COL_PITCH_PX}px` }}
              aria-hidden="true"
            >
              {heatmap.monthLabels.map((m) => (
                <span
                  key={`${m.weekIndex}-${m.label}`}
                  className="absolute top-0 text-[11px] font-medium text-[#7c8f84] leading-none whitespace-nowrap"
                  style={{ left: `${m.weekIndex * WEEK_COL_PITCH_PX}px` }}
                >
                  {m.label}
                </span>
              ))}
            </div>

            {/* Day axis + 52/53 week columns */}
            <div className="flex items-start gap-[6px]">
              {/* Day-of-week axis */}
              <div
                className="relative w-7 shrink-0 text-[10px] font-medium text-[#6f8277]"
                style={{ height: `${7 * WEEK_COL_PITCH_PX - 3}px` }}
                aria-hidden="true"
              >
                {DAY_AXIS_LABELS.map((d) => (
                  <span
                    key={d.row}
                    className="absolute right-0 leading-[13px]"
                    style={{ top: `${d.row * WEEK_COL_PITCH_PX}px` }}
                  >
                    {d.label}
                  </span>
                ))}
              </div>

              {/* Week columns */}
              <div className="flex items-start gap-[3px]" role="grid" aria-label="Calendario anual de partidos">
                {heatmap.weeks.map((week, wIdx) => (
                  <div key={week[0]?.dateYmd ?? wIdx} className="flex flex-col gap-[3px]" role="row">
                    {week.map((day) => {
                      if (!day.inRange) {
                        return (
                          <span
                            key={day.dateYmd}
                            className="w-[13px] h-[13px] block"
                            aria-hidden="true"
                          />
                        );
                      }

                      const isSelected = selectedDate === day.dateYmd;
                      const isActive = activeDate === day.dateYmd && day.count > 0;
                      const mvpRing =
                        colorMode === "result" && day.hasMvp && !isSelected && !isActive
                          ? "ring-1 ring-amber-400/90 ring-offset-1 ring-offset-[#06180c]"
                          : "";
                      const focusRing = isSelected
                        ? "ring-2 ring-white ring-offset-1 ring-offset-[#06180c]"
                        : isActive
                          ? "ring-1 ring-white/80"
                          : day.isToday && day.count === 0
                            ? "ring-1 ring-emerald-400/60"
                            : "";

                      return (
                        <button
                          key={day.dateYmd}
                          type="button"
                          aria-label={buildCellAriaLabel(day, fmtDate)}
                          aria-pressed={isSelected}
                          title={buildCellAriaLabel(day, fmtDate)}
                          onMouseEnter={() => {
                            if (day.count > 0) setHoveredDate(day.dateYmd);
                          }}
                          onFocus={() => {
                            if (day.count > 0) setHoveredDate(day.dateYmd);
                          }}
                          onClick={() => {
                            if (day.count === 0) {
                              setSelectedDate(null);
                              return;
                            }
                            setSelectedDate((prev) => (prev === day.dateYmd ? null : day.dateYmd));
                          }}
                          className={`w-[13px] h-[13px] rounded-[3px] transition-[transform,filter] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${cellFillClass(
                            day,
                            colorMode,
                          )} ${mvpRing} ${focusRing} ${
                            day.count > 0 ? "cursor-pointer" : "cursor-default"
                          }`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Legend Row */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[11px] text-[#7c8f84]">
          {colorMode === "result" ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-[3px] bg-white/[0.06] border border-white/[0.08]" />
                <span>Sin jugar</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-[3px] bg-emerald-500 border border-emerald-400/70" />
                <span>Victoria</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-[3px] bg-[#7b8f83] border border-[#9db3a6]/60" />
                <span>Empate</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-[3px] bg-red-500/80 border border-red-400/60" />
                <span>Derrota</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-[3px] bg-amber-400/85 border border-amber-300/70" />
                <span>Mixto</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-[3px] bg-emerald-500 ring-1 ring-amber-400/90" />
                <span>Borde dorado: MVP</span>
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span>Menos</span>
              <span className="flex items-center gap-1" aria-hidden="true">
                <span className="w-3 h-3 rounded-[3px] bg-white/[0.06] border border-white/[0.08]" />
                <span className="w-3 h-3 rounded-[3px] bg-emerald-950 border border-emerald-700/60" />
                <span className="w-3 h-3 rounded-[3px] bg-emerald-700/85 border border-emerald-500/60" />
                <span className="w-3 h-3 rounded-[3px] bg-emerald-500 border border-emerald-300/70" />
                <span className="w-3 h-3 rounded-[3px] bg-emerald-300 border border-emerald-100/80" />
              </span>
              <span>Más (goles y asistencias)</span>
            </div>
          )}

          <span className="text-[#6f8277]">Tocá un día con actividad para ver el detalle</span>
        </div>
      </div>

      {/* Selected / Active Day Inspector */}
      <div className="pt-4 border-t border-white/[0.08]">
        {activeCell && activeCell.count > 0 ? (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="text-xs font-semibold text-white">
                  {formatWeekdayEs(activeCell.dateYmd)} {fmtDate(activeCell.dateYmd)}
                </span>
                <span className="text-xs text-[#6f8277]" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs text-[#7c8f84]">
                  {isDefaultLatest ? "Última jornada en este período" : "Jornada seleccionada"}
                </span>
              </div>
              {validSelected && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(null)}
                  className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer"
                >
                  Ver última jornada
                </button>
              )}
            </div>

            <ul className="divide-y divide-white/[0.06]">
              {activeCell.matches.map((m) => {
                const gf = m.goalsScored ?? m.goals_scored;
                const ga = m.goalsConceded ?? m.goals_conceded;
                const hasScore = typeof gf === "number" && typeof ga === "number";
                const r = m.selfRating ?? m.self_rating;
                return (
                  <li
                    key={m.id}
                    className="py-2 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                      <span className="font-semibold text-white truncate">
                        vs {m.opponent || "Sin rival"}
                      </span>
                      <span className="text-[#5e7066]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#8fa196]">
                        {m.format ? `F${m.format}` : "Sin formato"}
                      </span>
                      {m.position && (
                        <>
                          <span className="text-[#5e7066]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#8fa196]">{positionLabel(m.position)}</span>
                        </>
                      )}
                      {(m.isMvp || m.is_mvp) && (
                        <>
                          <span className="text-[#5e7066]" aria-hidden="true">
                            ·
                          </span>
                          <span className="font-semibold text-amber-400">MVP</span>
                        </>
                      )}
                    </div>

                    <div className="flex items-baseline gap-2.5 font-mono-num shrink-0">
                      <span className={`font-semibold ${resultTextClass(m.result)}`}>
                        {resultLabel(m.result)}
                        {hasScore ? ` ${gf}–${ga}` : ""}
                      </span>
                      <span className="text-[#9eb0a5]">
                        {m.goals ?? 0}G · {m.assists ?? 0}A
                      </span>
                      {typeof r === "number" && (
                        <span className="font-semibold" style={{ color: ratingColor(r) }}>
                          {r}/10
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <p className="text-xs text-[#7c8f84]">
            No hay partidos registrados en {effectiveYear} para los filtros actuales.
          </p>
        )}
      </div>

      {/* Consistency Summary Strip */}
      <div className="pt-4 border-t border-white/[0.08] grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="min-w-0">
          <p className="text-xs text-[#7c8f84]">Semanas activas</p>
          <p className="font-mono-num text-xl font-bold text-white mt-0.5">
            {heatmap.summary.activeWeeks}
          </p>
          <p className="font-mono-num text-[11px] text-[#7c8f84]">
            {heatmap.summary.activeDays}{" "}
            {heatmap.summary.activeDays === 1 ? "día jugado" : "días jugados"}
          </p>
        </div>

        <div className="min-w-0">
          <p className="text-xs text-[#7c8f84]">Mejor racha semanal</p>
          <p className="font-mono-num text-xl font-bold text-emerald-400 mt-0.5">
            {heatmap.summary.bestWeekStreak}{" "}
            <span className="text-xs font-normal text-[#8fa196]">
              {heatmap.summary.bestWeekStreak === 1 ? "semana" : "semanas"}
            </span>
          </p>
          <p className="font-mono-num text-[11px] text-[#7c8f84]">
            {effectiveYear === currentYear
              ? `Actual: ${heatmap.summary.currentWeekStreak} sem.`
              : `Récord en ${effectiveYear}`}
          </p>
        </div>

        <div className="min-w-0">
          <p className="text-xs text-[#7c8f84]">Día favorito</p>
          <p className="text-xl font-bold text-white mt-0.5 truncate">
            {heatmap.summary.favoriteWeekday ? heatmap.summary.favoriteWeekday.label : "—"}
          </p>
          <p className="font-mono-num text-[11px] text-[#7c8f84]">
            {heatmap.summary.favoriteWeekday
              ? `${heatmap.summary.favoriteWeekday.count} PJ (${heatmap.summary.favoriteWeekday.pct}%)`
              : "Sin datos"}
          </p>
        </div>

        <div className="min-w-0">
          <p className="text-xs text-[#7c8f84]">Mes con más fútbol</p>
          <p className="text-xl font-bold text-white mt-0.5 truncate">
            {heatmap.summary.busiestMonth ? heatmap.summary.busiestMonth.label : "—"}
          </p>
          <p className="font-mono-num text-[11px] text-[#7c8f84]">
            {heatmap.summary.busiestMonth
              ? `${heatmap.summary.busiestMonth.count} ${
                  heatmap.summary.busiestMonth.count === 1 ? "partido" : "partidos"
                }`
              : "Sin datos"}
          </p>
        </div>
      </div>
    </section>
  );
}
