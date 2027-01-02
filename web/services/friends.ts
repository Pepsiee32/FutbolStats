import { supabase } from "@/lib/supabase";
import type { PlayerPosition } from "@/services/matches";
import type { PreferredFoot } from "@/services/profile";
import { translateError } from "@/utils/errorTranslations";
import { sanitizeAvatarConfig, type PlayerAvatarConfig } from "@/utils/playerCard";

export type FriendRow = {
  friendship_id: string;
  user_id: string;
  display_name: string;
  jersey_number?: string | null;
  default_position?: PlayerPosition | null;
  avatar_config?: PlayerAvatarConfig | null;
  status: "pending" | "accepted";
  incoming: boolean;
};

export type PlayerHit = {
  id: string;
  display_name: string;
};

export type FriendInviteLink = {
  token: string;
  expiresAt: string | null;
};

export type FriendInvitePreview = {
  inviterName: string;
  expiresAt: string | null;
  isSelf: boolean;
  alreadyFriends: boolean;
  previewAvailable: boolean;
};

export type CompareSide = {
  side: "me" | "friend";
  display_name: string | null;
  jersey_number?: string | null;
  default_position?: PlayerPosition | null;
  preferred_foot?: PreferredFoot | null;
  avatar_config?: PlayerAvatarConfig | null;
  avg_rating?: number | null;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  win_rate: number;
  goals: number;
  assists: number;
  mvps: number;
  streak: number;
  saves: number;
  saves_matches: number;
  clean_sheets: number;
};

export type LeaderboardEntry = Omit<CompareSide, "side"> & {
  user_id: string;
  is_me: boolean;
};

export const SETUP_ERROR = "SETUP";

const INVITE_TOKEN_RE = /^[A-Za-z0-9_-]{8,128}$/;
const INVITE_NEXT_PATH_RE = /^\/invite\/[A-Za-z0-9_-]{8,128}$/;

export function isValidInviteToken(token: string | null | undefined): boolean {
  if (typeof token !== "string") return false;
  return INVITE_TOKEN_RE.test(token.trim());
}

export function sanitizeInviteNextPath(rawNext: string | null | undefined): string {
  if (typeof rawNext !== "string") return "/";
  const trimmed = rawNext.trim();
  if (!INVITE_NEXT_PATH_RE.test(trimmed)) return "/";
  return trimmed;
}

export function inviteNextPath() {
  if (typeof window === "undefined") return "/";
  const next = new URLSearchParams(window.location.search).get("next");
  return sanitizeInviteNextPath(next);
}

function isMissingFunction(error: { message?: string } | null) {
  if (!error?.message) return false;
  return /could not find the function/i.test(error.message) || /schema cache/i.test(error.message);
}

function raise(error: { message?: string; code?: string; details?: string } | null) {
  if (!error) return;
  console.error("[friendsApi] RPC error:", error);
  const msg = error.message ?? "";
  if (isMissingFunction(error)) {
    throw new Error(SETUP_ERROR);
  }
  throw new Error(translateError(msg));
}

function num(value: unknown) {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function parseOptionalPosition(val: unknown): PlayerPosition | null {
  if (val === "gk" || val === "def" || val === "mid" || val === "fwd") return val;
  return null;
}

function parseOptionalFoot(val: unknown): PreferredFoot | null {
  if (val === "right" || val === "left" || val === "both") return val;
  return null;
}

function parseOptionalAvatar(val: unknown): PlayerAvatarConfig | null {
  if (!val || typeof val !== "object" || Array.isArray(val)) return null;
  return sanitizeAvatarConfig(val);
}

export const friendsApi = {
  myName: async (): Promise<string | null> => {
    const { data, error } = await supabase.rpc("my_display_name");
    raise(error);
    return (data as string | null) ?? null;
  },

  setName: async (name: string): Promise<string> => {
    const { data, error } = await supabase.rpc("set_my_display_name", { p_name: name });
    raise(error);
    return (data as string) ?? name.trim();
  },

  list: async (): Promise<FriendRow[]> => {
    const { data, error } = await supabase.rpc("list_friendships");
    raise(error);
    return ((data as FriendRow[] | null) ?? []).map((row) => ({
      ...row,
      jersey_number: typeof row.jersey_number === "string" ? row.jersey_number : null,
      default_position: parseOptionalPosition(row.default_position),
      avatar_config: parseOptionalAvatar(row.avatar_config),
      incoming: Boolean(row.incoming),
      status: row.status === "accepted" ? "accepted" : "pending",
    }));
  },

  requestByEmail: async (email: string): Promise<void> => {
    const { error } = await supabase.rpc("send_friend_request_by_email", {
      p_email: email.trim(),
    });
    if (error) {
      // No revelar si el email existe o no cuando todavía corre la migración 007
      if (/no hay una cuenta con ese email/i.test(error.message ?? "")) {
        return;
      }
      raise(error);
    }
  },

  getLink: async (): Promise<FriendInviteLink> => {
    const { data, error } = await supabase.rpc("get_my_friend_link");
    if (!error && Array.isArray(data) && data.length > 0) {
      const row = data[0] as { token: string; expires_at?: string | null };
      return { token: String(row.token ?? ""), expiresAt: row.expires_at ?? null };
    }
    if (isMissingFunction(error)) {
      const { data: legacy, error: legacyErr } = await supabase.rpc("create_friend_link");
      raise(legacyErr);
      return { token: String(legacy ?? ""), expiresAt: null };
    }
    raise(error);
    return { token: "", expiresAt: null };
  },

  regenerateLink: async (): Promise<FriendInviteLink> => {
    const { data, error } = await supabase.rpc("regenerate_friend_link");
    if (!error && Array.isArray(data) && data.length > 0) {
      const row = data[0] as { token: string; expires_at?: string | null };
      return { token: String(row.token ?? ""), expiresAt: row.expires_at ?? null };
    }
    if (isMissingFunction(error)) {
      throw new Error(
        "No se pudo regenerar el link en este momento. Intentá de nuevo más tarde.",
      );
    }
    raise(error);
    return { token: "", expiresAt: null };
  },

  revokeLink: async (): Promise<void> => {
    const { error } = await supabase.rpc("revoke_friend_link");
    if (isMissingFunction(error)) {
      throw new Error("No se pudo desactivar el link en este momento. Intentá de nuevo más tarde.");
    }
    raise(error);
  },

  previewLink: async (token: string): Promise<FriendInvitePreview> => {
    const { data, error } = await supabase.rpc("preview_friend_invite", { p_token: token });
    if (!error && Array.isArray(data) && data.length > 0) {
      const row = data[0] as {
        inviter_name?: string | null;
        expires_at?: string | null;
        is_self?: boolean;
        already_friends?: boolean;
      };
      return {
        inviterName: row.inviter_name || "Un jugador de FutStats",
        expiresAt: row.expires_at ?? null,
        isSelf: Boolean(row.is_self),
        alreadyFriends: Boolean(row.already_friends),
        previewAvailable: true,
      };
    }
    if (isMissingFunction(error)) {
      return {
        inviterName: "un jugador de FutStats",
        expiresAt: null,
        isSelf: false,
        alreadyFriends: false,
        previewAvailable: false,
      };
    }
    raise(error);
    return {
      inviterName: "Un jugador de FutStats",
      expiresAt: null,
      isSelf: false,
      alreadyFriends: false,
      previewAvailable: false,
    };
  },

  acceptLink: async (token: string): Promise<string> => {
    const { data, error } = await supabase.rpc("accept_friend_link", { p_token: token });
    raise(error);
    return String(data ?? "Tu amigo");
  },

  respond: async (friendshipId: string, accept: boolean): Promise<void> => {
    const { error } = await supabase.rpc("respond_friend_request", {
      p_id: friendshipId,
      p_accept: accept,
    });
    raise(error);
  },

  remove: async (friendshipId: string): Promise<void> => {
    const { error } = await supabase.rpc("remove_friendship", { p_id: friendshipId });
    raise(error);
  },

  compare: async (
    friendId: string,
    season: number | "all",
    format: number | "all",
  ): Promise<CompareSide[]> => {
    const { data, error } = await supabase.rpc("compare_with_friend", {
      p_friend: friendId,
      p_season: season === "all" ? null : season,
      p_format: format === "all" ? null : format,
    });
    raise(error);
    return ((data as CompareSide[] | null) ?? []).map((row) => ({
      side: row.side === "friend" ? "friend" : "me",
      display_name: row.display_name,
      jersey_number: typeof row.jersey_number === "string" ? row.jersey_number : null,
      default_position: parseOptionalPosition(row.default_position),
      preferred_foot: parseOptionalFoot(row.preferred_foot),
      avatar_config: parseOptionalAvatar(row.avatar_config),
      avg_rating:
        typeof row.avg_rating === "number" && Number.isFinite(row.avg_rating)
          ? row.avg_rating
          : row.avg_rating !== null && row.avg_rating !== undefined && Number.isFinite(Number(row.avg_rating))
            ? Number(row.avg_rating)
            : null,
      played: num(row.played),
      wins: num(row.wins),
      draws: num(row.draws),
      losses: num(row.losses),
      win_rate: num(row.win_rate),
      goals: num(row.goals),
      assists: num(row.assists),
      mvps: num(row.mvps),
      streak: num(row.streak),
      saves: num(row.saves),
      saves_matches: num(row.saves_matches),
      clean_sheets: num(row.clean_sheets),
    }));
  },

  leaderboard: async (
    season: number | "all",
    format: number | "all",
    fallbackFriends: FriendRow[] = [],
  ): Promise<LeaderboardEntry[]> => {
    const { data, error } = await supabase.rpc("friends_leaderboard", {
      p_season: season === "all" ? null : season,
      p_format: format === "all" ? null : format,
    });

    if (!error) {
      return ((data as LeaderboardEntry[] | null) ?? []).map((row) => ({
        user_id: String(row.user_id ?? ""),
        is_me: Boolean(row.is_me),
        display_name: row.display_name,
        jersey_number: typeof row.jersey_number === "string" ? row.jersey_number : null,
        default_position: parseOptionalPosition(row.default_position),
        preferred_foot: parseOptionalFoot(row.preferred_foot),
        avatar_config: parseOptionalAvatar(row.avatar_config),
        avg_rating:
          typeof row.avg_rating === "number" && Number.isFinite(row.avg_rating)
            ? row.avg_rating
            : row.avg_rating !== null &&
                row.avg_rating !== undefined &&
                Number.isFinite(Number(row.avg_rating))
              ? Number(row.avg_rating)
              : null,
        played: num(row.played),
        wins: num(row.wins),
        draws: num(row.draws),
        losses: num(row.losses),
        win_rate: num(row.win_rate),
        goals: num(row.goals),
        assists: num(row.assists),
        mvps: num(row.mvps),
        streak: num(row.streak),
        saves: num(row.saves),
        saves_matches: num(row.saves_matches),
        clean_sheets: num(row.clean_sheets),
      }));
    }

    // Graceful fallback if migration 013 hasn't been executed yet: assemble from existing compare_with_friend RPC
    if (isMissingFunction(error)) {
      const accepted = fallbackFriends
        .filter((f) => f.status === "accepted")
        .slice(0, 20);
      if (accepted.length === 0) return [];

      const pairs = await Promise.all(
        accepted.map(async (friend) => {
          const sides = await friendsApi.compare(friend.user_id, season, format);
          return { friend, sides };
        }),
      );

      const entries: LeaderboardEntry[] = [];
      let meAdded = false;

      for (const { friend, sides } of pairs) {
        const meSide = sides.find((s) => s.side === "me");
        const friendSide = sides.find((s) => s.side === "friend");
        if (meSide && !meAdded) {
          meAdded = true;
          const { side: _s, ...rest } = meSide;
          void _s;
          entries.push({ ...rest, user_id: "me", is_me: true });
        }
        if (friendSide) {
          const { side: _s, ...rest } = friendSide;
          void _s;
          entries.push({
            ...rest,
            display_name: rest.display_name || friend.display_name,
            user_id: friend.user_id,
            is_me: false,
          });
        }
      }
      return entries;
    }

    raise(error);
    return [];
  },
};
