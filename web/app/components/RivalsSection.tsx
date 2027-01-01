"use client";

import { useMemo, useState } from "react";
import {
  isCleanSheet,
  positionLabel,
  resultLabel,
  type Match,
  type MatchType,
} from "@/services/matches";
import { compareMatchDatesDesc } from "@/utils/dates";
import ConfirmDialog from "./ConfirmDialog";
import {
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconEdit,
  IconPlus,
  IconSearch,
  IconTrash,
  IconX,
} from "./Icons";

type RivalsSectionProps = {
  matches: Match[];
  savedRivals: string[];
  initialSelectedRival: string | null;
  onClearInitialRival: () => void;
  onAddRival: (name: string) => void;
  onRemoveRival: (name: string) => void;
  onRenameRival: (oldName: string, newName: string) => Promise<void>;
  onFilterHistoryByRival: (name: string) => void;
  onRegisterAgainstRival: (name: string) => void;
  fmtDate: (d: string) => string;
  matchTypeLabel: (t: "all" | MatchType) => string;
  ratingColor: (score: number | null | undefined) => string;
};

type SortKey = "played" | "winRate" | "alpha";

type RivalSummary = {
  name: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  winRate: number;
  goals: number;
  assists: number;
  mvps: number;
  lastDate: string | null;
  isSaved: boolean;
};

function resultColorClass(result: number | null) {
  if (result === 1) return "text-emerald-400";
  if (result === -1) return "text-red-400";
  return "text-[#9eb0a5]";
}

export default function RivalsSection({
  matches,
  savedRivals,
  initialSelectedRival,
  onClearInitialRival,
  onAddRival,
  onRemoveRival,
  onRenameRival,
  onFilterHistoryByRival,
  onRegisterAgainstRival,
  fmtDate,
  matchTypeLabel,
  ratingColor,
}: RivalsSectionProps) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("played");
  const [newRivalName, setNewRivalName] = useState("");
  const [selectedRivalState, setSelectedRivalState] = useState<string | null>(null);
  const [mobileShowDetail, setMobileShowDetail] = useState(Boolean(initialSelectedRival));
  const [formatFilter, setFormatFilter] = useState<number | "all">("all");
  const [editingName, setEditingName] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [renaming, setRenaming] = useState(false);
  const [pendingMerge, setPendingMerge] = useState<{
    oldName: string;
    newName: string;
    targetName: string;
  } | null>(null);

  const rivalsList = useMemo<RivalSummary[]>(() => {
    const map = new Map<string, RivalSummary>();

    const savedSet = new Set(savedRivals.map((r) => r.trim().toLowerCase()));
    for (const raw of savedRivals) {
      const name = raw.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          name,
          played: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          winRate: 0,
          goals: 0,
          assists: 0,
          mvps: 0,
          lastDate: null,
          isSaved: true,
        });
      }
    }

    for (const m of matches) {
      const name = (m.opponent ?? "").trim();
      if (!name) continue;
      const key = name.toLowerCase();
      const row = map.get(key) ?? {
        name,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        winRate: 0,
        goals: 0,
        assists: 0,
        mvps: 0,
        lastDate: null,
        isSaved: savedSet.has(key),
      };
      row.played++;
      if (m.result === 1) row.wins++;
      else if (m.result === 0) row.draws++;
      else if (m.result === -1) row.losses++;
      row.goals += m.goals ?? 0;
      row.assists += m.assists ?? 0;
      if (m.isMvp) row.mvps++;
      if (!row.lastDate || compareMatchDatesDesc(m.date, row.lastDate) < 0) {
        row.lastDate = m.date;
      }
      map.set(key, row);
    }

    const list = [...map.values()].map((r) => ({
      ...r,
      winRate: r.played > 0 ? (r.wins / r.played) * 100 : 0,
    }));

    const q = search.trim().toLowerCase();
    const filtered = q ? list.filter((r) => r.name.toLowerCase().includes(q)) : list;

    return filtered.sort((a, b) => {
      if (sortBy === "alpha") return a.name.localeCompare(b.name, "es");
      if (sortBy === "winRate") {
        return b.winRate - a.winRate || b.played - a.played || a.name.localeCompare(b.name, "es");
      }
      return b.played - a.played || b.wins - a.wins || a.name.localeCompare(b.name, "es");
    });
  }, [matches, savedRivals, search, sortBy]);

  const activeRivalName = useMemo(() => {
    const requested = initialSelectedRival ?? selectedRivalState;
    if (requested) {
      const exact = rivalsList.find(
        (r) => r.name.toLowerCase() === requested.trim().toLowerCase(),
      );
      if (exact) return exact.name;
      return requested;
    }
    return rivalsList[0]?.name ?? null;
  }, [initialSelectedRival, selectedRivalState, rivalsList]);

  const h2hMatchesAll = useMemo(() => {
    if (!activeRivalName) return [];
    const target = activeRivalName.trim().toLowerCase();
    return matches
      .filter((m) => (m.opponent ?? "").trim().toLowerCase() === target)
      .sort((a, b) => compareMatchDatesDesc(a.date, b.date));
  }, [matches, activeRivalName]);

  const h2hMatches = useMemo(() => {
    if (formatFilter === "all") return h2hMatchesAll;
    return h2hMatchesAll.filter((m) => m.format === formatFilter);
  }, [h2hMatchesAll, formatFilter]);

  const h2hStats = useMemo(() => {
    const played = h2hMatches.length;
    const wins = h2hMatches.filter((m) => m.result === 1).length;
    const draws = h2hMatches.filter((m) => m.result === 0).length;
    const losses = h2hMatches.filter((m) => m.result === -1).length;
    const goals = h2hMatches.reduce((acc, m) => acc + (m.goals ?? 0), 0);
    const assists = h2hMatches.reduce((acc, m) => acc + (m.assists ?? 0), 0);
    const mvps = h2hMatches.filter((m) => m.isMvp).length;

    let gfTotal = 0;
    let gaTotal = 0;
    let scoredMatches = 0;
    let rSum = 0;
    let rCount = 0;
    let gkPlayed = 0;
    let gkClean = 0;
    let gkSaves = 0;

    let bestMatch: Match | null = null;
    let bestScore = -1;

    for (const m of h2hMatches) {
      const gf = m.goalsScored ?? m.goals_scored;
      const ga = m.goalsConceded ?? m.goals_conceded;
      if (typeof gf === "number" && typeof ga === "number") {
        gfTotal += gf;
        gaTotal += ga;
        scoredMatches++;
      }
      const r = m.selfRating ?? m.self_rating;
      if (typeof r === "number" && !Number.isNaN(r)) {
        rSum += r;
        rCount++;
      }
      if (m.position === "gk") {
        gkPlayed++;
        if (isCleanSheet(m)) gkClean++;
        gkSaves += m.saves ?? 0;
      }

      const impact =
        (m.goals ?? 0) * 3 +
        (m.assists ?? 0) * 2 +
        (m.isMvp ? 3 : 0) +
        (typeof r === "number" ? r : 0) +
        (m.result === 1 ? 2 : 0);
      if (impact > bestScore) {
        bestScore = impact;
        bestMatch = m;
      }
    }

    let streakType: number | null = null;
    let streakLen = 0;
    for (const m of h2hMatches) {
      if (streakType === null) {
        streakType = m.result;
        streakLen = 1;
      } else if (m.result === streakType) {
        streakLen++;
      } else {
        break;
      }
    }

    return {
      played,
      wins,
      draws,
      losses,
      winRate: played > 0 ? (wins / played) * 100 : 0,
      winPct: played > 0 ? (wins / played) * 100 : 0,
      drawPct: played > 0 ? (draws / played) * 100 : 0,
      lossPct: played > 0 ? (losses / played) * 100 : 0,
      goals,
      assists,
      avgGoals: played > 0 ? goals / played : 0,
      avgAssists: played > 0 ? assists / played : 0,
      mvps,
      avgRating: rCount > 0 ? rSum / rCount : null,
      gfTotal,
      gaTotal,
      scoredMatches,
      recent5: h2hMatches.slice(0, 5),
      lastMatch: h2hMatches[0] ?? null,
      bestMatch,
      streakType,
      streakLen,
      gkPlayed,
      gkClean,
      gkSaves,
    };
  }, [h2hMatches]);

  function handleSelectRival(name: string) {
    if (initialSelectedRival) onClearInitialRival();
    setSelectedRivalState(name);
    setFormatFilter("all");
    setMobileShowDetail(true);
  }

  function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newRivalName.trim();
    if (!trimmed) return;
    onAddRival(trimmed);
    setNewRivalName("");
    handleSelectRival(trimmed);
  }

  async function performRename(oldName: string, newName: string) {
    try {
      setRenaming(true);
      await onRenameRival(oldName, newName);
      if (activeRivalName?.toLowerCase() === oldName.toLowerCase()) {
        if (initialSelectedRival) onClearInitialRival();
        setSelectedRivalState(newName);
      }
      setEditingName(null);
      setPendingMerge(null);
    } finally {
      setRenaming(false);
    }
  }

  async function handleSaveRename(oldName: string) {
    const trimmed = editDraft.trim();
    if (!trimmed || trimmed.toLowerCase() === oldName.toLowerCase()) {
      setEditingName(null);
      return;
    }
    const existingTarget = rivalsList.find(
      (r) =>
        r.name.toLowerCase() === trimmed.toLowerCase() &&
        r.name.toLowerCase() !== oldName.toLowerCase(),
    );
    if (existingTarget) {
      setPendingMerge({ oldName, newName: trimmed, targetName: existingTarget.name });
      return;
    }
    await performRename(oldName, trimmed);
  }

  const showingDetailOnMobile = mobileShowDetail && Boolean(activeRivalName);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Rivales y Head-to-Head
          </h2>
          <p className="text-sm text-[#8fa196] mt-1">
            Elegí un rival para revisar tu historial directo, rachas y mejores actuaciones.
          </p>
        </div>

        <form onSubmit={handleAddSubmit} className="flex gap-2 w-full sm:w-auto min-w-0">
          <input
            type="text"
            value={newRivalName}
            maxLength={50}
            onChange={(e) => setNewRivalName(e.target.value)}
            placeholder="Agregar nuevo rival..."
            className="flex-1 min-w-0 sm:w-56 h-11 bg-[#06180c]/85 border border-white/[0.11] rounded-xl px-3.5 text-sm text-white outline-none focus:border-emerald-500 transition-colors"
            style={{ fontSize: "16px" }}
          />
          <button
            type="submit"
            disabled={!newRivalName.trim()}
            className="h-11 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-xs inline-flex items-center gap-1.5 transition-colors disabled:opacity-40 shrink-0"
          >
            <IconPlus size={15} />
            <span>Agregar</span>
          </button>
        </form>
      </div>

      {/* Master-Detail Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Rivals List */}
        <div
          className={`lg:col-span-5 surface-card rounded-2xl overflow-hidden ${
            showingDetailOnMobile ? "hidden lg:block" : "block"
          }`}
        >
          <div className="p-4 border-b border-white/[0.08] space-y-3">
            <div className="relative">
              <IconSearch
                size={15}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b7e73]"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar rival..."
                className="w-full h-10 bg-[#111a15] border border-white/[0.08] rounded-xl pl-9 pr-3 text-sm text-white outline-none focus:border-emerald-500"
                style={{ fontSize: "16px" }}
              />
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0a100d] border border-white/[0.06]">
              {(
                [
                  { id: "played", label: "Más jugados" },
                  { id: "winRate", label: "Efectividad" },
                  { id: "alpha", label: "A–Z" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSortBy(opt.id)}
                  className={`py-2 px-1 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap ${
                    sortBy === opt.id
                      ? "bg-emerald-500 text-black"
                      : "text-[#8fa196] hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {rivalsList.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-[#8fa196]">
                {search
                  ? "Ningún rival coincide con la búsqueda."
                  : "Todavía no tenés rivales registrados. Agregá uno arriba o registrá tu primer partido."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.06] max-h-[640px] overflow-y-auto">
              {rivalsList.map((r) => {
                const isSelected =
                  activeRivalName?.toLowerCase() === r.name.toLowerCase();
                const isEditing = editingName === r.name;

                return (
                  <li
                    key={r.name}
                    className={`transition-colors ${
                      isSelected ? "bg-emerald-500/[0.08]" : "hover:bg-white/[0.02]"
                    }`}
                  >
                    {isEditing ? (
                      <div className="p-3.5 flex items-center gap-2">
                        <input
                          type="text"
                          value={editDraft}
                          maxLength={50}
                          autoFocus
                          onChange={(e) => setEditDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              void handleSaveRename(r.name);
                            } else if (e.key === "Escape") {
                              setEditingName(null);
                            }
                          }}
                          className="flex-1 h-10 bg-[#111a15] border border-emerald-500/60 rounded-lg px-3 text-sm text-white outline-none"
                          style={{ fontSize: "16px" }}
                        />
                        <button
                          type="button"
                          disabled={renaming}
                          aria-label="Guardar nombre"
                          onClick={() => void handleSaveRename(r.name)}
                          className="w-10 h-10 rounded-lg bg-emerald-500 text-black flex items-center justify-center shrink-0"
                        >
                          <IconCheck size={16} />
                        </button>
                        <button
                          type="button"
                          aria-label="Cancelar"
                          onClick={() => setEditingName(null)}
                          className="w-10 h-10 rounded-lg bg-white/5 text-[#9eb0a5] flex items-center justify-center shrink-0"
                        >
                          <IconX size={16} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => handleSelectRival(r.name)}
                          className="flex-1 min-w-0 text-left"
                        >
                          <p
                            className={`text-sm font-semibold truncate ${
                              isSelected ? "text-emerald-300" : "text-white"
                            }`}
                          >
                            {r.name}
                          </p>
                          <p className="font-mono-num text-xs text-[#7c8f84] mt-0.5">
                            {r.played} PJ · {r.wins}V-{r.draws}E-{r.losses}D · {r.goals}G
                          </p>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {r.played > 0 && (
                            <span
                              className={`font-mono-num text-xs font-bold mr-1 ${
                                r.winRate >= 50 ? "text-emerald-400" : "text-[#9eb0a5]"
                              }`}
                            >
                              {r.winRate.toFixed(0)}%
                            </span>
                          )}
                          <button
                            type="button"
                            title="Renombrar rival"
                            aria-label={`Renombrar ${r.name}`}
                            onClick={() => {
                              setEditingName(r.name);
                              setEditDraft(r.name);
                            }}
                            className="w-9 h-9 rounded-lg text-[#7c8f84] hover:text-white hover:bg-white/[0.06] flex items-center justify-center transition-colors"
                          >
                            <IconEdit size={14} />
                          </button>
                          {r.played === 0 && (
                            <button
                              type="button"
                              title="Quitar de guardados"
                              aria-label={`Quitar ${r.name}`}
                              onClick={() => onRemoveRival(r.name)}
                              className="w-9 h-9 rounded-lg text-[#7c8f84] hover:text-red-400 hover:bg-red-500/10 flex items-center justify-center transition-colors"
                            >
                              <IconTrash size={14} />
                            </button>
                          )}
                          <IconChevronRight size={15} className="text-[#5e7066] lg:hidden" />
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Right: H2H Dossier */}
        <div
          className={`lg:col-span-7 space-y-6 ${
            showingDetailOnMobile ? "block" : "hidden lg:block"
          }`}
        >
          {!activeRivalName ? (
            <div className="surface-card rounded-2xl p-10 text-center">
              <p className="text-sm text-[#8fa196]">
                Seleccioná un rival de la lista para analizar tu historial cara a cara.
              </p>
            </div>
          ) : (
            <>
              {/* Back button on mobile */}
              <button
                type="button"
                onClick={() => setMobileShowDetail(false)}
                className="lg:hidden inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300"
              >
                <IconChevronLeft size={16} />
                <span>Volver a la lista de rivales</span>
              </button>

              {/* Main H2H Overview Card */}
              <div className="surface-card rounded-2xl p-4 sm:p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#8fa196]">Historial directo contra</p>
                    <h3 className="font-display text-3xl sm:text-4xl font-bold text-white truncate mt-0.5">
                      {activeRivalName}
                    </h3>
                  </div>

                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto shrink-0">
                    <button
                      type="button"
                      onClick={() => onRegisterAgainstRival(activeRivalName)}
                      className={`h-10 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                        h2hMatchesAll.length === 0 ? "col-span-2 sm:col-span-1" : ""
                      }`}
                    >
                      <IconPlus size={14} />
                      <span>Registrar partido</span>
                    </button>
                    {h2hMatchesAll.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onFilterHistoryByRival(activeRivalName)}
                        className="h-10 px-3 rounded-xl bg-[#111a15] border border-white/[0.08] hover:border-white/20 text-[#c7d3cc] hover:text-white font-semibold text-xs inline-flex items-center justify-center transition-colors whitespace-nowrap"
                      >
                        Ver en historial
                      </button>
                    )}
                  </div>
                </div>

                {/* Format Filter */}
                {h2hMatchesAll.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#051a0d]/80 border border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => setFormatFilter("all")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        formatFilter === "all"
                          ? "bg-emerald-500 text-black"
                          : "text-[#8fa196] hover:text-white"
                      }`}
                    >
                      Todos ({h2hMatchesAll.length})
                    </button>
                    {[5, 7, 8, 11].map((f) => {
                      const count = h2hMatchesAll.filter((m) => m.format === f).length;
                      if (count === 0) return null;
                      return (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setFormatFilter(f)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            formatFilter === f
                              ? "bg-emerald-500 text-black"
                              : "text-[#8fa196] hover:text-white"
                          }`}
                        >
                          F{f} ({count})
                        </button>
                      );
                    })}
                  </div>
                )}

                {h2hStats.played === 0 ? (
                  <p className="text-sm text-[#8fa196] py-4">
                    Todavía no tenés partidos registrados contra este rival
                    {formatFilter !== "all" ? ` en Fútbol ${formatFilter}` : ""}.
                  </p>
                ) : (
                  <>
                    {/* Proportional V-E-D bar */}
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div className="font-mono-num text-sm font-semibold flex items-center gap-3">
                          <span className="text-emerald-400">{h2hStats.wins}V</span>
                          <span className="text-[#9eb0a5]">{h2hStats.draws}E</span>
                          <span className="text-red-400">{h2hStats.losses}D</span>
                        </div>
                        <span className="font-mono-num text-sm font-bold text-emerald-400">
                          {h2hStats.winRate.toFixed(0)}% efectividad
                        </span>
                      </div>

                      <div className="h-2.5 rounded-full bg-white/[0.06] overflow-hidden flex">
                        {h2hStats.winPct > 0 && (
                          <div
                            className="bg-emerald-500 h-full"
                            style={{ width: `${h2hStats.winPct}%` }}
                          />
                        )}
                        {h2hStats.drawPct > 0 && (
                          <div
                            className="bg-[#64746b] h-full"
                            style={{ width: `${h2hStats.drawPct}%` }}
                          />
                        )}
                        {h2hStats.lossPct > 0 && (
                          <div
                            className="bg-red-500/80 h-full"
                            style={{ width: `${h2hStats.lossPct}%` }}
                          />
                        )}
                      </div>
                    </div>

                    {/* KPI Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-white/[0.08]">
                      <div>
                        <p className="text-xs text-[#7c8f84]">Goles</p>
                        <p className="font-mono-num text-2xl font-bold text-white mt-1">
                          {h2hStats.goals}
                        </p>
                        <p className="font-mono-num text-xs text-[#7c8f84]">
                          {h2hStats.avgGoals.toFixed(2)}/PJ
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#7c8f84]">Asistencias</p>
                        <p className="font-mono-num text-2xl font-bold text-white mt-1">
                          {h2hStats.assists}
                        </p>
                        <p className="font-mono-num text-xs text-[#7c8f84]">
                          {h2hStats.avgAssists.toFixed(2)}/PJ
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#7c8f84]">Rating prom.</p>
                        <p
                          className="font-mono-num text-2xl font-bold mt-1"
                          style={{
                            color:
                              h2hStats.avgRating !== null
                                ? ratingColor(h2hStats.avgRating)
                                : "#f1f5f2",
                          }}
                        >
                          {h2hStats.avgRating !== null ? h2hStats.avgRating.toFixed(1) : "—"}
                        </p>
                        <p className="font-mono-num text-xs text-[#7c8f84]">
                          {h2hStats.mvps} MVP
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-[#7c8f84]">Marcador global</p>
                        <p className="font-mono-num text-2xl font-bold text-white mt-1">
                          {h2hStats.scoredMatches > 0
                            ? `${h2hStats.gfTotal}–${h2hStats.gaTotal}`
                            : "—"}
                        </p>
                        <p className="font-mono-num text-xs text-[#7c8f84]">
                          {h2hStats.scoredMatches > 0
                            ? `Dif ${h2hStats.gfTotal - h2hStats.gaTotal >= 0 ? "+" : ""}${
                                h2hStats.gfTotal - h2hStats.gaTotal
                              }`
                            : "Sin marcador"}
                        </p>
                      </div>
                    </div>

                    {/* Recent Form & Streak */}
                    <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#7c8f84]">Racha reciente</p>
                        <p className="text-sm font-semibold text-white mt-0.5">
                          {h2hStats.streakLen > 0 && h2hStats.streakType !== null
                            ? `${h2hStats.streakLen} ${
                                h2hStats.streakType === 1
                                  ? h2hStats.streakLen === 1
                                    ? "victoria seguida"
                                    : "victorias seguidas"
                                  : h2hStats.streakType === -1
                                    ? h2hStats.streakLen === 1
                                      ? "derrota seguida"
                                      : "derrotas seguidas"
                                    : h2hStats.streakLen === 1
                                      ? "empate seguido"
                                      : "empates seguidos"
                              }`
                            : "—"}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {h2hStats.recent5.map((m) => {
                          const code = m.result === 1 ? "V" : m.result === 0 ? "E" : "D";
                          const cls =
                            m.result === 1
                              ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                              : m.result === 0
                                ? "bg-white/5 text-[#c7d3cc] border-white/10"
                                : "bg-red-500/15 text-red-300 border-red-500/30";
                          return (
                            <span
                              key={m.id}
                              title={fmtDate(m.date)}
                              className={`w-8 h-8 rounded-lg border font-mono-num text-xs font-bold flex items-center justify-center ${cls}`}
                            >
                              {code}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    {/* GK vs Rival summary if applicable */}
                    {h2hStats.gkPlayed > 0 && (
                      <div className="pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs text-[#9eb0a5]">
                        <span className="font-semibold text-white">Como arquero ante este rival</span>
                        <span className="font-mono-num">
                          {h2hStats.gkPlayed} PJ · {h2hStats.gkClean} vallas invictas ·{" "}
                          {h2hStats.gkSaves} atajadas
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Last & Best Match Highlights */}
              {h2hStats.played > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {h2hStats.lastMatch && (
                    <div className="surface-card rounded-2xl p-5">
                      <p className="text-xs font-medium text-[#7c8f84]">Último enfrentamiento</p>
                      <div className="flex items-baseline justify-between mt-2">
                        <span className={`text-sm font-semibold ${resultColorClass(h2hStats.lastMatch.result)}`}>
                          {resultLabel(h2hStats.lastMatch.result)}
                        </span>
                        {typeof (h2hStats.lastMatch.goalsScored ?? h2hStats.lastMatch.goals_scored) === "number" &&
                          typeof (h2hStats.lastMatch.goalsConceded ?? h2hStats.lastMatch.goals_conceded) === "number" && (
                            <span className="font-mono-num text-xl font-bold text-white">
                              {h2hStats.lastMatch.goalsScored ?? h2hStats.lastMatch.goals_scored}–
                              {h2hStats.lastMatch.goalsConceded ?? h2hStats.lastMatch.goals_conceded}
                            </span>
                          )}
                      </div>
                      <p className="font-mono-num text-xs text-[#8fa196] mt-1.5">
                        {fmtDate(h2hStats.lastMatch.date)} · {h2hStats.lastMatch.goals ?? 0}G ·{" "}
                        {h2hStats.lastMatch.assists ?? 0}A
                      </p>
                    </div>
                  )}

                  {h2hStats.bestMatch && (
                    <div className="surface-card rounded-2xl p-5">
                      <p className="text-xs font-medium text-[#7c8f84]">Tu mejor actuación</p>
                      <div className="flex items-baseline justify-between mt-2">
                        <span className="font-mono-num text-sm font-semibold text-emerald-400">
                          {h2hStats.bestMatch.goals ?? 0}G · {h2hStats.bestMatch.assists ?? 0}A
                        </span>
                        {typeof (h2hStats.bestMatch.selfRating ?? h2hStats.bestMatch.self_rating) === "number" && (
                          <span
                            className="font-mono-num text-xl font-bold"
                            style={{
                              color: ratingColor(
                                h2hStats.bestMatch.selfRating ?? h2hStats.bestMatch.self_rating,
                              ),
                            }}
                          >
                            {h2hStats.bestMatch.selfRating ?? h2hStats.bestMatch.self_rating}/10
                          </span>
                        )}
                      </div>
                      <p className="font-mono-num text-xs text-[#8fa196] mt-1.5">
                        {fmtDate(h2hStats.bestMatch.date)} · {resultLabel(h2hStats.bestMatch.result)}
                        {h2hStats.bestMatch.isMvp ? " · MVP" : ""}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Chronological Matches vs Rival */}
              {h2hMatches.length > 0 && (
                <div className="surface-card rounded-2xl overflow-hidden">
                  <div className="px-4 sm:px-5 py-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
                    <h4 className="text-sm font-semibold text-white truncate min-w-0">
                      Partidos contra {activeRivalName}
                    </h4>
                    <span className="font-mono-num text-xs text-[#7c8f84] shrink-0">
                      {h2hMatches.length} {h2hMatches.length === 1 ? "partido" : "partidos"}
                    </span>
                  </div>
                  <ul className="divide-y divide-white/[0.06]">
                    {h2hMatches.map((m) => {
                      const gf = m.goalsScored ?? m.goals_scored;
                      const ga = m.goalsConceded ?? m.goals_conceded;
                      const hasScore = typeof gf === "number" && typeof ga === "number";
                      const r = m.selfRating ?? m.self_rating;
                      const clean = m.position === "gk" && isCleanSheet(m);

                      return (
                        <li
                          key={m.id}
                          className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                              <span className="font-medium text-white">{fmtDate(m.date)}</span>
                              <span className="text-[#5e7066]">·</span>
                              <span className="text-xs text-[#8fa196]">
                                {m.format ? `F${m.format}` : "—"} ·{" "}
                                {matchTypeLabel(m.matchType ?? "friendly")}
                              </span>
                              {m.position && (
                                <>
                                  <span className="text-[#5e7066]">·</span>
                                  <span className="text-xs text-[#8fa196]">
                                    {positionLabel(m.position)}
                                  </span>
                                </>
                              )}
                              {clean && (
                                <>
                                  <span className="text-[#5e7066]">·</span>
                                  <span className="text-xs text-emerald-400">Valla invicta</span>
                                </>
                              )}
                            </div>
                            {m.notes && (
                              <p className="text-xs text-[#7c8f84] mt-1 truncate">{m.notes}</p>
                            )}
                          </div>

                          <div className="flex items-center justify-between sm:block sm:text-right shrink-0">
                            <div className="flex items-baseline sm:justify-end gap-2">
                              <span className={`text-xs font-semibold ${resultColorClass(m.result)}`}>
                                {resultLabel(m.result)}
                              </span>
                              {hasScore && (
                                <span className="font-mono-num text-sm font-bold text-white">
                                  {gf}–{ga}
                                </span>
                              )}
                            </div>
                            <p className="font-mono-num text-xs text-[#8fa196] sm:mt-0.5">
                              {m.goals ?? 0}G · {m.assists ?? 0}A
                              {typeof r === "number" ? ` · ${r}/10` : ""}
                              {m.isMvp ? " · MVP" : ""}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <ConfirmDialog
        open={Boolean(pendingMerge)}
        title="Unificar historial de rivales"
        description={
          pendingMerge
            ? `Ya existe un rival llamado «${pendingMerge.targetName}». Si continuás, todos los partidos de «${pendingMerge.oldName}» se unificarán bajo «${pendingMerge.newName}». Esta acción no se puede deshacer.`
            : ""
        }
        confirmLabel="Unificar rivales"
        busy={renaming}
        onConfirm={() => {
          if (pendingMerge) {
            return performRename(pendingMerge.oldName, pendingMerge.newName);
          }
        }}
        onCancel={() => setPendingMerge(null)}
      />
    </div>
  );
}
