import { supabase } from "@/lib/supabase";
import { translateError } from "@/utils/errorTranslations";

export type MatchType = "friendly" | "tournament" | "cup";
export type PlayerPosition = "gk" | "def" | "mid" | "fwd";

export type Match = {
  id: string;
  date: string; // ISO
  opponent: string | null;
  format: number | null;
  goals: number | null;
  assists: number | null;
  goals_scored?: number | null;
  goals_conceded?: number | null;
  goalsScored?: number | null;
  goalsConceded?: number | null;
  result: number | null; // 1 win, 0 draw, -1 loss
  is_mvp: boolean;
  isMvp?: boolean;
  self_rating?: number | null;
  selfRating?: number | null;
  match_type?: MatchType | null;
  matchType?: MatchType | null;
  position?: PlayerPosition | null;
  saves?: number | null;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
};

export type CreateMatchRequest = {
  date: string; // ISO
  opponent?: string | null;
  format?: number | null;
  goals?: number | null;
  assists?: number | null;
  goals_scored?: number | null;
  goals_conceded?: number | null;
  goalsScored?: number | null;
  goalsConceded?: number | null;
  result: number | null;
  is_mvp: boolean;
  isMvp?: boolean;
  self_rating?: number | null;
  selfRating?: number | null;
  match_type?: MatchType | null;
  matchType?: MatchType | null;
  position?: PlayerPosition | null;
  saves?: number | null;
  notes?: string | null;
};

export type UpdateMatchRequest = CreateMatchRequest;

type LocalMatchExtras = {
  position?: PlayerPosition | null;
  saves?: number | null;
};

const LEGACY_LOCAL_EXTRAS_KEY = "futstats:matchExtras:v1";

function localExtrasKey(userId: string) {
  return `futstats:matchExtras:v2:${userId}`;
}

function readLocalExtrasMap(userId: string): Record<string, LocalMatchExtras> {
  if (typeof window === "undefined") return {};
  try {
    const raw =
      window.localStorage.getItem(localExtrasKey(userId)) ??
      window.localStorage.getItem(LEGACY_LOCAL_EXTRAS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalExtras(userId: string, id: string, extras: LocalMatchExtras) {
  if (typeof window === "undefined") return;
  try {
    const map = readLocalExtrasMap(userId);
    const hasAny = extras.position != null || extras.saves != null;
    if (hasAny) {
      map[id] = {
        position: extras.position ?? null,
        saves: extras.saves ?? null,
      };
    } else {
      delete map[id];
    }
    window.localStorage.setItem(localExtrasKey(userId), JSON.stringify(map));
    window.localStorage.removeItem(LEGACY_LOCAL_EXTRAS_KEY);
  } catch {
    // ignore storage errors
  }
}

function deleteLocalExtras(userId: string, id: string) {
  if (typeof window === "undefined") return;
  try {
    const map = readLocalExtrasMap(userId);
    if (id in map) {
      delete map[id];
      window.localStorage.setItem(localExtrasKey(userId), JSON.stringify(map));
    }
  } catch {
    // ignore
  }
}

export function clearLocalMatchExtras(userId?: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (userId) {
      window.localStorage.removeItem(localExtrasKey(userId));
    }
    window.localStorage.removeItem(LEGACY_LOCAL_EXTRAS_KEY);
  } catch {
    // ignore
  }
}

function normalizePosition(v: unknown): PlayerPosition | null {
  if (v === "gk" || v === "def" || v === "mid" || v === "fwd") return v;
  return null;
}

function normalizeSaves(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v) && v >= 0) {
    return Math.min(50, Math.floor(v));
  }
  return null;
}

function normalizeMatchType(v: unknown): MatchType {
  if (v === "tournament" || v === "cup" || v === "friendly") return v;
  return "friendly";
}

function clampNullableInt(v: unknown, min: number, max: number): number | null {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  return Math.max(min, Math.min(max, Math.floor(v)));
}

function hydrateMatch(
  raw: Record<string, unknown>,
  extrasMap: Record<string, LocalMatchExtras>,
): Match {
  const id = String(raw.id ?? "");
  const local = extrasMap[id];
  const dbPosition = normalizePosition(raw.position);
  const dbSaves = normalizeSaves(raw.saves);

  return {
    ...(raw as unknown as Match),
    isMvp: Boolean(raw.is_mvp ?? raw.isMvp),
    goalsScored: (raw.goals_scored ?? raw.goalsScored ?? null) as number | null,
    goalsConceded: (raw.goals_conceded ?? raw.goalsConceded ?? null) as number | null,
    selfRating: (raw.self_rating ?? raw.selfRating ?? null) as number | null,
    matchType: normalizeMatchType(raw.match_type ?? raw.matchType),
    position: dbPosition ?? normalizePosition(local?.position) ?? "mid",
    saves: dbSaves ?? normalizeSaves(local?.saves),
  };
}

let cachedScoreColumnsSupported: boolean | null = null;
let cachedPositionColumnsSupported: boolean | null = null;

async function scoreColumnsSupported(): Promise<boolean> {
  if (cachedScoreColumnsSupported !== null) return cachedScoreColumnsSupported;

  const { error } = await supabase.from("matches").select("goals_scored, goals_conceded").limit(1);

  cachedScoreColumnsSupported = !error;
  return cachedScoreColumnsSupported;
}

async function positionColumnsSupported(): Promise<boolean> {
  if (cachedPositionColumnsSupported !== null) return cachedPositionColumnsSupported;

  const { error } = await supabase.from("matches").select("position, saves").limit(1);

  cachedPositionColumnsSupported = !error;
  return cachedPositionColumnsSupported;
}

async function requireAuthUserId(): Promise<string> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("Debes estar autenticado para realizar esta acción");
  }
  return user.id;
}

/**
 * Builds a strictly allowlisted DB payload for match inserts/updates so unexpected
 * properties from client objects can never be forwarded to Supabase.
 */
export function buildMatchWritePayload(
  req: CreateMatchRequest,
  supportsScore: boolean,
  supportsPosition: boolean,
) {
  const opponentRaw = typeof req.opponent === "string" ? req.opponent.trim().slice(0, 50) : "";
  const notesRaw = typeof req.notes === "string" ? req.notes.trim().slice(0, 100) : "";
  const formatVal =
    typeof req.format === "number" && [5, 7, 8, 11].includes(req.format) ? req.format : null;
  const resultVal =
    req.result === 1 || req.result === 0 || req.result === -1 ? req.result : null;
  const rawSelfRating = req.self_rating ?? req.selfRating;
  const selfRatingVal = clampNullableInt(rawSelfRating, 1, 10);

  const payload: Record<string, unknown> = {
    date: typeof req.date === "string" ? req.date.trim() : "",
    opponent: opponentRaw || null,
    format: formatVal,
    goals: clampNullableInt(req.goals, 0, 50),
    assists: clampNullableInt(req.assists, 0, 50),
    result: resultVal,
    is_mvp: Boolean(req.is_mvp ?? req.isMvp),
    self_rating: selfRatingVal,
    match_type: normalizeMatchType(req.match_type ?? req.matchType),
    notes: notesRaw || null,
  };

  const extras: LocalMatchExtras = {
    position: normalizePosition(req.position) ?? "mid",
    saves: req.position === "gk" ? normalizeSaves(req.saves) : null,
  };

  if (supportsScore) {
    payload.goals_scored = clampNullableInt(req.goals_scored ?? req.goalsScored, 0, 99);
    payload.goals_conceded = clampNullableInt(req.goals_conceded ?? req.goalsConceded, 0, 99);
  }

  if (supportsPosition) {
    payload.position = extras.position;
    payload.saves = extras.saves;
  }

  return { payload, extras };
}

export const matchesApi = {
  usesLocalPositionFallback: (): boolean => cachedPositionColumnsSupported === false,

  list: async (): Promise<Match[]> => {
    const userId = await requireAuthUserId();
    const { data, error } = await supabase
      .from("matches")
      .select("*")
      .eq("user_id", userId)
      .order("date", { ascending: false });

    if (error) {
      throw new Error(translateError(error.message));
    }

    const extrasMap = readLocalExtrasMap(userId);
    return (data || []).map((match: Record<string, unknown>) => hydrateMatch(match, extrasMap));
  },

  get: async (id: string): Promise<Match> => {
    const userId = await requireAuthUserId();
    const { data, error } = await supabase
      .from("matches")
      .select("*")
      .eq("id", id)
      .eq("user_id", userId)
      .single();

    if (error) {
      throw new Error(translateError(error.message));
    }

    if (!data) {
      throw new Error("Partido no encontrado");
    }

    const extrasMap = readLocalExtrasMap(userId);
    return hydrateMatch(data as Record<string, unknown>, extrasMap);
  },

  create: async (req: CreateMatchRequest): Promise<Match> => {
    const userId = await requireAuthUserId();
    const [supportsScore, supportsPosition] = await Promise.all([
      scoreColumnsSupported(),
      positionColumnsSupported(),
    ]);

    const { payload, extras } = buildMatchWritePayload(req, supportsScore, supportsPosition);
    payload.user_id = userId;

    const { data, error } = await supabase.from("matches").insert(payload).select().single();

    if (error) {
      throw new Error(translateError(error.message));
    }

    if (!data) {
      throw new Error("Error al crear partido");
    }

    const anyData = data as Record<string, unknown>;
    const createdId = String(anyData.id ?? "");
    if (!supportsPosition && createdId) {
      writeLocalExtras(userId, createdId, extras);
    }

    return hydrateMatch(anyData, readLocalExtrasMap(userId));
  },

  update: async (id: string, req: UpdateMatchRequest): Promise<Match> => {
    const userId = await requireAuthUserId();
    const [supportsScore, supportsPosition] = await Promise.all([
      scoreColumnsSupported(),
      positionColumnsSupported(),
    ]);

    const { payload, extras } = buildMatchWritePayload(req, supportsScore, supportsPosition);

    const { data, error } = await supabase
      .from("matches")
      .update(payload)
      .eq("id", id)
      .eq("user_id", userId)
      .select()
      .single();

    if (error) {
      throw new Error(translateError(error.message));
    }

    if (!data) {
      throw new Error("Error al actualizar partido");
    }

    if (!supportsPosition) {
      writeLocalExtras(userId, id, extras);
    }

    return hydrateMatch(data as Record<string, unknown>, readLocalExtrasMap(userId));
  },

  renameOpponent: async (fromName: string, toName: string): Promise<number> => {
    const from = fromName.trim();
    const to = toName.trim().slice(0, 50);
    if (!from || !to) {
      throw new Error("El nombre del rival es requerido");
    }

    const userId = await requireAuthUserId();
    const escaped = from.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
    const { data, error } = await supabase
      .from("matches")
      .update({ opponent: to })
      .eq("user_id", userId)
      .ilike("opponent", escaped)
      .select("id");

    if (error) {
      throw new Error(translateError(error.message));
    }

    return data?.length ?? 0;
  },

  remove: async (id: string): Promise<void> => {
    const userId = await requireAuthUserId();
    const { error } = await supabase
      .from("matches")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      throw new Error(translateError(error.message));
    }
    deleteLocalExtras(userId, id);
  },
};

export function resultLabel(result: number | null | undefined) {
  if (result === 1) return "Ganado";
  if (result === 0) return "Empatado";
  if (result === -1) return "Perdido";
  return "Sin resultado";
}

export function positionLabel(position: PlayerPosition | null | undefined): string {
  switch (position) {
    case "gk":
      return "Arquero";
    case "def":
      return "Defensor";
    case "mid":
      return "Mediocampista";
    case "fwd":
      return "Delantero";
    default:
      return "";
  }
}

export function positionEmoji(position: PlayerPosition | null | undefined): string {
  switch (position) {
    case "gk":
      return "🧤";
    case "def":
      return "🛡️";
    case "mid":
      return "⚙️";
    case "fwd":
      return "⚡";
    default:
      return "";
  }
}

export function isCleanSheet(match: Match): boolean {
  const ga = match.goalsConceded ?? match.goals_conceded;
  const gf = match.goalsScored ?? match.goals_scored;
  return typeof ga === "number" && typeof gf === "number" && ga === 0;
}
