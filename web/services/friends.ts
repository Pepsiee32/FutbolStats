import { supabase } from "@/lib/supabase";
import { translateError } from "@/utils/errorTranslations";

export type FriendRow = {
  friendship_id: string;
  user_id: string;
  display_name: string;
  status: "pending" | "accepted";
  incoming: boolean;
};

export type PlayerHit = {
  id: string;
  display_name: string;
};

export type CompareSide = {
  side: "me" | "friend";
  display_name: string | null;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  win_rate: number;
  goals: number;
  assists: number;
  mvps: number;
  streak: number;
};

export const SETUP_ERROR = "SETUP";

export function inviteNextPath() {
  if (typeof window === "undefined") return "/";
  const next = new URLSearchParams(window.location.search).get("next") || "";
  if (!next.startsWith("/invite/") || next.startsWith("//") || next.includes("\\")) return "/";
  return next;
}

function raise(error: { message?: string } | null) {
  if (!error) return;
  const msg = error.message ?? "";
  if (/could not find the function/i.test(msg) || /schema cache/i.test(msg)) {
    throw new Error(SETUP_ERROR);
  }
  throw new Error(translateError(msg));
}

function num(value: unknown) {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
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

  search: async (query: string): Promise<PlayerHit[]> => {
    const { data, error } = await supabase.rpc("search_players", { p_query: query });
    raise(error);
    return (data as PlayerHit[] | null) ?? [];
  },

  list: async (): Promise<FriendRow[]> => {
    const { data, error } = await supabase.rpc("list_friendships");
    raise(error);
    return ((data as FriendRow[] | null) ?? []).map((row) => ({
      ...row,
      incoming: Boolean(row.incoming),
      status: row.status === "accepted" ? "accepted" : "pending",
    }));
  },

  requestByEmail: async (email: string): Promise<void> => {
    const { error } = await supabase.rpc("send_friend_request_by_email", { p_email: email });
    raise(error);
  },

  createLink: async (): Promise<string> => {
    const { data, error } = await supabase.rpc("create_friend_link");
    raise(error);
    return String(data ?? "");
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
    format: number | "all"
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
      played: num(row.played),
      wins: num(row.wins),
      draws: num(row.draws),
      losses: num(row.losses),
      win_rate: num(row.win_rate),
      goals: num(row.goals),
      assists: num(row.assists),
      mvps: num(row.mvps),
      streak: num(row.streak),
    }));
  },
};
