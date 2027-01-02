import type { Match, PlayerPosition } from "@/services/matches";
import { compareMatchDatesDesc } from "@/utils/dates";

export type SkinToneId = "ivory" | "peach" | "olive" | "tan" | "brown" | "deep";
export type HairStyleId =
  | "short"
  | "fade"
  | "sidePart"
  | "quiff"
  | "curly"
  | "long"
  | "buzz"
  | "bald";
export type HairColorId =
  | "black"
  | "darkBrown"
  | "chestnut"
  | "blonde"
  | "ginger"
  | "silver"
  | "bleached";
export type FacialHairId = "none" | "stubble" | "shortBeard" | "fullBeard" | "mustache" | "goatee";
export type ExpressionId =
  | "smile"
  | "grin"
  | "focused"
  | "serious"
  | "wink"
  | "smirk"
  | "shout"
  | "tongue";
export type AccessoryId =
  | "none"
  | "gloves"
  | "captainBand"
  | "snood"
  | "bandaid"
  | "chain"
  | "cap"
  | "earring"
  | "glasses"
  | "shades";
export type JerseyPatternId = "solid" | "stripes" | "sash" | "hoop" | "half" | "vneck";
export type JerseyColorId =
  | "emerald"
  | "sky"
  | "navy"
  | "white"
  | "red"
  | "crimson"
  | "gold"
  | "black"
  | "violet"
  | "orange";
export type CardThemeId = "emerald" | "bronze" | "silver" | "gold" | "epic" | "legend";

export type PlayerAvatarConfig = {
  skinTone: SkinToneId;
  hairStyle: HairStyleId;
  hairColor: HairColorId;
  facialHair: FacialHairId;
  expression: ExpressionId;
  accessory: AccessoryId;
  jerseyPattern: JerseyPatternId;
  jerseyPrimary: JerseyColorId;
  jerseySecondary: JerseyColorId;
  cardTheme: CardThemeId;
};

export const SKIN_TONES: ReadonlyArray<{
  id: SkinToneId;
  label: string;
  base: string;
  shadow: string;
  blush: string;
}> = [
  { id: "ivory", label: "Muy claro", base: "#f8dcc4", shadow: "#e2baa0", blush: "#e99e8e" },
  { id: "peach", label: "Claro", base: "#efc5a1", shadow: "#d4a27d", blush: "#dc8c7a" },
  { id: "olive", label: "Trigueño", base: "#d9a77c", shadow: "#ba875d", blush: "#c77867" },
  { id: "tan", label: "Moreno", base: "#be8659", shadow: "#9c6840", blush: "#ab6151" },
  { id: "brown", label: "Tostado", base: "#935f3c", shadow: "#744729", blush: "#854538" },
  { id: "deep", label: "Oscuro", base: "#653e28", shadow: "#492b1a", blush: "#5e2f24" },
];

export const HAIR_STYLES: ReadonlyArray<{ id: HairStyleId; label: string }> = [
  { id: "short", label: "Clásico" },
  { id: "fade", label: "Degradé" },
  { id: "sidePart", label: "Al costado" },
  { id: "quiff", label: "Jopo" },
  { id: "curly", label: "Rulos" },
  { id: "long", label: "Largo" },
  { id: "buzz", label: "Rapado" },
  { id: "bald", label: "Pelado" },
];

export const HAIR_COLORS: ReadonlyArray<{
  id: HairColorId;
  label: string;
  fill: string;
  highlight: string;
}> = [
  { id: "black", label: "Negro", fill: "#1b1d22", highlight: "#343942" },
  { id: "darkBrown", label: "Castaño osc.", fill: "#3b261b", highlight: "#583c2c" },
  { id: "chestnut", label: "Castaño", fill: "#694228", highlight: "#8c5c3c" },
  { id: "blonde", label: "Rubio", fill: "#cfa24c", highlight: "#e8c474" },
  { id: "ginger", label: "Pelirrojo", fill: "#a44522", highlight: "#c96238" },
  { id: "bleached", label: "Platinado", fill: "#e6e2d3", highlight: "#ffffff" },
  { id: "silver", label: "Canoso", fill: "#9da4ad", highlight: "#c6ccd4" },
];

export const FACIAL_HAIRS: ReadonlyArray<{ id: FacialHairId; label: string }> = [
  { id: "none", label: "Sin barba" },
  { id: "stubble", label: "3 días" },
  { id: "shortBeard", label: "Barba corta" },
  { id: "fullBeard", label: "Barba llena" },
  { id: "mustache", label: "Bigote" },
  { id: "goatee", label: "Candado" },
];

export const EXPRESSIONS: ReadonlyArray<{ id: ExpressionId; label: string }> = [
  { id: "smile", label: "Sonrisa" },
  { id: "grin", label: "Festejo" },
  { id: "smirk", label: "Confiado" },
  { id: "shout", label: "Gritando" },
  { id: "tongue", label: "Canchero" },
  { id: "wink", label: "Guiño" },
  { id: "focused", label: "Enfocado" },
  { id: "serious", label: "Serio" },
];

export const ACCESSORIES: ReadonlyArray<{ id: AccessoryId; label: string }> = [
  { id: "none", label: "Ninguno" },
  { id: "gloves", label: "Guantes" },
  { id: "captainBand", label: "Capitán" },
  { id: "snood", label: "Cuellito" },
  { id: "cap", label: "Gorra" },
  { id: "bandaid", label: "Curita" },
  { id: "chain", label: "Cadenita" },
  { id: "earring", label: "Aro" },
  { id: "glasses", label: "Lentes" },
  { id: "shades", label: "De sol" },
];

export const JERSEY_PATTERNS: ReadonlyArray<{ id: JerseyPatternId; label: string }> = [
  { id: "solid", label: "Lisa" },
  { id: "stripes", label: "Rayada" },
  { id: "sash", label: "Banda" },
  { id: "hoop", label: "Franja" },
  { id: "half", label: "Mitades" },
  { id: "vneck", label: "Cuello V" },
];

export const JERSEY_COLORS: ReadonlyArray<{
  id: JerseyColorId;
  label: string;
  hex: string;
  shade: string;
}> = [
  { id: "emerald", label: "Verde", hex: "#16a34a", shade: "#117a37" },
  { id: "sky", label: "Celeste", hex: "#38bdf8", shade: "#0284c7" },
  { id: "navy", label: "Azul", hex: "#1d4ed8", shade: "#1e3a8a" },
  { id: "white", label: "Blanco", hex: "#f1f5f9", shade: "#cbd5e1" },
  { id: "red", label: "Rojo", hex: "#dc2626", shade: "#991b1b" },
  { id: "crimson", label: "Bordó", hex: "#881337", shade: "#581026" },
  { id: "gold", label: "Amarillo", hex: "#eab308", shade: "#b45309" },
  { id: "black", label: "Negro", hex: "#18181b", shade: "#09090b" },
  { id: "violet", label: "Violeta", hex: "#7c3aed", shade: "#5b21b6" },
  { id: "orange", label: "Naranja", hex: "#ea580c", shade: "#9a3412" },
];

export type CardThemeSpec = {
  id: CardThemeId;
  label: string;
  subtitle: string;
  unlockRequirement: string;
  bgTop: string;
  bgMid: string;
  bgBottom: string;
  borderOuter: string;
  borderInner: string;
  accent: string;
  textPrimary: string;
  textMuted: string;
  divider: string;
  ringClass: string;
  swatchClass: string;
};

export const CARD_THEMES: ReadonlyArray<CardThemeSpec> = [
  {
    id: "emerald",
    label: "FutStats",
    subtitle: "Clásica",
    unlockRequirement: "Disponible desde el inicio",
    bgTop: "#0a331d",
    bgMid: "#072414",
    bgBottom: "#04130b",
    borderOuter: "#22c55e",
    borderInner: "rgba(134, 239, 172, 0.35)",
    accent: "#4ade80",
    textPrimary: "#f4fbf6",
    textMuted: "#98b8a4",
    divider: "rgba(74, 222, 128, 0.25)",
    ringClass: "ring-emerald-400/75",
    swatchClass: "from-emerald-500 to-emerald-900 border-emerald-400/60",
  },
  {
    id: "bronze",
    label: "Bronce",
    subtitle: "Potrero",
    unlockRequirement: "Disponible desde el inicio",
    bgTop: "#4b2c1a",
    bgMid: "#321c10",
    bgBottom: "#1d1009",
    borderOuter: "#d98a54",
    borderInner: "rgba(244, 187, 140, 0.35)",
    accent: "#f3b07c",
    textPrimary: "#fff5ec",
    textMuted: "#cfa88c",
    divider: "rgba(243, 176, 124, 0.28)",
    ringClass: "ring-amber-600/80",
    swatchClass: "from-amber-600 to-amber-950 border-amber-500/60",
  },
  {
    id: "silver",
    label: "Plata",
    subtitle: "Titular",
    unlockRequirement: "5 partidos, OVR 78+ o 5 logros",
    bgTop: "#334155",
    bgMid: "#1e293b",
    bgBottom: "#0f172a",
    borderOuter: "#cbd5e1",
    borderInner: "rgba(241, 245, 249, 0.35)",
    accent: "#e2e8f0",
    textPrimary: "#f8fafc",
    textMuted: "#a8b6c8",
    divider: "rgba(226, 232, 240, 0.26)",
    ringClass: "ring-slate-300/80",
    swatchClass: "from-slate-300 to-slate-700 border-slate-200/70",
  },
  {
    id: "gold",
    label: "Oro",
    subtitle: "Figura",
    unlockRequirement: "15 partidos, OVR 82+ o 10 logros",
    bgTop: "#5c430d",
    bgMid: "#3b2a08",
    bgBottom: "#1e1504",
    borderOuter: "#fbbf24",
    borderInner: "rgba(254, 240, 138, 0.4)",
    accent: "#fde047",
    textPrimary: "#fffbeb",
    textMuted: "#e5c97a",
    divider: "rgba(251, 191, 36, 0.32)",
    ringClass: "ring-amber-400/85",
    swatchClass: "from-amber-300 to-amber-700 border-amber-300/80",
  },
  {
    id: "epic",
    label: "Épica",
    subtitle: "Crack",
    unlockRequirement: "25 partidos, OVR 86+ o 15 logros",
    bgTop: "#3b1764",
    bgMid: "#240d42",
    bgBottom: "#120624",
    borderOuter: "#c084fc",
    borderInner: "rgba(233, 213, 255, 0.38)",
    accent: "#d8b4fe",
    textPrimary: "#faf5ff",
    textMuted: "#c8a9e6",
    divider: "rgba(192, 132, 252, 0.3)",
    ringClass: "ring-purple-400/85",
    swatchClass: "from-purple-400 to-purple-900 border-purple-300/80",
  },
  {
    id: "legend",
    label: "Leyenda",
    subtitle: "Ícono",
    unlockRequirement: "40 partidos, OVR 89+ o 20 logros",
    bgTop: "#1c1917",
    bgMid: "#141210",
    bgBottom: "#090807",
    borderOuter: "#f59e0b",
    borderInner: "rgba(253, 224, 71, 0.48)",
    accent: "#fcd34d",
    textPrimary: "#fffbeb",
    textMuted: "#d6b978",
    divider: "rgba(245, 158, 11, 0.38)",
    ringClass: "ring-amber-300",
    swatchClass: "from-amber-300 via-zinc-900 to-amber-600 border-amber-300",
  },
];

export const DEFAULT_AVATAR_CONFIG: PlayerAvatarConfig = {
  skinTone: "olive",
  hairStyle: "short",
  hairColor: "darkBrown",
  facialHair: "shortBeard",
  expression: "smile",
  accessory: "none",
  jerseyPattern: "stripes",
  jerseyPrimary: "sky",
  jerseySecondary: "white",
  cardTheme: "emerald",
};

export type AvatarPreset = {
  id: string;
  label: string;
  config: PlayerAvatarConfig;
};

export const AVATAR_PRESETS: ReadonlyArray<AvatarPreset> = [
  {
    id: "el10",
    label: "El 10",
    config: {
      skinTone: "peach",
      hairStyle: "short",
      hairColor: "darkBrown",
      facialHair: "shortBeard",
      expression: "smile",
      accessory: "captainBand",
      jerseyPattern: "stripes",
      jerseyPrimary: "sky",
      jerseySecondary: "white",
      cardTheme: "emerald",
    },
  },
  {
    id: "el9",
    label: "El 9",
    config: {
      skinTone: "olive",
      hairStyle: "fade",
      hairColor: "black",
      facialHair: "fullBeard",
      expression: "focused",
      accessory: "none",
      jerseyPattern: "sash",
      jerseyPrimary: "white",
      jerseySecondary: "red",
      cardTheme: "emerald",
    },
  },
  {
    id: "muro",
    label: "El Muro",
    config: {
      skinTone: "tan",
      hairStyle: "curly",
      hairColor: "black",
      facialHair: "goatee",
      expression: "serious",
      accessory: "earring",
      jerseyPattern: "hoop",
      jerseyPrimary: "navy",
      jerseySecondary: "gold",
      cardTheme: "emerald",
    },
  },
  {
    id: "arquero",
    label: "El 1",
    config: {
      skinTone: "ivory",
      hairStyle: "fade",
      hairColor: "bleached",
      facialHair: "stubble",
      expression: "wink",
      accessory: "gloves",
      jerseyPattern: "vneck",
      jerseyPrimary: "emerald",
      jerseySecondary: "black",
      cardTheme: "emerald",
    },
  },
  {
    id: "rustico",
    label: "El 5",
    config: {
      skinTone: "olive",
      hairStyle: "sidePart",
      hairColor: "chestnut",
      facialHair: "mustache",
      expression: "serious",
      accessory: "none",
      jerseyPattern: "half",
      jerseyPrimary: "red",
      jerseySecondary: "black",
      cardTheme: "bronze",
    },
  },
  {
    id: "joya",
    label: "La Joya",
    config: {
      skinTone: "brown",
      hairStyle: "quiff",
      hairColor: "black",
      facialHair: "none",
      expression: "grin",
      accessory: "shades",
      jerseyPattern: "solid",
      jerseyPrimary: "violet",
      jerseySecondary: "gold",
      cardTheme: "emerald",
    },
  },
];

const SKIN_SET = new Set<string>(SKIN_TONES.map((s) => s.id));
const HAIR_STYLE_SET = new Set<string>(HAIR_STYLES.map((s) => s.id));
const HAIR_COLOR_SET = new Set<string>(HAIR_COLORS.map((s) => s.id));
const FACIAL_SET = new Set<string>(FACIAL_HAIRS.map((s) => s.id));
const EXPR_SET = new Set<string>(EXPRESSIONS.map((s) => s.id));
const ACC_SET = new Set<string>(ACCESSORIES.map((s) => s.id));
const PATTERN_SET = new Set<string>(JERSEY_PATTERNS.map((s) => s.id));
const JCOLOR_SET = new Set<string>(JERSEY_COLORS.map((s) => s.id));
const THEME_SET = new Set<string>(CARD_THEMES.map((s) => s.id));

const LEGACY_HAIR_MAP: Record<string, HairStyleId> = {
  mullet: "quiff",
  headband: "sidePart",
};

export function sanitizeAvatarConfig(
  raw: unknown,
  fallback: PlayerAvatarConfig = DEFAULT_AVATAR_CONFIG,
): PlayerAvatarConfig {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...fallback };
  }
  const obj = raw as Record<string, unknown>;
  const pick = <T extends string>(val: unknown, allowed: Set<string>, fb: T): T =>
    typeof val === "string" && allowed.has(val) ? (val as T) : fb;

  const rawHair =
    typeof obj.hairStyle === "string" && obj.hairStyle in LEGACY_HAIR_MAP
      ? LEGACY_HAIR_MAP[obj.hairStyle]
      : obj.hairStyle;

  return {
    skinTone: pick(obj.skinTone, SKIN_SET, fallback.skinTone),
    hairStyle: pick(rawHair, HAIR_STYLE_SET, fallback.hairStyle),
    hairColor: pick(obj.hairColor, HAIR_COLOR_SET, fallback.hairColor),
    facialHair: pick(obj.facialHair, FACIAL_SET, fallback.facialHair),
    expression: pick(obj.expression, EXPR_SET, fallback.expression),
    accessory: pick(obj.accessory, ACC_SET, fallback.accessory),
    jerseyPattern: pick(obj.jerseyPattern, PATTERN_SET, fallback.jerseyPattern),
    jerseyPrimary: pick(obj.jerseyPrimary, JCOLOR_SET, fallback.jerseyPrimary),
    jerseySecondary: pick(obj.jerseySecondary, JCOLOR_SET, fallback.jerseySecondary),
    cardTheme: pick(obj.cardTheme, THEME_SET, fallback.cardTheme),
  };
}

/** Deterministic tasteful avatar when a friend hasn't customized theirs yet. */
export function defaultAvatarFromSeed(seed: string): PlayerAvatarConfig {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const h = Math.abs(hash);
  const preset = AVATAR_PRESETS[h % AVATAR_PRESETS.length];
  const primary = JERSEY_COLORS[(h >> 3) % JERSEY_COLORS.length].id;
  let secondary = JERSEY_COLORS[(h >> 7) % JERSEY_COLORS.length].id;
  if (secondary === primary) {
    secondary = primary === "white" ? "black" : "white";
  }
  return {
    ...preset.config,
    skinTone: SKIN_TONES[(h >> 2) % SKIN_TONES.length].id,
    hairStyle: HAIR_STYLES[(h >> 5) % HAIR_STYLES.length].id,
    jerseyPrimary: primary,
    jerseySecondary: secondary,
    cardTheme: "emerald",
  };
}

export function randomAvatarConfig(
  currentTheme: CardThemeId = "emerald",
  rng: () => number = Math.random,
): PlayerAvatarConfig {
  const choose = <T,>(arr: ReadonlyArray<T>): T => arr[Math.floor(rng() * arr.length) % arr.length];
  const primary = choose(JERSEY_COLORS).id;
  const secondaryChoices = JERSEY_COLORS.filter((c) => c.id !== primary);
  const secondary = choose(secondaryChoices).id;

  return {
    skinTone: choose(SKIN_TONES).id,
    hairStyle: choose(HAIR_STYLES).id,
    hairColor: choose(HAIR_COLORS).id,
    facialHair: choose(FACIAL_HAIRS).id,
    expression: choose(EXPRESSIONS).id,
    accessory: rng() < 0.45 ? choose(ACCESSORIES).id : "none",
    jerseyPattern: choose(JERSEY_PATTERNS).id,
    jerseyPrimary: primary,
    jerseySecondary: secondary,
    cardTheme: currentTheme,
  };
}

export function getCardThemeSpec(id: CardThemeId): CardThemeSpec {
  return CARD_THEMES.find((t) => t.id === id) ?? CARD_THEMES[0];
}

export function getSkinToneSpec(id: SkinToneId) {
  return SKIN_TONES.find((s) => s.id === id) ?? SKIN_TONES[2];
}

export function getHairColorSpec(id: HairColorId) {
  return HAIR_COLORS.find((h) => h.id === id) ?? HAIR_COLORS[1];
}

export function getJerseyColorSpec(id: JerseyColorId) {
  return JERSEY_COLORS.find((c) => c.id === id) ?? JERSEY_COLORS[0];
}

export function positionShortCode(pos?: PlayerPosition | null): string {
  switch (pos) {
    case "gk":
      return "ARQ";
    case "def":
      return "DEF";
    case "fwd":
      return "DEL";
    default:
      return "MED";
  }
}

export function isRareCardTheme(id: CardThemeId): boolean {
  return id === "gold" || id === "epic" || id === "legend";
}

export type PlayerCardStat = {
  code: string;
  label: string;
  shortHint: string;
  value: number;
};

export type PlayerCardMetrics = {
  ovr: number | null;
  played: number;
  winRate: number;
  stats: [
    PlayerCardStat,
    PlayerCardStat,
    PlayerCardStat,
    PlayerCardStat,
    PlayerCardStat,
    PlayerCardStat,
  ];
  unlockedThemes: CardThemeId[];
  recommendedTheme: CardThemeId;
};

function clampStat(val: number, min = 50, max = 90): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

/**
 * Combines performance rating (base 71, up to 89) with a gradual Bayesian
 * confidence curve and a +0..+3 consistency bonus for matches played.
 * Prevents 3–5 match hot streaks from outranking active veterans while keeping
 * 80+ easy to maintain and strictly capping OVR at 90.
 */
function finalizeOvr(rawOvr: number, played: number): number {
  const confidence = played / (played + 8);
  const expBonus = Math.min(1, Math.sqrt(played / 45)) * 3;
  const blended = 75 * (1 - confidence) + rawOvr * confidence + expBonus;
  return clampStat(blended, 68, 90);
}

export function getUnlockedCardThemes(
  ovr: number | null,
  played: number,
  unlockedAchievements: number,
): CardThemeId[] {
  const unlocked: CardThemeId[] = ["emerald", "bronze"];
  const score = ovr ?? 0;

  if (played >= 5 || score >= 78 || unlockedAchievements >= 5) {
    unlocked.push("silver");
  }
  if (played >= 15 || score >= 82 || unlockedAchievements >= 10) {
    unlocked.push("gold");
  }
  if (played >= 25 || score >= 86 || unlockedAchievements >= 15) {
    unlocked.push("epic");
  }
  if (played >= 40 || score >= 89 || unlockedAchievements >= 20) {
    unlocked.push("legend");
  }
  return unlocked;
}

export function computeCardFromMatches(
  matches: Match[],
  position: PlayerPosition = "mid",
  unlockedAchievements = 0,
): PlayerCardMetrics {
  const played = matches.length;
  if (played === 0) {
    const isGk = position === "gk";
    return {
      ovr: null,
      played: 0,
      winRate: 0,
      stats: isGk
        ? [
            { code: "ATA", label: "Atajadas (atajadas/PJ)", shortHint: "Atajadas/PJ", value: 0 },
            { code: "MUR", label: "Muro (arcos en cero)", shortHint: "Arcos en cero", value: 0 },
            { code: "FIG", label: "Figura (premios MVP)", shortHint: "Premios MVP", value: 0 },
            { code: "SOL", label: "Solidez (% sin perder)", shortHint: "% sin perder", value: 0 },
            { code: "MEN", label: "Mentalidad (victorias y racha)", shortHint: "Victorias y racha", value: 0 },
            { code: "EXP", label: "Experiencia (partidos jugados)", shortHint: "Partidos jugados", value: 0 },
          ]
        : [
            { code: "TIR", label: "Tiro (goles/PJ)", shortHint: "Goles/PJ", value: 0 },
            { code: "PAS", label: "Pase (asistencias/PJ)", shortHint: "Asist./PJ", value: 0 },
            { code: "FIG", label: "Figura (premios MVP)", shortHint: "Premios MVP", value: 0 },
            { code: "SOL", label: "Solidez (% sin perder)", shortHint: "% sin perder", value: 0 },
            { code: "MEN", label: "Mentalidad (victorias y racha)", shortHint: "Victorias y racha", value: 0 },
            { code: "EXP", label: "Experiencia (partidos jugados)", shortHint: "Partidos jugados", value: 0 },
          ],
      unlockedThemes: getUnlockedCardThemes(null, 0, unlockedAchievements),
      recommendedTheme: "emerald",
    };
  }

  let wins = 0;
  let draws = 0;
  let goals = 0;
  let assists = 0;
  let mvps = 0;
  let ratingSum = 0;
  let ratingCount = 0;
  let cleanSheets = 0;
  let savesTotal = 0;
  let savesMatches = 0;

  for (const m of matches) {
    if (m.result === 1) wins++;
    else if (m.result === 0) draws++;
    goals += m.goals ?? 0;
    assists += m.assists ?? 0;
    if (m.isMvp || m.is_mvp) mvps++;
    const r = m.selfRating ?? m.self_rating;
    if (typeof r === "number" && r >= 1 && r <= 10) {
      ratingSum += r;
      ratingCount++;
    }
    const ga = m.goalsConceded ?? m.goals_conceded;
    if (typeof ga === "number" && ga === 0) cleanSheets++;
    if (typeof m.saves === "number" && m.saves >= 0) {
      savesTotal += m.saves;
      savesMatches++;
    }
  }

  // Best win streak (chronological)
  const chrono = [...matches].sort((a, b) => compareMatchDatesDesc(b.date, a.date));
  let bestWinStreak = 0;
  let curStreak = 0;
  for (const m of chrono) {
    if (m.result === 1) {
      curStreak++;
      if (curStreak > bestWinStreak) bestWinStreak = curStreak;
    } else {
      curStreak = 0;
    }
  }

  const winRate = (wins / played) * 100;
  const unbeatenRate = (wins + draws) / played;
  const avgRating = ratingCount > 0 ? ratingSum / ratingCount : 7.0;
  const gpg = goals / played;
  const apg = assists / played;
  const mvpRate = mvps / played;
  const cleanRate = cleanSheets / played;
  const savesPg = savesMatches > 0 ? savesTotal / savesMatches : 0;

  const isGk = position === "gk";
  const isDef = position === "def";

  const decStat = clampStat(60 + Math.min(1, mvpRate * 1.4) * 30);
  const menStat = clampStat(58 + (winRate / 100) * 20 + Math.min(1, bestWinStreak / 7) * 12);
  const expStat = clampStat(55 + Math.min(1, Math.sqrt(played / 50)) * 35);

  let stats: PlayerCardMetrics["stats"];
  let rawOvr: number;

  if (isGk) {
    const ataStat = clampStat(60 + Math.min(1, savesPg / 9) * 30);
    const murStat = clampStat(58 + Math.min(1, cleanRate * 1.45) * 32);
    const solStat = clampStat(58 + unbeatenRate * 32);
    stats = [
      { code: "ATA", label: "Atajadas (atajadas/PJ)", shortHint: "Atajadas/PJ", value: ataStat },
      { code: "MUR", label: "Muro (arcos en cero)", shortHint: "Arcos en cero", value: murStat },
      { code: "FIG", label: "Figura (premios MVP)", shortHint: "Premios MVP", value: decStat },
      { code: "SOL", label: "Solidez (% sin perder)", shortHint: "% sin perder", value: solStat },
      { code: "MEN", label: "Mentalidad (victorias y racha)", shortHint: "Victorias y racha", value: menStat },
      { code: "EXP", label: "Experiencia (partidos jugados)", shortHint: "Partidos jugados", value: expStat },
    ];
    rawOvr =
      71 +
      (winRate / 100) * 6.5 +
      ((avgRating - 4) / 6) * 5.5 +
      Math.min(1, cleanRate * 1.3) * 2.5 +
      Math.min(1, savesPg / 8) * 2.0 +
      Math.min(1, mvpRate * 1.5) * 1.5;
  } else {
    const tirStat = clampStat(58 + Math.min(1, gpg / 2.2) * 32);
    const pasStat = clampStat(58 + Math.min(1, apg / 1.5) * 32);
    const solStat = clampStat(56 + unbeatenRate * 26 + Math.min(1, cleanRate * 1.8) * 8);
    stats = [
      { code: "TIR", label: "Tiro (goles/PJ)", shortHint: "Goles/PJ", value: tirStat },
      { code: "PAS", label: "Pase (asistencias/PJ)", shortHint: "Asist./PJ", value: pasStat },
      { code: "FIG", label: "Figura (premios MVP)", shortHint: "Premios MVP", value: decStat },
      { code: "SOL", label: "Solidez (% sin perder)", shortHint: "% sin perder", value: solStat },
      { code: "MEN", label: "Mentalidad (victorias y racha)", shortHint: "Victorias y racha", value: menStat },
      { code: "EXP", label: "Experiencia (partidos jugados)", shortHint: "Partidos jugados", value: expStat },
    ];
    const impactPg = gpg + apg * 0.7;
    if (isDef) {
      rawOvr =
        71 +
        (winRate / 100) * 6.0 +
        ((avgRating - 4) / 6) * 5.5 +
        unbeatenRate * 2.5 +
        Math.min(1, cleanRate * 1.6) * 1.5 +
        Math.min(1, impactPg / 1.8) * 1.0 +
        Math.min(1, mvpRate * 1.5) * 1.5;
    } else {
      rawOvr =
        71 +
        (winRate / 100) * 6.5 +
        ((avgRating - 4) / 6) * 5.5 +
        Math.min(1, impactPg / 2.2) * 4.0 +
        Math.min(1, mvpRate * 1.5) * 2.0;
    }
  }

  const ovr = finalizeOvr(rawOvr, played);
  const unlockedThemes = getUnlockedCardThemes(ovr, played, unlockedAchievements);
  const recommendedTheme = unlockedThemes[unlockedThemes.length - 1] ?? "emerald";

  return {
    ovr,
    played,
    winRate,
    stats,
    unlockedThemes,
    recommendedTheme,
  };
}

export type FriendComparisonMode = "outfield" | "goalkeepers" | "mixed";

export function getFriendComparisonMode(
  myPosition?: PlayerPosition | null,
  friendPosition?: PlayerPosition | null,
): FriendComparisonMode {
  const meGk = myPosition === "gk";
  const friendGk = friendPosition === "gk";
  if (meGk && friendGk) return "goalkeepers";
  if (meGk || friendGk) return "mixed";
  return "outfield";
}

export function computeCardFromAggregate(
  agg: {
    played: number;
    wins: number;
    draws: number;
    losses: number;
    win_rate: number;
    goals: number;
    assists: number;
    mvps: number;
    streak: number;
    avg_rating?: number | null;
    saves?: number | null;
    saves_matches?: number | null;
    clean_sheets?: number | null;
  },
  position: PlayerPosition = "mid",
): PlayerCardMetrics {
  const played = Math.max(0, agg.played);
  const isGk = position === "gk";
  if (played === 0) {
    return computeCardFromMatches([], position, 0);
  }

  const winRate = agg.win_rate;
  const unbeatenRate = Math.min(1, Math.max(0, (agg.wins + agg.draws) / played));
  const gpg = agg.goals / played;
  const apg = agg.assists / played;
  const mvpRate = agg.mvps / played;
  const savesTotal = Math.max(0, agg.saves ?? 0);
  const savesMatches = Math.max(0, agg.saves_matches ?? 0);
  const cleanSheets = Math.max(0, agg.clean_sheets ?? 0);
  const savesPg = savesMatches > 0 ? savesTotal / savesMatches : 0;
  const cleanRate = cleanSheets / played;

  const avgRating =
    typeof agg.avg_rating === "number" && agg.avg_rating >= 1 && agg.avg_rating <= 10
      ? agg.avg_rating
      : isGk
        ? Math.min(9.2, 6.2 + (winRate / 100) * 1.5 + Math.min(1.5, cleanRate * 1.2 + (savesPg / 8) * 0.7))
        : Math.min(9.2, 6.2 + (winRate / 100) * 1.6 + Math.min(1.4, (gpg + apg * 0.6) * 0.55));

  const isDef = position === "def";
  const decStat = clampStat(60 + Math.min(1, mvpRate * 1.4) * 30);
  const menStat = clampStat(58 + (winRate / 100) * 20 + Math.min(1, agg.streak / 7) * 12);
  const expStat = clampStat(55 + Math.min(1, Math.sqrt(played / 50)) * 35);

  let stats: PlayerCardMetrics["stats"];
  let rawOvr: number;

  if (isGk) {
    const ataStat = clampStat(60 + Math.min(1, savesPg / 9) * 30);
    const murStat = clampStat(58 + Math.min(1, cleanRate * 1.45) * 32);
    const solStat = clampStat(58 + unbeatenRate * 32);
    stats = [
      { code: "ATA", label: "Atajadas (atajadas/PJ)", shortHint: "Atajadas/PJ", value: ataStat },
      { code: "MUR", label: "Muro (arcos en cero)", shortHint: "Arcos en cero", value: murStat },
      { code: "FIG", label: "Figura (premios MVP)", shortHint: "Premios MVP", value: decStat },
      { code: "SOL", label: "Solidez (% sin perder)", shortHint: "% sin perder", value: solStat },
      { code: "MEN", label: "Mentalidad (victorias y racha)", shortHint: "Victorias y racha", value: menStat },
      { code: "EXP", label: "Experiencia (partidos jugados)", shortHint: "Partidos jugados", value: expStat },
    ];
    rawOvr =
      71 +
      (winRate / 100) * 6.5 +
      ((avgRating - 4) / 6) * 5.5 +
      Math.min(1, cleanRate * 1.3) * 2.5 +
      Math.min(1, savesPg / 8) * 2.0 +
      Math.min(1, mvpRate * 1.5) * 1.5;
  } else {
    const tirStat = clampStat(58 + Math.min(1, gpg / 2.2) * 32);
    const pasStat = clampStat(58 + Math.min(1, apg / 1.5) * 32);
    const solStat = clampStat(56 + unbeatenRate * 26 + Math.min(1, cleanRate * 1.8) * 8);
    stats = [
      { code: "TIR", label: "Tiro (goles/PJ)", shortHint: "Goles/PJ", value: tirStat },
      { code: "PAS", label: "Pase (asistencias/PJ)", shortHint: "Asist./PJ", value: pasStat },
      { code: "FIG", label: "Figura (premios MVP)", shortHint: "Premios MVP", value: decStat },
      { code: "SOL", label: "Solidez (% sin perder)", shortHint: "% sin perder", value: solStat },
      { code: "MEN", label: "Mentalidad (victorias y racha)", shortHint: "Victorias y racha", value: menStat },
      { code: "EXP", label: "Experiencia (partidos jugados)", shortHint: "Partidos jugados", value: expStat },
    ];
    const impactPg = gpg + apg * 0.7;
    if (isDef) {
      rawOvr =
        71 +
        (winRate / 100) * 6.0 +
        ((avgRating - 4) / 6) * 5.5 +
        unbeatenRate * 2.5 +
        Math.min(1, cleanRate * 1.6) * 1.5 +
        Math.min(1, impactPg / 1.8) * 1.0 +
        Math.min(1, mvpRate * 1.5) * 1.5;
    } else {
      rawOvr =
        71 +
        (winRate / 100) * 6.5 +
        ((avgRating - 4) / 6) * 5.5 +
        Math.min(1, impactPg / 2.2) * 4.0 +
        Math.min(1, mvpRate * 1.5) * 2.0;
    }
  }

  const ovr = finalizeOvr(rawOvr, played);
  const unlockedThemes = getUnlockedCardThemes(ovr, played, 0);

  return {
    ovr,
    played,
    winRate,
    stats,
    unlockedThemes,
    recommendedTheme: unlockedThemes[unlockedThemes.length - 1] ?? "emerald",
  };
}
