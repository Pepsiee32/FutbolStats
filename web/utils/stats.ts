import type { Match } from "@/services/matches";
import { compareMatchDatesDesc, extractDatePart, todayLocalIso } from "./dates";

export type MatchValidationInput = {
  date: string;
  opponent: string;
  goalsScored: number;
  goalsConceded: number;
  goals: number;
  assists: number;
  todayYmd?: string;
};

export type MatchValidationField = "date" | "opponent" | "score";

export function validateMatchConsistency(
  input: MatchValidationInput,
): { ok: true } | { ok: false; field: MatchValidationField; error: string } {
  const datePart = extractDatePart(input.date);
  const today = input.todayYmd ?? todayLocalIso();
  if (!datePart) {
    return { ok: false, field: "date", error: "Falta completar el campo Fecha" };
  }
  if (datePart > today) {
    return { ok: false, field: "date", error: "No podés registrar partidos con fecha futura" };
  }

  const opponent = input.opponent.trim();
  if (!opponent) {
    return { ok: false, field: "opponent", error: "Falta completar el campo Rival" };
  }
  if (opponent.length > 50) {
    return {
      ok: false,
      field: "opponent",
      error: "El nombre del rival no puede exceder 50 caracteres",
    };
  }

  if (input.goalsScored < 0 || input.goalsScored > 99 || input.goalsConceded < 0 || input.goalsConceded > 99) {
    return { ok: false, field: "score", error: "El marcador debe estar entre 0 y 99" };
  }

  if (input.goals < 0 || input.goals > 50 || input.assists < 0 || input.assists > 50) {
    return { ok: false, field: "score", error: "Los goles y asistencias deben estar entre 0 y 50" };
  }

  if (input.goals > input.goalsScored) {
    return {
      ok: false,
      field: "score",
      error: "Tus goles no pueden superar los goles totales de tu equipo",
    };
  }

  if (input.goals + input.assists > input.goalsScored) {
    return {
      ok: false,
      field: "score",
      error: "La suma de tus goles y asistencias no puede superar los goles de tu equipo",
    };
  }

  return { ok: true };
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return "La contraseña debe tener al menos 8 caracteres";
  }
  const missing: string[] = [];
  if (!/[A-Z]/.test(password)) missing.push("una mayúscula");
  if (!/[a-z]/.test(password)) missing.push("una minúscula");
  if (!/\d/.test(password)) missing.push("un número");
  if (missing.length > 0) {
    return `La contraseña debe contener al menos: ${missing.join(", ")}`;
  }
  return null;
}

export type MatchSummaryStats = {
  played: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
  goals: number;
  assists: number;
  avgGoals: number;
  avgAssists: number;
  mvps: number;
  avgRating: number | null;
  currentWinStreak: number;
  bestWinStreak: number;
  bestUnbeatenStreak: number;
};

export function computeMatchSummary(matches: Match[]): MatchSummaryStats {
  const played = matches.length;
  const wins = matches.filter((m) => m.result === 1).length;
  const draws = matches.filter((m) => m.result === 0).length;
  const losses = matches.filter((m) => m.result === -1).length;
  const goals = matches.reduce((acc, m) => acc + (m.goals ?? 0), 0);
  const assists = matches.reduce((acc, m) => acc + (m.assists ?? 0), 0);
  const mvps = matches.filter((m) => Boolean(m.isMvp ?? m.is_mvp)).length;

  let ratingSum = 0;
  let ratingCount = 0;
  for (const m of matches) {
    const r = m.selfRating ?? m.self_rating;
    if (typeof r === "number" && !Number.isNaN(r)) {
      ratingSum += r;
      ratingCount++;
    }
  }

  // Chronological oldest -> newest for streaks
  const orderedDesc = [...matches].sort((a, b) => compareMatchDatesDesc(a.date, b.date));
  let currentWinStreak = 0;
  for (const m of orderedDesc) {
    if (m.result === 1) currentWinStreak++;
    else break;
  }

  let bestWinStreak = 0;
  let runWin = 0;
  let bestUnbeatenStreak = 0;
  let runUnbeaten = 0;
  for (let i = orderedDesc.length - 1; i >= 0; i--) {
    const m = orderedDesc[i];
    if (m.result === 1) {
      runWin++;
      bestWinStreak = Math.max(bestWinStreak, runWin);
    } else {
      runWin = 0;
    }

    if (m.result !== -1) {
      runUnbeaten++;
      bestUnbeatenStreak = Math.max(bestUnbeatenStreak, runUnbeaten);
    } else {
      runUnbeaten = 0;
    }
  }

  return {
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
    avgRating: ratingCount > 0 ? ratingSum / ratingCount : null,
    currentWinStreak,
    bestWinStreak,
    bestUnbeatenStreak,
  };
}
