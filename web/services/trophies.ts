import { supabase } from "@/lib/supabase";
import { translateError } from "@/utils/errorTranslations";
import {
  normalizeTrophyCompetition,
  normalizeTrophyName,
  normalizeTrophyStyle,
  normalizeTrophyYear,
  type TrophyCompetitionType,
  type TrophyStyleId,
} from "@/utils/trophies";

export type Trophy = {
  id: string;
  user_id?: string;
  match_id: string | null;
  name: string;
  style: TrophyStyleId;
  year: number;
  competition_type: TrophyCompetitionType;
  opponent: string | null;
  score_label: string | null;
  match_date: string | null;
  notes: string | null;
  created_at?: string;
};

export type TrophyInput = {
  match_id?: string | null;
  name: string;
  style: TrophyStyleId;
  year: number;
  competition_type: TrophyCompetitionType;
  opponent?: string | null;
  score_label?: string | null;
  match_date?: string | null;
  notes?: string | null;
};

function localTrophiesKey(userId: string) {
  return `futstats:trophies:v1:${userId}`;
}

function readLocalTrophies(userId: string): Trophy[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(localTrophiesKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((row) => hydrateTrophy(row as Record<string, unknown>));
  } catch {
    return [];
  }
}

function writeLocalTrophies(userId: string, list: Trophy[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(localTrophiesKey(userId), JSON.stringify(list));
  } catch {
    // ignore storage quota errors
  }
}

export function clearLocalTrophies(userId?: string | null) {
  if (typeof window === "undefined" || !userId) return;
  try {
    window.localStorage.removeItem(localTrophiesKey(userId));
  } catch {
    // ignore
  }
}

function hydrateTrophy(raw: Record<string, unknown>): Trophy {
  return {
    id: String(raw.id ?? ""),
    user_id: typeof raw.user_id === "string" ? raw.user_id : undefined,
    match_id: typeof raw.match_id === "string" && raw.match_id ? raw.match_id : null,
    name: normalizeTrophyName(typeof raw.name === "string" ? raw.name : "") || "Torneo",
    style: normalizeTrophyStyle(raw.style),
    year: normalizeTrophyYear(raw.year),
    competition_type: normalizeTrophyCompetition(raw.competition_type),
    opponent: typeof raw.opponent === "string" && raw.opponent.trim() ? raw.opponent.trim() : null,
    score_label:
      typeof raw.score_label === "string" && raw.score_label.trim() ? raw.score_label.trim() : null,
    match_date:
      typeof raw.match_date === "string" && raw.match_date.trim() ? raw.match_date.trim() : null,
    notes: typeof raw.notes === "string" && raw.notes.trim() ? raw.notes.trim() : null,
    created_at: typeof raw.created_at === "string" ? raw.created_at : undefined,
  };
}

function isMissingTableError(error: { message?: string; code?: string } | null): boolean {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "PGRST205") return true;
  return /relation.*trophies.*does not exist|could not find the table.*trophies|schema cache/i.test(
    error.message ?? "",
  );
}

export function buildTrophyWritePayload(input: TrophyInput) {
  const cleanName = normalizeTrophyName(input.name);
  if (cleanName.length < 2) {
    throw new Error("Ingresá un nombre para el trofeo (mínimo 2 caracteres)");
  }
  const opponentClean =
    typeof input.opponent === "string" ? input.opponent.trim().slice(0, 50) : "";
  const scoreClean =
    typeof input.score_label === "string" ? input.score_label.trim().slice(0, 20) : "";
  const matchDateClean =
    typeof input.match_date === "string" ? input.match_date.trim().slice(0, 32) : "";
  const notesClean = typeof input.notes === "string" ? input.notes.trim().slice(0, 100) : "";

  return {
    match_id: input.match_id ?? null,
    name: cleanName,
    style: normalizeTrophyStyle(input.style),
    year: normalizeTrophyYear(input.year),
    competition_type: normalizeTrophyCompetition(input.competition_type),
    opponent: opponentClean || null,
    score_label: scoreClean || null,
    match_date: matchDateClean || null,
    notes: notesClean || null,
  };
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

function generateLocalId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `local-trophy-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

let cachedTableSupported: boolean | null = null;

export const trophiesApi = {
  usesLocalFallback: (): boolean => cachedTableSupported === false,

  list: async (): Promise<Trophy[]> => {
    const userId = await requireAuthUserId();
    const { data, error } = await supabase
      .from("trophies")
      .select("*")
      .eq("user_id", userId)
      .order("year", { ascending: false })
      .order("created_at", { ascending: false });

    if (!error) {
      cachedTableSupported = true;
      const remote = ((data ?? []) as Array<Record<string, unknown>>).map(hydrateTrophy);
      writeLocalTrophies(userId, remote);
      return remote;
    }

    if (isMissingTableError(error)) {
      cachedTableSupported = false;
      return readLocalTrophies(userId);
    }

    throw new Error(translateError(error.message));
  },

  create: async (input: TrophyInput): Promise<Trophy> => {
    const userId = await requireAuthUserId();
    const payload = buildTrophyWritePayload(input);

    if (cachedTableSupported !== false) {
      const { data, error } = await supabase
        .from("trophies")
        .insert({ ...payload, user_id: userId })
        .select("*")
        .single();

      if (!error && data) {
        cachedTableSupported = true;
        const created = hydrateTrophy(data as Record<string, unknown>);
        const current = readLocalTrophies(userId).filter((t) => t.id !== created.id);
        writeLocalTrophies(userId, [created, ...current]);
        return created;
      }

      if (!isMissingTableError(error)) {
        throw new Error(translateError(error?.message ?? "No se pudo guardar el trofeo"));
      }
      cachedTableSupported = false;
    }

    const created: Trophy = {
      id: generateLocalId(),
      user_id: userId,
      ...payload,
      created_at: new Date().toISOString(),
    };
    const current = readLocalTrophies(userId);
    writeLocalTrophies(userId, [created, ...current]);
    return created;
  },

  update: async (id: string, input: TrophyInput): Promise<Trophy> => {
    const userId = await requireAuthUserId();
    const payload = buildTrophyWritePayload(input);

    if (cachedTableSupported !== false) {
      const { data, error } = await supabase
        .from("trophies")
        .update({ ...payload, updated_at: new Date().toISOString() })
        .eq("id", id)
        .eq("user_id", userId)
        .select("*")
        .single();

      if (!error && data) {
        cachedTableSupported = true;
        const updated = hydrateTrophy(data as Record<string, unknown>);
        const current = readLocalTrophies(userId).map((t) => (t.id === id ? updated : t));
        writeLocalTrophies(userId, current);
        return updated;
      }

      if (!isMissingTableError(error)) {
        throw new Error(translateError(error?.message ?? "No se pudo actualizar el trofeo"));
      }
      cachedTableSupported = false;
    }

    const current = readLocalTrophies(userId);
    const existing = current.find((t) => t.id === id);
    const updated: Trophy = {
      id,
      user_id: userId,
      created_at: existing?.created_at ?? new Date().toISOString(),
      ...payload,
    };
    const next = existing ? current.map((t) => (t.id === id ? updated : t)) : [updated, ...current];
    writeLocalTrophies(userId, next);
    return updated;
  },

  upsertForMatch: async (
    matchId: string,
    input: Omit<TrophyInput, "match_id">,
  ): Promise<Trophy> => {
    const userId = await requireAuthUserId();
    buildTrophyWritePayload({ ...input, match_id: matchId });

    if (cachedTableSupported !== false) {
      const { data: existing } = await supabase
        .from("trophies")
        .select("id")
        .eq("user_id", userId)
        .eq("match_id", matchId)
        .maybeSingle();

      if (existing?.id) {
        return trophiesApi.update(String(existing.id), { ...input, match_id: matchId });
      }
      return trophiesApi.create({ ...input, match_id: matchId });
    }

    const current = readLocalTrophies(userId);
    const existing = current.find((t) => t.match_id === matchId);
    if (existing) {
      return trophiesApi.update(existing.id, { ...input, match_id: matchId });
    }
    return trophiesApi.create({ ...input, match_id: matchId });
  },

  removeForMatch: async (matchId: string): Promise<void> => {
    const userId = await requireAuthUserId();

    if (cachedTableSupported !== false) {
      const { error } = await supabase
        .from("trophies")
        .delete()
        .eq("user_id", userId)
        .eq("match_id", matchId);

      if (!error) {
        cachedTableSupported = true;
      } else if (isMissingTableError(error)) {
        cachedTableSupported = false;
      } else {
        throw new Error(translateError(error.message));
      }
    }

    const next = readLocalTrophies(userId).filter((t) => t.match_id !== matchId);
    writeLocalTrophies(userId, next);
  },

  remove: async (id: string): Promise<void> => {
    const userId = await requireAuthUserId();

    if (cachedTableSupported !== false) {
      const { error } = await supabase
        .from("trophies")
        .delete()
        .eq("id", id)
        .eq("user_id", userId);

      if (!error) {
        cachedTableSupported = true;
      } else if (isMissingTableError(error)) {
        cachedTableSupported = false;
      } else {
        throw new Error(translateError(error.message));
      }
    }

    const next = readLocalTrophies(userId).filter((t) => t.id !== id);
    writeLocalTrophies(userId, next);
  },
};
