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
import { buildActivityHeatmap, formatWeekdayEs } from "../utils/activityHeatmap";
import {
  AVATAR_PRESETS,
  computeCardFromAggregate,
  computeCardFromMatches,
  DEFAULT_AVATAR_CONFIG,
  defaultAvatarFromSeed,
  getFriendComparisonMode,
  getUnlockedCardThemes,
  randomAvatarConfig,
  sanitizeAvatarConfig,
} from "../utils/playerCard";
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
import {
  computeSeasonLeaders,
  DEFAULT_LEADERBOARD_METRIC,
  enrichLeaderboardEntries,
  LEADERBOARD_MIN_WINRATE_MATCHES,
  sortLeaderboard,
} from "../utils/friendsLeaderboard";
import type { LeaderboardEntry } from "../services/friends";
import {
  extractTrophyNameSuggestions,
  formatTrophyYears,
  groupTrophiesForCabinet,
  normalizeTrophyStyle,
  trophyGroupKey,
} from "../utils/trophies";
import { buildTrophyWritePayload, type Trophy } from "../services/trophies";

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

describe("annual activity heatmap", () => {
  it("builds exact full-year calendar grids (365/366 days) aligned Mon–Sun and tracks todayWeekIndex", () => {
    const leap = buildActivityHeatmap([], 2024, "2026-06-01");
    const leapInRange = leap.weeks.flat().filter((d) => d.inRange);
    assert.equal(leapInRange.length, 366);
    assert.equal(leap.year, 2024);
    assert.equal(leap.startYmd, "2024-01-01");
    assert.equal(leap.endYmd, "2024-12-31");
    assert.equal(leap.todayWeekIndex, null);
    assert.equal(leap.weeks.every((w) => w.length === 7), true);
    assert.equal(leap.monthLabels[0]?.label, "Ene");

    const regular = buildActivityHeatmap([], 2026, "2026-06-01");
    const regularInRange = regular.weeks.flat().filter((d) => d.inRange);
    assert.equal(regularInRange.length, 365);
    assert.equal(typeof regular.todayWeekIndex, "number");
    assert.ok((regular.todayWeekIndex ?? -1) > 18 && (regular.todayWeekIndex ?? 99) < 25);
    const todayCell = regularInRange.find((d) => d.dateYmd === "2026-06-01");
    const futureCell = regularInRange.find((d) => d.dateYmd === "2026-06-02");
    assert.equal(todayCell?.isToday, true);
    assert.equal(todayCell?.isFuture, false);
    assert.equal(futureCell?.isFuture, true);

    const janFirst = buildActivityHeatmap([], 2027, "2027-01-01");
    assert.equal(janFirst.todayWeekIndex, 0);
  });

  it("aggregates multi-match days, mixed results, MVP flags, and weekly consistency streaks", () => {
    // 2026-05-07 (Thu), 2026-05-14 (Thu), 2026-05-21 (Thu x2 mixed), 2026-05-28 (Thu)
    const matches: Match[] = [
      makeMatch({ id: "h0", date: "2025-12-28T12:00:00.000Z", result: 1, goals: 5, assists: 0 }),
      makeMatch({ id: "h1", date: "2026-05-07T12:00:00.000Z", result: 1, goals: 2, assists: 1 }),
      makeMatch({ id: "h2", date: "2026-05-14T12:00:00.000Z", result: 1, goals: 0, assists: 0 }),
      makeMatch({ id: "h3", date: "2026-05-21T12:00:00.000Z", result: 1, goals: 3, assists: 2, isMvp: true }),
      makeMatch({ id: "h4", date: "2026-05-21T12:00:00.000Z", result: -1, goals: 0, assists: 0 }),
      makeMatch({ id: "h5", date: "2026-05-28T12:00:00.000Z", result: 0, goals: 1, assists: 0 }),
    ];

    const data = buildActivityHeatmap(matches, 2026, "2026-06-01");
    assert.equal(data.summary.totalMatches, 5);
    assert.equal(data.summary.activeDays, 4);
    assert.equal(data.summary.activeWeeks, 4);
    assert.equal(data.summary.bestWeekStreak, 4);
    // Today is Monday 2026-06-01 (no match yet this week), previous 4 weeks all active -> streak stays 4
    assert.equal(data.summary.currentWeekStreak, 4);
    assert.equal(data.summary.favoriteWeekday?.label, "Jueves");
    assert.equal(data.summary.favoriteWeekday?.pct, 100);
    assert.equal(data.summary.busiestMonth?.label, "Mayo");
    assert.equal(data.summary.busiestMonth?.count, 5);
    assert.equal(data.summary.latestActiveDate, "2026-05-28");
    assert.equal(formatWeekdayEs("2026-05-21"), "Jueves");

    const doubleDay = data.weeks.flat().find((d) => d.dateYmd === "2026-05-21");
    assert.ok(doubleDay);
    assert.equal(doubleDay.count, 2);
    assert.equal(doubleDay.resultTone, "mixed");
    assert.equal(doubleDay.hasMvp, true);
    assert.equal(doubleDay.intensityLevel, 4); // 5 G+A

    const quietDay = data.weeks.flat().find((d) => d.dateYmd === "2026-05-14");
    assert.equal(quietDay?.resultTone, "win");
    assert.equal(quietDay?.intensityLevel, 1); // played with 0 G+A
  });
});

describe("player avatar & collectible card", () => {
  it("sanitizes untrusted avatar payloads against strict allowlists and provides deterministic fallbacks", () => {
    const clean = sanitizeAvatarConfig({
      skinTone: "tan",
      hairStyle: "<script>alert(1)</script>",
      hairColor: "bleached",
      jerseyPattern: "sash",
      jerseyPrimary: "white",
      jerseySecondary: "red",
      cardTheme: "legend",
      extraField: "injected",
    });

    assert.equal(clean.skinTone, "tan");
    assert.equal(clean.hairStyle, DEFAULT_AVATAR_CONFIG.hairStyle);
    assert.equal(clean.hairColor, "bleached");
    assert.equal(clean.jerseyPattern, "sash");
    assert.equal(clean.cardTheme, "legend");
    assert.equal("extraField" in clean, false);

    assert.equal(AVATAR_PRESETS.length, 6);
    assert.deepEqual(defaultAvatarFromSeed("user-abc"), defaultAvatarFromSeed("user-abc"));

    const rnd = randomAvatarConfig("gold", () => 0.42);
    assert.equal(rnd.cardTheme, "gold");
    assert.notEqual(rnd.jerseyPrimary, rnd.jerseySecondary);
  });

  it("computes outfield/goalkeeper OVR, 6 real attributes, and unlockable card themes", () => {
    const empty = computeCardFromMatches([], "mid", 0);
    assert.equal(empty.ovr, null);
    assert.deepEqual(empty.unlockedThemes, ["emerald", "bronze"]);

    const outfieldMatches: Match[] = Array.from({ length: 16 }, (_, idx) =>
      makeMatch({
        id: `c-${idx}`,
        date: `2026-03-${String(idx + 1).padStart(2, "0")}`,
        result: idx % 4 === 0 ? 0 : 1,
        goals: 2,
        assists: 1,
        selfRating: 8,
        isMvp: idx % 3 === 0,
      }),
    );

    const outfieldCard = computeCardFromMatches(outfieldMatches, "fwd", 12);
    assert.ok(outfieldCard.ovr !== null && outfieldCard.ovr >= 80 && outfieldCard.ovr <= 90);
    assert.ok(outfieldCard.stats.every((s) => s.value >= 50 && s.value <= 90));
    assert.deepEqual(
      outfieldCard.stats.map((s) => s.code),
      ["TIR", "PAS", "FIG", "SOL", "MEN", "EXP"],
    );
    assert.equal(outfieldCard.unlockedThemes.includes("gold"), true);

    // Active 60-match regular (~45% wins) comfortably maintains 80+ and stays ahead of a 4-match rookie hot streak
    const regularVeteran = computeCardFromAggregate({
      played: 60,
      wins: 27,
      draws: 9,
      losses: 24,
      win_rate: 45,
      goals: 36,
      assists: 24,
      mvps: 6,
      streak: 4,
      avg_rating: 7.0,
    });
    const hotStreakRookie = computeCardFromAggregate({
      played: 4,
      wins: 4,
      draws: 0,
      losses: 0,
      win_rate: 100,
      goals: 8,
      assists: 4,
      mvps: 2,
      streak: 4,
      avg_rating: 9.0,
    });
    assert.ok(regularVeteran.ovr !== null && regularVeteran.ovr >= 80 && regularVeteran.ovr <= 83);
    assert.ok(hotStreakRookie.ovr !== null && hotStreakRookie.ovr <= 80);
    assert.ok(regularVeteran.ovr > hotStreakRookie.ovr);

    // Extreme perfect career (50+ matches) reaches and caps strictly at 90 OVR and 90 attributes
    const maxedOutMatches: Match[] = Array.from({ length: 50 }, (_, idx) =>
      makeMatch({
        id: `max-${idx}`,
        date: `2026-05-${String((idx % 28) + 1).padStart(2, "0")}`,
        result: 1,
        goals: 5,
        assists: 4,
        selfRating: 10,
        isMvp: true,
      }),
    );
    const maxedCard = computeCardFromMatches(maxedOutMatches, "fwd", 25);
    assert.equal(maxedCard.ovr, 90);
    assert.ok(maxedCard.stats.every((s) => s.value <= 90));

    const gkMatches: Match[] = Array.from({ length: 6 }, (_, idx) =>
      makeMatch({
        id: `gk-${idx}`,
        date: `2026-04-0${idx + 1}`,
        position: "gk",
        saves: 8,
        goalsScored: 2,
        goalsConceded: idx < 4 ? 0 : 1,
        result: 1,
        selfRating: 9,
      }),
    );
    const gkCard = computeCardFromMatches(gkMatches, "gk", 6);
    assert.deepEqual(
      gkCard.stats.map((s) => s.code),
      ["ATA", "MUR", "FIG", "SOL", "MEN", "EXP"],
    );
    assert.ok(gkCard.ovr !== null && gkCard.ovr >= 80 && gkCard.ovr <= 90);

    const aggCard = computeCardFromAggregate({
      played: 10,
      wins: 7,
      draws: 1,
      losses: 2,
      win_rate: 70,
      goals: 12,
      assists: 6,
      mvps: 3,
      streak: 3,
      avg_rating: 8.1,
    });
    assert.ok(aggCard.ovr !== null && aggCard.ovr >= 80 && aggCard.ovr <= 90);
    assert.equal(getUnlockedCardThemes(89, 10, 0).includes("legend"), true);

    const gkAggCard = computeCardFromAggregate(
      {
        played: 10,
        wins: 7,
        draws: 2,
        losses: 1,
        win_rate: 70,
        goals: 0,
        assists: 1,
        mvps: 4,
        streak: 4,
        avg_rating: 8.4,
        saves: 72,
        saves_matches: 10,
        clean_sheets: 6,
      },
      "gk",
    );
    assert.deepEqual(
      gkAggCard.stats.map((s) => s.code),
      ["ATA", "MUR", "FIG", "SOL", "MEN", "EXP"],
    );
    assert.ok(gkAggCard.ovr !== null && gkAggCard.ovr >= 80 && gkAggCard.ovr <= 90);

    // Defender OVR fairness: a low-scoring rock-solid defender gets higher OVR as "def" than as "fwd"
    const solidDefStats = {
      played: 20,
      wins: 12,
      draws: 5,
      losses: 3,
      win_rate: 60,
      goals: 2,
      assists: 3,
      mvps: 3,
      streak: 5,
      avg_rating: 7.8,
      clean_sheets: 8,
    };
    const asDef = computeCardFromAggregate(solidDefStats, "def");
    const asFwd = computeCardFromAggregate(solidDefStats, "fwd");
    assert.ok(asDef.ovr !== null && asFwd.ovr !== null && asDef.ovr > asFwd.ovr);
    assert.ok(asDef.ovr >= 81 && asDef.ovr <= 90);

    assert.equal(sanitizeAvatarConfig({ accessory: "gloves" }).accessory, "gloves");
    assert.equal(sanitizeAvatarConfig({ accessory: "snood" }).accessory, "snood");
    assert.equal(sanitizeAvatarConfig({ accessory: "bandaid" }).accessory, "bandaid");
    assert.equal(sanitizeAvatarConfig({ accessory: "chain" }).accessory, "chain");
    assert.equal(sanitizeAvatarConfig({ accessory: "cap" }).accessory, "cap");
    assert.equal(sanitizeAvatarConfig({ expression: "smirk" }).expression, "smirk");
    assert.equal(sanitizeAvatarConfig({ expression: "shout" }).expression, "shout");
    assert.equal(sanitizeAvatarConfig({ expression: "tongue" }).expression, "tongue");
    assert.equal(sanitizeAvatarConfig({ hairStyle: "sidePart" }).hairStyle, "sidePart");
    assert.equal(sanitizeAvatarConfig({ hairStyle: "quiff" }).hairStyle, "quiff");
    assert.equal(sanitizeAvatarConfig({ hairStyle: "mullet" }).hairStyle, "quiff");
    assert.equal(sanitizeAvatarConfig({ hairStyle: "headband" }).hairStyle, "sidePart");
    assert.equal(getFriendComparisonMode("fwd", "mid"), "outfield");
    assert.equal(getFriendComparisonMode("gk", "gk"), "goalkeepers");
    assert.equal(getFriendComparisonMode("fwd", "gk"), "mixed");
    assert.equal(getFriendComparisonMode("gk", "def"), "mixed");
  });
});

describe("friends leaderboard", () => {
  const makeEntry = (
    overrides: Partial<LeaderboardEntry> & { user_id: string; display_name: string },
  ): LeaderboardEntry => ({
    is_me: false,
    jersey_number: "10",
    default_position: "mid",
    preferred_foot: "right",
    avatar_config: null,
    avg_rating: 7.8,
    played: 10,
    wins: 6,
    draws: 2,
    losses: 2,
    win_rate: 60,
    goals: 5,
    assists: 4,
    mvps: 2,
    streak: 2,
    saves: 0,
    saves_matches: 0,
    clean_sheets: 3,
    ...overrides,
  });

  it("defaults to goals and uses goals-per-game tie-breaker cleanly", () => {
    assert.equal(DEFAULT_LEADERBOARD_METRIC, "goals");
    assert.equal(LEADERBOARD_MIN_WINRATE_MATCHES, 3);

    const rows = enrichLeaderboardEntries([
      makeEntry({ user_id: "u1", display_name: "Lucho", goals: 12, played: 12 }),
      makeEntry({ user_id: "u2", display_name: "Fede", goals: 12, played: 8, is_me: true }),
      makeEntry({ user_id: "u3", display_name: "Tomi", goals: 7, played: 10 }),
    ]);

    const ranked = sortLeaderboard(rows, "goals");
    assert.deepEqual(
      ranked.map((r) => [r.displayName, r.rank]),
      [
        ["Fede", 1],
        ["Lucho", 2],
        ["Tomi", 3],
      ],
    );
  });

  it("enforces the 3-match minimum for win_rate podium and computes season leaders with ties", () => {
    const rows = enrichLeaderboardEntries([
      makeEntry({
        user_id: "rookie",
        display_name: "Rookie 100%",
        played: 2,
        wins: 2,
        draws: 0,
        losses: 0,
        win_rate: 100,
        goals: 4,
        assists: 1,
        mvps: 1,
      }),
      makeEntry({
        user_id: "vet",
        display_name: "Veterano",
        played: 14,
        wins: 10,
        draws: 2,
        losses: 2,
        win_rate: 71,
        goals: 15,
        assists: 9,
        mvps: 5,
        is_me: true,
      }),
      makeEntry({
        user_id: "co-scorer",
        display_name: "Goleador B",
        played: 15,
        wins: 9,
        draws: 3,
        losses: 3,
        win_rate: 60,
        goals: 15,
        assists: 9,
        mvps: 2,
      }),
      makeEntry({
        user_id: "idle",
        display_name: "Sin partidos",
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        win_rate: 0,
        goals: 0,
        assists: 0,
        mvps: 0,
      }),
    ]);

    // Win rate ranking: 2-match 100% rookie must NOT beat 3+ match qualified players
    const byWinRate = sortLeaderboard(rows, "win_rate");
    assert.equal(byWinRate[0].displayName, "Veterano");
    assert.equal(byWinRate[0].rank, 1);
    assert.equal(byWinRate[0].qualified, true);
    assert.equal(byWinRate[1].displayName, "Goleador B");
    assert.equal(byWinRate[1].rank, 2);
    assert.equal(byWinRate[2].displayName, "Rookie 100%");
    assert.equal(byWinRate[2].qualified, false);
    assert.equal(byWinRate[2].rank, null);

    // OVR ranking excludes 0-match player from podium
    const byOvr = sortLeaderboard(rows, "ovr");
    const idleRow = byOvr.find((r) => r.displayName === "Sin partidos");
    assert.ok(idleRow);
    assert.equal(idleRow.qualified, false);
    assert.equal(idleRow.rank, null);

    // Season leaders
    const leaders = computeSeasonLeaders(rows);
    assert.equal(leaders.goleador?.row.displayName, "Veterano");
    assert.equal(leaders.goleador?.tiedCount, 1); // tied at 15 goals
    assert.equal(leaders.asistidor?.row.displayName, "Veterano");
    assert.equal(leaders.asistidor?.tiedCount, 1); // tied at 9 assists
    assert.equal(leaders.efectividad?.row.displayName, "Veterano"); // Rookie 100% excluded (<3 PJ)
    assert.equal(leaders.efectividad?.valueLabel, "71%");
    assert.equal(leaders.figura?.row.displayName, "Veterano");
    assert.equal(leaders.figura?.tiedCount, 0);
  });
});

describe("trophy cabinet utilities", () => {
  const makeTrophy = (overrides: Partial<Trophy> & { id: string; name: string; year: number }): Trophy => ({
    match_id: null,
    style: "gold",
    competition_type: "tournament",
    opponent: null,
    score_label: null,
    match_date: null,
    notes: null,
    ...overrides,
  });

  it("formats single, multiple, and contiguous year runs compactly", () => {
    assert.equal(formatTrophyYears([2026]), "2026");
    assert.equal(formatTrophyYears([2026, 2024]), "2024, 2026");
    assert.equal(formatTrophyYears([2024, 2025, 2026]), "2024–26");
    assert.equal(formatTrophyYears([2022, 2024, 2025, 2026]), "2022, 2024–26");
    assert.equal(formatTrophyYears([2026, 2026]), "2026");
  });

  it("groups trophies case/accent-insensitively and validates write payloads", () => {
    assert.equal(trophyGroupKey("  Copa   América "), "copa america");
    assert.equal(normalizeTrophyStyle("unknown"), "gold");
    assert.equal(normalizeTrophyStyle("continental"), "continental");

    const list: Trophy[] = [
      makeTrophy({ id: "t1", name: "Torneo Apertura", year: 2024, style: "gold" }),
      makeTrophy({ id: "t2", name: "torneo apertura", year: 2026, style: "continental" }),
      makeTrophy({ id: "t3", name: "Torneo Apertura", year: 2025, style: "gold" }),
      makeTrophy({ id: "t4", name: "Copa Nocturna", year: 2026, style: "silver" }),
    ];

    const groups = groupTrophiesForCabinet(list);
    assert.equal(groups.length, 2);
    assert.equal(groups[0].name, "torneo apertura"); // latest year (2026) wins display & style
    assert.equal(groups[0].style, "continental");
    assert.equal(groups[0].count, 3);
    assert.equal(groups[0].yearsLabel, "2024–26");
    assert.equal(groups[1].name, "Copa Nocturna");
    assert.equal(groups[1].count, 1);

    const suggestions = extractTrophyNameSuggestions(list);
    assert.equal(suggestions.length, 2);

    assert.throws(() =>
      buildTrophyWritePayload({
        name: "A",
        style: "gold",
        year: 2026,
        competition_type: "tournament",
      }),
    );

    const clean = buildTrophyWritePayload({
      name: "  Liga  F5  ",
      style: "shield",
      year: 2026,
      competition_type: "tournament",
      opponent: " Los Pibes ",
    });
    assert.equal(clean.name, "Liga F5");
    assert.equal(clean.style, "shield");
    assert.equal(clean.opponent, "Los Pibes");
  });
});


