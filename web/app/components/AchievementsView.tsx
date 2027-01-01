"use client";

import { useMemo, useState } from "react";
import type { Match } from "@/services/matches";
import { compareMatchDatesDesc, getMatchYear } from "@/utils/dates";
import { IconCheck } from "./Icons";

export type AchievementCategory =
  | "goles"
  | "asistencias"
  | "atajadas"
  | "vallas"
  | "pies"
  | "partidos"
  | "victorias"
  | "speciales";

export type AchievementRarity = "common" | "epic" | "legendary";
export type AchievementAudience = "all" | "outfield" | "gk";

export type AchievementStatus = {
  current: number;
  target: number;
  unlocked: boolean;
  unlockedAt?: string;
  year?: number;
  currentYearValue?: number;
  bestValue?: number;
  bestYear?: number;
};

export type AchievementRarityTheme = {
  rarity: AchievementRarity;
  label: string | null;
  badgeText: string | null;
  confettiColors: string[];
  confettiCount: number;
  isMultiBurst: boolean;
  topStripUnlockedClass: string;
  topStripLockedClass: string | null;
  cardUnlockedClass: string;
  cardLockedClass: string;
  hiddenCardClass: string;
  iconBoxUnlockedClass: string;
  iconBoxLockedClass: string;
  checkBadgeClass: string;
  rarityTagClass: string;
  rarityTextClass: string;
  pctLockedClass: string;
  titleUnlockedClass: string;
  barUnlockedBackground: string | null;
  barLockedColor: string;
  modalCardClass: string;
  modalTopStripClass: string;
  modalKickerClass: string;
  modalBadgeClass: string;
  modalIconRingClass: string;
  modalButtonClass: string;
};

export function getAchievementRarityTheme(
  rarity?: "epic" | "legendary",
): AchievementRarityTheme {
  if (rarity === "legendary") {
    return {
      rarity: "legendary",
      label: "Legendario",
      badgeText: "★ Legendario",
      confettiColors: ["#fbbf24", "#f59e0b", "#fde68a", "#d97706", "#ffffff"],
      confettiCount: 110,
      isMultiBurst: true,
      topStripUnlockedClass: "h-1 w-full bg-gradient-to-r from-amber-500 via-yellow-200 to-amber-500",
      topStripLockedClass: "h-0.5 w-full bg-gradient-to-r from-amber-500/40 via-amber-300/70 to-amber-500/40",
      cardUnlockedClass:
        "bg-gradient-to-br from-[#231805]/95 via-[#110c03]/95 to-[#060501]/95 border-amber-400/70 shadow-[0_0_26px_-8px_rgba(251,191,36,0.5)]",
      cardLockedClass:
        "bg-gradient-to-br from-[#2c200a]/85 via-[#191408]/85 to-[#0b150c]/85 border-amber-400/45",
      hiddenCardClass:
        "bg-gradient-to-br from-[#1f1606]/80 to-[#0c1008]/80 border-amber-400/40",
      iconBoxUnlockedClass:
        "bg-amber-400/15 border-amber-300/50 shadow-[0_0_14px_-4px_rgba(251,191,36,0.6)]",
      iconBoxLockedClass: "bg-amber-400/10 border-amber-400/30",
      checkBadgeClass: "bg-amber-400/20 border-amber-300/65 text-amber-200",
      rarityTagClass:
        "bg-amber-400/15 border-amber-400/40 text-amber-200",
      rarityTextClass: "text-amber-300",
      pctLockedClass: "text-amber-300/80",
      titleUnlockedClass: "text-amber-100",
      barUnlockedBackground: "linear-gradient(90deg, #b45309, #f59e0b, #fde68a)",
      barLockedColor: "#d97706",
      modalCardClass:
        "bg-gradient-to-b from-[#2b1e06] via-[#130d03] to-[#080602] border-amber-400/75 shadow-[0_0_50px_-6px_rgba(251,191,36,0.45)]",
      modalTopStripClass: "h-1.5 w-full bg-gradient-to-r from-amber-500 via-yellow-200 to-amber-500",
      modalKickerClass: "text-amber-300",
      modalBadgeClass: "bg-amber-400/15 border-amber-300/50 text-amber-200",
      modalIconRingClass:
        "bg-amber-400/15 border-amber-300/55 shadow-[0_0_28px_-4px_rgba(251,191,36,0.55)]",
      modalButtonClass:
        "bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-[#1b1202]",
    };
  }

  if (rarity === "epic") {
    return {
      rarity: "epic",
      label: "Épico",
      badgeText: "◆ Épico",
      confettiColors: ["#a855f7", "#c084fc", "#7e22ce", "#e879f9", "#ffffff"],
      confettiCount: 95,
      isMultiBurst: true,
      topStripUnlockedClass: "h-1 w-full bg-gradient-to-r from-purple-600 via-fuchsia-400 to-purple-600",
      topStripLockedClass: "h-0.5 w-full bg-gradient-to-r from-purple-500/40 via-fuchsia-400/70 to-purple-500/40",
      cardUnlockedClass:
        "bg-gradient-to-br from-[#200d34]/95 via-[#10061a]/95 to-[#07030c]/95 border-purple-400/65 shadow-[0_0_26px_-8px_rgba(168,85,247,0.5)]",
      cardLockedClass:
        "bg-gradient-to-br from-[#251238]/85 via-[#160c22]/85 to-[#0a1610]/85 border-purple-400/45",
      hiddenCardClass:
        "bg-gradient-to-br from-[#190b28]/80 to-[#0a100c]/80 border-purple-400/40",
      iconBoxUnlockedClass:
        "bg-purple-500/18 border-purple-300/50 shadow-[0_0_14px_-4px_rgba(168,85,247,0.6)]",
      iconBoxLockedClass: "bg-purple-500/10 border-purple-400/30",
      checkBadgeClass: "bg-purple-500/20 border-purple-300/65 text-purple-200",
      rarityTagClass:
        "bg-purple-500/18 border-purple-400/40 text-purple-200",
      rarityTextClass: "text-purple-300",
      pctLockedClass: "text-purple-300/80",
      titleUnlockedClass: "text-purple-100",
      barUnlockedBackground: "linear-gradient(90deg, #6b21a8, #a855f7, #e879f9)",
      barLockedColor: "#9333ea",
      modalCardClass:
        "bg-gradient-to-b from-[#230e39] via-[#11071d] to-[#08040e] border-purple-400/75 shadow-[0_0_50px_-6px_rgba(168,85,247,0.45)]",
      modalTopStripClass: "h-1.5 w-full bg-gradient-to-r from-purple-600 via-fuchsia-400 to-purple-600",
      modalKickerClass: "text-purple-300",
      modalBadgeClass: "bg-purple-500/20 border-purple-300/50 text-purple-200",
      modalIconRingClass:
        "bg-purple-500/15 border-purple-300/55 shadow-[0_0_28px_-4px_rgba(168,85,247,0.55)]",
      modalButtonClass:
        "bg-gradient-to-r from-purple-500 to-fuchsia-500 hover:from-purple-400 hover:to-fuchsia-400 text-white",
    };
  }

  return {
    rarity: "common",
    label: null,
    badgeText: null,
    confettiColors: ["#22c55e", "#4ade80", "#10b981", "#bbf7d0", "#ffffff"],
    confettiCount: 75,
    isMultiBurst: false,
    topStripUnlockedClass: "h-0.5 w-full bg-emerald-500/55",
    topStripLockedClass: null,
    cardUnlockedClass: "bg-[#030d07]/92 border-emerald-500/35",
    cardLockedClass: "bg-[#092012]/80 border-white/[0.10]",
    hiddenCardClass: "bg-[#051b0e]/70 border-white/[0.15]",
    iconBoxUnlockedClass: "bg-emerald-500/12 border-emerald-500/30",
    iconBoxLockedClass: "bg-white/[0.05] border-white/[0.08]",
    checkBadgeClass: "bg-emerald-500/18 border-emerald-400/50 text-emerald-300",
    rarityTagClass: "",
    rarityTextClass: "text-[#7c8f84]",
    pctLockedClass: "text-[#6e8276]",
    titleUnlockedClass: "text-white",
    barUnlockedBackground: null,
    barLockedColor: "#4a5d52",
    modalCardClass:
      "bg-gradient-to-b from-[#072414] via-[#04140b] to-[#020a05] border-emerald-400/55 shadow-[0_0_40px_-8px_rgba(34,197,94,0.35)]",
    modalTopStripClass: "h-1 w-full bg-gradient-to-r from-emerald-500 via-emerald-300 to-emerald-500",
    modalKickerClass: "text-emerald-400",
    modalBadgeClass: "bg-emerald-500/15 border-emerald-400/40 text-emerald-300",
    modalIconRingClass: "bg-emerald-500/15 border-emerald-400/45",
    modalButtonClass: "bg-emerald-500 hover:bg-emerald-400 text-black",
  };
}

export type AchievementDef = {
  key: string;
  category: AchievementCategory;
  audience?: AchievementAudience;
  icon: string;
  title: string;
  description: string | ((status: AchievementStatus) => string);
  barColor: string;
  rarity?: "epic" | "legendary";
  hidden?: boolean;
  valueText?: (status: AchievementStatus) => string;
  secondaryText?: (status: AchievementStatus) => string | null;
};

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  // GOLES (jugador de campo)
  {
    key: "goleador",
    category: "goles",
    audience: "outfield",
    icon: "⚽",
    title: "Goleador",
    description: "10 goles totales.",
    barColor: "#eab308",
  },
  {
    key: "rompeRedes",
    category: "goles",
    audience: "outfield",
    icon: "🥅",
    title: "Rompe-redes",
    description: "50 goles totales.",
    barColor: "#eab308",
  },
  {
    key: "leyendaGoles",
    category: "goles",
    audience: "outfield",
    icon: "👑",
    title: "Leyenda",
    description: "100 goles totales.",
    barColor: "#eab308",
    rarity: "legendary",
  },
  {
    key: "hatTrick",
    category: "goles",
    audience: "outfield",
    icon: "🎩",
    title: "Hat-trick",
    description: "3 goles en un partido.",
    barColor: "#eab308",
    valueText: (a) => `Mejor marca: ${a.current} goles`,
  },
  {
    key: "poker",
    category: "goles",
    audience: "outfield",
    icon: "🃏",
    title: "Póker",
    description: "4 goles en un partido.",
    barColor: "#eab308",
    rarity: "epic",
    valueText: (a) => `Mejor marca: ${a.current} goles`,
  },
  {
    key: "messi91",
    category: "goles",
    audience: "outfield",
    icon: "🐐",
    title: "Messi 2012",
    description: "91 goles en un mismo año.",
    barColor: "#a50044",
    rarity: "legendary",
    valueText: (a) => {
      if (a.unlocked && a.bestYear !== undefined) {
        return `Mejor año (${a.bestYear}): ${a.bestValue ?? a.current} / ${a.target}`;
      }
      const yr = a.year ?? new Date().getFullYear();
      return `Año actual (${yr}): ${a.current} / ${a.target}`;
    },
    secondaryText: (a) => {
      const yr = a.year ?? new Date().getFullYear();
      if (a.unlocked) {
        if (a.bestYear !== undefined && a.bestYear !== yr) {
          return `Año actual (${yr}): ${a.currentYearValue ?? 0} / ${a.target}`;
        }
        return null;
      }
      if (a.bestYear !== undefined && a.bestYear !== yr && (a.bestValue ?? 0) > 0) {
        return `Mejor año (${a.bestYear}): ${a.bestValue} / ${a.target}`;
      }
      return null;
    },
  },

  // ASISTENCIAS (jugador de campo)
  {
    key: "asistidor",
    category: "asistencias",
    audience: "outfield",
    icon: "👟",
    title: "Asistidor",
    description: "10 asistencias totales.",
    barColor: "#38bdf8",
  },
  {
    key: "asistidorSerial",
    category: "asistencias",
    audience: "outfield",
    icon: "🤝",
    title: "Asistidor serial",
    description: "25 asistencias totales.",
    barColor: "#38bdf8",
  },
  {
    key: "maestroAsist",
    category: "asistencias",
    audience: "outfield",
    icon: "🧠",
    title: "Maestro del pase",
    description: "50 asistencias totales.",
    barColor: "#38bdf8",
    rarity: "epic",
  },
  {
    key: "tripleAsistencia",
    category: "asistencias",
    audience: "outfield",
    icon: "🧙‍♂️",
    title: "Triple asistencia",
    description: "3 asistencias en un partido.",
    barColor: "#38bdf8",
    rarity: "epic",
    valueText: (a) => `Mejor marca: ${a.current} asistencias`,
  },

  // PARTIDOS
  {
    key: "debut",
    category: "partidos",
    icon: "🆕",
    title: "Debut",
    description: "Registrá tu primer partido.",
    barColor: "#cbd5e1",
  },
  {
    key: "regular",
    category: "partidos",
    icon: "📈",
    title: "Regular",
    description: "10 partidos jugados.",
    barColor: "#cbd5e1",
  },
  {
    key: "incansable",
    category: "partidos",
    icon: "🏃‍♂️",
    title: "Incansable",
    description: "30 partidos jugados.",
    barColor: "#cbd5e1",
  },
  {
    key: "veterano",
    category: "partidos",
    icon: "🎖️",
    title: "Veterano",
    description: "100 partidos jugados.",
    barColor: "#cbd5e1",
    rarity: "epic",
  },

  // VICTORIAS
  {
    key: "primeraVictoria",
    category: "victorias",
    icon: "🥇",
    title: "Primera victoria",
    description: "Ganá tu primer partido.",
    barColor: "#22c55e",
  },
  {
    key: "ganador",
    category: "victorias",
    icon: "✅",
    title: "Ganador",
    description: "10 victorias totales.",
    barColor: "#22c55e",
  },
  {
    key: "campeon",
    category: "victorias",
    icon: "🏅",
    title: "Campeón",
    description: "25 victorias totales.",
    barColor: "#22c55e",
    rarity: "epic",
  },
  {
    key: "invencible",
    category: "victorias",
    icon: "🛡️",
    title: "Invencible",
    description: "5 victorias seguidas.",
    barColor: "#22c55e",
    valueText: (a) => `Mejor racha: ${a.current}`,
  },

  // ESPECIALES
  {
    key: "estrella",
    category: "speciales",
    icon: "⭐",
    title: "Estrella",
    description: "Ganá 5 MVPs.",
    barColor: "#fbbf24",
  },
  {
    key: "mvp",
    category: "speciales",
    icon: "🌟",
    title: "El Elegido",
    description: "Ganá 10 MVPs.",
    barColor: "#fbbf24",
    rarity: "epic",
  },
  {
    key: "muro",
    category: "speciales",
    hidden: true,
    icon: "⚔️",
    title: "Fortaleza",
    description: "10 partidos sin perder.",
    barColor: "#fbbf24",
    valueText: (a) => `Mejor racha: ${a.current}`,
    rarity: "epic",
  },
  {
    key: "polivalente",
    category: "speciales",
    hidden: true,
    icon: "🧩",
    title: "Polivalente",
    description: "Jugá en F5, F7, F8 y F11.",
    barColor: "#fbbf24",
    valueText: (a) => `Formatos jugados: ${a.current} / ${a.target}`,
    rarity: "epic",
  },
  {
    key: "completo",
    category: "speciales",
    audience: "outfield",
    hidden: true,
    icon: "☯️",
    title: "Partido completo",
    description: "Marcá y asistí en el mismo partido.",
    barColor: "#fbbf24",
    valueText: (a) => `Partidos completos: ${a.current}`,
    rarity: "epic",
  },
  {
    key: "vallaInvicta",
    category: "speciales",
    audience: "outfield",
    icon: "🧤",
    title: "Valla invicta",
    description: "5 partidos sin recibir goles.",
    barColor: "#fbbf24",
  },
  {
    key: "jugadorTotal",
    category: "speciales",
    audience: "outfield",
    hidden: true,
    icon: "👽",
    title: "Jugador total",
    description: "100 contribuciones (goles + asistencias).",
    barColor: "#fbbf24",
    rarity: "legendary",
  },
  {
    key: "campeonDelMundoPlm",
    category: "speciales",
    icon: "🖐",
    title: "Campeón del Mundo PLM",
    description: "7 victorias seguidas.",
    barColor: "#a855f7",
    valueText: (a) => `Mejor racha: ${a.current}`,
    rarity: "epic",
  },

  // ATAJADAS (arquero)
  {
    key: "guantesPuestos",
    category: "atajadas",
    audience: "gk",
    icon: "🧤",
    title: "Guantes puestos",
    description: "Jugá tu primer partido como arquero.",
    barColor: "#34d399",
  },
  {
    key: "manosSeguras",
    category: "atajadas",
    audience: "gk",
    icon: "✋",
    title: "Manos seguras",
    description: "25 atajadas totales como arquero.",
    barColor: "#34d399",
  },
  {
    key: "muralla",
    category: "atajadas",
    audience: "gk",
    icon: "🧱",
    title: "Muralla",
    description: "100 atajadas totales como arquero.",
    barColor: "#34d399",
    rarity: "epic",
  },
  {
    key: "leyendaArco",
    category: "atajadas",
    audience: "gk",
    icon: "👑",
    title: "Leyenda del arco",
    description: "250 atajadas totales como arquero.",
    barColor: "#34d399",
    rarity: "legendary",
  },
  {
    key: "nocheImposible",
    category: "atajadas",
    audience: "gk",
    icon: "🕸️",
    title: "Noche imposible",
    description: "8 o más atajadas en un solo partido.",
    barColor: "#34d399",
    rarity: "epic",
    valueText: (a) => `Mejor marca: ${a.current} atajadas`,
  },

  // ARCO EN CERO (arquero)
  {
    key: "primerCero",
    category: "vallas",
    audience: "gk",
    icon: "🔐",
    title: "Primer candado",
    description: "Mantené tu arco en cero por primera vez.",
    barColor: "#38bdf8",
  },
  {
    key: "arcoCerrado",
    category: "vallas",
    audience: "gk",
    icon: "🔒",
    title: "Arco cerrado",
    description: "3 vallas invictas atajando.",
    barColor: "#38bdf8",
  },
  {
    key: "dibuMode",
    category: "vallas",
    audience: "gk",
    icon: "🇦🇷",
    title: "Modo Dibu",
    description: "10 vallas invictas como arquero.",
    barColor: "#38bdf8",
    rarity: "legendary",
  },
  {
    key: "rachaCero",
    category: "vallas",
    audience: "gk",
    hidden: true,
    icon: "🧊",
    title: "Imbatible",
    description: "3 partidos seguidos sin recibir goles atajando.",
    barColor: "#38bdf8",
    valueText: (a) => `Mejor racha: ${a.current}`,
    rarity: "epic",
  },

  // JUEGO CON LOS PIES (goles y asistencias calibrados para arquero)
  {
    key: "saqueLargo",
    category: "pies",
    audience: "gk",
    icon: "🦶",
    title: "Saque largo",
    description: "Dá tu primera asistencia jugando de arquero.",
    barColor: "#eab308",
  },
  {
    key: "arqueroLibero",
    category: "pies",
    audience: "gk",
    icon: "🎯",
    title: "Arquero líbero",
    description: "5 asistencias totales jugando de arquero.",
    barColor: "#eab308",
    rarity: "epic",
  },
  {
    key: "arqueroGoleador",
    category: "pies",
    audience: "gk",
    icon: "🤯",
    title: "Chilavert",
    description: "Convertí un gol jugando de arquero.",
    barColor: "#fbbf24",
    rarity: "epic",
  },
  {
    key: "rogerioCeni",
    category: "pies",
    audience: "gk",
    hidden: true,
    icon: "🔥",
    title: "Rogério Ceni",
    description: "5 goles totales jugando de arquero.",
    barColor: "#fbbf24",
    rarity: "legendary",
  },
];

export function getActiveAchievementDefs(isGoalkeeper: boolean): AchievementDef[] {
  return isGoalkeeper
    ? ACHIEVEMENT_DEFS.filter((def) => def.audience !== "outfield")
    : ACHIEVEMENT_DEFS.filter((def) => def.audience !== "gk");
}

export function computeAchievements(
  items: Match[],
  referenceYear: number = new Date().getFullYear(),
): Record<string, AchievementStatus> {
  const totalGoals = items.reduce((acc, m) => acc + (m.goals ?? 0), 0);
  const totalAssists = items.reduce((acc, m) => acc + (m.assists ?? 0), 0);
  const totalMVPs = items.filter((m) => m.isMvp).length;
  const totalMatches = items.length;
  const totalWins = items.filter((m) => m.result === 1).length;
  const totalContributions = totalGoals + totalAssists;

  const maxGoalsInMatch = items.reduce((acc, m) => Math.max(acc, m.goals ?? 0), 0);
  const maxAssistsInMatch = items.reduce((acc, m) => Math.max(acc, m.assists ?? 0), 0);
  const completeMatches = items.filter((m) => (m.goals ?? 0) > 0 && (m.assists ?? 0) > 0).length;

  const formatsPlayedCount = new Set(
    items
      .map((m) => (typeof m.format === "number" ? m.format : Number(m.format)))
      .filter((f) => [5, 7, 8, 11].includes(f)),
  ).size;

  const cleanSheets = items.reduce((acc, m) => {
    const conceded = m.goalsConceded ?? m.goals_conceded ?? null;
    return typeof conceded === "number" && conceded === 0 ? acc + 1 : acc;
  }, 0);

  const gkMatchList = items.filter((m) => m.position === "gk");
  const gkMatches = gkMatchList.length;
  const totalSaves = gkMatchList.reduce((acc, m) => acc + (m.saves ?? 0), 0);
  const maxSavesInMatch = gkMatchList.reduce((acc, m) => Math.max(acc, m.saves ?? 0), 0);
  const gkCleanSheets = gkMatchList.reduce((acc, m) => {
    const conceded = m.goalsConceded ?? m.goals_conceded ?? null;
    return typeof conceded === "number" && conceded === 0 ? acc + 1 : acc;
  }, 0);
  const gkGoals = gkMatchList.reduce((acc, m) => acc + (m.goals ?? 0), 0);
  const gkAssists = gkMatchList.reduce((acc, m) => acc + (m.assists ?? 0), 0);

  const sortedByDate = [...items].sort((a, b) => compareMatchDatesDesc(b.date, a.date));

  const goalsByYear = new Map<number, number>();

  let maxStreak = 0;
  let winStreak = 0;
  let maxUnbeatenStreak = 0;
  let unbeatenStreak = 0;
  let maxGkCleanSheetStreak = 0;
  let gkCleanSheetStreak = 0;

  const unlockedAt: Record<string, string | undefined> = {};
  const mark = (key: string, date: string | undefined) => {
    if (date && !unlockedAt[key]) unlockedAt[key] = date;
  };

  let cumGoals = 0;
  let cumAssists = 0;
  let cumWins = 0;
  let cumMVPs = 0;
  let cumMatches = 0;
  let cumCleanSheets = 0;
  let cumGkMatches = 0;
  let cumSaves = 0;
  let cumGkCleanSheets = 0;
  let cumGkGoals = 0;
  let cumGkAssists = 0;
  const formatsSet = new Set<number>();

  for (const m of sortedByDate) {
    const date = typeof m.date === "string" ? m.date : undefined;
    const goals = m.goals ?? 0;
    const assists = m.assists ?? 0;

    cumMatches += 1;
    cumGoals += goals;
    cumAssists += assists;
    if (m.result === 1) cumWins += 1;
    if (m.isMvp) cumMVPs += 1;

    const conceded = m.goalsConceded ?? m.goals_conceded ?? null;
    if (typeof conceded === "number" && conceded === 0) cumCleanSheets += 1;

    if (m.position === "gk") {
      const saves = m.saves ?? 0;
      const isZero = typeof conceded === "number" && conceded === 0;
      cumGkMatches += 1;
      cumSaves += saves;
      cumGkGoals += goals;
      cumGkAssists += assists;
      if (isZero) cumGkCleanSheets += 1;

      gkCleanSheetStreak = isZero ? gkCleanSheetStreak + 1 : 0;
      maxGkCleanSheetStreak = Math.max(maxGkCleanSheetStreak, gkCleanSheetStreak);

      if (cumGkMatches >= 1) mark("guantesPuestos", date);
      if (cumSaves >= 25) mark("manosSeguras", date);
      if (cumSaves >= 100) mark("muralla", date);
      if (cumSaves >= 250) mark("leyendaArco", date);
      if (saves >= 8) mark("nocheImposible", date);
      if (cumGkCleanSheets >= 1) mark("primerCero", date);
      if (cumGkCleanSheets >= 3) mark("arcoCerrado", date);
      if (cumGkCleanSheets >= 10) mark("dibuMode", date);
      if (gkCleanSheetStreak >= 3) mark("rachaCero", date);
      if (cumGkAssists >= 1) mark("saqueLargo", date);
      if (cumGkAssists >= 5) mark("arqueroLibero", date);
      if (cumGkGoals >= 1) mark("arqueroGoleador", date);
      if (cumGkGoals >= 5) mark("rogerioCeni", date);
    }

    const fmt = typeof m.format === "number" ? m.format : Number(m.format);
    if ([5, 7, 8, 11].includes(fmt)) formatsSet.add(fmt);

    winStreak = m.result === 1 ? winStreak + 1 : 0;
    maxStreak = Math.max(maxStreak, winStreak);

    unbeatenStreak = m.result !== -1 ? unbeatenStreak + 1 : 0;
    maxUnbeatenStreak = Math.max(maxUnbeatenStreak, unbeatenStreak);

    if (cumMatches >= 1) mark("debut", date);
    if (cumMatches >= 10) mark("regular", date);
    if (cumMatches >= 30) mark("incansable", date);
    if (cumMatches >= 100) mark("veterano", date);

    if (cumWins >= 1) mark("primeraVictoria", date);
    if (cumWins >= 10) mark("ganador", date);
    if (cumWins >= 25) mark("campeon", date);

    if (cumGoals >= 10) mark("goleador", date);
    if (cumGoals >= 50) mark("rompeRedes", date);
    if (cumGoals >= 100) mark("leyendaGoles", date);

    if (cumAssists >= 10) mark("asistidor", date);
    if (cumAssists >= 25) mark("asistidorSerial", date);
    if (cumAssists >= 50) mark("maestroAsist", date);

    if (cumMVPs >= 5) mark("estrella", date);
    if (cumMVPs >= 10) mark("mvp", date);

    if (cumCleanSheets >= 5) mark("vallaInvicta", date);
    if (cumGoals + cumAssists >= 100) mark("jugadorTotal", date);

    if (assists >= 3) mark("tripleAsistencia", date);
    if (goals >= 3) mark("hatTrick", date);
    if (goals >= 4) mark("poker", date);

    if (goals > 0 && assists > 0) mark("completo", date);
    if (formatsSet.size >= 4) mark("polivalente", date);

    if (winStreak >= 5) mark("invencible", date);
    if (winStreak >= 7) mark("campeonDelMundoPlm", date);
    if (unbeatenStreak >= 10) mark("muro", date);

    const matchYear = getMatchYear(m.date);
    if (matchYear !== null) {
      const nextYearGoals = (goalsByYear.get(matchYear) ?? 0) + goals;
      goalsByYear.set(matchYear, nextYearGoals);
      if (nextYearGoals >= 91) mark("messi91", date);
    }
  }

  let bestYearGoals = 0;
  let bestYear: number | undefined;
  for (const [yr, yearGoals] of goalsByYear.entries()) {
    if (
      yearGoals > bestYearGoals ||
      (yearGoals === bestYearGoals && yearGoals > 0 && bestYear !== undefined && yr > bestYear)
    ) {
      bestYearGoals = yearGoals;
      bestYear = yr;
    }
  }

  const goalsInCurrentYear = goalsByYear.get(referenceYear) ?? 0;
  const messiUnlocked = bestYearGoals >= 91;

  return {
    messi91: {
      current: messiUnlocked ? bestYearGoals : goalsInCurrentYear,
      target: 91,
      unlocked: messiUnlocked,
      year: referenceYear,
      currentYearValue: goalsInCurrentYear,
      bestValue: bestYearGoals,
      bestYear,
      unlockedAt: unlockedAt.messi91,
    },
    invencible: { current: maxStreak, target: 5, unlocked: maxStreak >= 5, unlockedAt: unlockedAt.invencible },
    primeraVictoria: { current: totalWins, target: 1, unlocked: totalWins >= 1, unlockedAt: unlockedAt.primeraVictoria },
    ganador: { current: totalWins, target: 10, unlocked: totalWins >= 10, unlockedAt: unlockedAt.ganador },
    campeon: { current: totalWins, target: 25, unlocked: totalWins >= 25, unlockedAt: unlockedAt.campeon },
    campeonDelMundoPlm: { current: maxStreak, target: 7, unlocked: maxStreak >= 7, unlockedAt: unlockedAt.campeonDelMundoPlm },
    mvp: { current: totalMVPs, target: 10, unlocked: totalMVPs >= 10, unlockedAt: unlockedAt.mvp },
    estrella: { current: totalMVPs, target: 5, unlocked: totalMVPs >= 5, unlockedAt: unlockedAt.estrella },
    muro: { current: maxUnbeatenStreak, target: 10, unlocked: maxUnbeatenStreak >= 10, unlockedAt: unlockedAt.muro },
    polivalente: { current: formatsPlayedCount, target: 4, unlocked: formatsPlayedCount >= 4, unlockedAt: unlockedAt.polivalente },
    completo: { current: completeMatches, target: 1, unlocked: completeMatches >= 1, unlockedAt: unlockedAt.completo },
    vallaInvicta: { current: cleanSheets, target: 5, unlocked: cleanSheets >= 5, unlockedAt: unlockedAt.vallaInvicta },
    jugadorTotal: { current: totalContributions, target: 100, unlocked: totalContributions >= 100, unlockedAt: unlockedAt.jugadorTotal },
    asistidor: { current: totalAssists, target: 10, unlocked: totalAssists >= 10, unlockedAt: unlockedAt.asistidor },
    asistidorSerial: { current: totalAssists, target: 25, unlocked: totalAssists >= 25, unlockedAt: unlockedAt.asistidorSerial },
    maestroAsist: { current: totalAssists, target: 50, unlocked: totalAssists >= 50, unlockedAt: unlockedAt.maestroAsist },
    tripleAsistencia: { current: maxAssistsInMatch, target: 3, unlocked: maxAssistsInMatch >= 3, unlockedAt: unlockedAt.tripleAsistencia },
    goleador: { current: totalGoals, target: 10, unlocked: totalGoals >= 10, unlockedAt: unlockedAt.goleador },
    rompeRedes: { current: totalGoals, target: 50, unlocked: totalGoals >= 50, unlockedAt: unlockedAt.rompeRedes },
    leyendaGoles: { current: totalGoals, target: 100, unlocked: totalGoals >= 100, unlockedAt: unlockedAt.leyendaGoles },
    hatTrick: { current: maxGoalsInMatch, target: 3, unlocked: maxGoalsInMatch >= 3, unlockedAt: unlockedAt.hatTrick },
    poker: { current: maxGoalsInMatch, target: 4, unlocked: maxGoalsInMatch >= 4, unlockedAt: unlockedAt.poker },
    debut: { current: totalMatches, target: 1, unlocked: totalMatches >= 1, unlockedAt: unlockedAt.debut },
    regular: { current: totalMatches, target: 10, unlocked: totalMatches >= 10, unlockedAt: unlockedAt.regular },
    incansable: { current: totalMatches, target: 30, unlocked: totalMatches >= 30, unlockedAt: unlockedAt.incansable },
    veterano: { current: totalMatches, target: 100, unlocked: totalMatches >= 100, unlockedAt: unlockedAt.veterano },
    guantesPuestos: { current: gkMatches, target: 1, unlocked: gkMatches >= 1, unlockedAt: unlockedAt.guantesPuestos },
    manosSeguras: { current: totalSaves, target: 25, unlocked: totalSaves >= 25, unlockedAt: unlockedAt.manosSeguras },
    muralla: { current: totalSaves, target: 100, unlocked: totalSaves >= 100, unlockedAt: unlockedAt.muralla },
    leyendaArco: { current: totalSaves, target: 250, unlocked: totalSaves >= 250, unlockedAt: unlockedAt.leyendaArco },
    nocheImposible: { current: maxSavesInMatch, target: 8, unlocked: maxSavesInMatch >= 8, unlockedAt: unlockedAt.nocheImposible },
    primerCero: { current: gkCleanSheets, target: 1, unlocked: gkCleanSheets >= 1, unlockedAt: unlockedAt.primerCero },
    arcoCerrado: { current: gkCleanSheets, target: 3, unlocked: gkCleanSheets >= 3, unlockedAt: unlockedAt.arcoCerrado },
    dibuMode: { current: gkCleanSheets, target: 10, unlocked: gkCleanSheets >= 10, unlockedAt: unlockedAt.dibuMode },
    rachaCero: { current: maxGkCleanSheetStreak, target: 3, unlocked: maxGkCleanSheetStreak >= 3, unlockedAt: unlockedAt.rachaCero },
    saqueLargo: { current: gkAssists, target: 1, unlocked: gkAssists >= 1, unlockedAt: unlockedAt.saqueLargo },
    arqueroLibero: { current: gkAssists, target: 5, unlocked: gkAssists >= 5, unlockedAt: unlockedAt.arqueroLibero },
    arqueroGoleador: { current: gkGoals, target: 1, unlocked: gkGoals >= 1, unlockedAt: unlockedAt.arqueroGoleador },
    rogerioCeni: { current: gkGoals, target: 5, unlocked: gkGoals >= 5, unlockedAt: unlockedAt.rogerioCeni },
  };
}

export function getClosestAchievements(
  statusMap: Record<string, AchievementStatus>,
  limit = 3,
  isGoalkeeper = false,
) {
  return getActiveAchievementDefs(isGoalkeeper)
    .filter((def) => !def.hidden)
    .map((def) => {
      const s = statusMap[def.key] ?? { current: 0, target: 1, unlocked: false };
      const pct = s.target > 0 ? Math.min(100, (s.current / s.target) * 100) : 0;
      return {
        key: def.key,
        title: def.title,
        current: s.current,
        target: s.target,
        unlocked: s.unlocked,
        pct,
      };
    })
    .filter((a) => !a.unlocked)
    .sort((a, b) => b.pct - a.pct || a.target - b.target)
    .slice(0, limit);
}

type AchievementsViewProps = {
  achievements: Record<string, AchievementStatus>;
  isGoalkeeper?: boolean;
  fmtDate: (d: string) => string;
};

const OUTFIELD_CATEGORIES: Array<{ id: "all" | AchievementCategory; label: string }> = [
  { id: "all", label: "Todos" },
  { id: "goles", label: "Goles" },
  { id: "asistencias", label: "Asistencias" },
  { id: "partidos", label: "Partidos" },
  { id: "victorias", label: "Victorias" },
  { id: "speciales", label: "Especiales" },
];

const GK_CATEGORIES: Array<{ id: "all" | AchievementCategory; label: string }> = [
  { id: "all", label: "Todos" },
  { id: "atajadas", label: "Atajadas" },
  { id: "vallas", label: "Arco en cero" },
  { id: "pies", label: "Con los pies" },
  { id: "partidos", label: "Partidos" },
  { id: "victorias", label: "Victorias" },
  { id: "speciales", label: "Especiales" },
];

export default function AchievementsView({
  achievements,
  isGoalkeeper = false,
  fmtDate,
}: AchievementsViewProps) {
  const [category, setCategory] = useState<"all" | AchievementCategory>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "unlocked" | "locked">("all");

  const activeDefs = useMemo(() => getActiveAchievementDefs(isGoalkeeper), [isGoalkeeper]);
  const categories = isGoalkeeper ? GK_CATEGORIES : OUTFIELD_CATEGORIES;
  const effectiveCategory = categories.some((c) => c.id === category) ? category : "all";

  const stats = useMemo(() => {
    const total = activeDefs.length;
    let unlocked = 0;
    let epicUnlocked = 0;
    let legendaryUnlocked = 0;

    for (const def of activeDefs) {
      if (achievements[def.key]?.unlocked) {
        unlocked++;
        if (def.rarity === "epic") epicUnlocked++;
        if (def.rarity === "legendary") legendaryUnlocked++;
      }
    }

    return {
      total,
      unlocked,
      pct: total > 0 ? (unlocked / total) * 100 : 0,
      epicUnlocked,
      legendaryUnlocked,
    };
  }, [achievements, activeDefs]);

  const visibleList = useMemo(() => {
    return activeDefs
      .filter((def) => {
        if (effectiveCategory !== "all" && def.category !== effectiveCategory) return false;
        const isUnlocked = Boolean(achievements[def.key]?.unlocked);
        if (statusFilter === "unlocked" && !isUnlocked) return false;
        if (statusFilter === "locked" && isUnlocked) return false;
        return true;
      })
      .sort((a, b) => {
        const ua = achievements[a.key]?.unlocked ? 1 : 0;
        const ub = achievements[b.key]?.unlocked ? 1 : 0;
        if (ua !== ub) return ub - ua;
        const ha = a.hidden && !ua ? 1 : 0;
        const hb = b.hidden && !ub ? 1 : 0;
        if (ha !== hb) return ha - hb;
        const pa = (achievements[a.key]?.current ?? 0) / Math.max(1, achievements[a.key]?.target ?? 1);
        const pb = (achievements[b.key]?.current ?? 0) / Math.max(1, achievements[b.key]?.target ?? 1);
        return pb - pa;
      });
  }, [achievements, activeDefs, effectiveCategory, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Vitrina de logros
          </h2>
          <p className="text-sm text-[#8fa196] mt-1">
            {isGoalkeeper
              ? "Logros calibrados para arquero: atajadas, arco en cero, juego con los pies y rachas."
              : "Hitos de tu carrera en cancha, rachas y desafíos ocultos por descubrir."}
          </p>
        </div>

        <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[#06180c]/85 border border-white/[0.11] w-full sm:w-auto">
          {(
            [
              { id: "all", label: "Todos" },
              { id: "unlocked", label: "Logrados" },
              { id: "locked", label: "Pendientes" },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStatusFilter(s.id)}
              className={`px-2 sm:px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-colors text-center whitespace-nowrap ${
                statusFilter === s.id
                  ? "bg-emerald-500 text-black"
                  : "text-[#9eb0a5] hover:text-white"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Progress Banner */}
      <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#8fa196]">Progreso total</p>
            <p className="font-mono-num text-3xl font-bold text-white mt-1">
              {stats.unlocked}{" "}
              <span className="text-lg font-normal text-[#6f8277]">/ {stats.total}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-num text-xs text-[#8fa196]">
            <span>
              <strong className="text-emerald-400">{stats.pct.toFixed(0)}%</strong> completado
            </span>
            <span>
              <strong className="text-purple-300">{stats.epicUnlocked}</strong> épicos
            </span>
            <span>
              <strong className="text-amber-300">{stats.legendaryUnlocked}</strong> legendarios
            </span>
          </div>
        </div>

        <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${stats.pct}%` }}
          />
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            className={`px-3 sm:px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
              effectiveCategory === c.id
                ? "bg-emerald-500 text-black border-emerald-500"
                : "bg-[#0e1511] text-[#9eb0a5] border-white/[0.08] hover:text-white hover:border-white/20"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      {visibleList.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center">
          <p className="text-sm text-[#8fa196]">
            No hay logros en esta categoría con el filtro seleccionado.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleList.map((def) => {
            const st = achievements[def.key] ?? { current: 0, target: 1, unlocked: false };
            const isHiddenLocked = Boolean(def.hidden && !st.unlocked);
            const pct = Math.min(100, (st.current / Math.max(1, st.target)) * 100);
            const description =
              typeof def.description === "function" ? def.description(st) : def.description;
            const theme = getAchievementRarityTheme(def.rarity);

            if (isHiddenLocked) {
              return (
                <div
                  key={def.key}
                  className={`rounded-2xl p-5 backdrop-blur-md border border-dashed ${theme.hiddenCardClass} flex flex-col justify-between gap-4`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#a8bdb0]">Logro oculto</p>
                      <p className="text-xs text-[#7c9486] mt-1">
                        Seguí registrando partidos para descubrir cómo se desbloquea.
                      </p>
                    </div>
                    <span className="font-mono-num text-sm font-bold text-[#6c8576]">?</span>
                  </div>
                  {theme.badgeText && (
                    <span
                      className={`self-start text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border ${theme.rarityTagClass}`}
                    >
                      {theme.badgeText}
                    </span>
                  )}
                </div>
              );
            }

            const topStripClass = st.unlocked
              ? theme.topStripUnlockedClass
              : theme.topStripLockedClass;

            return (
              <div
                key={def.key}
                className={`rounded-2xl overflow-hidden backdrop-blur-md border flex flex-col transition-colors ${
                  st.unlocked ? theme.cardUnlockedClass : theme.cardLockedClass
                }`}
              >
                {topStripClass && <div className={topStripClass} aria-hidden="true" />}

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-xl border flex items-center justify-center text-lg leading-none shrink-0 ${
                          st.unlocked ? theme.iconBoxUnlockedClass : theme.iconBoxLockedClass
                        }`}
                        aria-hidden="true"
                      >
                        {def.icon}
                      </span>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3
                            className={`text-sm font-semibold truncate ${
                              st.unlocked ? theme.titleUnlockedClass : "text-[#d5e2da]"
                            }`}
                          >
                            {def.title}
                          </h3>
                          {theme.badgeText && (
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border leading-none shrink-0 ${theme.rarityTagClass}`}
                            >
                              {theme.badgeText}
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-xs mt-1.5 leading-relaxed ${
                            st.unlocked ? "text-[#8c9d93]" : "text-[#a4b6ab]"
                          }`}
                        >
                          {description}
                        </p>
                      </div>
                    </div>

                    {st.unlocked ? (
                      <span
                        title="Completado"
                        aria-label="Completado"
                        className={`w-6 h-6 rounded-full border flex items-center justify-center shrink-0 ${theme.checkBadgeClass}`}
                      >
                        <IconCheck size={13} />
                      </span>
                    ) : (
                      <span
                        className={`font-mono-num text-xs font-semibold shrink-0 ${theme.pctLockedClass}`}
                      >
                        {pct.toFixed(0)}%
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          background: st.unlocked
                            ? (theme.barUnlockedBackground ?? def.barColor)
                            : theme.barLockedColor,
                        }}
                      />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono-num text-[#83968b]">
                          {def.valueText
                            ? def.valueText(st)
                            : `${Math.min(st.current, st.target)} / ${st.target}`}
                        </span>

                        {st.unlocked && st.unlockedAt ? (
                          <span className="font-mono-num text-[11px] text-[#7c8f84] truncate">
                            {fmtDate(st.unlockedAt)}
                          </span>
                        ) : null}
                      </div>

                      {def.secondaryText && (() => {
                        const secondary = def.secondaryText(st);
                        return secondary ? (
                          <p className="font-mono-num text-[11px] text-[#9eb0a5]">
                            {secondary}
                          </p>
                        ) : null;
                      })()}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
