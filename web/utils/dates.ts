const MONTHS_ES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const YMD_RE = /^(\d{4})-(\d{2})-(\d{2})/;

/** Returns today's local calendar date as YYYY-MM-DD (no UTC shift). */
export function todayLocalIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Extracts pure YYYY-MM-DD from an ISO date or timestamp without timezone drift. */
export function extractDatePart(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const match = YMD_RE.exec(iso.trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (m < 1 || m > 12 || d < 1 || d > 31 || y < 1900 || y > 2200) return null;
  return `${match[1]}-${match[2]}-${match[3]}`;
}

/** Encodes a YYYY-MM-DD string as noon UTC so it stays on the same calendar day in all timezones. */
export function toStableIsoDate(ymd: string): string {
  const clean = extractDatePart(ymd);
  return clean ? `${clean}T12:00:00.000Z` : ymd;
}

/** Formats YYYY-MM-DD or ISO string to DD/MM/YYYY without timezone conversion. */
export function fmtMatchDate(iso: string): string {
  if (!iso) return "—";
  const ymd = extractDatePart(iso);
  if (ymd) {
    const [y, m, d] = ymd.split("-");
    return `${d}/${m}/${y}`;
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  const day = String(parsed.getUTCDate()).padStart(2, "0");
  const month = String(parsed.getUTCMonth() + 1).padStart(2, "0");
  const year = parsed.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export function getMatchYear(iso: string): number | null {
  const ymd = extractDatePart(iso);
  if (ymd) return Number(ymd.slice(0, 4));
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.getUTCFullYear();
}

export function getMatchMonthIndex(iso: string): number | null {
  const ymd = extractDatePart(iso);
  if (ymd) return Number(ymd.slice(5, 7)) - 1;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.getUTCMonth();
}

export function monthGroupLabel(iso: string): string {
  const y = getMatchYear(iso);
  const m = getMatchMonthIndex(iso);
  if (y === null || m === null || m < 0 || m > 11) return "Sin fecha";
  return `${MONTHS_ES[m]} ${y}`;
}

/** Lexicographic descending comparator on pure calendar dates. */
export function compareMatchDatesDesc(a: string, b: string): number {
  const da = extractDatePart(a) ?? "";
  const db = extractDatePart(b) ?? "";
  if (da !== db) return db.localeCompare(da);
  const ta = Date.parse(a);
  const tb = Date.parse(b);
  return (Number.isFinite(tb) ? tb : 0) - (Number.isFinite(ta) ? ta : 0);
}

/** Exact integer days elapsed between a match date and today's local date. */
export function daysSinceMatchDate(
  iso: string,
  todayYmd: string = todayLocalIso(),
): number | null {
  const matchYmd = extractDatePart(iso);
  const refYmd = extractDatePart(todayYmd);
  if (!matchYmd || !refYmd) return null;

  const [my, mm, md] = matchYmd.split("-").map(Number);
  const [ry, rm, rd] = refYmd.split("-").map(Number);

  const matchUtc = Date.UTC(my, mm - 1, md);
  const refUtc = Date.UTC(ry, rm - 1, rd);
  return Math.round((refUtc - matchUtc) / 86_400_000);
}
