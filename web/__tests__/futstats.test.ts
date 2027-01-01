import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildMatchWritePayload, type CreateMatchRequest, type Match } from "../services/matches";
import { isValidInviteToken, sanitizeInviteNextPath } from "../services/friends";
import { buildFeedbackPayload, MAX_FEEDBACK_LENGTH } from "../services/feedback";
import { translateError } from "../utils/errorTranslations";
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
  getAchievementRarityTheme,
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

    const missingOpponent = validateMatchConsistency({
      date: "2026-04-10",
      opponent: "   ",
      goalsScored: 2,
      goalsConceded: 1,
      goals: 1,
      assists: 0,
      todayYmd: "2026-04-10",
    });
    assert.equal(missingOpponent.ok, false);
    if (!missingOpponent.ok) {
      assert.equal(missingOpponent.field, "opponent");
      assert.match(missingOpponent.error, /Rival/i);
    }

    const missingDate = validateMatchConsistency({
      date: "",
      opponent: "Rival FC",
      goalsScored: 2,
      goalsConceded: 1,
      goals: 1,
      assists: 0,
      todayYmd: "2026-04-10",
    });
    assert.equal(missingDate.ok, false);
    if (!missingDate.ok) {
      assert.equal(missingDate.field, "date");
      assert.match(missingDate.error, /Fecha/i);
    }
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

  it("tracks Messi 2012 current year progress alongside best historical year", () => {
    const messiDef = ACHIEVEMENT_DEFS.find((d) => d.key === "messi91");
    assert.ok(messiDef);
    assert.equal(messiDef.description, "91 goles en un mismo año.");

    // Locked: 72 goals in 2026, 2 goals in 2027 -> active progress is 2/91 (2%), best year is 2026 (72/91)
    const inProgress = computeAchievements(
      [
        makeMatch({ id: "m1", date: "2026-05-10", goals: 72, goalsScored: 72 }),
        makeMatch({ id: "m2", date: "2027-01-12", goals: 2, goalsScored: 2 }),
      ],
      2027,
    );
    assert.equal(inProgress.messi91.current, 2);
    assert.equal(inProgress.messi91.unlocked, false);
    assert.equal(inProgress.messi91.bestYear, 2026);
    assert.equal(inProgress.messi91.bestValue, 72);
    assert.equal(messiDef.valueText?.(inProgress.messi91), "Año actual (2027): 2 / 91");
    assert.equal(messiDef.secondaryText?.(inProgress.messi91), "Mejor año (2026): 72 / 91");

    // Unlocked in a past year: stays unlocked in 2027 and still shows 2027 progress
    const unlockedPastYear = computeAchievements(
      [
        makeMatch({ id: "m3", date: "2024-02-01", goals: 40, goalsScored: 40 }),
        makeMatch({ id: "m4", date: "2024-09-15", goals: 51, goalsScored: 51 }),
        makeMatch({ id: "m5", date: "2027-01-10", goals: 5, goalsScored: 5 }),
      ],
      2027,
    );
    assert.equal(unlockedPastYear.messi91.current, 91);
    assert.equal(unlockedPastYear.messi91.unlocked, true);
    assert.equal(unlockedPastYear.messi91.unlockedAt, "2024-09-15");
    assert.equal(messiDef.valueText?.(unlockedPastYear.messi91), "Mejor año (2024): 91 / 91");
    assert.equal(messiDef.secondaryText?.(unlockedPastYear.messi91), "Año actual (2027): 5 / 91");

    // Only current year matches: no redundant secondary line
    const currentYearOnly = computeAchievements(
      [makeMatch({ id: "m6", date: "2027-02-01", goals: 10, goalsScored: 10 })],
      2027,
    );
    assert.equal(currentYearOnly.messi91.current, 10);
    assert.equal(messiDef.valueText?.(currentYearOnly.messi91), "Año actual (2027): 10 / 91");
    assert.equal(messiDef.secondaryText?.(currentYearOnly.messi91), null);
  });

  it("provides distinct gold Legendary, violet Epic, and emerald Common rarity themes and confetti palettes", () => {
    const legendary = getAchievementRarityTheme("legendary");
    const epic = getAchievementRarityTheme("epic");
    const common = getAchievementRarityTheme(undefined);

    assert.equal(legendary.badgeText, "★ Legendario");
    assert.equal(legendary.isMultiBurst, true);
    assert.ok(legendary.confettiColors.includes("#fbbf24"));
    assert.ok(legendary.cardUnlockedClass.includes("amber"));
    assert.ok(legendary.modalCardClass.includes("amber"));

    assert.equal(epic.badgeText, "◆ Épico");
    assert.equal(epic.isMultiBurst, true);
    assert.ok(epic.confettiColors.includes("#a855f7"));
    assert.ok(epic.cardUnlockedClass.includes("purple"));
    assert.ok(epic.modalCardClass.includes("purple"));

    assert.equal(common.badgeText, null);
    assert.equal(common.isMultiBurst, false);
    assert.ok(common.confettiColors.includes("#22c55e"));
    assert.ok(common.cardUnlockedClass.includes("emerald"));
  });
});

describe("security hardening helpers", () => {
  it("blocks path traversal, open redirects, and query injection in invite redirect paths", () => {
    assert.equal(sanitizeInviteNextPath("/invite/abc12345DEF_6789"), "/invite/abc12345DEF_6789");
    assert.equal(sanitizeInviteNextPath("/invite/../reset-password"), "/");
    assert.equal(sanitizeInviteNextPath("/invite/abc12345?evil=1"), "/");
    assert.equal(sanitizeInviteNextPath("/invite/abc12345#frag"), "/");
    assert.equal(sanitizeInviteNextPath("//evil.example/invite/abc12345"), "/");
    assert.equal(sanitizeInviteNextPath("https://evil.example/invite/abc12345"), "/");
    assert.equal(sanitizeInviteNextPath("/invite/short"), "/");
    assert.equal(isValidInviteToken("abc12345DEF_6789"), true);
    assert.equal(isValidInviteToken("../etc/passwd"), false);
  });

  it("allowlists and clamps match write payloads to prevent unexpected field injection", () => {
    const forgedReq = {
      date: "2026-05-01T12:00:00.000Z",
      opponent: "  Rival Muy Largo ".repeat(6),
      format: 7,
      goals: 999,
      assists: -3,
      goalsScored: 150,
      goalsConceded: -1,
      result: 1,
      is_mvp: true,
      selfRating: 15,
      matchType: "cup",
      position: "gk",
      saves: 80,
      notes: "x".repeat(250),
      id: "forged-id",
      user_id: "other-user-id",
      created_at: "1999-01-01",
    } as unknown as CreateMatchRequest;

    const { payload } = buildMatchWritePayload(forgedReq, true, true);
    assert.equal("id" in payload, false);
    assert.equal("user_id" in payload, false);
    assert.equal("created_at" in payload, false);
    assert.equal((payload.opponent as string).length <= 50, true);
    assert.equal((payload.notes as string).length <= 100, true);
    assert.equal(payload.goals, 50);
    assert.equal(payload.assists, 0);
    assert.equal(payload.goals_scored, 99);
    assert.equal(payload.goals_conceded, 0);
    assert.equal(payload.self_rating, 10);
    assert.equal(payload.saves, 50);
  });

  it("validates feedback length/category and hides raw Postgres internals in error translation", () => {
    assert.throws(() => buildFeedbackPayload({ kind: "ui", message: "   " }));
    assert.throws(() =>
      buildFeedbackPayload({ kind: "ui", message: "a".repeat(MAX_FEEDBACK_LENGTH + 1) }),
    );
    const clean = buildFeedbackPayload({
      kind: "invalid" as unknown as "ui",
      message: "  Gran app!  ",
      page: "stats?foo=bar<script>",
    });
    assert.equal(clean.kind, "ui");
    assert.equal(clean.message, "Gran app!");
    assert.equal(clean.page, "statsfoobarscript");

    const sanitizedErr = translateError('relation "public.matches" does not exist');
    assert.equal(sanitizedErr.includes("relation"), false);
    assert.match(translateError("Password should be at least 6 characters"), /8 caracteres/);
  });
});
