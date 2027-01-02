"use client";

import { useMemo, useState } from "react";
import {
  isCleanSheet,
  positionLabel,
  resultLabel,
  type Match,
  type MatchType,
  type PlayerPosition,
} from "@/services/matches";
import type { Trophy } from "@/services/trophies";
import {
  compareMatchDatesDesc,
  daysSinceMatchDate,
  getMatchYear,
  monthGroupLabel,
  todayLocalIso,
} from "@/utils/dates";
import {
  IconEdit,
  IconFilter,
  IconPlus,
  IconSearch,
  IconTrash,
  IconTrophy,
  IconX,
} from "./Icons";

type HistoryViewProps = {
  items: Match[];
  trophyByMatchId?: Record<string, Trophy>;
  knownRivals: string[];
  seasonYears: number[];
  initialRivalFilter: string;
  onRivalFilterChange: (rival: string) => void;
  onEditMatch: (match: Match) => void;
  onDeleteMatch: (id: string) => Promise<void>;
  onGoRival: (rival: string) => void;
  onGoRegister: () => void;
  fmtDate: (d: string) => string;
  matchTypeLabel: (t: "all" | MatchType) => string;
  ratingColor: (score: number | null | undefined) => string;
};

type DateRange = "all" | "week" | "month" | "year";

function resultClass(result: number | null) {
  if (result === 1) return "text-emerald-400";
  if (result === -1) return "text-red-400";
  return "text-[#9eb0a5]";
}

export default function HistoryView({
  items,
  trophyByMatchId,
  knownRivals,
  seasonYears,
  initialRivalFilter,
  onRivalFilterChange,
  onEditMatch,
  onDeleteMatch,
  onGoRival,
  onGoRegister,
  fmtDate,
  matchTypeLabel,
  ratingColor,
}: HistoryViewProps) {
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState<DateRange>("all");
  const [formatFilter, setFormatFilter] = useState<number | "all">("all");
  const [typeFilter, setTypeFilter] = useState<"all" | MatchType>("all");
  const [seasonFilter, setSeasonFilter] = useState<number | "all">("all");
  const [positionFilter, setPositionFilter] = useState<"all" | PlayerPosition>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [todayYmd] = useState<string>(() => todayLocalIso());

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return items
      .filter((m) => {
        if (formatFilter !== "all" && m.format !== formatFilter) return false;
        if (typeFilter !== "all" && (m.matchType ?? m.match_type ?? "friendly") !== typeFilter) {
          return false;
        }
        if (seasonFilter !== "all") {
          const y = getMatchYear(m.date);
          if (y !== seasonFilter) return false;
        }
        if (initialRivalFilter !== "all") {
          if (
            (m.opponent ?? "").trim().toLowerCase() !==
            initialRivalFilter.trim().toLowerCase()
          ) {
            return false;
          }
        }
        if (positionFilter !== "all" && m.position !== positionFilter) return false;

        if (dateRange !== "all") {
          const days = daysSinceMatchDate(m.date, todayYmd);
          if (days === null || days < 0) return false;
          if (dateRange === "week" && days > 7) return false;
          if (dateRange === "month" && days > 31) return false;
          if (dateRange === "year" && days > 366) return false;
        }

        if (q) {
          const opp = (m.opponent ?? "").toLowerCase();
          const notes = (m.notes ?? "").toLowerCase();
          const trophyTitle = (trophyByMatchId?.[m.id]?.name ?? "").toLowerCase();
          if (!opp.includes(q) && !notes.includes(q) && !trophyTitle.includes(q)) return false;
        }

        return true;
      })
      .sort((a, b) => compareMatchDatesDesc(a.date, b.date));
  }, [
    items,
    trophyByMatchId,
    search,
    dateRange,
    formatFilter,
    typeFilter,
    seasonFilter,
    initialRivalFilter,
    positionFilter,
    todayYmd,
  ]);

  const summary = useMemo(() => {
    const played = filtered.length;
    const wins = filtered.filter((m) => m.result === 1).length;
    const draws = filtered.filter((m) => m.result === 0).length;
    const losses = filtered.filter((m) => m.result === -1).length;
    const goals = filtered.reduce((acc, m) => acc + (m.goals ?? 0), 0);
    const assists = filtered.reduce((acc, m) => acc + (m.assists ?? 0), 0);
    let rSum = 0;
    let rCount = 0;
    for (const m of filtered) {
      const r = m.selfRating ?? m.self_rating;
      if (typeof r === "number" && !Number.isNaN(r)) {
        rSum += r;
        rCount++;
      }
    }
    return {
      played,
      wins,
      draws,
      losses,
      goals,
      assists,
      avgRating: rCount > 0 ? rSum / rCount : null,
    };
  }, [filtered]);

  const grouped = useMemo(() => {
    const groups: Array<{ label: string; matches: Match[] }> = [];
    for (const m of filtered) {
      const label = monthGroupLabel(m.date);
      const last = groups[groups.length - 1];
      if (!last || last.label !== label) {
        groups.push({ label, matches: [m] });
      } else {
        last.matches.push(m);
      }
    }
    return groups;
  }, [filtered]);

  const activeFilterLabels = useMemo(() => {
    const labels: string[] = [];
    if (dateRange === "week") labels.push("Últimos 7 días");
    else if (dateRange === "month") labels.push("Último mes");
    else if (dateRange === "year") labels.push("Último año");
    if (formatFilter !== "all") labels.push(`F${formatFilter}`);
    if (typeFilter !== "all") labels.push(matchTypeLabel(typeFilter));
    if (seasonFilter !== "all") labels.push(`Temporada ${seasonFilter}`);
    if (positionFilter !== "all") labels.push(positionLabel(positionFilter));
    if (initialRivalFilter !== "all") labels.push(`vs ${initialRivalFilter}`);
    return labels;
  }, [
    dateRange,
    formatFilter,
    typeFilter,
    seasonFilter,
    positionFilter,
    initialRivalFilter,
    matchTypeLabel,
  ]);

  const advancedFilterCount = activeFilterLabels.length;
  const hasFilters = search.trim() !== "" || advancedFilterCount > 0;

  function resetFilters() {
    setSearch("");
    setDateRange("all");
    setFormatFilter("all");
    setTypeFilter("all");
    setSeasonFilter("all");
    onRivalFilterChange("all");
    setPositionFilter("all");
  }

  async function handleConfirmDelete(id: string) {
    try {
      setDeletingId(id);
      await onDeleteMatch(id);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Historial de partidos
          </h2>
          <p className="text-sm text-[#8fa196] mt-1">
            Buscá, filtrá y editá tus partidos. Tocá cualquier rival para abrir el Head-to-Head.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoRegister}
          className="h-11 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-xs inline-flex items-center gap-1.5 transition-colors self-start sm:self-auto"
        >
          <IconPlus size={15} />
          <span>Registrar partido</span>
        </button>
      </div>

      {/* Compact Search + Collapsible Filters */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <IconSearch
              size={15}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7c8f84] pointer-events-none"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar rival o nota..."
              className="w-full h-11 bg-[#06180c]/85 border border-white/[0.11] rounded-xl pl-9 pr-9 text-sm text-white placeholder:text-[#6f8478] outline-none focus:border-emerald-500"
              style={{ fontSize: "16px" }}
            />
            {search && (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => setSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-[#8fa196] hover:text-white flex items-center justify-center"
              >
                <IconX size={14} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            aria-expanded={filtersOpen}
            className={`h-11 px-3.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
              filtersOpen || advancedFilterCount > 0
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                : "bg-[#06180c]/85 border-white/[0.11] text-[#c7d3cc] hover:text-white"
            }`}
          >
            <IconFilter size={14} />
            <span>
              {advancedFilterCount > 0 ? `Filtros (${advancedFilterCount})` : "Filtros"}
            </span>
          </button>
        </div>

        {/* Active filter summary line when panel is closed */}
        {!filtersOpen && advancedFilterCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
            <span className="text-[#8fa196]">{activeFilterLabels.join(" · ")}</span>
            <button
              type="button"
              onClick={resetFilters}
              className="font-semibold text-emerald-400 hover:text-emerald-300 whitespace-nowrap"
            >
              Limpiar
            </button>
          </div>
        )}

        {/* Collapsible Filters Panel */}
        {filtersOpen && (
          <div className="surface-card rounded-2xl p-4 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#8fa196]">Período</span>
              <div className="grid grid-cols-4 sm:inline-flex items-center gap-1 p-1 rounded-xl bg-[#051a0d]/80 border border-white/[0.08] w-full sm:w-auto">
                {(
                  [
                    { id: "all", label: "Todo" },
                    { id: "week", label: "7 días" },
                    { id: "month", label: "Mes" },
                    { id: "year", label: "Año" },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setDateRange(r.id)}
                    className={`px-2 sm:px-3 py-2 sm:py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap text-center ${
                      dateRange === r.id
                        ? "bg-emerald-500 text-black"
                        : "text-[#8fa196] hover:text-white"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-[#8fa196] mb-1">Formato</label>
                <select
                  aria-label="Formato"
                  value={String(formatFilter)}
                  onChange={(e) =>
                    setFormatFilter(e.target.value === "all" ? "all" : Number(e.target.value))
                  }
                  className="h-10 w-full px-2.5 rounded-xl text-xs font-semibold border border-white/[0.1] outline-none focus:border-emerald-500 min-w-0"
                >
                  <option value="all">Todos</option>
                  <option value="5">Fútbol 5</option>
                  <option value="7">Fútbol 7</option>
                  <option value="8">Fútbol 8</option>
                  <option value="11">Fútbol 11</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#8fa196] mb-1">
                  Competencia
                </label>
                <select
                  aria-label="Competencia"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as "all" | MatchType)}
                  className="h-10 w-full px-2.5 rounded-xl text-xs font-semibold border border-white/[0.1] outline-none focus:border-emerald-500 min-w-0"
                >
                  <option value="all">Todas</option>
                  <option value="friendly">Amistoso</option>
                  <option value="tournament">Torneo</option>
                  <option value="cup">Copa</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#8fa196] mb-1">Temporada</label>
                <select
                  aria-label="Temporada"
                  value={String(seasonFilter)}
                  onChange={(e) =>
                    setSeasonFilter(e.target.value === "all" ? "all" : Number(e.target.value))
                  }
                  className="h-10 w-full px-2.5 rounded-xl text-xs font-semibold border border-white/[0.1] outline-none focus:border-emerald-500 min-w-0"
                >
                  <option value="all">Todas</option>
                  {seasonYears.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#8fa196] mb-1">Posición</label>
                <select
                  aria-label="Posición"
                  value={positionFilter}
                  onChange={(e) => setPositionFilter(e.target.value as "all" | PlayerPosition)}
                  className="h-10 w-full px-2.5 rounded-xl text-xs font-semibold border border-white/[0.1] outline-none focus:border-emerald-500 min-w-0"
                >
                  <option value="all">Todas</option>
                  <option value="gk">Arquero</option>
                  <option value="def">Defensor</option>
                  <option value="mid">Mediocampista</option>
                  <option value="fwd">Delantero</option>
                </select>
              </div>

              {knownRivals.length > 0 && (
                <div className="col-span-2 lg:col-span-1">
                  <label className="block text-xs font-medium text-[#8fa196] mb-1">Rival</label>
                  <select
                    aria-label="Rival"
                    value={initialRivalFilter}
                    onChange={(e) => onRivalFilterChange(e.target.value)}
                    className="h-10 w-full px-2.5 rounded-xl text-xs font-semibold border border-white/[0.1] outline-none focus:border-emerald-500 min-w-0"
                  >
                    <option value="all">Todos</option>
                    {knownRivals.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {hasFilters && (
              <div className="pt-2 border-t border-white/[0.08] flex justify-end">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-emerald-400 hover:text-emerald-300"
                >
                  Limpiar filtros
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Filtered summary bar */}
      {filtered.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-1 font-mono-num text-xs text-[#8fa196]">
          <span>
            <strong className="text-white">{summary.played}</strong> partidos
          </span>
          <span>
            <strong className="text-emerald-400">{summary.wins}V</strong> ·{" "}
            <strong className="text-[#c7d3cc]">{summary.draws}E</strong> ·{" "}
            <strong className="text-red-400">{summary.losses}D</strong>
          </span>
          <span>
            <strong className="text-white">{summary.goals}</strong> goles
          </span>
          <span>
            <strong className="text-white">{summary.assists}</strong> asistencias
          </span>
          {summary.avgRating !== null && (
            <span>
              Rating prom.:{" "}
              <strong style={{ color: ratingColor(summary.avgRating) }}>
                {summary.avgRating.toFixed(1)}
              </strong>
            </span>
          )}
        </div>
      )}

      {/* Chronological Ledger */}
      {grouped.length === 0 ? (
        <div className="surface-card rounded-2xl p-10 text-center">
          <p className="text-sm text-[#8fa196]">
            {items.length === 0
              ? "Todavía no registraste partidos."
              : "No encontramos partidos con los filtros actuales."}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map((group) => (
            <div key={group.label} className="space-y-2.5">
              <div className="flex items-baseline justify-between px-1">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8fa196]">
                  {group.label}
                </h3>
                <span className="font-mono-num text-xs text-[#64776c]">
                  {group.matches.length} {group.matches.length === 1 ? "partido" : "partidos"}
                </span>
              </div>

              <div className="surface-card rounded-2xl overflow-hidden">
                <ul className="divide-y divide-white/[0.06]">
                  {group.matches.map((m) => {
                    const gf = m.goalsScored ?? m.goals_scored;
                    const ga = m.goalsConceded ?? m.goals_conceded;
                    const hasScore = typeof gf === "number" && typeof ga === "number";
                    const rating = m.selfRating ?? m.self_rating;
                    const clean = m.position === "gk" && isCleanSheet(m);
                    const isConfirming = confirmDeleteId === m.id;
                    const matchTrophy = trophyByMatchId?.[m.id];

                    return (
                      <li
                        key={m.id}
                        className="px-4 sm:px-6 py-4 hover:bg-white/[0.02] transition-colors"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                              {m.opponent ? (
                                <button
                                  type="button"
                                  onClick={() => onGoRival(m.opponent!)}
                                  className="text-base font-semibold text-white hover:text-emerald-400 truncate max-w-full transition-colors text-left"
                                >
                                  {m.opponent}
                                </button>
                              ) : (
                                <span className="text-base font-semibold text-white">
                                  Sin rival
                                </span>
                              )}
                              {m.isMvp && (
                                <span className="text-xs font-semibold text-amber-400 shrink-0">
                                  MVP
                                </span>
                              )}
                              {matchTrophy && (
                                <span
                                  title={`Campeón: ${matchTrophy.name}`}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400/15 border border-amber-400/35 text-[11px] font-semibold text-amber-300 max-w-[180px] sm:max-w-[240px]"
                                >
                                  <IconTrophy size={11} className="shrink-0 text-amber-300" />
                                  <span className="truncate">Campeón · {matchTrophy.name}</span>
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#7c8f84] mt-1">
                              <span>{fmtDate(m.date)}</span>
                              <span aria-hidden="true">·</span>
                              <span>{m.format ? `F${m.format}` : "—"}</span>
                              <span aria-hidden="true">·</span>
                              <span>{matchTypeLabel(m.matchType ?? "friendly")}</span>
                              {m.position && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{positionLabel(m.position)}</span>
                                </>
                              )}
                              {m.position === "gk" && typeof m.saves === "number" && m.saves > 0 && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono-num">{m.saves} ataj.</span>
                                </>
                              )}
                              {clean && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-emerald-400">Valla invicta</span>
                                </>
                              )}
                            </div>

                            {m.notes && (
                              <p className="text-xs text-[#9eb0a5] mt-1.5 leading-relaxed">
                                {m.notes}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                            <div className="sm:text-right">
                              <div className="flex items-baseline sm:justify-end gap-2">
                                <span className={`text-xs font-semibold ${resultClass(m.result)}`}>
                                  {resultLabel(m.result)}
                                </span>
                                {hasScore && (
                                  <span className="font-mono-num text-base font-bold text-white">
                                    {gf}–{ga}
                                  </span>
                                )}
                              </div>
                              <p className="font-mono-num text-xs text-[#8fa196] mt-0.5">
                                {m.goals ?? 0}G · {m.assists ?? 0}A
                                {typeof rating === "number" ? (
                                  <>
                                    {" · "}
                                    <span style={{ color: ratingColor(rating) }}>
                                      {rating}/10
                                    </span>
                                  </>
                                ) : null}
                              </p>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                aria-label="Editar partido"
                                onClick={() => onEditMatch(m)}
                                className="w-10 h-10 rounded-xl text-[#8fa196] hover:text-white hover:bg-white/[0.06] flex items-center justify-center transition-colors"
                              >
                                <IconEdit size={15} />
                              </button>
                              <button
                                type="button"
                                aria-label="Eliminar partido"
                                onClick={() =>
                                  setConfirmDeleteId((prev) => (prev === m.id ? null : m.id))
                                }
                                className="w-10 h-10 rounded-xl text-[#8fa196] hover:text-red-400 hover:bg-red-500/10 flex items-center justify-center transition-colors"
                              >
                                <IconTrash size={15} />
                              </button>
                            </div>
                          </div>
                        </div>

                        {isConfirming && (
                          <div className="mt-3 pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs text-red-300">
                              ¿Eliminar este partido permanentemente?
                            </p>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="h-9 px-3 rounded-lg bg-white/5 text-xs font-semibold text-[#c7d3cc] hover:text-white"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                disabled={deletingId === m.id}
                                onClick={() => void handleConfirmDelete(m.id)}
                                className="h-9 px-3 rounded-lg bg-red-500 hover:bg-red-400 text-black text-xs font-semibold disabled:opacity-50"
                              >
                                {deletingId === m.id ? "Eliminando..." : "Confirmar"}
                              </button>
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
