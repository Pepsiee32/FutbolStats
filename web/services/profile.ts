import { supabase } from "@/lib/supabase";
import { friendsApi, SETUP_ERROR } from "@/services/friends";
import type { MatchType, PlayerPosition } from "@/services/matches";
import { translateError } from "@/utils/errorTranslations";
import {
  DEFAULT_AVATAR_CONFIG,
  sanitizeAvatarConfig,
  type PlayerAvatarConfig,
} from "@/utils/playerCard";

export type PreferredFoot = "right" | "left" | "both" | "";

export type UserProfilePrefs = {
  displayName: string;
  jerseyNumber: string;
  preferredFoot: PreferredFoot;
  defaultFormat: number;
  defaultMatchType: MatchType;
  defaultPosition: PlayerPosition;
  defaultOpponent: string;
  avatar: PlayerAvatarConfig;
};

export const DEFAULT_PROFILE_PREFS: UserProfilePrefs = {
  displayName: "",
  jerseyNumber: "",
  preferredFoot: "",
  defaultFormat: 5,
  defaultMatchType: "friendly",
  defaultPosition: "mid",
  defaultOpponent: "",
  avatar: { ...DEFAULT_AVATAR_CONFIG },
};

function sanitizePrefs(raw: Partial<UserProfilePrefs> | null | undefined): UserProfilePrefs {
  const parsed = raw ?? {};
  return {
    displayName: typeof parsed.displayName === "string" ? parsed.displayName.trim() : "",
    jerseyNumber:
      typeof parsed.jerseyNumber === "string"
        ? parsed.jerseyNumber.replace(/\D/g, "").slice(0, 2)
        : "",
    preferredFoot:
      parsed.preferredFoot === "right" ||
      parsed.preferredFoot === "left" ||
      parsed.preferredFoot === "both"
        ? parsed.preferredFoot
        : "",
    defaultFormat:
      typeof parsed.defaultFormat === "number" && [5, 7, 8, 11].includes(parsed.defaultFormat)
        ? parsed.defaultFormat
        : 5,
    defaultMatchType:
      parsed.defaultMatchType === "friendly" ||
      parsed.defaultMatchType === "tournament" ||
      parsed.defaultMatchType === "cup"
        ? parsed.defaultMatchType
        : "friendly",
    defaultPosition:
      parsed.defaultPosition === "gk" ||
      parsed.defaultPosition === "def" ||
      parsed.defaultPosition === "mid" ||
      parsed.defaultPosition === "fwd"
        ? parsed.defaultPosition
        : "mid",
    defaultOpponent:
      typeof parsed.defaultOpponent === "string" ? parsed.defaultOpponent.trim().slice(0, 50) : "",
    avatar: sanitizeAvatarConfig(parsed.avatar),
  };
}

export function loadLocalProfilePrefs(userId: string): UserProfilePrefs {
  if (typeof window === "undefined") return { ...DEFAULT_PROFILE_PREFS, avatar: { ...DEFAULT_AVATAR_CONFIG } };
  try {
    const raw = window.localStorage.getItem(`futstats:profile:${userId}`);
    if (!raw) return { ...DEFAULT_PROFILE_PREFS, avatar: { ...DEFAULT_AVATAR_CONFIG } };
    return sanitizePrefs(JSON.parse(raw) as Partial<UserProfilePrefs>);
  } catch {
    return { ...DEFAULT_PROFILE_PREFS, avatar: { ...DEFAULT_AVATAR_CONFIG } };
  }
}

export function saveLocalProfilePrefs(userId: string, prefs: UserProfilePrefs) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`futstats:profile:${userId}`, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

export function loadLocalRivals(userId: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`futstats:rivals:${userId}`);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
  } catch {
    return [];
  }
}

export function saveLocalRivals(userId: string, rivals: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`futstats:rivals:${userId}`, JSON.stringify(rivals));
  } catch {
    // ignore storage errors
  }
}

function isMissingRpc(error: { message?: string } | null): boolean {
  if (!error?.message) return false;
  return /could not find the function/i.test(error.message) || /schema cache/i.test(error.message);
}

type RemoteProfileRow = {
  display_name: string | null;
  jersey_number: string | null;
  preferred_foot: string | null;
  default_format: number | null;
  default_match_type: string | null;
  default_position: string | null;
  default_opponent: string | null;
  saved_rivals?: string[] | null;
  avatar_config?: unknown;
};

export type LoadedProfile = {
  prefs: UserProfilePrefs;
  savedRivals: string[];
  cloudSynced: boolean;
};

export const profileApi = {
  load: async (userId: string): Promise<LoadedProfile> => {
    const localPrefs = loadLocalProfilePrefs(userId);
    const localRivals = loadLocalRivals(userId);

    const { data, error } = await supabase.rpc("get_my_profile");
    if (!error && Array.isArray(data) && data.length > 0) {
      const row = data[0] as RemoteProfileRow;
      const remoteHasAvatar = Boolean(
        row.avatar_config && typeof row.avatar_config === "object" && !Array.isArray(row.avatar_config),
      );
      const remotePrefs = sanitizePrefs({
        displayName: row.display_name ?? "",
        jerseyNumber: row.jersey_number ?? "",
        preferredFoot: (row.preferred_foot ?? "") as PreferredFoot,
        defaultFormat: Number(row.default_format ?? 5),
        defaultMatchType: (row.default_match_type ?? "friendly") as MatchType,
        defaultPosition: (row.default_position ?? "mid") as PlayerPosition,
        defaultOpponent: row.default_opponent ?? "",
        avatar: remoteHasAvatar
          ? sanitizeAvatarConfig(row.avatar_config, localPrefs.avatar)
          : localPrefs.avatar,
      });

      const remoteRivals = Array.isArray(row.saved_rivals)
        ? row.saved_rivals.filter((r) => typeof r === "string" && r.trim().length > 0)
        : [];

      // Merge local rivals into cloud if cloud is still empty on first migration
      let mergedRivals = remoteRivals;
      if (remoteRivals.length === 0 && localRivals.length > 0) {
        mergedRivals = localRivals;
        void supabase.rpc("set_my_saved_rivals", { p_rivals: localRivals });
      }

      saveLocalProfilePrefs(userId, remotePrefs);
      saveLocalRivals(userId, mergedRivals);
      return { prefs: remotePrefs, savedRivals: mergedRivals, cloudSynced: true };
    }

    if (!error && Array.isArray(data) && data.length === 0) {
      return { prefs: localPrefs, savedRivals: localRivals, cloudSynced: true };
    }

    // Fallback when migration 009 hasn't been executed yet
    if (isMissingRpc(error)) {
      if (!localPrefs.displayName) {
        try {
          const remoteName = await friendsApi.myName();
          if (remoteName) {
            localPrefs.displayName = remoteName;
            saveLocalProfilePrefs(userId, localPrefs);
          }
        } catch {
          // ignore
        }
      }
      return { prefs: localPrefs, savedRivals: localRivals, cloudSynced: false };
    }

    // Non-fatal fallback on transient read error
    return { prefs: localPrefs, savedRivals: localRivals, cloudSynced: false };
  },

  save: async (
    userId: string,
    next: UserProfilePrefs,
    previousDisplayName: string,
  ): Promise<{ prefs: UserProfilePrefs; cloudSynced: boolean }> => {
    const clean = sanitizePrefs({
      ...next,
      displayName: next.displayName.trim().replace(/\s+/g, " "),
    });

    const baseArgs = {
      p_display_name: clean.displayName || null,
      p_jersey_number: clean.jerseyNumber,
      p_preferred_foot: clean.preferredFoot,
      p_default_format: clean.defaultFormat,
      p_default_match_type: clean.defaultMatchType,
      p_default_position: clean.defaultPosition,
      p_default_opponent: clean.defaultOpponent,
    };

    // Try migration 012 RPC signature (with p_avatar_config) first
    let { data, error } = await supabase.rpc("update_my_profile", {
      ...baseArgs,
      p_avatar_config: clean.avatar,
    });

    // Backward-compatible fallback when migration 012 hasn't been executed yet
    if (error && isMissingRpc(error)) {
      const legacyRes = await supabase.rpc("update_my_profile", baseArgs);
      data = legacyRes.data;
      error = legacyRes.error;
    }

    if (!error) {
      const row = Array.isArray(data) && data.length > 0 ? (data[0] as RemoteProfileRow) : null;
      const remoteHasAvatar = Boolean(
        row?.avatar_config &&
          typeof row.avatar_config === "object" &&
          !Array.isArray(row.avatar_config),
      );
      const saved = row
        ? sanitizePrefs({
            displayName: row.display_name ?? "",
            jerseyNumber: row.jersey_number ?? "",
            preferredFoot: (row.preferred_foot ?? "") as PreferredFoot,
            defaultFormat: Number(row.default_format ?? clean.defaultFormat),
            defaultMatchType: (row.default_match_type ?? clean.defaultMatchType) as MatchType,
            defaultPosition: (row.default_position ?? clean.defaultPosition) as PlayerPosition,
            defaultOpponent: row.default_opponent ?? "",
            avatar: remoteHasAvatar
              ? sanitizeAvatarConfig(row.avatar_config, clean.avatar)
              : clean.avatar,
          })
        : clean;
      saveLocalProfilePrefs(userId, saved);
      return { prefs: saved, cloudSynced: true };
    }

    // If migration 009 is not installed yet, still sync display_name via 006 RPC and surface real errors!
    if (isMissingRpc(error)) {
      if (clean.displayName && clean.displayName !== previousDisplayName) {
        try {
          clean.displayName = await friendsApi.setName(clean.displayName);
        } catch (err: unknown) {
          if (!(err instanceof Error && err.message === SETUP_ERROR)) {
            throw err;
          }
        }
      }
      saveLocalProfilePrefs(userId, clean);
      return { prefs: clean, cloudSynced: false };
    }

    throw new Error(translateError(error.message));
  },

  saveRivals: async (userId: string, rivals: string[]): Promise<{ cloudSynced: boolean }> => {
    const clean = [...new Set(rivals.map((r) => r.trim().slice(0, 50)).filter(Boolean))];
    saveLocalRivals(userId, clean);

    const { error } = await supabase.rpc("set_my_saved_rivals", { p_rivals: clean });
    if (!error) return { cloudSynced: true };
    if (isMissingRpc(error)) return { cloudSynced: false };
    return { cloudSynced: false };
  },
};
