"use client";

import { useMemo, useState } from "react";
import type { Match } from "@/services/matches";
import { compareMatchDatesDesc, getMatchYear } from "@/utils/dates";

export type AchievementCategory =
  | "goles"
  | "asistencias"
  | "partidos"
  | "victorias"
  | "speciales";

export type AchievementRarity = "common" | "epic" | "legendary";

export type AchievementStatus = {
  current: number;
  target: number;
  unlocked: boolean;
  unlockedAt?: string;
  year?: number;
};

export type AchievementDef = {
  key: string;
  category: AchievementCategory;
  icon: string;
  title: string;
  description: string | ((status: AchievementStatus) => string);
  barColor: string;
  rarity?: "epic" | "legendary";
  hidden?: boolean;
  valueText?: (status: AchievementStatus) => string;
};

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  // GOLES
  {
    key: "goleador",
    category: "goles",
    icon: "⚽",
    title: "Goleador",
    description: "10 goles totales.",
    barColor: "#eab308",
  },
  {
    key: "rompeRedes",
    category: "goles",
    icon: "🥅",
    title: "Rompe-redes",
    description: "50 goles totales.",
    barColor: "#eab308",
  },
  {
    key: "leyendaGoles",
    category: "goles",
    icon: "👑",
    title: "Leyenda",
    description: "100 goles totales.",
    barColor: "#eab308",
    rarity: "legendary",
  },
  {
    key: "hatTrick",
    category: "goles",
    icon: "🎩",
    title: "Hat-trick",
    description: "3 goles en un partido.",
    barColor: "#eab308",
    valueText: (a) => `Mejor marca: ${a.current} goles`,
  },
  {
    key: "poker",
    category: "goles",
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
    icon: "🐐",
    title: "Messi 2012",
    description: (a) => `91 goles en el año ${a.year ?? new Date().getFullYear()}.`,
    barColor: "#a50044",
    rarity: "legendary",
    valueText: (a) => `Temporada ${a.year ?? new Date().getFullYear()}: ${a.current} / ${a.target}`,
  },

  // ASISTENCIAS
  {
    key: "asistidor",
    category: "asistencias",
    icon: "👟",
    title: "Asistidor",
    description: "10 asistencias totales.",
    barColor: "#38bdf8",
  },
  {
    key: "asistidorSerial",
    category: "asistencias",
    icon: "🤝",
    title: "Asistidor serial",
    description: "25 asistencias totales.",
    barColor: "#38bdf8",
  },
  {
    key: "maestroAsist",
    category: "asistencias",
    icon: "🧠",
    title: "Maestro del pase",
    description: "50 asistencias totales.",
    barColor: "#38bdf8",
    rarity: "epic",
  },
  {
    key: "tripleAsistencia",
    category: "asistencias",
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
    icon: "🧤",
    title: "Valla invicta",
    description: "5 partidos sin recibir goles.",
    barColor: "#fbbf24",
  },
  {
    key: "jugadorTotal",
    category: "speciales",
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
];

export function computeAchievements(items: Match[]): Record<string, AchievementStatus> {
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

  const sortedByDate = [...items].sort((a, b) => compareMatchDatesDesc(b.date, a.date));

  const currentYear = new Date().getFullYear();
  let goalsInCurrentYear = 0;

  let maxStreak = 0;
  let winStreak = 0;
  let maxUnbeatenStreak = 0;
  let unbeatenStreak = 0;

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
  let yearGoalsCum = 0;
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

    if (getMatchYear(m.date) === currentYear) {
      goalsInCurrentYear += goals;
      yearGoalsCum += goals;
      if (yearGoalsCum >= 91) mark("messi91", date);
    }
  }

  return {
    messi91: {
      current: goalsInCurrentYear,
      target: 91,
      unlocked: goalsInCurrentYear >= 91,
      year: currentYear,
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
  };
}

export function getClosestAchievements(
  statusMap: Record<string, AchievementStatus>,
  limit = 3,
) {
  return ACHIEVEMENT_DEFS.filter((def) => !def.hidden)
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
  fmtDate: (d: string) => string;
};

const CATEGORIES: Array<{ id: "all" | AchievementCategory; label: string }> = [
  { id: "all", label: "Todos" },
  { id: "goles", label: "Goles" },
  { id: "asistencias", label: "Asistencias" },
  { id: "partidos", label: "Partidos" },
  { id: "victorias", label: "Victorias" },
  { id: "speciales", label: "Especiales" },
];

export default function AchievementsView({
  achievements,
  fmtDate,
}: AchievementsViewProps) {
  const [category, setCategory] = useState<"all" | AchievementCategory>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "unlocked" | "locked">("all");

  const stats = useMemo(() => {
    const total = ACHIEVEMENT_DEFS.length;
    let unlocked = 0;
    let epicUnlocked = 0;
    let legendaryUnlocked = 0;

    for (const def of ACHIEVEMENT_DEFS) {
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
  }, [achievements]);

  const visibleList = useMemo(() => {
    return ACHIEVEMENT_DEFS.filter((def) => {
      if (category !== "all" && def.category !== category) return false;
      const isUnlocked = Boolean(achievements[def.key]?.unlocked);
      if (statusFilter === "unlocked" && !isUnlocked) return false;
      if (statusFilter === "locked" && isUnlocked) return false;
      return true;
    }).sort((a, b) => {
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
  }, [achievements, category, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Vitrina de logros
          </h2>
          <p className="text-sm text-[#8fa196] mt-1">
            Hitos de tu carrera en cancha, rachas y desafíos ocultos por descubrir.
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
          <div className="flex items-center gap-5 font-mono-num text-xs text-[#8fa196]">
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
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
              category === c.id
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
            const rarityLabel =
              def.rarity === "legendary"
                ? "Legendario"
                : def.rarity === "epic"
                  ? "Épico"
                  : null;
            const rarityTextColor =
              def.rarity === "legendary"
                ? "text-amber-300"
                : def.rarity === "epic"
                  ? "text-purple-300"
                  : "text-[#7c8f84]";

            const cardBorder = st.unlocked
              ? def.rarity === "legendary"
                ? "border-amber-400/35"
                : def.rarity === "epic"
                  ? "border-purple-400/35"
                  : "border-emerald-500/30"
              : "border-white/[0.07]";

            if (isHiddenLocked) {
              return (
                <div
                  key={def.key}
                  className="rounded-2xl p-5 bg-[#051b0e]/70 backdrop-blur-md border border-dashed border-white/[0.15] flex flex-col justify-between gap-4"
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
                  {rarityLabel && (
                    <p className={`text-xs font-medium ${rarityTextColor}`}>{rarityLabel}</p>
                  )}
                </div>
              );
            }

            return (
              <div
                key={def.key}
                className={`rounded-2xl p-5 bg-[#06180c]/82 backdrop-blur-md border ${cardBorder} flex flex-col justify-between gap-4 transition-colors`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-lg leading-none" aria-hidden="true">
                        {def.icon}
                      </span>
                      <h3
                        className={`text-sm font-semibold truncate ${
                          st.unlocked ? "text-white" : "text-[#c7d3cc]"
                        }`}
                      >
                        {def.title}
                      </h3>
                    </div>
                    <p className="text-xs text-[#8fa196] mt-1.5 leading-relaxed">{description}</p>
                  </div>

                  <span
                    className={`text-xs font-semibold shrink-0 ${
                      st.unlocked ? "text-emerald-400" : "text-[#64776c]"
                    }`}
                  >
                    {st.unlocked ? "Listo" : `${pct.toFixed(0)}%`}
                  </span>
                </div>

                <div className="space-y-2">
                  <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: st.unlocked ? def.barColor : "#4a5d52",
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono-num text-[#7c8f84]">
                      {def.valueText
                        ? def.valueText(st)
                        : `${Math.min(st.current, st.target)} / ${st.target}`}
                    </span>

                    <span className="text-[#7c8f84] truncate">
                      {st.unlocked && st.unlockedAt ? (
                        fmtDate(st.unlockedAt)
                      ) : rarityLabel ? (
                        <span className={rarityTextColor}>{rarityLabel}</span>
                      ) : null}
                    </span>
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
