"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./providers/AuthProvider";
import {
  clearLocalMatchExtras,
  matchesApi,
  type Match,
  type MatchType,
  type PlayerPosition,
  type UpdateMatchRequest,
} from "@/services/matches";
import { feedbackApi, type FeedbackKind } from "@/services/feedback";
import {
  DEFAULT_PROFILE_PREFS,
  profileApi,
  type UserProfilePrefs,
} from "@/services/profile";
import {
  clearLocalTrophies,
  trophiesApi,
  type Trophy,
  type TrophyInput,
} from "@/services/trophies";
import {
  fmtMatchDate,
  getMatchYear,
  todayLocalIso,
  toStableIsoDate,
} from "@/utils/dates";
import { validateMatchConsistency } from "@/utils/stats";
import {
  defaultTrophyStyleForCompetition,
  extractTrophyNameSuggestions,
  type TrophyStyleId,
} from "@/utils/trophies";
import DashboardOverview from "./components/DashboardOverview";
import MatchFormView from "./components/MatchFormView";
import StatsView from "./components/StatsView";
import HistoryView from "./components/HistoryView";
import RivalsSection from "./components/RivalsSection";
import AchievementsView, {
  computeAchievements,
  getAchievementRarityTheme,
  getActiveAchievementDefs,
  type AchievementDef,
} from "./components/AchievementsView";
import FriendsPanel from "./components/FriendsPanel";
import ProfileView from "./components/ProfileView";
import ProfileMenu, { type ProfileSectionId } from "./components/ProfileMenu";
import ProfileOnboarding from "./components/ProfileOnboarding";
import EditMatchModal, { type MatchTrophyEditPayload } from "./components/EditMatchModal";
import FeedbackModal from "./components/FeedbackModal";
import {
  IconChart,
  IconHistory,
  IconHome,
  IconLogOut,
  IconMessage,
  IconPlus,
  IconRivals,
  IconTrophy,
  IconUsers,
} from "./components/Icons";

type TabId =
  | "inicio"
  | "registrar"
  | "stats"
  | "historial"
  | "rivales"
  | "logros"
  | "amigos"
  | "perfil";

const VALID_TABS: ReadonlySet<TabId> = new Set<TabId>([
  "inicio",
  "registrar",
  "stats",
  "historial",
  "rivales",
  "logros",
  "amigos",
  "perfil",
]);

const VALID_PROFILE_SECTIONS: ReadonlySet<ProfileSectionId> = new Set<ProfileSectionId>([
  "figurita",
  "vitrina",
  "cuenta",
]);

function readTabFromUrl(): TabId {
  if (typeof window === "undefined") return "inicio";
  const raw = new URLSearchParams(window.location.search).get("tab");
  if (raw && VALID_TABS.has(raw as TabId)) return raw as TabId;
  return "inicio";
}

function readProfileSectionFromUrl(): ProfileSectionId {
  if (typeof window === "undefined") return "figurita";
  const raw = new URLSearchParams(window.location.search).get("section");
  if (raw && VALID_PROFILE_SECTIONS.has(raw as ProfileSectionId)) {
    return raw as ProfileSectionId;
  }
  return "figurita";
}

type ToastState = {
  type: "success" | "error" | "info";
  message: string;
};

function matchTypeLabel(t: "all" | MatchType) {
  if (t === "tournament") return "Torneo";
  if (t === "cup") return "Copa";
  if (t === "friendly") return "Amistoso";
  return "Todas";
}

function ratingColor(score: number | null | undefined) {
  if (typeof score !== "number" || Number.isNaN(score)) return "#9eb0a5";
  if (score >= 8) return "#22c55e";
  if (score >= 6) return "#fbbf24";
  return "#f87171";
}

function readLocalStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocalStorage(key: string, value: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore storage quota errors
  }
}

function removeLocalStorage(key: string) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

function errorMessage(err: unknown, fallback: string) {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  mobileLabel: string;
  icon: typeof IconHome;
}> = [
  { id: "inicio", label: "Inicio", mobileLabel: "Inicio", icon: IconHome },
  { id: "historial", label: "Historial", mobileLabel: "Historial", icon: IconHistory },
  { id: "stats", label: "Estadísticas", mobileLabel: "Stats", icon: IconChart },
  { id: "logros", label: "Logros", mobileLabel: "Logros", icon: IconTrophy },
  { id: "rivales", label: "Rivales", mobileLabel: "Rivales", icon: IconRivals },
  { id: "amigos", label: "Amigos", mobileLabel: "Amigos", icon: IconUsers },
];

export default function HomePage() {
  const router = useRouter();
  const { me, loading: authLoading, logout } = useAuth();

  const [tab, setTabState] = useState<TabId>(() => readTabFromUrl());
  const [profileSection, setProfileSection] = useState<ProfileSectionId>(() =>
    readProfileSectionFromUrl(),
  );
  const [items, setItems] = useState<Match[]>([]);
  const [trophies, setTrophies] = useState<Trophy[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [savedRivals, setSavedRivals] = useState<string[]>([]);
  const [selectedRivalForH2H, setSelectedRivalForH2H] = useState<string | null>(null);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [profilePrefs, setProfilePrefs] = useState<UserProfilePrefs>(DEFAULT_PROFILE_PREFS);
  const [profileVersion, setProfileVersion] = useState(0);
  const [loadedProfileUserId, setLoadedProfileUserId] = useState<string | null>(null);

  const scrollPageToTop = useCallback((smooth: boolean) => {
    if (typeof window === "undefined") return;
    const prefersReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: 0,
      behavior: smooth && !prefersReduced ? "smooth" : "auto",
    });
  }, []);

  // Sync tab navigation with URL (?tab=...&section=...) so Back/Forward & reload work naturally
  const navigateTab = useCallback(
    (nextTab: TabId) => {
      if (nextTab === tab) {
        scrollPageToTop(true);
        return;
      }
      setTabState(nextTab);
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        if (nextTab === "inicio") {
          url.searchParams.delete("tab");
        } else {
          url.searchParams.set("tab", nextTab);
        }
        if (nextTab !== "perfil") {
          url.searchParams.delete("section");
        }
        if (url.toString() !== window.location.href) {
          window.history.pushState({ tab: nextTab }, "", url.toString());
        }
      }
      scrollPageToTop(false);
    },
    [tab, scrollPageToTop],
  );

  const navigateProfileSection = useCallback(
    (nextSection: ProfileSectionId) => {
      if (tab === "perfil" && nextSection === profileSection) {
        scrollPageToTop(true);
        return;
      }
      setTabState("perfil");
      setProfileSection(nextSection);
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.set("tab", "perfil");
        if (nextSection === "figurita") {
          url.searchParams.delete("section");
        } else {
          url.searchParams.set("section", nextSection);
        }
        if (url.toString() !== window.location.href) {
          window.history.pushState({ tab: "perfil", section: nextSection }, "", url.toString());
        }
      }
      scrollPageToTop(false);
    },
    [tab, profileSection, scrollPageToTop],
  );

  useEffect(() => {
    const onPopState = () => {
      setTabState(readTabFromUrl());
      setProfileSection(readProfileSectionFromUrl());
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Filters persisted in localStorage
  const [statsFilter, setStatsFilter] = useState<number | "all">(() => {
    const raw = readLocalStorage("futstats:formatFilter");
    if (!raw || raw === "all") return "all";
    const n = Number(raw);
    return [5, 7, 8, 11].includes(n) ? n : "all";
  });

  const [typeFilter, setTypeFilter] = useState<"all" | MatchType>(() => {
    const raw = readLocalStorage("futstats:typeFilter");
    if (raw === "friendly" || raw === "tournament" || raw === "cup") return raw;
    return "all";
  });

  const [seasonFilter, setSeasonFilter] = useState<number | "all">(() => {
    const raw = readLocalStorage("futstats:seasonFilter");
    if (!raw || raw === "all") return "all";
    const n = Number(raw);
    return Number.isFinite(n) && n >= 2000 ? n : "all";
  });

  const [rivalFilter, setRivalFilter] = useState<string>(() => {
    return readLocalStorage("futstats:rivalFilter") || "all";
  });

  // New Match Form State
  const [date, setDate] = useState<string>(() => todayLocalIso());
  const [opponent, setOpponent] = useState("");
  const [format, setFormat] = useState<number>(5);
  const [matchType, setMatchType] = useState<MatchType>("friendly");
  const [goalsScored, setGoalsScored] = useState<number>(0);
  const [goalsConceded, setGoalsConceded] = useState<number>(0);
  const [goals, setGoals] = useState<number>(0);
  const [assists, setAssists] = useState<number>(0);
  const [position, setPosition] = useState<PlayerPosition>("mid");
  const [saves, setSaves] = useState<number>(0);
  const [selfRating, setSelfRating] = useState<number>(7);
  const [isMvp, setIsMvp] = useState<boolean>(false);
  const [isChampion, setIsChampion] = useState<boolean>(false);
  const [trophyName, setTrophyName] = useState<string>("");
  const [trophyStyle, setTrophyStyle] = useState<TrophyStyleId>("gold");
  const [trophyStyleTouched, setTrophyStyleTouched] = useState<boolean>(false);
  const [notes, setNotes] = useState<string>("");
  const [savingMatch, setSavingMatch] = useState<boolean>(false);

  // Modals State
  const [editingMatch, setEditingMatch] = useState<Match | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  // Toast & Achievement Celebration State
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [unlockQueue, setUnlockQueue] = useState<AchievementDef[]>([]);

  const showToast = useCallback((type: ToastState["type"], message: string) => {
    setToast({ type, message });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3600);
  }, []);

  // Redirect unauthenticated users
  useEffect(() => {
    if (!authLoading && !me) {
      router.replace("/login");
    }
  }, [authLoading, me, router]);

  // Load matches, profile preferences, and saved rivals from cloud (with graceful local fallback)
  useEffect(() => {
    if (authLoading || !me) return;
    let cancelled = false;
    const currentUserId = me.id;

    (async () => {
      try {
        const [list, loadedProfile, loadedTrophies] = await Promise.all([
          matchesApi.list(),
          profileApi.load(currentUserId),
          trophiesApi.list().catch(() => [] as Trophy[]),
        ]);
        if (cancelled) return;

        setItems(list);
        setTrophies(loadedTrophies);
        setSavedRivals(loadedProfile.savedRivals);
        setProfilePrefs(loadedProfile.prefs);
        setProfileVersion((v) => v + 1);
        setFormat(loadedProfile.prefs.defaultFormat);
        setMatchType(loadedProfile.prefs.defaultMatchType);
        setTrophyStyle(
          defaultTrophyStyleForCompetition(
            loadedProfile.prefs.defaultMatchType === "cup" ? "cup" : "tournament",
          ),
        );
        setPosition(loadedProfile.prefs.defaultPosition);
        if (loadedProfile.prefs.defaultOpponent) {
          setOpponent(loadedProfile.prefs.defaultOpponent);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          showToast("error", errorMessage(err, "No se pudieron cargar los partidos"));
        }
      } finally {
        if (!cancelled) {
          setLoadingMatches(false);
          setLoadedProfileUserId(currentUserId);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authLoading, me, showToast]);

  const handleSaveProfilePrefs = useCallback(
    async (next: UserProfilePrefs) => {
      if (!me) {
        throw new Error("Sesión no iniciada");
      }
      const res = await profileApi.save(me.id, next, profilePrefs.displayName);
      setProfilePrefs(res.prefs);
      setProfileVersion((v) => v + 1);
      setFormat(res.prefs.defaultFormat);
      setMatchType(res.prefs.defaultMatchType);
      setPosition(res.prefs.defaultPosition);
      setOpponent(res.prefs.defaultOpponent);
      return res;
    },
    [me, profilePrefs.displayName],
  );

  const persistRivals = useCallback(
    (next: string[]) => {
      setSavedRivals(next);
      if (me) {
        void profileApi.saveRivals(me.id, next);
      }
    },
    [me],
  );

  const handleFormatChange = (f: number | "all") => {
    setStatsFilter(f);
    writeLocalStorage("futstats:formatFilter", String(f));
  };

  const handleTypeChange = (t: "all" | MatchType) => {
    setTypeFilter(t);
    writeLocalStorage("futstats:typeFilter", t);
  };

  const handleSeasonChange = (s: number | "all") => {
    setSeasonFilter(s);
    writeLocalStorage("futstats:seasonFilter", String(s));
  };

  const handleRivalFilterChange = (r: string) => {
    setRivalFilter(r);
    writeLocalStorage("futstats:rivalFilter", r);
  };

  // Derived collections
  const seasonYears = useMemo(() => {
    const set = new Set<number>();
    for (const m of items) {
      const y = getMatchYear(m.date);
      if (y !== null && y >= 2000) set.add(y);
    }
    return [...set].sort((a, b) => b - a);
  }, [items]);

  const knownRivals = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of savedRivals) {
      const trimmed = r.trim();
      if (trimmed) map.set(trimmed.toLowerCase(), trimmed);
    }
    for (const m of items) {
      const trimmed = (m.opponent ?? "").trim();
      if (trimmed && !map.has(trimmed.toLowerCase())) {
        map.set(trimmed.toLowerCase(), trimmed);
      }
    }
    return [...map.values()].sort((a, b) => a.localeCompare(b, "es"));
  }, [items, savedRivals]);

  const frequentRivals = useMemo(() => {
    const counts = new Map<string, { name: string; count: number }>();
    for (const m of items) {
      const trimmed = (m.opponent ?? "").trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      const prev = counts.get(key) ?? { name: trimmed, count: 0 };
      prev.count++;
      counts.set(key, prev);
    }
    return [...counts.values()]
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"))
      .slice(0, 6)
      .map((x) => x.name);
  }, [items]);

  const trophyNameSuggestions = useMemo(
    () => extractTrophyNameSuggestions(trophies),
    [trophies],
  );

  const trophyByMatchId = useMemo(() => {
    const map: Record<string, Trophy> = {};
    for (const t of trophies) {
      if (t.match_id) map[t.match_id] = t;
    }
    return map;
  }, [trophies]);

  const scopedDashboardItems = useMemo(() => {
    return items.filter((m) => {
      if (statsFilter !== "all" && m.format !== statsFilter) return false;
      if (seasonFilter !== "all") {
        if (getMatchYear(m.date) !== seasonFilter) return false;
      }
      return true;
    });
  }, [items, statsFilter, seasonFilter]);

  const isGoalkeeperProfile = profilePrefs.defaultPosition === "gk";

  const activeAchievementDefs = useMemo(
    () => getActiveAchievementDefs(isGoalkeeperProfile),
    [isGoalkeeperProfile],
  );

  const achievements = useMemo(() => computeAchievements(items), [items]);

  const unlockedCount = useMemo(
    () => activeAchievementDefs.filter((d) => achievements[d.key]?.unlocked).length,
    [achievements, activeAchievementDefs],
  );

  const activeUnlock = unlockQueue[0] ?? null;

  const triggerConfetti = useCallback(async (rarity?: "epic" | "legendary") => {
    try {
      const confettiModule = await import("canvas-confetti");
      const confetti = confettiModule.default;
      const theme = getAchievementRarityTheme(rarity);
      const baseOpts = {
        colors: theme.confettiColors,
        zIndex: 100,
        disableForReducedMotion: true,
      };

      confetti({
        ...baseOpts,
        particleCount: theme.confettiCount,
        spread: rarity === "legendary" ? 85 : 70,
        origin: { y: 0.58 },
      });

      if (theme.isMultiBurst) {
        const sideCount = rarity === "legendary" ? 55 : 35;
        setTimeout(() => {
          confetti({
            ...baseOpts,
            particleCount: sideCount,
            angle: 60,
            spread: 55,
            origin: { x: 0.08, y: 0.65 },
          });
          confetti({
            ...baseOpts,
            particleCount: sideCount,
            angle: 120,
            spread: 55,
            origin: { x: 0.92, y: 0.65 },
          });
        }, 180);
      }

      if (rarity === "legendary") {
        setTimeout(() => {
          confetti({
            ...baseOpts,
            particleCount: 45,
            spread: 110,
            startVelocity: 28,
            origin: { x: 0.5, y: 0.35 },
          });
        }, 420);
      }
    } catch {
      // ignore if confetti fails
    }
  }, []);

  useEffect(() => {
    if (!activeUnlock) return;
    void triggerConfetti(activeUnlock.rarity);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setUnlockQueue((q) => q.slice(1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeUnlock, triggerConfetti]);

  // Create Match (with validation & double-submit protection)
  async function handleCreateMatch(e: React.FormEvent) {
    e.preventDefault();
    if (savingMatch) return;

    const validation = validateMatchConsistency({
      date,
      opponent,
      goalsScored,
      goalsConceded,
      goals,
      assists,
    });
    if (!validation.ok) {
      showToast("error", validation.error);
      return;
    }

    const trimmedOpponent = opponent.trim();
    const result = goalsScored > goalsConceded ? 1 : goalsScored < goalsConceded ? -1 : 0;
    const prevAch = computeAchievements(items);

    try {
      setSavingMatch(true);
      const created = await matchesApi.create({
        date: toStableIsoDate(date),
        opponent: trimmedOpponent,
        format,
        matchType,
        goalsScored,
        goalsConceded,
        goals,
        assists,
        result,
        isMvp,
        is_mvp: isMvp,
        selfRating,
        position,
        saves: position === "gk" ? saves : null,
        notes: notes.trim() || null,
      });

      const nextItems = [created, ...items];
      setItems(nextItems);

      // Save trophy if champion in Tournament or Cup
      let wonTrophy = false;
      const isCompetitive = matchType === "tournament" || matchType === "cup";
      if (isChampion && isCompetitive && trophyName.replace(/\s+/g, " ").trim().length >= 2) {
        try {
          const savedTrophy = await trophiesApi.upsertForMatch(created.id, {
            name: trophyName,
            style: trophyStyle,
            year: getMatchYear(created.date) ?? new Date().getFullYear(),
            competition_type: matchType,
            opponent: trimmedOpponent,
            score_label: `${goalsScored}–${goalsConceded}`,
            match_date: created.date,
            notes: notes.trim() || null,
          });
          setTrophies((prev) => [
            savedTrophy,
            ...prev.filter((t) => t.id !== savedTrophy.id && t.match_id !== created.id),
          ]);
          wonTrophy = true;
        } catch {
          showToast("error", "El partido se guardó, pero no se pudo registrar el trofeo");
        }
      }

      // Save rival if new
      if (!savedRivals.some((r) => r.toLowerCase() === trimmedOpponent.toLowerCase())) {
        persistRivals([...savedRivals, trimmedOpponent]);
      }

      // Check newly unlocked achievements
      const nextAch = computeAchievements(nextItems);
      const newlyUnlocked = activeAchievementDefs.filter(
        (def) => !prevAch[def.key]?.unlocked && nextAch[def.key]?.unlocked,
      );
      if (newlyUnlocked.length > 0) {
        setUnlockQueue((prev) => [...prev, ...newlyUnlocked]);
      } else if (wonTrophy) {
        void triggerConfetti("legendary");
      }

      // Reset form using saved profile defaults
      setDate(todayLocalIso());
      setOpponent(profilePrefs.defaultOpponent);
      setFormat(profilePrefs.defaultFormat);
      setMatchType(profilePrefs.defaultMatchType);
      setGoalsScored(0);
      setGoalsConceded(0);
      setGoals(0);
      setAssists(0);
      setPosition(profilePrefs.defaultPosition);
      setSaves(0);
      setSelfRating(7);
      setIsMvp(false);
      setIsChampion(false);
      setTrophyName("");
      setTrophyStyle(
        defaultTrophyStyleForCompetition(
          profilePrefs.defaultMatchType === "cup" ? "cup" : "tournament",
        ),
      );
      setTrophyStyleTouched(false);
      setNotes("");

      showToast("success", wonTrophy ? "¡Campeón! Partido y trofeo guardados" : "Partido guardado");
      navigateTab("inicio");
    } catch (err: unknown) {
      showToast("error", errorMessage(err, "Error al guardar el partido"));
    } finally {
      setSavingMatch(false);
    }
  }

  async function handleSaveEdit(
    id: string,
    payload: UpdateMatchRequest,
    trophyPayload: MatchTrophyEditPayload | null,
  ) {
    const prevAch = computeAchievements(items);
    try {
      const updated = await matchesApi.update(id, payload);
      const nextItems = items.map((m) => (m.id === updated.id ? updated : m));
      setItems(nextItems);

      // Sync linked trophy if added, updated, or removed
      const isCompetitive =
        payload.matchType === "tournament" || payload.matchType === "cup";
      if (trophyPayload && isCompetitive) {
        const gf = updated.goalsScored ?? updated.goals_scored;
        const ga = updated.goalsConceded ?? updated.goals_conceded;
        const savedTrophy = await trophiesApi.upsertForMatch(updated.id, {
          name: trophyPayload.name,
          style: trophyPayload.style,
          year: getMatchYear(updated.date) ?? new Date().getFullYear(),
          competition_type: trophyPayload.competition_type,
          opponent: updated.opponent ?? null,
          score_label: typeof gf === "number" && typeof ga === "number" ? `${gf}–${ga}` : null,
          match_date: updated.date,
          notes: updated.notes ?? null,
        });
        setTrophies((prev) => [
          savedTrophy,
          ...prev.filter((t) => t.id !== savedTrophy.id && t.match_id !== updated.id),
        ]);
      } else if (trophyByMatchId[updated.id]) {
        await trophiesApi.removeForMatch(updated.id);
        setTrophies((prev) => prev.filter((t) => t.match_id !== updated.id));
      }

      setEditingMatch(null);

      const nextAch = computeAchievements(nextItems);
      const newlyUnlocked = activeAchievementDefs.filter(
        (def) => !prevAch[def.key]?.unlocked && nextAch[def.key]?.unlocked,
      );
      if (newlyUnlocked.length > 0) {
        setUnlockQueue((prev) => [...prev, ...newlyUnlocked]);
      }

      showToast("success", "Partido actualizado");
    } catch (err: unknown) {
      showToast("error", errorMessage(err, "No se pudo actualizar el partido"));
    }
  }

  async function handleDeleteMatch(id: string) {
    try {
      await matchesApi.remove(id);
      setItems((prev) => prev.filter((m) => m.id !== id));
      if (trophyByMatchId[id]) {
        await trophiesApi.removeForMatch(id).catch(() => {});
        setTrophies((prev) => prev.filter((t) => t.match_id !== id));
      }
      showToast("success", "Partido eliminado");
    } catch (err: unknown) {
      showToast("error", errorMessage(err, "No se pudo eliminar el partido"));
    }
  }

  // Manual Trophy Cabinet CRUD
  async function handleCreateTrophy(input: TrophyInput) {
    const created = await trophiesApi.create(input);
    setTrophies((prev) => [created, ...prev.filter((t) => t.id !== created.id)]);
  }

  async function handleUpdateTrophy(id: string, input: TrophyInput) {
    const updated = await trophiesApi.update(id, input);
    setTrophies((prev) => prev.map((t) => (t.id === id ? updated : t)));
  }

  async function handleDeleteTrophy(id: string) {
    await trophiesApi.remove(id);
    setTrophies((prev) => prev.filter((t) => t.id !== id));
  }

  function handleFormMatchTypeChange(nextType: MatchType) {
    setMatchType(nextType);
    if (nextType === "friendly") {
      setIsChampion(false);
    } else if (!trophyStyleTouched) {
      setTrophyStyle(defaultTrophyStyleForCompetition(nextType));
    }
  }

  // Rivals management
  function handleAddRival(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (knownRivals.some((r) => r.toLowerCase() === trimmed.toLowerCase())) {
      showToast("info", "Ese rival ya existe");
      return;
    }
    persistRivals([...savedRivals, trimmed]);
    showToast("success", `Rival «${trimmed}» agregado`);
  }

  function handleRemoveRival(name: string) {
    const next = savedRivals.filter((r) => r.toLowerCase() !== name.toLowerCase());
    persistRivals(next);
    showToast("info", `Rival «${name}» quitado`);
  }

  async function handleRenameRival(oldName: string, newName: string) {
    try {
      const updatedCount = await matchesApi.renameOpponent(oldName, newName);
      setItems((prev) =>
        prev.map((m) =>
          (m.opponent ?? "").trim().toLowerCase() === oldName.trim().toLowerCase()
            ? { ...m, opponent: newName }
            : m,
        ),
      );
      const deduplicated: string[] = [];
      for (const r of savedRivals) {
        const nextName = r.toLowerCase() === oldName.toLowerCase() ? newName : r;
        if (!deduplicated.some((d) => d.toLowerCase() === nextName.toLowerCase())) {
          deduplicated.push(nextName);
        }
      }
      if (!deduplicated.some((d) => d.toLowerCase() === newName.toLowerCase())) {
        deduplicated.push(newName);
      }
      persistRivals(deduplicated);
      showToast(
        "success",
        updatedCount > 0
          ? `Rival renombrado (${updatedCount} ${updatedCount === 1 ? "partido" : "partidos"})`
          : "Rival renombrado",
      );
    } catch (err: unknown) {
      showToast("error", errorMessage(err, "No se pudo renombrar el rival"));
    }
  }

  async function handleSendFeedback(kind: FeedbackKind, message: string) {
    try {
      await feedbackApi.create({ kind, message, page: tab });
      showToast("success", "¡Gracias! Tu sugerencia fue enviada.");
    } catch (err: unknown) {
      showToast("error", errorMessage(err, "No se pudo enviar la sugerencia"));
      throw err;
    }
  }

  const clearSessionClientData = useCallback((userId?: string | null) => {
    removeLocalStorage("futstats:formatFilter");
    removeLocalStorage("futstats:typeFilter");
    removeLocalStorage("futstats:seasonFilter");
    removeLocalStorage("futstats:rivalFilter");
    if (userId) {
      removeLocalStorage(`futstats:profile:${userId}`);
      removeLocalStorage(`futstats:rivals:${userId}`);
    }
    clearLocalMatchExtras(userId);
    clearLocalTrophies(userId);
    setItems([]);
    setTrophies([]);
    setSavedRivals([]);
    setProfilePrefs(DEFAULT_PROFILE_PREFS);
    setLoadedProfileUserId(null);
    setStatsFilter("all");
    setTypeFilter("all");
    setSeasonFilter("all");
    setRivalFilter("all");
  }, []);

  async function handleLogout() {
    const userId = me?.id;
    try {
      await logout();
    } finally {
      clearSessionClientData(userId);
      router.replace("/login");
    }
  }

  function handleAccountDeleted() {
    clearSessionClientData(me?.id);
    router.replace("/login");
  }

  const profileLoaded = Boolean(me && loadedProfileUserId === me.id);

  if (authLoading || (!me && loadingMatches) || (me && !profileLoaded)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-2 surface-card rounded-2xl px-8 py-6">
          <p className="font-display text-3xl font-bold tracking-tight text-white">
            Fut<span className="text-emerald-400">Stats</span>
          </p>
          <p className="text-xs text-[#9eb0a5]">Cargando tu perfil...</p>
        </div>
      </div>
    );
  }

  if (!me) return null;

  if (!profilePrefs.displayName.trim()) {
    return (
      <ProfileOnboarding
        email={me.email}
        initialPrefs={profilePrefs}
        onSavePrefs={handleSaveProfilePrefs}
        onLogout={handleLogout}
        onCompleted={(name) => showToast("success", `¡Bienvenido, ${name}! Tu perfil está listo.`)}
      />
    );
  }

  const activeUnlockTheme = activeUnlock
    ? getAchievementRarityTheme(activeUnlock.rarity)
    : null;

  return (
    <div className="min-h-screen text-[#f4f8f5] overflow-x-clip">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-60 bg-[#041d0f]/80 backdrop-blur-md border-r border-white/[0.11] z-30">
        <div className="px-5 pt-6 pb-5">
          <button
            type="button"
            onClick={() => navigateTab("inicio")}
            className="font-display text-3xl font-bold tracking-tight text-white text-left"
          >
            Fut<span className="text-emerald-400">Stats</span>
          </button>
          <p className="text-xs text-[#64776c] mt-0.5">Estadísticas personales</p>

          <button
            type="button"
            onClick={() => navigateTab("registrar")}
            className={`mt-5 w-full h-11 rounded-xl font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              tab === "registrar"
                ? "bg-emerald-400 text-black"
                : "bg-emerald-500 hover:bg-emerald-400 text-black"
            }`}
          >
            <IconPlus size={16} />
            <span>Registrar partido</span>
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-1 overflow-y-auto" aria-label="Navegación principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => navigateTab(item.id)}
                className={`w-full h-11 px-3.5 rounded-xl flex items-center justify-between text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-emerald-500/12 text-emerald-300"
                    : "text-[#9eb0a5] hover:text-white hover:bg-white/[0.04]"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon size={18} className={active ? "text-emerald-400" : "text-[#6f8277]"} />
                  <span>{item.label}</span>
                </span>
                {item.id === "logros" && (
                  <span className="font-mono-num text-xs text-[#6f8277]">
                    {unlockedCount}/{activeAchievementDefs.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/[0.08] space-y-1">
          <ProfileMenu
            variant="desktop"
            displayName={profilePrefs.displayName}
            email={me.email}
            jerseyNumber={profilePrefs.jerseyNumber}
            avatar={profilePrefs.avatar}
            trophyCount={trophies.length}
            isProfileTab={tab === "perfil"}
            activeSection={profileSection}
            onSelectSection={navigateProfileSection}
            onLogout={handleLogout}
          />

          <button
            type="button"
            onClick={() => setFeedbackOpen(true)}
            className="w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-xs font-medium text-[#9eb0a5] hover:text-white hover:bg-white/[0.04] transition-colors cursor-pointer"
          >
            <IconMessage size={15} />
            <span>Enviar sugerencia</span>
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="w-full h-9 px-3 rounded-xl flex items-center gap-2.5 text-xs font-medium text-[#9eb0a5] hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            <IconLogOut size={15} />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Fixed Header */}
      <header className="lg:hidden fixed top-0 inset-x-0 z-40 h-14 px-3.5 bg-[#041d0f]/92 backdrop-blur-md border-b border-white/[0.11] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigateTab("inicio")}
          className="font-display text-2xl font-bold tracking-tight text-white"
        >
          Fut<span className="text-emerald-400">Stats</span>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => navigateTab("registrar")}
            className="h-10 px-3.5 rounded-xl bg-emerald-500 text-black font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
          >
            <IconPlus size={14} />
            <span>Partido</span>
          </button>
          <ProfileMenu
            variant="mobile"
            displayName={profilePrefs.displayName}
            email={me.email}
            jerseyNumber={profilePrefs.jerseyNumber}
            avatar={profilePrefs.avatar}
            trophyCount={trophies.length}
            isProfileTab={tab === "perfil"}
            activeSection={profileSection}
            onSelectSection={navigateProfileSection}
            onLogout={handleLogout}
          />
        </div>
      </header>

      {/* Main Content Shell */}
      <div className="pt-14 lg:pt-0 lg:pl-60 min-h-screen flex flex-col">
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8 pb-28 lg:pb-12">
          {loadingMatches ? (
            <div className="surface-card rounded-2xl p-10 text-center">
              <p className="text-sm text-[#8fa196]">Cargando tus partidos...</p>
            </div>
          ) : (
            <>
              {tab === "inicio" && (
                <DashboardOverview
                  items={items}
                  scopedItems={scopedDashboardItems}
                  seasonFilter={seasonFilter}
                  seasonYears={seasonYears}
                  onSeasonChange={handleSeasonChange}
                  statsFilter={statsFilter}
                  onFormatChange={handleFormatChange}
                  onGoRegister={() => navigateTab("registrar")}
                  onGoHistory={() => navigateTab("historial")}
                  onGoStats={() => navigateTab("stats")}
                  onGoRival={(r) => {
                    setSelectedRivalForH2H(r);
                    navigateTab("rivales");
                  }}
                  fmtDate={fmtMatchDate}
                  ratingColor={ratingColor}
                />
              )}

              {tab === "registrar" && (
                <MatchFormView
                  date={date}
                  onDateChange={setDate}
                  maxDate={todayLocalIso()}
                  opponent={opponent}
                  onOpponentChange={setOpponent}
                  knownRivals={knownRivals}
                  frequentRivals={frequentRivals}
                  format={format}
                  onFormatChange={setFormat}
                  matchType={matchType}
                  onMatchTypeChange={handleFormMatchTypeChange}
                  goalsScored={goalsScored}
                  onGoalsScoredChange={setGoalsScored}
                  goalsConceded={goalsConceded}
                  onGoalsConcededChange={setGoalsConceded}
                  goals={goals}
                  onGoalsChange={setGoals}
                  assists={assists}
                  onAssistsChange={setAssists}
                  position={position}
                  onPositionChange={setPosition}
                  saves={saves}
                  onSavesChange={setSaves}
                  selfRating={selfRating}
                  onSelfRatingChange={setSelfRating}
                  isMvp={isMvp}
                  onToggleMvp={() => setIsMvp((v) => !v)}
                  isChampion={isChampion}
                  onToggleChampion={() => setIsChampion((v) => !v)}
                  trophyName={trophyName}
                  onTrophyNameChange={setTrophyName}
                  trophyStyle={trophyStyle}
                  onTrophyStyleChange={(s) => {
                    setTrophyStyleTouched(true);
                    setTrophyStyle(s);
                  }}
                  trophySuggestions={trophyNameSuggestions}
                  notes={notes}
                  onNotesChange={setNotes}
                  saving={savingMatch}
                  onSubmit={handleCreateMatch}
                  onFocusChange={setIsInputFocused}
                  onToastInfo={(m) => showToast("info", m)}
                  onToastError={(m) => showToast("error", m)}
                  ratingColor={ratingColor}
                  fmtDate={fmtMatchDate}
                />
              )}

              {tab === "stats" && (
                <StatsView
                  items={items}
                  statsFilter={statsFilter}
                  onFormatChange={handleFormatChange}
                  typeFilter={typeFilter}
                  onTypeChange={handleTypeChange}
                  seasonFilter={seasonFilter}
                  seasonYears={seasonYears}
                  onSeasonChange={handleSeasonChange}
                  rivalFilter={rivalFilter}
                  knownRivals={knownRivals}
                  onRivalChange={handleRivalFilterChange}
                  fmtDate={fmtMatchDate}
                  ratingColor={ratingColor}
                />
              )}

              {tab === "historial" && (
                <HistoryView
                  items={items}
                  trophyByMatchId={trophyByMatchId}
                  knownRivals={knownRivals}
                  seasonYears={seasonYears}
                  initialRivalFilter={rivalFilter}
                  onRivalFilterChange={handleRivalFilterChange}
                  onEditMatch={setEditingMatch}
                  onDeleteMatch={handleDeleteMatch}
                  onGoRival={(r) => {
                    setSelectedRivalForH2H(r);
                    navigateTab("rivales");
                  }}
                  onGoRegister={() => navigateTab("registrar")}
                  fmtDate={fmtMatchDate}
                  matchTypeLabel={matchTypeLabel}
                  ratingColor={ratingColor}
                />
              )}

              {tab === "rivales" && (
                <RivalsSection
                  matches={items}
                  savedRivals={savedRivals}
                  initialSelectedRival={selectedRivalForH2H}
                  onClearInitialRival={() => setSelectedRivalForH2H(null)}
                  onAddRival={handleAddRival}
                  onRemoveRival={handleRemoveRival}
                  onRenameRival={handleRenameRival}
                  onFilterHistoryByRival={(r) => {
                    handleRivalFilterChange(r);
                    navigateTab("historial");
                  }}
                  onRegisterAgainstRival={(r) => {
                    setOpponent(r);
                    navigateTab("registrar");
                  }}
                  fmtDate={fmtMatchDate}
                  matchTypeLabel={matchTypeLabel}
                  ratingColor={ratingColor}
                />
              )}

              {tab === "logros" && (
                <AchievementsView
                  achievements={achievements}
                  isGoalkeeper={isGoalkeeperProfile}
                  fmtDate={fmtMatchDate}
                />
              )}

              {tab === "amigos" && (
                <FriendsPanel
                  years={seasonYears}
                  myDisplayName={profilePrefs.displayName}
                  myJerseyNumber={profilePrefs.jerseyNumber}
                  myPosition={profilePrefs.defaultPosition}
                  myPreferredFoot={profilePrefs.preferredFoot}
                  myAvatar={profilePrefs.avatar}
                  onGoProfile={() =>
                    navigateProfileSection(profilePrefs.displayName.trim() ? "figurita" : "cuenta")
                  }
                />
              )}

              {tab === "perfil" && (
                <ProfileView
                  key={`${me.id}-${profileVersion}`}
                  email={me.email}
                  prefs={profilePrefs}
                  items={items}
                  trophies={trophies}
                  knownRivals={knownRivals}
                  unlockedAchievements={unlockedCount}
                  totalAchievements={activeAchievementDefs.length}
                  activeSection={profileSection}
                  onChangeSection={navigateProfileSection}
                  fmtDate={fmtMatchDate}
                  onSavePrefs={handleSaveProfilePrefs}
                  onCreateTrophy={handleCreateTrophy}
                  onUpdateTrophy={handleUpdateTrophy}
                  onDeleteTrophy={handleDeleteTrophy}
                  onOpenFeedback={() => setFeedbackOpen(true)}
                  onLogout={handleLogout}
                  onAccountDeleted={handleAccountDeleted}
                  onToast={showToast}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      {!isInputFocused && (
        <nav
          aria-label="Navegación móvil"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#041d0f]/90 backdrop-blur-md border-t border-white/[0.11] px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
        >
          <div className="grid grid-cols-6 gap-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => navigateTab(item.id)}
                  className={`min-h-[46px] rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors ${
                    active ? "text-emerald-400" : "text-[#7c8f84]"
                  }`}
                >
                  <Icon size={18} />
                  <span className="text-[10px] font-semibold leading-none truncate max-w-full px-0.5">
                    {item.mobileLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Extracted Modals */}
      <EditMatchModal
        key={editingMatch?.id ?? "closed"}
        match={editingMatch}
        existingTrophy={editingMatch ? (trophyByMatchId[editingMatch.id] ?? null) : null}
        trophySuggestions={trophyNameSuggestions}
        ratingColor={ratingColor}
        onClose={() => setEditingMatch(null)}
        onSave={handleSaveEdit}
        onError={(msg) => showToast("error", msg)}
      />

      <FeedbackModal
        open={feedbackOpen}
        onClose={() => setFeedbackOpen(false)}
        onSubmit={handleSendFeedback}
      />

      {/* Achievement Unlock Celebration Overlay */}
      {activeUnlock && activeUnlockTheme && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="achievement-unlock-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setUnlockQueue((q) => q.slice(1))}
        >
          <div
            className={`w-full max-w-sm rounded-2xl overflow-hidden border animate-in ${activeUnlockTheme.modalCardClass}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={activeUnlockTheme.modalTopStripClass} aria-hidden="true" />
            <div className="p-7 text-center space-y-4">
              <div className="space-y-2">
                <p
                  className={`text-xs font-semibold uppercase tracking-widest ${activeUnlockTheme.modalKickerClass}`}
                >
                  Logro desbloqueado
                </p>
                {activeUnlockTheme.badgeText && (
                  <span
                    className={`inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${activeUnlockTheme.modalBadgeClass}`}
                  >
                    {activeUnlockTheme.badgeText}
                  </span>
                )}
              </div>

              <div
                className={`w-20 h-20 rounded-2xl border mx-auto flex items-center justify-center text-5xl ${activeUnlockTheme.modalIconRingClass}`}
                aria-hidden="true"
              >
                {activeUnlock.icon}
              </div>

              <div>
                <h3
                  id="achievement-unlock-title"
                  className="font-display text-3xl font-bold text-white"
                >
                  {activeUnlock.title}
                </h3>
                <p className="text-sm text-[#9eb0a5] mt-1">
                  {typeof activeUnlock.description === "function"
                    ? activeUnlock.description(
                        achievements[activeUnlock.key] ?? {
                          current: 0,
                          target: 1,
                          unlocked: true,
                        },
                      )
                    : activeUnlock.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setUnlockQueue((q) => q.slice(1))}
                className={`w-full h-11 rounded-xl font-semibold text-sm transition-colors cursor-pointer ${activeUnlockTheme.modalButtonClass}`}
              >
                {unlockQueue.length > 1
                  ? `Siguiente (${unlockQueue.length - 1} más)`
                  : "Continuar"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`fixed top-16 lg:top-5 left-4 right-4 sm:left-auto sm:right-5 z-50 sm:max-w-sm px-4 py-3 rounded-xl border text-sm font-medium shadow-xl ${
            toast.type === "error"
              ? "bg-[#1c0f10] border-red-500/40 text-red-200"
              : toast.type === "success"
                ? "bg-[#0d1d13] border-emerald-500/40 text-emerald-200"
                : "bg-[#0e1511] border-white/15 text-white"
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
