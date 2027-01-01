import type { Match } from "@/services/matches";
import { extractDatePart, todayLocalIso } from "@/utils/dates";

export type HeatmapColorMode = "result" | "intensity";
export type HeatmapResultTone = "none" | "win" | "draw" | "loss" | "mixed";

export type ActivityDayCell = {
  dateYmd: string;
  inRange: boolean;
  isToday: boolean;
  isFuture: boolean;
  matches: Match[];
  count: number;
  wins: number;
  draws: number;
  losses: number;
  goals: number;
  assists: number;
  hasMvp: boolean;
  resultTone: HeatmapResultTone;
  intensityLevel: 0 | 1 | 2 | 3 | 4;
};

export type ActivityMonthLabel = {
  weekIndex: number;
  label: string;
};

export type ActivityHeatmapSummary = {
  totalMatches: number;
  activeDays: number;
  activeWeeks: number;
  bestWeekStreak: number;
  currentWeekStreak: number;
  favoriteWeekday: { label: string; count: number; pct: number } | null;
  busiestMonth: { label: string; count: number } | null;
  latestActiveDate: string | null;
};

export type ActivityHeatmapData = {
  year: number;
  weeks: ActivityDayCell[][]; // columns of 7 days (Mon=0 .. Sun=6)
  monthLabels: ActivityMonthLabel[];
  todayWeekIndex: number | null;
  startYmd: string;
  endYmd: string;
  summary: ActivityHeatmapSummary;
};

const SHORT_MONTHS_ES = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

const FULL_MONTHS_ES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const WEEKDAYS_MON_FIRST_ES = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
];

const DAY_MS = 86_400_000;

function ymdToUtcMs(ymd: string): number {
  const [y, m, d] = ymd.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function utcMsToYmd(ms: number): string {
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Returns Monday-first weekday index: Mon=0 .. Sun=6. */
export function weekdayIndexMonFirst(ymd: string): number {
  const day = new Date(ymdToUtcMs(ymd)).getUTCDay(); // Sun=0 .. Sat=6
  return (day + 6) % 7;
}

export function formatWeekdayEs(ymd: string): string {
  return WEEKDAYS_MON_FIRST_ES[weekdayIndexMonFirst(ymd)] ?? "";
}

function computeResultTone(
  count: number,
  wins: number,
  draws: number,
  losses: number,
): HeatmapResultTone {
  if (count === 0) return "none";
  if (wins === count) return "win";
  if (losses === count) return "loss";
  if (draws === count) return "draw";
  return "mixed";
}

function computeIntensityLevel(count: number, goals: number, assists: number): 0 | 1 | 2 | 3 | 4 {
  if (count === 0) return 0;
  const contributions = goals + assists;
  if (contributions >= 5 || count >= 3) return 4;
  if (contributions >= 3) return 3;
  if (contributions >= 1 || count >= 2) return 2;
  return 1;
}

/**
 * Builds a timezone-safe GitHub-style annual activity heatmap (Jan 1 – Dec 31) grouped by ISO weeks (Mon–Sun).
 */
export function buildActivityHeatmap(
  matches: Match[],
  year: number,
  todayYmd: string = todayLocalIso(),
): ActivityHeatmapData {
  const safeToday = extractDatePart(todayYmd) ?? todayLocalIso();
  const todayMs = ymdToUtcMs(safeToday);

  const startMs = Date.UTC(year, 0, 1);
  const endMs = Date.UTC(year, 11, 31);
  const startYmd = utcMsToYmd(startMs);
  const endYmd = utcMsToYmd(endMs);

  // Align outer grid to Monday on or before Jan 1, and Sunday on or after Dec 31
  const startDow = (new Date(startMs).getUTCDay() + 6) % 7;
  const endDow = (new Date(endMs).getUTCDay() + 6) % 7;
  const gridStartMs = startMs - startDow * DAY_MS;
  const gridEndMs = endMs + (6 - endDow) * DAY_MS;

  // Group matches in range by exact calendar date
  const byDate = new Map<string, Match[]>();
  for (const m of matches) {
    const ymd = extractDatePart(m.date);
    if (!ymd) continue;
    if (ymd < startYmd || ymd > endYmd) continue;
    const bucket = byDate.get(ymd);
    if (bucket) bucket.push(m);
    else byDate.set(ymd, [m]);
  }

  const weeks: ActivityDayCell[][] = [];
  const monthLabels: ActivityMonthLabel[] = [];
  const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];
  const monthCounts = new Map<number, { label: string; count: number }>();

  let totalMatches = 0;
  let activeDays = 0;
  let latestActiveDate: string | null = null;
  let todayWeekIndex: number | null = null;
  let lastLabeledMonthKey = "";
  let lastLabelWeekIdx = -4;

  for (let weekStart = gridStartMs, weekIdx = 0; weekStart <= gridEndMs; weekStart += 7 * DAY_MS, weekIdx++) {
    const weekDays: ActivityDayCell[] = [];
    let firstInRangeMonth: { key: string; label: string } | null = null;

    for (let dow = 0; dow < 7; dow++) {
      const cellMs = weekStart + dow * DAY_MS;
      const dateYmd = utcMsToYmd(cellMs);
      const inRange = cellMs >= startMs && cellMs <= endMs;
      const isToday = inRange && dateYmd === safeToday;
      const isFuture = cellMs > todayMs;

      if (isToday) {
        todayWeekIndex = weekIdx;
      }

      if (inRange) {
        const dt = new Date(cellMs);
        const monthIdx = dt.getUTCMonth();
        const monthKey = String(monthIdx);
        if (dt.getUTCDate() === 1 || (weekIdx === 0 && !firstInRangeMonth)) {
          firstInRangeMonth = {
            key: monthKey,
            label: SHORT_MONTHS_ES[monthIdx],
          };
        }
      }

      const dayMatches = inRange ? (byDate.get(dateYmd) ?? []) : [];
      const count = dayMatches.length;
      let wins = 0;
      let draws = 0;
      let losses = 0;
      let goals = 0;
      let assists = 0;
      let hasMvp = false;

      if (count > 0) {
        activeDays++;
        totalMatches += count;
        if (!latestActiveDate || dateYmd > latestActiveDate) {
          latestActiveDate = dateYmd;
        }
        weekdayCounts[dow] += count;

        const dt = new Date(cellMs);
        const monthIdx = dt.getUTCMonth();
        const prevM = monthCounts.get(monthIdx) ?? {
          label: FULL_MONTHS_ES[monthIdx],
          count: 0,
        };
        prevM.count += count;
        monthCounts.set(monthIdx, prevM);

        for (const m of dayMatches) {
          if (m.result === 1) wins++;
          else if (m.result === 0) draws++;
          else if (m.result === -1) losses++;
          goals += m.goals ?? 0;
          assists += m.assists ?? 0;
          if (m.isMvp || m.is_mvp) hasMvp = true;
        }
      }

      weekDays.push({
        dateYmd,
        inRange,
        isToday,
        isFuture,
        matches: dayMatches,
        count,
        wins,
        draws,
        losses,
        goals,
        assists,
        hasMvp,
        resultTone: computeResultTone(count, wins, draws, losses),
        intensityLevel: computeIntensityLevel(count, goals, assists),
      });
    }

    if (
      firstInRangeMonth &&
      firstInRangeMonth.key !== lastLabeledMonthKey &&
      weekIdx - lastLabelWeekIdx >= 3
    ) {
      monthLabels.push({ weekIndex: weekIdx, label: firstInRangeMonth.label });
      lastLabeledMonthKey = firstInRangeMonth.key;
      lastLabelWeekIdx = weekIdx;
    }

    weeks.push(weekDays);
  }

  // Weekly consistency & streak metrics (only weeks containing at least 1 non-future in-range day)
  let activeWeeks = 0;
  let bestWeekStreak = 0;
  let runningStreak = 0;
  const elapsedWeekActiveFlags: boolean[] = [];

  for (const w of weeks) {
    const hasElapsedDay = w.some((d) => d.inRange && !d.isFuture);
    const playedThisWeek = w.some((d) => d.inRange && d.count > 0);
    if (playedThisWeek) {
      activeWeeks++;
      runningStreak++;
      bestWeekStreak = Math.max(bestWeekStreak, runningStreak);
    } else {
      runningStreak = 0;
    }
    if (hasElapsedDay) {
      elapsedWeekActiveFlags.push(playedThisWeek);
    }
  }

  // Current weekly streak: if the current week hasn't had a match yet, still count consecutive streak ending last week
  let currentWeekStreak = 0;
  if (elapsedWeekActiveFlags.length > 0) {
    let idx = elapsedWeekActiveFlags.length - 1;
    if (!elapsedWeekActiveFlags[idx] && idx > 0 && elapsedWeekActiveFlags[idx - 1]) {
      idx--;
    }
    while (idx >= 0 && elapsedWeekActiveFlags[idx]) {
      currentWeekStreak++;
      idx--;
    }
  }

  // Favorite weekday
  let favoriteWeekday: ActivityHeatmapSummary["favoriteWeekday"] = null;
  if (totalMatches > 0) {
    let bestDow = 0;
    for (let i = 1; i < 7; i++) {
      if (weekdayCounts[i] > weekdayCounts[bestDow]) bestDow = i;
    }
    if (weekdayCounts[bestDow] > 0) {
      favoriteWeekday = {
        label: WEEKDAYS_MON_FIRST_ES[bestDow],
        count: weekdayCounts[bestDow],
        pct: Math.round((weekdayCounts[bestDow] / totalMatches) * 100),
      };
    }
  }

  // Busiest month
  let busiestMonth: ActivityHeatmapSummary["busiestMonth"] = null;
  for (const entry of monthCounts.values()) {
    if (!busiestMonth || entry.count > busiestMonth.count) {
      busiestMonth = entry;
    }
  }

  return {
    year,
    weeks,
    monthLabels,
    todayWeekIndex,
    startYmd,
    endYmd,
    summary: {
      totalMatches,
      activeDays,
      activeWeeks,
      bestWeekStreak,
      currentWeekStreak,
      favoriteWeekday,
      busiestMonth,
      latestActiveDate,
    },
  };
}
