"use client";

import { useEffect, useState } from "react";
import {
  friendsApi,
  SETUP_ERROR,
  type CompareSide,
  type FriendRow,
  type LeaderboardEntry,
} from "@/services/friends";
import { positionLabel, type PlayerPosition } from "@/services/matches";
import type { PreferredFoot } from "@/services/profile";
import { fmtMatchDate } from "@/utils/dates";
import {
  computeCardFromAggregate,
  defaultAvatarFromSeed,
  getFriendComparisonMode,
  type PlayerAvatarConfig,
} from "@/utils/playerCard";
import ConfirmDialog from "./ConfirmDialog";
import FriendsLeaderboard from "./FriendsLeaderboard";
import {
  IconCheck,
  IconCopy,
  IconPlus,
  IconRefresh,
  IconTrash,
  IconTrophy,
  IconUsers,
} from "./Icons";
import PlayerAvatar from "./PlayerAvatar";
import PlayerCard from "./PlayerCard";

function perGame(total: number, played: number) {
  if (!played) return 0;
  return total / played;
}

function errorMessage(err: unknown, fallback: string) {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

function formatJersey(jersey?: string | null) {
  const clean = (jersey ?? "").replace(/\D/g, "").slice(0, 2);
  return clean ? `#${clean}` : "";
}

type FriendsPanelProps = {
  years: number[];
  myDisplayName: string;
  myJerseyNumber: string;
  myPosition: PlayerPosition;
  myPreferredFoot: PreferredFoot;
  myAvatar: PlayerAvatarConfig;
  onGoProfile: () => void;
};

export default function FriendsPanel({
  years,
  myDisplayName,
  myJerseyNumber,
  myPosition,
  myPreferredFoot,
  myAvatar,
  onGoProfile,
}: FriendsPanelProps) {
  const [setupMissing, setSetupMissing] = useState(false);
  const [remoteName, setRemoteName] = useState<string | null>(null);
  const [panelView, setPanelView] = useState<"ranking" | "h2h">("ranking");
  const [compareView, setCompareView] = useState<"bars" | "cards">("bars");
  const [email, setEmail] = useState("");
  const [inviteUrl, setInviteUrl] = useState("");
  const [inviteExpiresAt, setInviteExpiresAt] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [rows, setRows] = useState<FriendRow[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [season, setSeason] = useState<number | "all">("all");
  const [format, setFormat] = useState<number | "all">("all");
  const [rankingSeason, setRankingSeason] = useState<number | "all">(() => years[0] ?? "all");
  const [rankingFormat, setRankingFormat] = useState<number | "all">("all");
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);
  const [leaderboardLoaded, setLeaderboardLoaded] = useState(false);
  const [compare, setCompare] = useState<CompareSide[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Confirmation dialogs
  const [friendToDelete, setFriendToDelete] = useState<FriendRow | null>(null);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);

  async function reload() {
    const [myName, list] = await Promise.all([friendsApi.myName(), friendsApi.list()]);
    setRemoteName(myName);
    setRows(list);
    const acceptedList = list.filter((r) => r.status === "accepted");
    if (acceptedList.length === 0) {
      setLeaderboard([]);
      setLeaderboardLoaded(false);
    }
    setSelectedId((prev) => {
      if (prev && acceptedList.some((r) => r.user_id === prev)) return prev;
      return acceptedList[0]?.user_id ?? null;
    });
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [myName, list] = await Promise.all([friendsApi.myName(), friendsApi.list()]);
        if (cancelled) return;
        setRemoteName(myName);
        setRows(list);
        const firstAccepted = list.find((r) => r.status === "accepted");
        if (firstAccepted) setSelectedId(firstAccepted.user_id);
      } catch (e: unknown) {
        if (cancelled) return;
        const msg = errorMessage(e, "No se pudieron cargar los amigos");
        if (msg === SETUP_ERROR) setSetupMissing(true);
        else setError(msg);
      } finally {
        if (!cancelled) setLoadingFriends(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    (async () => {
      try {
        setComparing(true);
        setError(null);
        const data = await friendsApi.compare(selectedId, season, format);
        if (!cancelled) setCompare(data);
      } catch (e: unknown) {
        if (!cancelled) {
          setCompare(null);
          setError(errorMessage(e, "No se pudo comparar"));
        }
      } finally {
        if (!cancelled) setComparing(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedId, season, format]);

  const acceptedIdsKey = rows
    .filter((r) => r.status === "accepted")
    .map((r) => r.user_id)
    .sort()
    .join(",");

  useEffect(() => {
    if (!acceptedIdsKey || panelView !== "ranking") return;
    let cancelled = false;
    (async () => {
      try {
        setLoadingLeaderboard(true);
        setError(null);
        const data = await friendsApi.leaderboard(rankingSeason, rankingFormat, rows);
        if (!cancelled) setLeaderboard(data);
      } catch (e: unknown) {
        if (!cancelled) {
          setLeaderboard([]);
          setError(errorMessage(e, "No se pudo cargar el ranking"));
        }
      } finally {
        if (!cancelled) {
          setLoadingLeaderboard(false);
          setLeaderboardLoaded(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [acceptedIdsKey, panelView, rankingSeason, rankingFormat]);

  function handleSelectFriendFromRanking(friendUserId: string) {
    setSelectedId(friendUserId);
    setSeason(rankingSeason);
    setFormat(rankingFormat);
    setPanelView("h2h");
  }

  async function onInviteByEmail() {
    if (!email.trim() || busy) return;
    try {
      setBusy(true);
      setError(null);
      setNotice(null);
      await friendsApi.requestByEmail(email);
      setEmail("");
      await reload();
      setNotice("Si existe una cuenta con ese email, enviamos la solicitud.");
    } catch (e: unknown) {
      const msg = errorMessage(e, "No se pudo enviar la solicitud");
      if (msg === SETUP_ERROR) setSetupMissing(true);
      else setError(msg);
    } finally {
      setBusy(false);
    }
  }

  async function onCopyLink() {
    if (busy) return;
    try {
      setBusy(true);
      setError(null);
      setNotice(null);
      const { token, expiresAt } = await friendsApi.getLink();
      const url = `${window.location.origin}/invite/${token}`;
      setInviteUrl(url);
      setInviteExpiresAt(expiresAt);
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setNotice("Link de invitación copiado (válido por 7 días)");
      setTimeout(() => setCopiedLink(false), 2500);
    } catch (e: unknown) {
      const msg = errorMessage(e, "No se pudo copiar el link");
      if (msg === SETUP_ERROR) setSetupMissing(true);
      else setError(msg);
    } finally {
      setBusy(false);
    }
  }

  async function onConfirmRegenerateLink() {
    try {
      setBusy(true);
      setError(null);
      setNotice(null);
      const { token, expiresAt } = await friendsApi.regenerateLink();
      const url = `${window.location.origin}/invite/${token}`;
      setInviteUrl(url);
      setInviteExpiresAt(expiresAt);
      setConfirmRegenerate(false);
      try {
        await navigator.clipboard.writeText(url);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2500);
      } catch {
        // Clipboard might be blocked without direct gesture
      }
      setNotice("Link regenerado y copiado. El link anterior dejó de funcionar.");
    } catch (e: unknown) {
      setError(errorMessage(e, "No se pudo regenerar el link"));
      setConfirmRegenerate(false);
    } finally {
      setBusy(false);
    }
  }

  async function onRespond(id: string, accept: boolean) {
    try {
      setBusy(true);
      setError(null);
      setNotice(null);
      await friendsApi.respond(id, accept);
      await reload();
      setNotice(accept ? "Solicitud aceptada" : "Solicitud rechazada");
    } catch (e: unknown) {
      setError(errorMessage(e, "No se pudo responder"));
    } finally {
      setBusy(false);
    }
  }

  async function onConfirmRemoveFriend() {
    if (!friendToDelete) return;
    try {
      setBusy(true);
      setError(null);
      setNotice(null);
      const wasAccepted = friendToDelete.status === "accepted";
      await friendsApi.remove(friendToDelete.friendship_id);
      setFriendToDelete(null);
      await reload();
      setNotice(wasAccepted ? "Amigo eliminado" : "Solicitud cancelada");
    } catch (e: unknown) {
      setError(errorMessage(e, "No se pudo quitar"));
    } finally {
      setBusy(false);
    }
  }

  if (setupMissing) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Amigos
          </h2>
        </div>
        <div className="surface-card rounded-2xl p-6 max-w-2xl">
          <p className="text-sm font-semibold text-emerald-400 mb-2">Servicio no disponible</p>
          <p className="text-sm text-[#c7d3cc] leading-relaxed">
            La sección de amigos no está disponible en este momento. Probá recargando la pantalla en
            unos segundos.
          </p>
        </div>
      </div>
    );
  }

  const effectiveName = myDisplayName.trim() || remoteName || "";
  const accepted = rows.filter((r) => r.status === "accepted");
  const incoming = rows.filter((r) => r.status === "pending" && r.incoming);
  const outgoing = rows.filter((r) => r.status === "pending" && !r.incoming);
  const activeCompare = selectedId ? compare : null;
  const mine = activeCompare?.find((s) => s.side === "me");
  const theirs = activeCompare?.find((s) => s.side === "friend");
  const selected = accepted.find((r) => r.user_id === selectedId) ?? null;
  const myCompareLabel = effectiveName || mine?.display_name?.trim() || "Vos";
  const myJersey = formatJersey(myJerseyNumber || mine?.jersey_number);
  const friendJersey = formatJersey(theirs?.jersey_number || selected?.jersey_number);
  const myEffectivePos: PlayerPosition = mine?.default_position ?? myPosition;
  const friendEffectivePos: PlayerPosition =
    theirs?.default_position ?? selected?.default_position ?? "mid";
  const comparisonMode = getFriendComparisonMode(myEffectivePos, friendEffectivePos);

  const friendAvatar = selected
    ? (theirs?.avatar_config ?? selected.avatar_config ?? defaultAvatarFromSeed(selected.user_id))
    : null;
  const myCardMetrics = mine ? computeCardFromAggregate(mine, myEffectivePos) : null;
  const friendCardMetrics = theirs ? computeCardFromAggregate(theirs, friendEffectivePos) : null;

  const hasRatings =
    typeof mine?.avg_rating === "number" || typeof theirs?.avg_rating === "number";

  const comparisonMetrics =
    mine && theirs
      ? (() => {
          const base = [
            {
              label: "Partidos jugados",
              mine: mine.played,
              theirs: theirs.played,
              digits: 0,
              suffix: "",
              compare: false,
            },
            {
              label: "Efectividad",
              mine: mine.win_rate,
              theirs: theirs.win_rate,
              digits: 0,
              suffix: "%",
              compare: true,
            },
            ...(hasRatings
              ? [
                  {
                    label: "Puntaje promedio",
                    mine: mine.avg_rating ?? 0,
                    theirs: theirs.avg_rating ?? 0,
                    digits: 1,
                    suffix: "",
                    compare: true,
                  },
                ]
              : []),
          ];

          const tail = [
            {
              label: "Premios MVP",
              mine: mine.mvps,
              theirs: theirs.mvps,
              digits: 0,
              suffix: "",
              compare: true,
            },
            {
              label: "Racha actual",
              mine: mine.streak,
              theirs: theirs.streak,
              digits: 0,
              suffix: "",
              compare: true,
            },
          ];

          if (comparisonMode === "mixed") {
            return [...base, ...tail];
          }

          if (comparisonMode === "goalkeepers") {
            return [
              ...base,
              {
                label: "Atajadas totales",
                mine: mine.saves,
                theirs: theirs.saves,
                digits: 0,
                suffix: "",
                compare: true,
              },
              {
                label: "Atajadas por partido",
                mine: perGame(mine.saves, mine.saves_matches || mine.played),
                theirs: perGame(theirs.saves, theirs.saves_matches || theirs.played),
                digits: 1,
                suffix: "",
                compare: true,
              },
              {
                label: "Vallas invictas",
                mine: mine.clean_sheets,
                theirs: theirs.clean_sheets,
                digits: 0,
                suffix: "",
                compare: true,
              },
              {
                label: "% arcos en cero",
                mine: perGame(mine.clean_sheets * 100, mine.played),
                theirs: perGame(theirs.clean_sheets * 100, theirs.played),
                digits: 0,
                suffix: "%",
                compare: true,
              },
              ...tail,
            ];
          }

          return [
            ...base,
            {
              label: "Goles totales",
              mine: mine.goals,
              theirs: theirs.goals,
              digits: 0,
              suffix: "",
              compare: true,
            },
            {
              label: "Goles por partido",
              mine: perGame(mine.goals, mine.played),
              theirs: perGame(theirs.goals, theirs.played),
              digits: 2,
              suffix: "",
              compare: true,
            },
            {
              label: "Asistencias totales",
              mine: mine.assists,
              theirs: theirs.assists,
              digits: 0,
              suffix: "",
              compare: true,
            },
            {
              label: "Asistencias por partido",
              mine: perGame(mine.assists, mine.played),
              theirs: perGame(theirs.assists, theirs.played),
              digits: 2,
              suffix: "",
              compare: true,
            },
            ...tail,
          ];
        })()
      : [];

  const showRanking = accepted.length > 0 && panelView === "ranking";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Amigos y ranking
          </h2>
          <p className="text-sm text-[#8fa196] mt-1">
            Seguí la tabla de la temporada con tu grupo o compará números mano a mano.
          </p>
        </div>

        {accepted.length > 0 && (
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div
              role="tablist"
              aria-label="Vista de amigos"
              className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[#051a0d]/80 border border-white/[0.08] flex-1 sm:flex-none"
            >
              <button
                type="button"
                role="tab"
                aria-selected={showRanking}
                onClick={() => setPanelView("ranking")}
                className={`px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  showRanking
                    ? "bg-emerald-500 text-black"
                    : "text-[#8fa196] hover:text-white"
                }`}
              >
                <IconTrophy size={14} />
                <span>Ranking</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={!showRanking}
                onClick={() => setPanelView("h2h")}
                className={`px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                  !showRanking
                    ? "bg-emerald-500 text-black"
                    : "text-[#8fa196] hover:text-white"
                }`}
              >
                <IconUsers size={14} />
                <span>1 vs 1</span>
              </button>
            </div>

            {showRanking && (
              <button
                type="button"
                onClick={() => setPanelView("h2h")}
                className="h-10 sm:h-9 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs font-semibold text-[#d5e0d9] hover:text-white inline-flex items-center gap-1.5 transition-colors shrink-0 whitespace-nowrap cursor-pointer"
              >
                <IconPlus size={14} className="text-emerald-400" />
                <span>Invitar</span>
              </button>
            )}
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl px-4 py-3 bg-red-500/10 border border-red-500/30 text-sm text-red-300"
        >
          {error}
        </div>
      )}
      {notice && !error && (
        <div
          role="status"
          className="rounded-xl px-4 py-3 bg-emerald-500/10 border border-emerald-500/30 text-sm text-emerald-300"
        >
          {notice}
        </div>
      )}

      {showRanking && incoming.length > 0 && (
        <div className="rounded-2xl px-4 py-3 bg-emerald-500/[0.08] border border-emerald-500/30 flex items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-emerald-200">
            Tenés{" "}
            <span className="font-semibold text-white">
              {incoming.length}{" "}
              {incoming.length === 1 ? "solicitud pendiente" : "solicitudes pendientes"}
            </span>{" "}
            de amistad.
          </p>
          <button
            type="button"
            onClick={() => setPanelView("h2h")}
            className="h-8 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold transition-colors shrink-0 whitespace-nowrap cursor-pointer"
          >
            Revisar
          </button>
        </div>
      )}

      {loadingFriends ? (
        <div className="surface-card rounded-2xl p-10 text-center">
          <p className="text-sm text-[#8fa196]">Cargando amigos y ranking...</p>
        </div>
      ) : showRanking ? (
        <FriendsLeaderboard
          entries={leaderboard}
          loading={loadingLeaderboard || !leaderboardLoaded}
          years={years}
          season={rankingSeason}
          onSeasonChange={setRankingSeason}
          format={rankingFormat}
          onFormatChange={setRankingFormat}
          myDisplayName={effectiveName}
          myJerseyNumber={myJerseyNumber}
          myPosition={myPosition}
          myAvatar={myAvatar}
          onSelectFriend={handleSelectFriendFromRanking}
        />
      ) : (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column */}
        <div className="lg:col-span-5 space-y-6">
          {/* Unified Public Name banner -> links to Mi Perfil */}
          <div className="surface-card rounded-2xl px-5 py-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <PlayerAvatar config={myAvatar} size={42} showThemeRing />
              <div className="min-w-0">
                <p className="text-xs text-[#7c8f84]">Tu figurita pública</p>
                <p className="text-sm font-semibold text-white truncate mt-0.5">
                  {effectiveName || "Sin apodo configurado"}
                  {effectiveName && myJersey && (
                    <span className="font-mono-num text-emerald-400 ml-1.5">{myJersey}</span>
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onGoProfile}
              className="h-9 px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors shrink-0 cursor-pointer"
            >
              {effectiveName ? "Editar en Perfil" : "Configurar"}
            </button>
          </div>

          {/* Agregar amigos */}
          <div className="surface-card rounded-2xl p-5 space-y-3">
            <p className="text-xs font-semibold text-[#8fa196]">Invitar amigos</p>
            <div className="flex gap-2 min-w-0">
              <input
                type="email"
                value={email}
                placeholder="amigo@email.com"
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void onInviteByEmail();
                  }
                }}
                className="flex-1 min-w-0 h-11 bg-[#111a15] border border-white/[0.08] rounded-xl px-3.5 text-sm text-white outline-none focus:border-emerald-500"
                style={{ fontSize: "16px" }}
              />
              <button
                type="button"
                disabled={busy || !email.trim()}
                onClick={() => void onInviteByEmail()}
                className="h-11 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold transition-colors disabled:opacity-40 shrink-0"
              >
                Invitar
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void onCopyLink()}
                className="flex-1 h-11 rounded-xl bg-[#111a15] border border-white/[0.08] hover:border-white/20 text-xs font-semibold text-[#d5e0d9] inline-flex items-center justify-center gap-2 transition-colors"
              >
                {copiedLink ? (
                  <IconCheck size={15} className="text-emerald-400" />
                ) : (
                  <IconCopy size={15} />
                )}
                <span>{copiedLink ? "Link copiado" : "Copiar link de invitación"}</span>
              </button>

              <button
                type="button"
                disabled={busy}
                title="Revocar link anterior y generar uno nuevo"
                aria-label="Regenerar link de invitación"
                onClick={() => setConfirmRegenerate(true)}
                className="w-11 h-11 rounded-xl bg-[#111a15] border border-white/[0.08] hover:border-white/20 text-[#9eb0a5] hover:text-white flex items-center justify-center transition-colors shrink-0"
              >
                <IconRefresh size={15} />
              </button>
            </div>

            {inviteUrl && (
              <div className="space-y-1">
                <p className="font-mono-num text-[11px] text-[#7c8f84] break-all">{inviteUrl}</p>
                {inviteExpiresAt && (
                  <p className="text-[11px] text-[#6f8277]">
                    Vence el {fmtMatchDate(inviteExpiresAt)}. Podés regenerarlo cuando quieras.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Solicitudes entrantes */}
          {incoming.length > 0 && (
            <div className="surface-card rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
                <p className="text-xs font-semibold text-white">Solicitudes recibidas</p>
                <span className="font-mono-num text-xs text-emerald-400 font-semibold">
                  {incoming.length}
                </span>
              </div>
              <ul className="divide-y divide-white/[0.06]">
                {incoming.map((row) => {
                  const rowAvatar = row.avatar_config ?? defaultAvatarFromSeed(row.user_id);
                  return (
                    <li
                      key={row.friendship_id}
                      className="px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <PlayerAvatar config={rowAvatar} size={34} showThemeRing />
                        <span className="text-sm font-semibold text-white truncate min-w-0">
                          {row.display_name}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onRespond(row.friendship_id, true)}
                          className="h-9 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Aceptar
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onRespond(row.friendship_id, false)}
                          className="h-9 px-3 rounded-lg bg-white/5 hover:bg-red-500/15 text-[#c7d3cc] hover:text-red-300 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Rechazar
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Lista de amigos */}
          <div className="surface-card rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
              <p className="text-xs font-semibold text-white">Tus amigos</p>
              <span className="font-mono-num text-xs text-[#7c8f84]">{accepted.length}</span>
            </div>

            {accepted.length === 0 && outgoing.length === 0 ? (
              <p className="p-5 text-sm text-[#8fa196]">
                Todavía no agregaste a nadie. Invitá a un amigo por email o compartí tu link.
              </p>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {accepted.map((row) => {
                  const active = selectedId === row.user_id;
                  const rowAvatar = row.avatar_config ?? defaultAvatarFromSeed(row.user_id);
                  return (
                    <li
                      key={row.friendship_id}
                      className={`flex items-center justify-between gap-2.5 px-4 sm:px-5 py-3 transition-colors ${
                        active ? "bg-emerald-500/[0.08]" : "hover:bg-white/[0.02]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedId(row.user_id)}
                        className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
                      >
                        <PlayerAvatar config={rowAvatar} size={38} showThemeRing />
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-semibold truncate ${
                              active ? "text-emerald-300" : "text-white"
                            }`}
                          >
                            {row.display_name}
                            {formatJersey(row.jersey_number) && (
                              <span className="font-mono-num text-xs text-[#8fa196] ml-1.5">
                                {formatJersey(row.jersey_number)}
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-[#7c8f84] mt-0.5">
                            {active ? "Comparando ahora" : "Tocá para comparar"}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={`Quitar a ${row.display_name}`}
                        onClick={() => setFriendToDelete(row)}
                        className="w-9 h-9 rounded-lg text-[#7c8f84] hover:text-red-400 hover:bg-red-500/10 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                      >
                        <IconTrash size={14} />
                      </button>
                    </li>
                  );
                })}

                {outgoing.map((row) => {
                  const rowAvatar = row.avatar_config ?? defaultAvatarFromSeed(row.user_id);
                  return (
                    <li
                      key={row.friendship_id}
                      className="px-4 sm:px-5 py-3 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <PlayerAvatar config={rowAvatar} size={34} />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#c7d3cc] truncate">
                            {row.display_name}
                          </p>
                          <p className="text-xs text-[#6f8277]">Solicitud enviada</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setFriendToDelete(row)}
                        className="text-xs font-semibold text-[#8fa196] hover:text-red-300 px-2 py-1 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Right Column: Head-to-Head Comparison Board */}
        <div className="lg:col-span-7">
          {!selected ? (
            <div className="surface-card rounded-2xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mx-auto text-[#7c8f84]">
                <IconUsers size={22} />
              </div>
              <h3 className="font-display text-2xl font-bold text-white">Compará tus números</h3>
              <p className="text-sm text-[#8fa196] max-w-md mx-auto">
                Cuando tengas un amigo aceptado, elegilo de la lista para ver su mano a mano en
                efectividad, goles, asistencias, MVPs y racha.
              </p>
            </div>
          ) : (
            <div className="surface-card rounded-2xl p-4 sm:p-7 space-y-6">
              {/* Header & Filters */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#8fa196]">Comparativa mano a mano</p>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold text-white mt-0.5 flex flex-wrap items-baseline gap-x-1.5">
                    <span>
                      {myCompareLabel}
                      {myJersey && (
                        <span className="font-mono-num text-lg sm:text-xl text-[#a3b8ab] ml-1">
                          {myJersey}
                        </span>
                      )}
                    </span>
                    <span className="text-[#5e7066] mx-0.5">vs</span>
                    <span className="text-emerald-400">
                      {selected.display_name}
                      {friendJersey && (
                        <span className="font-mono-num text-lg sm:text-xl text-emerald-300/80 ml-1">
                          {friendJersey}
                        </span>
                      )}
                    </span>
                  </h3>
                </div>

                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 w-full sm:w-auto">
                  <div className="grid grid-cols-5 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[#051a0d]/80 border border-white/[0.08] w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => setFormat("all")}
                      className={`px-2 sm:px-2.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-colors text-center ${
                        format === "all"
                          ? "bg-emerald-500 text-black"
                          : "text-[#8fa196] hover:text-white"
                      }`}
                    >
                      Global
                    </button>
                    {[5, 7, 8, 11].map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setFormat(f)}
                        className={`px-2 sm:px-2.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-colors text-center ${
                          format === f
                            ? "bg-emerald-500 text-black"
                            : "text-[#8fa196] hover:text-white"
                        }`}
                      >
                        F{f}
                      </button>
                    ))}
                  </div>

                  <select
                    aria-label="Temporada de comparación"
                    value={String(season)}
                    onChange={(e) =>
                      setSeason(e.target.value === "all" ? "all" : Number(e.target.value))
                    }
                    className="h-10 sm:h-9 px-3 rounded-xl text-xs font-semibold border border-white/[0.08] outline-none focus:border-emerald-500 w-full sm:w-auto"
                  >
                    <option value="all">Todas las temporadas</option>
                    {years.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {comparing && (
                <p className="text-sm text-[#8fa196] py-6 text-center">
                  Calculando estadísticas...
                </p>
              )}

              {!comparing && mine && theirs && (
                <>
                  {/* Mode switch: Números | Figuritas */}
                  <div className="flex items-center justify-between gap-3">
                    <div
                      role="tablist"
                      aria-label="Modo de comparación"
                      className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#051a0d]/80 border border-white/[0.08]"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={compareView === "bars"}
                        onClick={() => setCompareView("bars")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          compareView === "bars"
                            ? "bg-emerald-500 text-black"
                            : "text-[#8fa196] hover:text-white"
                        }`}
                      >
                        Números
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={compareView === "cards"}
                        onClick={() => setCompareView("cards")}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          compareView === "cards"
                            ? "bg-emerald-500 text-black"
                            : "text-[#8fa196] hover:text-white"
                        }`}
                      >
                        Figuritas
                      </button>
                    </div>
                    {myCardMetrics && friendCardMetrics && (
                      <p className="font-mono-num text-xs text-[#8fa196] hidden sm:block">
                        OVR {myCardMetrics.ovr ?? "--"} vs {friendCardMetrics.ovr ?? "--"}
                      </p>
                    )}
                  </div>

                  {compareView === "cards" && friendAvatar && myCardMetrics && friendCardMetrics ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 items-start">
                      <div className="space-y-2 text-center">
                        <PlayerCard
                          displayName={myCompareLabel}
                          jerseyNumber={myJerseyNumber || mine.jersey_number}
                          position={mine.default_position ?? myPosition}
                          preferredFoot={mine.preferred_foot ?? myPreferredFoot}
                          avatar={myAvatar}
                          metrics={myCardMetrics}
                          compact
                        />
                      </div>
                      <div className="space-y-2 text-center">
                        <PlayerCard
                          displayName={selected.display_name}
                          jerseyNumber={theirs.jersey_number || selected.jersey_number}
                          position={theirs.default_position ?? selected.default_position ?? "mid"}
                          preferredFoot={theirs.preferred_foot ?? ""}
                          avatar={friendAvatar}
                          metrics={friendCardMetrics}
                          compact
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Top V-E-D Scoreboard with Mini Avatars */}
                      <div className="grid grid-cols-2 gap-3 sm:gap-4 pb-5 sm:pb-6 border-b border-white/[0.08]">
                        <div className="min-w-0 flex items-center gap-3">
                          <PlayerAvatar config={myAvatar} size={46} showThemeRing className="hidden sm:block" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#8fa196] truncate">
                              {myCompareLabel}
                              {myJersey && (
                                <span className="font-mono-num text-[#6f8277] ml-1">{myJersey}</span>
                              )}
                            </p>
                            <p className="font-mono-num text-2xl sm:text-3xl font-bold text-white mt-1">
                              {mine.win_rate.toFixed(0)}%
                            </p>
                            <p className="font-mono-num text-[11px] sm:text-xs text-[#7c8f84] mt-0.5">
                              {mine.wins}V · {mine.draws}E · {mine.losses}D ({mine.played} PJ)
                            </p>
                          </div>
                        </div>

                        <div className="min-w-0 flex items-center justify-end gap-3 text-right">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-[#8fa196] truncate">
                              {selected.display_name}
                              {friendJersey && (
                                <span className="font-mono-num text-emerald-400/80 ml-1">
                                  {friendJersey}
                                </span>
                              )}
                            </p>
                            <p className="font-mono-num text-2xl sm:text-3xl font-bold text-white mt-1">
                              {theirs.win_rate.toFixed(0)}%
                            </p>
                            <p className="font-mono-num text-[11px] sm:text-xs text-[#7c8f84] mt-0.5">
                              {theirs.wins}V · {theirs.draws}E · {theirs.losses}D ({theirs.played} PJ)
                            </p>
                          </div>
                          {friendAvatar && (
                            <PlayerAvatar
                              config={friendAvatar}
                              size={46}
                              showThemeRing
                              className="hidden sm:block"
                            />
                          )}
                        </div>
                      </div>

                      {/* Comparative Bars */}
                      <div className="space-y-4">
                        {comparisonMetrics.map((m) => {
                          const maxVal = Math.max(m.mine, m.theirs, 0.01);
                          const mineWidth = Math.max(4, (m.mine / maxVal) * 100);
                          const theirsWidth = Math.max(4, (m.theirs / maxVal) * 100);
                          const mineAhead = m.compare && m.mine > m.theirs;
                          const theirsAhead = m.compare && m.theirs > m.mine;

                          return (
                            <div key={m.label} className="space-y-1.5">
                              <div className="grid grid-cols-[auto_1fr_auto] items-baseline gap-2 sm:gap-3">
                                <span
                                  className={`font-mono-num text-xs sm:text-sm font-bold whitespace-nowrap ${
                                    mineAhead ? "text-emerald-400" : "text-white"
                                  }`}
                                >
                                  {m.mine.toFixed(m.digits)}
                                  {m.suffix}
                                </span>
                                <span className="text-[11px] sm:text-xs font-medium text-[#8fa196] text-center leading-tight">
                                  {m.label}
                                </span>
                                <span
                                  className={`font-mono-num text-xs sm:text-sm font-bold text-right whitespace-nowrap ${
                                    theirsAhead ? "text-emerald-400" : "text-white"
                                  }`}
                                >
                                  {m.theirs.toFixed(m.digits)}
                                  {m.suffix}
                                </span>
                              </div>

                              <div className="grid grid-cols-2 gap-1.5 h-2">
                                <div className="bg-white/[0.05] rounded-l-full overflow-hidden flex justify-end">
                                  <div
                                    className={`h-full rounded-l-full ${
                                      mineAhead ? "bg-emerald-500" : "bg-[#55695f]"
                                    }`}
                                    style={{ width: `${m.mine === 0 ? 0 : mineWidth}%` }}
                                  />
                                </div>
                                <div className="bg-white/[0.05] rounded-r-full overflow-hidden">
                                  <div
                                    className={`h-full rounded-r-full ${
                                      theirsAhead ? "bg-emerald-500" : "bg-[#55695f]"
                                    }`}
                                    style={{ width: `${m.theirs === 0 ? 0 : theirsWidth}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      {/* Mixed matchup (Outfield vs Goalkeeper): fair role-specific summary */}
                      {comparisonMode === "mixed" && (
                        <div className="pt-5 border-t border-white/[0.08] space-y-3">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="text-xs font-semibold text-white">Especialidad por puesto</p>
                            <p className="text-[11px] text-[#7c8f84]">
                              {positionLabel(myEffectivePos)} vs {positionLabel(friendEffectivePos)}
                            </p>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {[
                              {
                                key: "me",
                                name: myCompareLabel,
                                pos: myEffectivePos,
                                side: mine,
                                accent: "text-white",
                              },
                              {
                                key: "friend",
                                name: selected.display_name,
                                pos: friendEffectivePos,
                                side: theirs,
                                accent: "text-emerald-300",
                              },
                            ].map((entry) => {
                              const isGk = entry.pos === "gk";
                              return (
                                <div
                                  key={entry.key}
                                  className="pt-3 border-t border-white/[0.06] space-y-2"
                                >
                                  <div className="flex items-baseline justify-between gap-2">
                                    <span className={`text-xs font-semibold truncate ${entry.accent}`}>
                                      {entry.name}
                                    </span>
                                    <span className="text-[11px] text-[#7c8f84] shrink-0">
                                      {positionLabel(entry.pos)}
                                    </span>
                                  </div>

                                  {isGk ? (
                                    <div className="grid grid-cols-3 gap-2 font-mono-num">
                                      <div>
                                        <p className="text-sm font-bold text-white">
                                          {entry.side.saves}
                                        </p>
                                        <p className="text-[11px] text-[#7c8f84]">Atajadas</p>
                                      </div>
                                      <div>
                                        <p className="text-sm font-bold text-white">
                                          {perGame(
                                            entry.side.saves,
                                            entry.side.saves_matches || entry.side.played,
                                          ).toFixed(1)}
                                        </p>
                                        <p className="text-[11px] text-[#7c8f84]">Ataj./PJ</p>
                                      </div>
                                      <div>
                                        <p className="text-sm font-bold text-emerald-400">
                                          {entry.side.clean_sheets}
                                        </p>
                                        <p className="text-[11px] text-[#7c8f84]">Arcos en 0</p>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="grid grid-cols-3 gap-2 font-mono-num">
                                      <div>
                                        <p className="text-sm font-bold text-white">
                                          {entry.side.goals}
                                        </p>
                                        <p className="text-[11px] text-[#7c8f84]">Goles</p>
                                      </div>
                                      <div>
                                        <p className="text-sm font-bold text-white">
                                          {entry.side.assists}
                                        </p>
                                        <p className="text-[11px] text-[#7c8f84]">Asist.</p>
                                      </div>
                                      <div>
                                        <p className="text-sm font-bold text-emerald-400">
                                          {perGame(
                                            entry.side.goals + entry.side.assists,
                                            entry.side.played,
                                          ).toFixed(2)}
                                        </p>
                                        <p className="text-[11px] text-[#7c8f84]">G+A / PJ</p>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
      )}

      <ConfirmDialog
        open={Boolean(friendToDelete)}
        title={
          friendToDelete?.status === "accepted"
            ? `¿Eliminar a ${friendToDelete.display_name}?`
            : "Cancelar solicitud"
        }
        description={
          friendToDelete?.status === "accepted"
            ? `Dejarás de ver las estadísticas de ${friendToDelete.display_name} en tu comparativa. Podés volver a invitarlo más adelante.`
            : `Se cancelará la solicitud pendiente enviada a ${friendToDelete?.display_name ?? "este usuario"}.`
        }
        confirmLabel={friendToDelete?.status === "accepted" ? "Eliminar amigo" : "Cancelar solicitud"}
        variant="danger"
        busy={busy}
        onConfirm={onConfirmRemoveFriend}
        onCancel={() => setFriendToDelete(null)}
      />

      <ConfirmDialog
        open={confirmRegenerate}
        title="Regenerar link de invitación"
        description="El enlace anterior dejará de funcionar de inmediato y se generará uno nuevo válido por 7 días."
        confirmLabel="Regenerar link"
        busy={busy}
        onConfirm={onConfirmRegenerateLink}
        onCancel={() => setConfirmRegenerate(false)}
      />
    </div>
  );
}
