"use client";

import { useMemo, useState } from "react";
import type { LeaderboardEntry } from "@/services/friends";
import type { PlayerPosition } from "@/services/matches";
import {
  computeSeasonLeaders,
  DEFAULT_LEADERBOARD_METRIC,
  enrichLeaderboardEntries,
  formatPrimaryLeaderboardValue,
  LEADERBOARD_METRICS,
  LEADERBOARD_MIN_WINRATE_MATCHES,
  sortLeaderboard,
  type LeaderboardMetric,
  type RankedLeaderboardRow,
  type SeasonLeaderHighlight,
} from "@/utils/friendsLeaderboard";
import {
  defaultAvatarFromSeed,
  positionShortCode,
  type PlayerAvatarConfig,
} from "@/utils/playerCard";
import { IconChevronRight, IconTrophy } from "./Icons";
import PlayerAvatar from "./PlayerAvatar";

type FriendsLeaderboardProps = {
  entries: LeaderboardEntry[];
  loading: boolean;
  years: number[];
  season: number | "all";
  onSeasonChange: (season: number | "all") => void;
  format: number | "all";
  onFormatChange: (format: number | "all") => void;
  myDisplayName: string;
  myJerseyNumber: string;
  myPosition: PlayerPosition;
  myAvatar: PlayerAvatarConfig;
  onSelectFriend: (friendUserId: string) => void;
};

function formatJersey(jersey?: string | null) {
  const clean = (jersey ?? "").replace(/\D/g, "").slice(0, 2);
  return clean ? `#${clean}` : "";
}

function formatScopeLabel(format: number | "all") {
  return format === "all" ? "Todos los formatos" : `Fútbol ${format}`;
}

function rankTextClass(rank: number | null) {
  if (rank === 1) return "text-amber-300";
  if (rank === 2) return "text-slate-200";
  if (rank === 3) return "text-amber-500/90";
  if (rank === null) return "text-[#5e7066]";
  return "text-[#8fa196]";
}

function metricHeaderLabel(metric: LeaderboardMetric) {
  switch (metric) {
    case "goals":
      return "Goles";
    case "assists":
      return "Asist.";
    case "win_rate":
      return "% Vict.";
    case "mvps":
      return "MVPs";
    case "ovr":
      return "Media";
    case "played":
      return "Partidos";
  }
}

function mobileSecondaryLine(row: RankedLeaderboardRow, metric: LeaderboardMetric) {
  const e = row.entry;
  if (metric === "win_rate" && !row.qualified) {
    return `${e.played} PJ · Mín. ${LEADERBOARD_MIN_WINRATE_MATCHES} PJ`;
  }
  const parts: string[] = [];
  if (metric !== "played") parts.push(`${e.played} PJ`);
  if (metric !== "goals") parts.push(`${e.goals}G`);
  if (metric !== "assists") parts.push(`${e.assists}A`);
  if (metric !== "win_rate") parts.push(`${Math.round(e.win_rate)}% V`);
  if (metric !== "ovr" && row.ovr !== null) parts.push(`${row.ovr} OVR`);
  return parts.slice(0, 3).join(" · ");
}

export default function FriendsLeaderboard({
  entries,
  loading,
  years,
  season,
  onSeasonChange,
  format,
  onFormatChange,
  myDisplayName,
  myJerseyNumber,
  myPosition,
  myAvatar,
  onSelectFriend,
}: FriendsLeaderboardProps) {
  const [metric, setMetric] = useState<LeaderboardMetric>(DEFAULT_LEADERBOARD_METRIC);

  const normalizedEntries = useMemo<LeaderboardEntry[]>(() => {
    return entries.map((e) => {
      if (!e.is_me) return e;
      return {
        ...e,
        display_name: myDisplayName.trim() || e.display_name || "Vos",
        jersey_number: myJerseyNumber || e.jersey_number,
        default_position: myPosition || e.default_position,
        avatar_config: myAvatar ?? e.avatar_config,
      };
    });
  }, [entries, myDisplayName, myJerseyNumber, myPosition, myAvatar]);

  const enriched = useMemo(
    () => enrichLeaderboardEntries(normalizedEntries),
    [normalizedEntries],
  );

  const ranked = useMemo(() => sortLeaderboard(enriched, metric), [enriched, metric]);
  const leaders = useMemo(() => computeSeasonLeaders(enriched), [enriched]);

  const leaderSlots: Array<{
    key: "goleador" | "asistidor" | "efectividad" | "figura";
    metric: "goals" | "assists" | "win_rate" | "mvps";
    title: string;
    emptyHint: string;
    data: SeasonLeaderHighlight | null;
  }> = [
    {
      key: "goleador",
      metric: "goals",
      title: "Goleador",
      emptyHint: "Sin goles aún",
      data: leaders.goleador,
    },
    {
      key: "asistidor",
      metric: "assists",
      title: "Asistidor",
      emptyHint: "Sin asistencias",
      data: leaders.asistidor,
    },
    {
      key: "efectividad",
      metric: "win_rate",
      title: "Más efectivo",
      emptyHint: `Mín. ${LEADERBOARD_MIN_WINRATE_MATCHES} PJ`,
      data: leaders.efectividad,
    },
    {
      key: "figura",
      metric: "mvps",
      title: "Figura",
      emptyHint: "Sin MVPs aún",
      data: leaders.figura,
    },
  ];

  const totalMatchesInScope = useMemo(
    () => enriched.reduce((acc, r) => acc + r.entry.played, 0),
    [enriched],
  );

  const seasonHeading =
    season === "all" ? "Tabla histórica" : `Tabla de la temporada ${season}`;

  const firstUnqualifiedIdx = useMemo(() => {
    if (metric !== "win_rate" && metric !== "ovr") return -1;
    return ranked.findIndex((r) => !r.qualified);
  }, [ranked, metric]);

  return (
    <div className="space-y-5">
      {/* Scope & Filters Header */}
      <div className="surface-card rounded-2xl p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <IconTrophy size={16} className="text-emerald-400 shrink-0" />
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {seasonHeading}
            </h3>
          </div>
          <p className="text-xs text-[#8fa196] mt-0.5">
            {formatScopeLabel(format)}
            {!loading && enriched.length > 0
              ? ` · ${enriched.length} ${enriched.length === 1 ? "jugador" : "jugadores"}`
              : ""}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full md:w-auto">
          <div className="grid grid-cols-5 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[#051a0d]/80 border border-white/[0.08] w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onFormatChange("all")}
              className={`px-2 sm:px-2.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-colors text-center cursor-pointer ${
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
                onClick={() => onFormatChange(f)}
                className={`px-2 sm:px-2.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-colors text-center cursor-pointer ${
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
            aria-label="Temporada del ranking"
            value={String(season)}
            onChange={(e) =>
              onSeasonChange(e.target.value === "all" ? "all" : Number(e.target.value))
            }
            className="h-10 sm:h-9 px-3 rounded-xl text-xs font-semibold border border-white/[0.08] outline-none focus:border-emerald-500 w-full sm:w-auto"
          >
            <option value="all">Todas las temporadas</option>
            {years.map((year) => (
              <option key={year} value={year}>
                Temporada {year}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="surface-card rounded-2xl p-10 text-center">
          <p className="text-sm text-[#8fa196]">Armando tabla de posiciones...</p>
        </div>
      ) : totalMatchesInScope === 0 ? (
        <div className="surface-card rounded-2xl p-8 sm:p-10 text-center space-y-3">
          <p className="font-display text-2xl font-bold text-white">
            Todavía no hay partidos en este filtro
          </p>
          <p className="text-sm text-[#8fa196] max-w-md mx-auto">
            Ninguno del grupo cargó partidos para{" "}
            {season === "all" ? formatScopeLabel(format).toLowerCase() : `la temporada ${season}`}{" "}
            todavía.
          </p>
          {(season !== "all" || format !== "all") && (
            <button
              type="button"
              onClick={() => {
                if (format !== "all") onFormatChange("all");
                if (season !== "all") onSeasonChange("all");
              }}
              className="mt-1 h-10 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold transition-colors cursor-pointer"
            >
              {season !== "all" && format === "all"
                ? "Ver todas las temporadas"
                : format !== "all" && season === "all"
                  ? "Ver todos los formatos"
                  : "Limpiar filtros"}
            </button>
          )}
        </div>
      ) : (
        <>
          {/* 4 Season Leaders */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {leaderSlots.map((slot) => {
              const active = metric === slot.metric;
              const leader = slot.data;
              const avatar = leader
                ? (leader.row.entry.avatar_config ??
                  defaultAvatarFromSeed(leader.row.entry.user_id))
                : null;
              const jersey = leader ? formatJersey(leader.row.entry.jersey_number) : "";

              return (
                <button
                  key={slot.key}
                  type="button"
                  onClick={() => setMetric(slot.metric)}
                  className={`text-left rounded-2xl p-3.5 sm:p-4 border transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                    active
                      ? "bg-emerald-500/[0.08] border-emerald-500/45"
                      : "surface-card hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 min-w-0">
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-wider truncate ${
                        active ? "text-emerald-400" : "text-[#8fa196]"
                      }`}
                    >
                      {slot.title}
                    </span>
                    {leader && leader.tiedCount > 0 && (
                      <span className="text-[10px] font-medium text-[#8fa196] shrink-0 whitespace-nowrap">
                        +{leader.tiedCount} emp.
                      </span>
                    )}
                  </div>

                  {leader && avatar ? (
                    <>
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <PlayerAvatar config={avatar} size={34} showThemeRing />
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-semibold text-white truncate">
                              {leader.row.displayName}
                            </p>
                            <p className="text-[11px] text-[#7c8f84] truncate">
                              {leader.row.entry.is_me
                                ? "Vos"
                                : positionShortCode(leader.row.entry.default_position)}
                              {jersey ? ` · ${jersey}` : ""}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono-num text-xl sm:text-2xl font-bold text-emerald-400 shrink-0">
                          {leader.valueLabel}
                        </span>
                      </div>
                      <p className="font-mono-num text-[11px] text-[#7c8f84] truncate">
                        {leader.subLabel}
                      </p>
                    </>
                  ) : (
                    <div className="py-2">
                      <p className="text-xs text-[#6f8277]">{slot.emptyHint}</p>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Standings Table */}
          <div className="surface-card rounded-2xl overflow-hidden">
            {/* Metric tabs */}
            <div className="p-4 sm:px-6 sm:py-4 border-b border-white/[0.08] space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Ordenar tabla por criterio"
                  className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[#051a0d]/80 border border-white/[0.08] w-full sm:w-auto"
                >
                  {LEADERBOARD_METRICS.map((item) => {
                    const active = metric === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setMetric(item.id)}
                        className={`px-2.5 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-colors text-center whitespace-nowrap cursor-pointer ${
                          active
                            ? "bg-emerald-500 text-black"
                            : "text-[#8fa196] hover:text-white"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <p className="text-[11px] text-[#7c8f84]">
                  Tocá a un amigo para ver el 1 vs 1
                </p>
              </div>

              {metric === "win_rate" && (
                <p className="text-xs text-[#8fa196]">
                  Mínimo {LEADERBOARD_MIN_WINRATE_MATCHES} partidos jugados para entrar en el podio
                  de efectividad.
                </p>
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.06] text-[11px] font-semibold uppercase tracking-wider text-[#7c8f84]">
                    <th className="py-3 pl-6 pr-2 w-12">#</th>
                    <th className="py-3 px-2">Jugador</th>
                    {(
                      [
                        { id: "played", label: "PJ" },
                        { id: "goals", label: "G" },
                        { id: "assists", label: "A" },
                        { id: "win_rate", label: "%V" },
                        { id: "mvps", label: "MVP" },
                        { id: "ovr", label: "Media" },
                      ] as Array<{ id: LeaderboardMetric; label: string }>
                    ).map((col) => {
                      const active = metric === col.id;
                      return (
                        <th key={col.id} className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => setMetric(col.id)}
                            className={`inline-flex items-center justify-end gap-1 uppercase tracking-wider transition-colors cursor-pointer ${
                              active ? "text-emerald-400 font-bold" : "text-[#7c8f84] hover:text-white"
                            }`}
                          >
                            <span>{col.label}</span>
                          </button>
                        </th>
                      );
                    })}
                    <th className="py-3 pl-2 pr-5 w-10" aria-label="Acción" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {ranked.map((row, idx) => {
                    const e = row.entry;
                    const avatar = e.avatar_config ?? defaultAvatarFromSeed(e.user_id);
                    const jersey = formatJersey(e.jersey_number);
                    const posCode = positionShortCode(e.default_position);
                    const clickable = !e.is_me;
                    const showDivider = idx === firstUnqualifiedIdx && idx > 0;

                    return (
                      <tr
                        key={e.user_id}
                        onClick={clickable ? () => onSelectFriend(e.user_id) : undefined}
                        className={`transition-colors ${
                          e.is_me
                            ? "bg-emerald-500/[0.07]"
                            : "hover:bg-white/[0.03] cursor-pointer"
                        } ${showDivider ? "border-t-2 border-white/[0.12]" : ""} ${
                          !row.qualified ? "opacity-70" : ""
                        }`}
                      >
                        <td className="py-3.5 pl-6 pr-2 font-mono-num text-sm font-bold">
                          <span className={rankTextClass(row.rank)}>
                            {row.rank !== null ? `#${row.rank}` : "–"}
                          </span>
                        </td>
                        <td className="py-3.5 px-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <PlayerAvatar config={avatar} size={36} showThemeRing />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className={`text-sm font-semibold truncate ${
                                    e.is_me ? "text-emerald-300" : "text-white"
                                  }`}
                                >
                                  {row.displayName}
                                </span>
                                {jersey && (
                                  <span className="font-mono-num text-xs text-[#7c8f84] shrink-0">
                                    {jersey}
                                  </span>
                                )}
                                {e.is_me && (
                                  <span className="text-[10px] font-semibold text-emerald-400 uppercase tracking-wider shrink-0">
                                    · Vos
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-[#7c8f84]">
                                {posCode}
                                {!row.qualified && metric === "win_rate"
                                  ? ` · Menos de ${LEADERBOARD_MIN_WINRATE_MATCHES} PJ`
                                  : e.streak >= 3
                                    ? ` · Racha ${e.streak}V`
                                    : ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td
                          className={`py-3.5 px-3 text-right font-mono-num text-sm ${
                            metric === "played" ? "font-bold text-emerald-400" : "text-[#c7d3cc]"
                          }`}
                        >
                          {e.played}
                        </td>
                        <td
                          className={`py-3.5 px-3 text-right font-mono-num text-sm ${
                            metric === "goals" ? "font-bold text-emerald-400" : "text-white"
                          }`}
                        >
                          {e.goals}
                        </td>
                        <td
                          className={`py-3.5 px-3 text-right font-mono-num text-sm ${
                            metric === "assists" ? "font-bold text-emerald-400" : "text-[#c7d3cc]"
                          }`}
                        >
                          {e.assists}
                        </td>
                        <td
                          className={`py-3.5 px-3 text-right font-mono-num text-sm ${
                            metric === "win_rate" && row.qualified
                              ? "font-bold text-emerald-400"
                              : "text-[#c7d3cc]"
                          }`}
                        >
                          {e.played > 0 ? `${Math.round(e.win_rate)}%` : "–"}
                        </td>
                        <td
                          className={`py-3.5 px-3 text-right font-mono-num text-sm ${
                            metric === "mvps" ? "font-bold text-emerald-400" : "text-[#c7d3cc]"
                          }`}
                        >
                          {e.mvps}
                        </td>
                        <td
                          className={`py-3.5 px-3 text-right font-mono-num text-sm ${
                            metric === "ovr" && row.qualified
                              ? "font-bold text-emerald-400"
                              : "text-white font-semibold"
                          }`}
                        >
                          {row.ovr !== null ? row.ovr : "–"}
                        </td>
                        <td className="py-3.5 pl-2 pr-5 text-right">
                          {clickable && (
                            <span
                              className="inline-flex items-center justify-center text-[#6f8277]"
                              aria-hidden="true"
                            >
                              <IconChevronRight size={15} />
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Compact Rows */}
            <div className="md:hidden">
              <div className="px-4 py-2 border-b border-white/[0.06] flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#7c8f84]">
                <span>Jugador</span>
                <span className="text-emerald-400">{metricHeaderLabel(metric)}</span>
              </div>
              <ul className="divide-y divide-white/[0.06]">
                {ranked.map((row, idx) => {
                  const e = row.entry;
                  const avatar = e.avatar_config ?? defaultAvatarFromSeed(e.user_id);
                  const jersey = formatJersey(e.jersey_number);
                  const clickable = !e.is_me;
                  const showDivider = idx === firstUnqualifiedIdx && idx > 0;
                  const primaryVal = formatPrimaryLeaderboardValue(row, metric);

                  const inner = (
                    <div className="flex items-center justify-between gap-2.5 w-full min-w-0">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`font-mono-num text-sm font-bold w-6 text-center shrink-0 ${rankTextClass(row.rank)}`}
                        >
                          {row.rank !== null ? `#${row.rank}` : "–"}
                        </span>
                        <PlayerAvatar config={avatar} size={36} showThemeRing />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 min-w-0">
                            <span
                              className={`text-sm font-semibold truncate ${
                                e.is_me ? "text-emerald-300" : "text-white"
                              }`}
                            >
                              {row.displayName}
                            </span>
                            {jersey && (
                              <span className="font-mono-num text-[11px] text-[#7c8f84] shrink-0">
                                {jersey}
                              </span>
                            )}
                            {e.is_me && (
                              <span className="text-[10px] font-semibold text-emerald-400 shrink-0">
                                · Vos
                              </span>
                            )}
                          </div>
                          <p className="font-mono-num text-[11px] text-[#7c8f84] truncate mt-0.5">
                            {mobileSecondaryLine(row, metric)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`font-mono-num text-lg font-bold ${
                            row.qualified ? "text-emerald-400" : "text-[#7c8f84]"
                          }`}
                        >
                          {primaryVal}
                        </span>
                        {clickable && (
                          <IconChevronRight size={14} className="text-[#5e7066]" />
                        )}
                      </div>
                    </div>
                  );

                  return (
                    <li
                      key={e.user_id}
                      className={`${e.is_me ? "bg-emerald-500/[0.07]" : ""} ${
                        showDivider ? "border-t-2 border-white/[0.12]" : ""
                      } ${!row.qualified ? "opacity-75" : ""}`}
                    >
                      {clickable ? (
                        <button
                          type="button"
                          onClick={() => onSelectFriend(e.user_id)}
                          className="w-full px-4 py-3.5 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
                        >
                          {inner}
                        </button>
                      ) : (
                        <div className="w-full px-4 py-3.5">{inner}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
