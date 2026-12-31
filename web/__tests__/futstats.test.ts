import { describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Match } from "../services/matches";
import {
  compareMatchDatesDesc,
  daysSinceMatchDate,
  extractDatePart,
  fmtMatchDate,
  getMatchYear,
  monthGroupLabel,
  toStableIsoDate,
} from "../utils/dates";
import {
  computeMatchSummary,
  validateMatchConsistency,
  validatePasswordStrength,
} from "../utils/stats";
import {
  ACHIEVEMENT_DEFS,
  computeAchievements,
  getActiveAchievementDefs,
} from "../app/components/AchievementsView";

function makeMatch(overrides: Partial<Match> & { id: string; date: string }): Match {
  return {
    opponent: "Los Pibes",
    format: 5,
    goals: 0,
    assists: 0,
    goalsScored: 2,
    goalsConceded: 1,
    result: 1,
    is_mvp: false,
    isMvp: false,
    selfRating: 7,
    matchType: "friendly",
    position: "mid",
    saves: null,
    notes: null,
    ...overrides,
  };
}

describe("dates utilities (timezone-safe)", () => {
  it("extracts pure calendar date without timezone shift", () => {
    assert.equal(extractDatePart("2026-12-31T23:59:59.000Z"), "2026-12-31");
    assert.equal(extractDatePart("2026-01-01T00:00:00.000Z"), "2026-01-01");
    assert.equal(extractDatePart("2026-04-09"), "2026-04-09");
    assert.equal(extractDatePart("invalid"), null);
  });

  it("formats dates and month groups consistently", () => {
    assert.equal(fmtMatchDate("2026-03-07T00:00:00.000Z"), "07/03/2026");
    assert.equal(getMatchYear("2026-01-01T00:00:00.000Z"), 2026);
    assert.equal(monthGroupLabel("2026-11-15T12:00:00.000Z"), "Noviembre 2026");
    assert.equal(toStableIsoDate("2026-05-20"), "2026-05-20T12:00:00.000Z");
  });

  it("computes exact day differences and descending order", () => {
    assert.equal(daysSinceMatchDate("2026-04-10T12:00:00.000Z", "2026-04-10"), 0);
    assert.equal(daysSinceMatchDate("2026-04-03T12:00:00.000Z", "2026-04-10"), 7);
    assert.equal(daysSinceMatchDate("2026-04-12T12:00:00.000Z", "2026-04-10"), -2);

    const sorted = ["2026-01-02", "2026-03-01", "2026-02-15"].sort(compareMatchDatesDesc);
    assert.deepEqual(sorted, ["2026-03-01", "2026-02-15", "2026-01-02"]);
  });
});

describe("match & password validations", () => {
  it("rejects impossible personal goals/assists vs team score", () => {
    const tooManyGoals = validateMatchConsistency({
      date: "2026-04-10",
      opponent: "Rival FC",
      goalsScored: 1,
      goalsConceded: 2,
      goals: 2,
      assists: 0,
      todayYmd: "2026-04-10",
    });
    assert.equal(tooManyGoals.ok, false);

    const tooManyContributions = validateMatchConsistency({
      date: "2026-04-10",
      opponent: "Rival FC",
      goalsScored: 2,
      goalsConceded: 0,
      goals: 2,
      assists: 1,
      todayYmd: "2026-04-10",
    });
    assert.equal(tooManyContributions.ok, false);
  });

  it("rejects future dates and accepts valid scores", () => {
    const future = validateMatchConsistency({
      date: "2026-04-15",
      opponent: "Rival FC",
      goalsScored: 3,
      goalsConceded: 1,
      goals: 1,
      assists: 1,
      todayYmd: "2026-04-10",
    });
    assert.equal(future.ok, false);

    const valid = validateMatchConsistency({
      date: "2026-04-10",
      opponent: "Rival FC",
      goalsScored: 3,
      goalsConceded: 1,
      goals: 2,
      assists: 1,
      todayYmd: "2026-04-10",
    });
    assert.equal(valid.ok, true);
  });

  it("enforces 8-character mixed-case + number password policy", () => {
    assert.notEqual(validatePasswordStrength("Ab12345"), null);
    assert.notEqual(validatePasswordStrength("abcdefgh"), null);
    assert.notEqual(validatePasswordStrength("ABCDEFGH1"), null);
    assert.equal(validatePasswordStrength("FutStats2026"), null);
  });
});

describe("stats & achievements calculations", () => {
  it("computes summary metrics and win/unbeaten streaks accurately", () => {
    const matches: Match[] = [
      makeMatch({ id: "1", date: "2026-01-01", result: 1, goals: 2, assists: 1, selfRating: 8, isMvp: true }),
      makeMatch({ id: "2", date: "2026-01-08", result: 1, goals: 1, assists: 0, selfRating: 7 }),
      makeMatch({ id: "3", date: "2026-01-15", result: 0, goals: 0, assists: 1, selfRating: 6 }),
      makeMatch({ id: "4", date: "2026-01-22", result: -1, goals: 0, assists: 0, selfRating: 5 }),
      makeMatch({ id: "5", date: "2026-01-29", result: 1, goals: 3, assists: 0, selfRating: 9, isMvp: true }),
    ];

    const summary = computeMatchSummary(matches);
    assert.equal(summary.played, 5);
    assert.equal(summary.wins, 3);
    assert.equal(summary.draws, 1);
    assert.equal(summary.losses, 1);
    assert.equal(summary.winRate, 60);
    assert.equal(summary.goals, 6);
    assert.equal(summary.assists, 2);
    assert.equal(summary.mvps, 2);
    assert.equal(summary.avgRating, 7);
    assert.equal(summary.currentWinStreak, 1);
    assert.equal(summary.bestWinStreak, 2);
    assert.equal(summary.bestUnbeatenStreak, 3);
  });

  it("unlocks achievements across categories and tracks unlock dates", () => {
    const matches: Match[] = [
      makeMatch({ id: "1", date: "2026-01-01", format: 5, result: 1, goals: 4, assists: 3, goalsScored: 7, goalsConceded: 0 }),
      makeMatch({ id: "2", date: "2026-01-02", format: 7, result: 1, goals: 2, assists: 0, goalsScored: 2, goalsConceded: 0 }),
      makeMatch({ id: "3", date: "2026-01-03", format: 8, result: 1, goals: 2, assists: 0, goalsScored: 2, goalsConceded: 0 }),
      makeMatch({ id: "4", date: "2026-01-04", format: 11, result: 1, goals: 2, assists: 0, goalsScored: 2, goalsConceded: 0 }),
      makeMatch({ id: "5", date: "2026-01-05", format: 5, result: 1, goals: 0, assists: 0, goalsScored: 1, goalsConceded: 0 }),
      makeMatch({ id: "6", date: "2026-01-06", format: 5, result: 1, goals: 0, assists: 0, goalsScored: 1, goalsConceded: 1 }),
      makeMatch({ id: "7", date: "2026-01-07", format: 5, result: 1, goals: 0, assists: 0, goalsScored: 1, goalsConceded: 1 }),
    ];

    const status = computeAchievements(matches);
    const outfieldDefs = getActiveAchievementDefs(false);
    const gkDefs = getActiveAchievementDefs(true);
    assert.equal(outfieldDefs.length, 26);
    assert.equal(gkDefs.length, 26);
    assert.equal(ACHIEVEMENT_DEFS.length, 39);
    assert.equal(gkDefs.some((d) => d.key === "messi91"), false);
    assert.equal(gkDefs.some((d) => d.key === "dibuMode"), true);
    assert.equal(outfieldDefs.some((d) => d.key === "dibuMode"), false);
    assert.equal(status.debut.unlocked, true);
    assert.equal(status.hatTrick.unlocked, true);
    assert.equal(status.poker.unlocked, true);
    assert.equal(status.tripleAsistencia.unlocked, true);
    assert.equal(status.completo.unlocked, true);
    assert.equal(status.polivalente.unlocked, true);
    assert.equal(status.polivalente.unlockedAt, "2026-01-04");
    assert.equal(status.vallaInvicta.unlocked, true);
    assert.equal(status.goleador.unlocked, true);
    assert.equal(status.invencible.unlocked, true);
    assert.equal(status.campeonDelMundoPlm.unlocked, true);
    assert.equal(status.muro.unlocked, false);
  });

  it("tracks and unlocks calibrated goalkeeper achievements", () => {
    const matches: Match[] = [
      makeMatch({ id: "gk-1", date: "2026-02-01", position: "gk", saves: 10, goals: 0, assists: 1, goalsScored: 2, goalsConceded: 0, result: 1 }),
      makeMatch({ id: "gk-2", date: "2026-02-05", position: "gk", saves: 9, goals: 1, assists: 0, goalsScored: 3, goalsConceded: 0, result: 1 }),
      makeMatch({ id: "gk-3", date: "2026-02-10", position: "gk", saves: 7, goals: 0, assists: 0, goalsScored: 1, goalsConceded: 0, result: 1 }),
    ];

    const status = computeAchievements(matches);
    assert.equal(status.guantesPuestos.unlocked, true);
    assert.equal(status.guantesPuestos.unlockedAt, "2026-02-01");
    assert.equal(status.manosSeguras.unlocked, true);
    assert.equal(status.manosSeguras.current, 26);
    assert.equal(status.nocheImposible.unlocked, true);
    assert.equal(status.nocheImposible.current, 10);
    assert.equal(status.primerCero.unlocked, true);
    assert.equal(status.arcoCerrado.unlocked, true);
    assert.equal(status.arcoCerrado.unlockedAt, "2026-02-10");
    assert.equal(status.rachaCero.unlocked, true);
    assert.equal(status.rachaCero.unlockedAt, "2026-02-10");
    assert.equal(status.saqueLargo.unlocked, true);
    assert.equal(status.saqueLargo.unlockedAt, "2026-02-01");
    assert.equal(status.arqueroGoleador.unlocked, true);
    assert.equal(status.arqueroGoleador.unlockedAt, "2026-02-05");
    assert.equal(status.arqueroLibero.unlocked, false);
    assert.equal(status.rogerioCeni.unlocked, false);
    assert.equal(status.muralla.unlocked, false);
    assert.equal(status.leyendaArco.unlocked, false);
    assert.equal(status.dibuMode.unlocked, false);
  });
});
