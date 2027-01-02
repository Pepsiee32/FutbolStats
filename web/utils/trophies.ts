import type { Trophy } from "@/services/trophies";

export type TrophyStyleId = "gold" | "silver" | "continental" | "shield";
export type TrophyCompetitionType = "tournament" | "cup";

export const TROPHY_STYLES: ReadonlyArray<{
  id: TrophyStyleId;
  label: string;
  subtitle: string;
}> = [
  { id: "gold", label: "Clásica", subtitle: "Dorada con estrella" },
  { id: "silver", label: "Plateada", subtitle: "Copa de plata" },
  { id: "continental", label: "Mundial", subtitle: "Globo dorado" },
  { id: "shield", label: "Supercopa", subtitle: "Copa con pelota" },
];

export const MAX_TROPHY_NAME_LENGTH = 40;

export function normalizeTrophyName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, MAX_TROPHY_NAME_LENGTH);
}

export function normalizeTrophyStyle(raw: unknown): TrophyStyleId {
  if (raw === "gold" || raw === "silver" || raw === "continental" || raw === "shield") {
    return raw;
  }
  return "gold";
}

export function normalizeTrophyCompetition(raw: unknown): TrophyCompetitionType {
  if (raw === "cup") return "cup";
  return "tournament";
}

export function normalizeTrophyYear(raw: unknown): number {
  const currentYear = new Date().getFullYear();
  const n = typeof raw === "number" ? raw : Number(raw);
  if (!Number.isFinite(n)) return currentYear;
  return Math.max(1990, Math.min(2100, Math.floor(n)));
}

export function trophyGroupKey(name: string): string {
  return normalizeTrophyName(name)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function formatTrophyYears(years: number[]): string {
  const unique = [...new Set(years.filter((y) => Number.isFinite(y)))].sort((a, b) => a - b);
  if (unique.length === 0) return "";
  if (unique.length === 1) return String(unique[0]);

  // Compact contiguous runs of 3+ years (e.g. [2024, 2025, 2026] -> "2024–26")
  const segments: string[] = [];
  let runStart = unique[0];
  let runEnd = unique[0];

  const flush = () => {
    if (runEnd - runStart >= 2) {
      const sameCentury = Math.floor(runStart / 100) === Math.floor(runEnd / 100);
      const endLabel = sameCentury ? String(runEnd).slice(-2) : String(runEnd);
      segments.push(`${runStart}–${endLabel}`);
    } else if (runEnd === runStart + 1) {
      segments.push(String(runStart), String(runEnd));
    } else {
      segments.push(String(runStart));
    }
  };

  for (let i = 1; i < unique.length; i++) {
    if (unique[i] === runEnd + 1) {
      runEnd = unique[i];
    } else {
      flush();
      runStart = unique[i];
      runEnd = unique[i];
    }
  }
  flush();

  return segments.join(", ");
}

export type TrophyCabinetGroup = {
  key: string;
  name: string;
  style: TrophyStyleId;
  count: number;
  years: number[];
  yearsLabel: string;
  latestYear: number;
  items: Trophy[];
};

export function groupTrophiesForCabinet(trophies: Trophy[]): TrophyCabinetGroup[] {
  const map = new Map<string, Trophy[]>();

  for (const t of trophies) {
    const key = trophyGroupKey(t.name) || t.id;
    const arr = map.get(key) ?? [];
    arr.push(t);
    map.set(key, arr);
  }

  const groups: TrophyCabinetGroup[] = [];

  for (const [key, list] of map.entries()) {
    const sorted = [...list].sort((a, b) => {
      if (b.year !== a.year) return b.year - a.year;
      return (b.match_date ?? b.created_at ?? "").localeCompare(
        a.match_date ?? a.created_at ?? "",
      );
    });
    const latest = sorted[0];
    const years = sorted.map((t) => t.year);

    groups.push({
      key,
      name: latest.name,
      style: latest.style,
      count: sorted.length,
      years,
      yearsLabel: formatTrophyYears(years),
      latestYear: latest.year,
      items: sorted,
    });
  }

  return groups.sort(
    (a, b) =>
      b.count - a.count ||
      b.latestYear - a.latestYear ||
      a.name.localeCompare(b.name, "es", { sensitivity: "base" }),
  );
}

export function extractTrophyNameSuggestions(trophies: Trophy[]): string[] {
  const map = new Map<string, string>();
  for (const t of trophies) {
    const clean = normalizeTrophyName(t.name);
    if (!clean) continue;
    const key = trophyGroupKey(clean);
    if (!map.has(key)) map.set(key, clean);
  }
  return [...map.values()].sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));
}

export function defaultTrophyStyleForCompetition(
  competition: TrophyCompetitionType,
): TrophyStyleId {
  return competition === "cup" ? "silver" : "gold";
}
