import type { LeaderboardEntry } from "@/services/friends";
import { computeCardFromAggregate, type PlayerCardMetrics } from "@/utils/playerCard";

export const LEADERBOARD_MIN_WINRATE_MATCHES = 3;

export type LeaderboardMetric =
  | "goals"
  | "assists"
  | "win_rate"
  | "mvps"
  | "ovr"
  | "played";

export const DEFAULT_LEADERBOARD_METRIC: LeaderboardMetric = "goals";

export const LEADERBOARD_METRICS: ReadonlyArray<{
  id: LeaderboardMetric;
  label: string;
  shortLabel: string;
}> = [
  { id: "goals", label: "Goles", shortLabel: "G" },
  { id: "assists", label: "Asistencias", shortLabel: "A" },
  { id: "win_rate", label: "Efectividad", shortLabel: "%V" },
  { id: "mvps", label: "MVPs", shortLabel: "MVP" },
  { id: "ovr", label: "Media", shortLabel: "OVR" },
  { id: "played", label: "Partidos", shortLabel: "PJ" },
];

export type EnrichedLeaderboardRow = {
  entry: LeaderboardEntry;
  displayName: string;
  ovr: number | null;
  cardMetrics: PlayerCardMetrics;
  goalsPerGame: number;
  assistsPerGame: number;
  qualifiesWinRate: boolean;
};

export type RankedLeaderboardRow = EnrichedLeaderboardRow & {
  rank: number | null;
  qualified: boolean;
};

export type SeasonLeaderHighlight = {
  metric: "goals" | "assists" | "win_rate" | "mvps";
  title: string;
  row: EnrichedLeaderboardRow;
  valueLabel: string;
  subLabel: string;
  tiedCount: number;
};

export type SeasonLeaders = {
  goleador: SeasonLeaderHighlight | null;
  asistidor: SeasonLeaderHighlight | null;
  efectividad: SeasonLeaderHighlight | null;
  figura: SeasonLeaderHighlight | null;
};

function nameCompare(a: EnrichedLeaderboardRow, b: EnrichedLeaderboardRow): number {
  return a.displayName.localeCompare(b.displayName, "es", { sensitivity: "base" });
}

function ovrNum(row: EnrichedLeaderboardRow): number {
  return row.ovr ?? 0;
}

export function enrichLeaderboardEntries(
  entries: LeaderboardEntry[],
): EnrichedLeaderboardRow[] {
  return entries.map((entry) => {
    const played = Math.max(0, entry.played);
    const cardMetrics = computeCardFromAggregate(
      {
        played,
        wins: entry.wins,
        draws: entry.draws,
        losses: entry.losses,
        win_rate: entry.win_rate,
        goals: entry.goals,
        assists: entry.assists,
        mvps: entry.mvps,
        streak: entry.streak,
        avg_rating: entry.avg_rating ?? null,
        saves: entry.saves,
        saves_matches: entry.saves_matches,
        clean_sheets: entry.clean_sheets,
      },
      entry.default_position ?? "mid",
    );

    return {
      entry,
      displayName: (entry.display_name ?? "").trim() || "Sin nombre",
      ovr: cardMetrics.ovr,
      cardMetrics,
      goalsPerGame: played > 0 ? entry.goals / played : 0,
      assistsPerGame: played > 0 ? entry.assists / played : 0,
      qualifiesWinRate: played >= LEADERBOARD_MIN_WINRATE_MATCHES,
    };
  });
}

export function isRowQualifiedForMetric(
  row: EnrichedLeaderboardRow,
  metric: LeaderboardMetric,
): boolean {
  if (metric === "win_rate") return row.qualifiesWinRate;
  if (metric === "ovr") return row.entry.played > 0 && row.ovr !== null;
  return true;
}

export function sortLeaderboard(
  rows: EnrichedLeaderboardRow[],
  metric: LeaderboardMetric,
): RankedLeaderboardRow[] {
  const sorted = [...rows].sort((a, b) => {
    const qa = isRowQualifiedForMetric(a, metric);
    const qb = isRowQualifiedForMetric(b, metric);
    if (qa !== qb) return qa ? -1 : 1;

    if (!qa && !qb) {
      return (
        b.entry.played - a.entry.played ||
        b.entry.win_rate - a.entry.win_rate ||
        ovrNum(b) - ovrNum(a) ||
        nameCompare(a, b)
      );
    }

    switch (metric) {
      case "goals":
        return (
          b.entry.goals - a.entry.goals ||
          b.goalsPerGame - a.goalsPerGame ||
          b.entry.played - a.entry.played ||
          ovrNum(b) - ovrNum(a) ||
          nameCompare(a, b)
        );
      case "assists":
        return (
          b.entry.assists - a.entry.assists ||
          b.assistsPerGame - a.assistsPerGame ||
          b.entry.played - a.entry.played ||
          ovrNum(b) - ovrNum(a) ||
          nameCompare(a, b)
        );
      case "win_rate":
        return (
          b.entry.win_rate - a.entry.win_rate ||
          b.entry.wins - a.entry.wins ||
          b.entry.played - a.entry.played ||
          ovrNum(b) - ovrNum(a) ||
          nameCompare(a, b)
        );
      case "mvps":
        return (
          b.entry.mvps - a.entry.mvps ||
          b.entry.played - a.entry.played ||
          ovrNum(b) - ovrNum(a) ||
          nameCompare(a, b)
        );
      case "ovr":
        return (
          ovrNum(b) - ovrNum(a) ||
          b.entry.played - a.entry.played ||
          b.entry.win_rate - a.entry.win_rate ||
          nameCompare(a, b)
        );
      case "played":
        return (
          b.entry.played - a.entry.played ||
          b.entry.wins - a.entry.wins ||
          ovrNum(b) - ovrNum(a) ||
          nameCompare(a, b)
        );
    }
  });

  let nextRank = 1;
  return sorted.map((row) => {
    const qualified = isRowQualifiedForMetric(row, metric);
    if (!qualified) {
      return { ...row, rank: null, qualified: false };
    }
    const rank = nextRank++;
    return { ...row, rank, qualified: true };
  });
}

function pickLeader(
  rows: EnrichedLeaderboardRow[],
  metric: "goals" | "assists" | "win_rate" | "mvps",
  title: string,
  getPrimary: (r: EnrichedLeaderboardRow) => number,
  formatValue: (r: EnrichedLeaderboardRow) => string,
  formatSub: (r: EnrichedLeaderboardRow) => string,
): SeasonLeaderHighlight | null {
  const ranked = sortLeaderboard(rows, metric).filter(
    (r) => r.qualified && getPrimary(r) > 0,
  );
  if (ranked.length === 0) return null;

  const top = ranked[0];
  const topVal = getPrimary(top);
  const tiedCount = ranked.filter((r) => getPrimary(r) === topVal).length - 1;

  return {
    metric,
    title,
    row: top,
    valueLabel: formatValue(top),
    subLabel: formatSub(top),
    tiedCount,
  };
}

export function computeSeasonLeaders(rows: EnrichedLeaderboardRow[]): SeasonLeaders {
  return {
    goleador: pickLeader(
      rows,
      "goals",
      "Goleador",
      (r) => r.entry.goals,
      (r) => `${r.entry.goals}`,
      (r) => `${r.goalsPerGame.toFixed(2)} G/PJ · ${r.entry.played} PJ`,
    ),
    asistidor: pickLeader(
      rows,
      "assists",
      "Asistidor",
      (r) => r.entry.assists,
      (r) => `${r.entry.assists}`,
      (r) => `${r.assistsPerGame.toFixed(2)} A/PJ · ${r.entry.played} PJ`,
    ),
    efectividad: pickLeader(
      rows,
      "win_rate",
      "Más efectivo",
      (r) => Math.round(r.entry.win_rate),
      (r) => `${Math.round(r.entry.win_rate)}%`,
      (r) => `${r.entry.wins}V–${r.entry.draws}E–${r.entry.losses}D`,
    ),
    figura: pickLeader(
      rows,
      "mvps",
      "Figura",
      (r) => r.entry.mvps,
      (r) => `${r.entry.mvps}`,
      (r) =>
        r.entry.played > 0
          ? `${Math.round((r.entry.mvps / r.entry.played) * 100)}% MVP · ${r.entry.played} PJ`
          : `${r.entry.played} PJ`,
    ),
  };
}

export function formatPrimaryLeaderboardValue(
  row: EnrichedLeaderboardRow,
  metric: LeaderboardMetric,
): string {
  switch (metric) {
    case "goals":
      return String(row.entry.goals);
    case "assists":
      return String(row.entry.assists);
    case "win_rate":
      return `${Math.round(row.entry.win_rate)}%`;
    case "mvps":
      return String(row.entry.mvps);
    case "ovr":
      return row.entry.played > 0 ? String(row.ovr) : "–";
    case "played":
      return String(row.entry.played);
  }
}
