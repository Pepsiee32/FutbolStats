"use client";

import { useMemo, useState } from "react";
import {
  positionLabel,
  type Match,
  type MatchType,
  type PlayerPosition,
} from "@/services/matches";
import { auth } from "@/services/auth";
import {
  DEFAULT_PROFILE_PREFS,
  loadLocalProfilePrefs,
  saveLocalProfilePrefs,
  type PreferredFoot,
  type UserProfilePrefs,
} from "@/services/profile";
import { validatePasswordStrength } from "@/utils/stats";
import { computeCardFromMatches, type PlayerAvatarConfig } from "@/utils/playerCard";
import AvatarCustomizerModal from "./AvatarCustomizerModal";
import ConfirmDialog from "./ConfirmDialog";
import PlayerCard from "./PlayerCard";
import {
  IconCheck,
  IconChevronDown,
  IconEdit,
  IconEye,
  IconEyeOff,
  IconInfo,
  IconLock,
  IconLogOut,
  IconMessage,
  IconTrash,
} from "./Icons";

export { DEFAULT_PROFILE_PREFS };
export type { PreferredFoot, UserProfilePrefs };
export const loadProfilePrefs = loadLocalProfilePrefs;
export const saveProfilePrefs = saveLocalProfilePrefs;

function footLabel(foot: PreferredFoot) {
  if (foot === "right") return "Derecho";
  if (foot === "left") return "Zurdo";
  if (foot === "both") return "Ambidiestro";
  return "";
}

function matchTypeText(t: MatchType) {
  if (t === "tournament") return "Torneo";
  if (t === "cup") return "Copa";
  return "Amistoso";
}

function errorMessage(err: unknown, fallback: string) {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

type ProfileViewProps = {
  email: string;
  prefs: UserProfilePrefs;
  items: Match[];
  knownRivals: string[];
  unlockedAchievements: number;
  totalAchievements: number;
  onSavePrefs: (next: UserProfilePrefs) => Promise<{ prefs: UserProfilePrefs; cloudSynced: boolean }>;
  onOpenFeedback: () => void;
  onLogout: () => Promise<void>;
  onAccountDeleted: () => void;
  onToast: (type: "success" | "error" | "info", msg: string) => void;
};

const POSITIONS: Array<{ value: PlayerPosition; label: string }> = [
  { value: "gk", label: "Arquero" },
  { value: "def", label: "Defensor" },
  { value: "mid", label: "Mediocampista" },
  { value: "fwd", label: "Delantero" },
];

const FEET: Array<{ value: PreferredFoot; label: string }> = [
  { value: "right", label: "Derecho" },
  { value: "left", label: "Zurdo" },
  { value: "both", label: "Ambidiestro" },
];

export default function ProfileView({
  email,
  prefs,
  items,
  knownRivals,
  unlockedAchievements,
  totalAchievements,
  onSavePrefs,
  onOpenFeedback,
  onLogout,
  onAccountDeleted,
  onToast,
}: ProfileViewProps) {
  const [draft, setDraft] = useState<UserProfilePrefs>(prefs);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [cardInfoOpen, setCardInfoOpen] = useState(false);

  // Change password state
  const [pwOpen, setPwOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  // Delete account modal state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const career = useMemo(() => {
    const played = items.length;
    const wins = items.filter((m) => m.result === 1).length;
    const goals = items.reduce((acc, m) => acc + (m.goals ?? 0), 0);
    const assists = items.reduce((acc, m) => acc + (m.assists ?? 0), 0);
    const mvps = items.filter((m) => m.isMvp).length;

    return {
      played,
      winRate: played > 0 ? (wins / played) * 100 : 0,
      goals,
      assists,
      mvps,
    };
  }, [items]);

  const cardMetrics = useMemo(
    () => computeCardFromMatches(items, draft.defaultPosition, unlockedAchievements),
    [items, draft.defaultPosition, unlockedAchievements],
  );

  async function handleSaveAvatar(nextAvatar: PlayerAvatarConfig) {
    if (savingAvatar) return;
    setSavingAvatar(true);
    try {
      const base = prefs.displayName.trim() ? prefs : draft;
      const result = await onSavePrefs({ ...base, avatar: nextAvatar });
      setDraft((prev) => ({ ...prev, avatar: result.prefs.avatar }));
      setAvatarModalOpen(false);
      onToast("success", "Figurita guardada");
    } catch (err: unknown) {
      onToast("error", errorMessage(err, "No se pudo guardar tu figurita"));
    } finally {
      setSavingAvatar(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setFormError(null);

    const cleanedName = draft.displayName.trim().replace(/\s+/g, " ");
    if (!cleanedName) {
      setFormError("El nombre o apodo público es obligatorio");
      return;
    }
    if (cleanedName.length < 3 || cleanedName.length > 20) {
      setFormError("El nombre o apodo debe tener entre 3 y 20 caracteres");
      return;
    }
    if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+( [A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+)*$/.test(cleanedName)) {
      setFormError("Usá solo letras, números y espacios en tu nombre");
      return;
    }

    const cleanedJersey = draft.jerseyNumber.replace(/\D/g, "").slice(0, 2);
    const jerseyNum = Number(cleanedJersey);
    if (!cleanedJersey || !Number.isInteger(jerseyNum) || jerseyNum < 1 || jerseyNum > 99) {
      setFormError("Ingresá tu dorsal (un número del 1 al 99)");
      return;
    }

    const next: UserProfilePrefs = {
      ...draft,
      displayName: cleanedName,
      jerseyNumber: String(jerseyNum),
    };

    setSaving(true);
    try {
      const result = await onSavePrefs(next);
      setDraft(result.prefs);
      onToast("success", "Perfil y valores predefinidos guardados");
    } catch (err: unknown) {
      const msg = errorMessage(err, "No se pudo guardar el perfil");
      setFormError(msg);
      onToast("error", msg);
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (savingPw) return;
    setPwError(null);

    if (!newPassword) {
      setPwError("Ingresá tu nueva contraseña");
      return;
    }

    const strengthErr = validatePasswordStrength(newPassword);
    if (strengthErr) {
      setPwError(strengthErr);
      return;
    }

    if (!confirmPassword) {
      setPwError("Confirmá tu nueva contraseña");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPwError("Las contraseñas no coinciden");
      return;
    }

    try {
      setSavingPw(true);
      await auth.updatePassword(newPassword);
      setNewPassword("");
      setConfirmPassword("");
      setPwOpen(false);
      onToast("success", "Contraseña actualizada");
    } catch (err: unknown) {
      setPwError(errorMessage(err, "No se pudo actualizar la contraseña"));
    } finally {
      setSavingPw(false);
    }
  }

  async function handleConfirmDeleteAccount() {
    try {
      setDeletingAccount(true);
      await auth.deleteAccount();
      setDeleteDialogOpen(false);
      onAccountDeleted();
    } catch (err: unknown) {
      onToast("error", errorMessage(err, "No se pudo eliminar la cuenta"));
    } finally {
      setDeletingAccount(false);
    }
  }

  const displayTitle = draft.displayName.trim() || email.split("@")[0] || "Jugador";

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
            Mi Perfil
          </h2>
          <p className="text-sm text-[#a3b8ab] mt-1">
            Configurá tu ficha de jugador y los valores predefinidos al registrar cada partido.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void onLogout()}
          className="h-10 px-3.5 rounded-xl bg-white/[0.05] hover:bg-red-500/15 border border-white/[0.08] hover:border-red-500/30 text-xs font-semibold text-[#c7d3cc] hover:text-red-300 inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
        >
          <IconLogOut size={15} />
          <span>Salir</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Player Collectible Card & Career Summary */}
        <div className="lg:col-span-5 lg:col-start-1 lg:row-start-1 surface-card rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-emerald-400">Tu figurita</p>
              <p className="text-xs text-[#8fa196] truncate mt-0.5">{email}</p>
            </div>
            <button
              type="button"
              onClick={() => setAvatarModalOpen(true)}
              className="h-10 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <IconEdit size={14} />
              <span>Personalizar</span>
            </button>
          </div>

          <PlayerCard
            displayName={displayTitle}
            jerseyNumber={draft.jerseyNumber}
            position={draft.defaultPosition}
            preferredFoot={draft.preferredFoot}
            avatar={draft.avatar}
            metrics={cardMetrics}
          />

          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={() => setCardInfoOpen((prev) => !prev)}
              aria-expanded={cardInfoOpen}
              aria-controls="card-formula-explanation"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#9eb0a5] hover:text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
            >
              <IconInfo size={14} className="text-emerald-400" />
              <span>¿Cómo se calcula?</span>
              <IconChevronDown
                size={14}
                className={`transition-transform duration-200 ${cardInfoOpen ? "rotate-180" : ""}`}
              />
            </button>

            {cardInfoOpen && (
              <div
                id="card-formula-explanation"
                className="mt-2.5 w-full rounded-xl bg-[#04140b]/90 border border-white/[0.08] p-4 space-y-3.5 text-xs text-[#b7c7bd] leading-relaxed animate-in"
              >
                <div>
                  <p className="font-semibold text-white">Media general (máximo 90)</p>
                  <p className="mt-1">
                    Se calcula con tus partidos registrados y se adapta a tu posición:
                  </p>
                  <ul className="mt-1.5 space-y-1 pl-3.5 list-disc marker:text-emerald-400/70">
                    <li>
                      <span className="text-[#e3ede7] font-medium">
                        Delanteros y mediocampistas:
                      </span>{" "}
                      victorias, puntaje promedio, goles, asistencias y premios MVP.
                    </li>
                    <li>
                      <span className="text-[#e3ede7] font-medium">Defensores:</span> victorias,
                      puntaje promedio, partidos sin perder, arcos en cero y MVP.
                    </li>
                    <li>
                      <span className="text-[#e3ede7] font-medium">Arqueros:</span> victorias,
                      puntaje promedio, atajadas, arcos en cero y MVP.
                    </li>
                  </ul>
                </div>

                <div className="pt-2.5 border-t border-white/[0.06]">
                  <p className="font-semibold text-white">Trayectoria y constancia</p>
                  <p className="mt-1">
                    Quienes recién arrancan tienen una media más moderada hasta juntar rodaje. A
                    medida que cargás más partidos, tu media se consolida y suma un bonus por
                    constancia: jugar y registrar siempre te beneficia.
                  </p>
                </div>

                <div className="pt-2.5 border-t border-white/[0.06]">
                  <p className="font-semibold text-white">Los 6 atributos (hasta 90)</p>
                  <dl className="mt-1.5 space-y-1.5">
                    <div className="flex items-baseline gap-2">
                      <dt className="font-display font-bold tracking-wider text-emerald-400 shrink-0 w-20 whitespace-nowrap">
                        TIR / ATA
                      </dt>
                      <dd>Goles por partido (o atajadas por partido en arqueros).</dd>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <dt className="font-display font-bold tracking-wider text-emerald-400 shrink-0 w-20 whitespace-nowrap">
                        PAS / MUR
                      </dt>
                      <dd>Asistencias por partido (o arcos en cero en arqueros).</dd>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <dt className="font-display font-bold tracking-wider text-emerald-400 shrink-0 w-20 whitespace-nowrap">
                        FIG
                      </dt>
                      <dd>Frecuencia de premios MVP.</dd>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <dt className="font-display font-bold tracking-wider text-emerald-400 shrink-0 w-20 whitespace-nowrap">
                        SOL
                      </dt>
                      <dd>Porcentaje de partidos sin perder.</dd>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <dt className="font-display font-bold tracking-wider text-emerald-400 shrink-0 w-20 whitespace-nowrap">
                        MEN
                      </dt>
                      <dd>Victorias y mejor racha.</dd>
                    </div>
                    <div className="flex items-baseline gap-2">
                      <dt className="font-display font-bold tracking-wider text-emerald-400 shrink-0 w-20 whitespace-nowrap">
                        EXP
                      </dt>
                      <dd>Experiencia por cantidad de partidos jugados.</dd>
                    </div>
                  </dl>
                </div>

                <div className="pt-2.5 border-t border-white/[0.06]">
                  <p className="font-semibold text-white">Diseños de carta</p>
                  <p className="mt-1">
                    <span className="text-[#e3ede7] font-medium">FutStats</span> y{" "}
                    <span className="text-[#e3ede7] font-medium">Bronce</span> vienen
                    desbloqueadas desde el inicio.{" "}
                    <span className="text-[#e3ede7] font-medium">
                      Plata, Oro, Épica y Leyenda
                    </span>{" "}
                    se destraban automáticamente al sumar partidos, subir tu media o conseguir
                    logros.
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-[#c7d3cc] pt-3 border-t border-white/[0.08]">
            <span>
              {draft.defaultPosition ? positionLabel(draft.defaultPosition) : "Sin posición fija"}
            </span>
            {draft.preferredFoot && (
              <>
                <span className="text-[#5e7066]" aria-hidden="true">
                  ·
                </span>
                <span>Pie {footLabel(draft.preferredFoot).toLowerCase()}</span>
              </>
            )}
            <span className="text-[#5e7066]" aria-hidden="true">
              ·
            </span>
            <span>
              Predefinido: F{draft.defaultFormat} ({matchTypeText(draft.defaultMatchType)})
            </span>
          </div>

          {/* Career mini stats */}
          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/[0.08]">
            <div>
              <p className="text-xs text-[#7c8f84]">Partidos / Efectividad</p>
              <p className="font-mono-num text-xl font-bold text-white mt-0.5">
                {career.played}{" "}
                <span className="text-sm text-emerald-400">({career.winRate.toFixed(0)}%)</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-[#7c8f84]">Goles / Asistencias</p>
              <p className="font-mono-num text-xl font-bold text-white mt-0.5">
                {career.goals}G · {career.assists}A
              </p>
            </div>
            <div>
              <p className="text-xs text-[#7c8f84]">Premios MVP</p>
              <p className="font-mono-num text-xl font-bold text-amber-300 mt-0.5">
                {career.mvps}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#7c8f84]">Logros</p>
              <p className="font-mono-num text-xl font-bold text-white mt-0.5">
                {unlockedAchievements}/{totalAchievements}
              </p>
            </div>
          </div>
        </div>

        {/* Settings & Defaults Form (right after player card on mobile, right column on desktop) */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:row-span-2 surface-card rounded-2xl p-4 sm:p-7 space-y-6 min-w-0"
        >
          {/* Datos del jugador */}
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Datos personales</h3>
              <p className="text-xs text-[#7c8f84] mt-0.5">
                Tu apodo es público y se muestra a tus amigos en la tabla de comparación.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 min-w-0">
                <label
                  htmlFor="profile-display-name"
                  className="block text-xs font-semibold text-[#8fa196] mb-1.5"
                >
                  Nombre o apodo
                </label>
                <input
                  id="profile-display-name"
                  type="text"
                  maxLength={20}
                  placeholder="Ej: Pelusa, El 10, Discoteca"
                  value={draft.displayName}
                  onChange={(e) => {
                    setFormError(null);
                    setDraft((p) => ({ ...p, displayName: e.target.value }));
                  }}
                  className="w-full min-w-0 h-11 bg-[#111a15] border border-white/[0.08] rounded-xl px-3.5 text-sm text-white outline-none focus:border-emerald-500"
                  style={{ fontSize: "16px" }}
                />
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="profile-jersey-number"
                  className="block text-xs font-semibold text-[#8fa196] mb-1.5"
                >
                  Dorsal (1–99) <span className="text-emerald-400">*</span>
                </label>
                <input
                  id="profile-jersey-number"
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  placeholder="10"
                  value={draft.jerseyNumber}
                  onChange={(e) => {
                    setFormError(null);
                    setDraft((p) => ({
                      ...p,
                      jerseyNumber: e.target.value.replace(/\D/g, "").slice(0, 2),
                    }));
                  }}
                  className="w-full min-w-0 h-11 bg-[#111a15] border border-white/[0.08] rounded-xl px-3.5 text-sm font-mono-num text-white outline-none focus:border-emerald-500"
                  style={{ fontSize: "16px" }}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8fa196] mb-2">Pie hábil</label>
              <div className="grid grid-cols-3 gap-2">
                {FEET.map((f) => {
                  const active = draft.preferredFoot === f.value;
                  return (
                    <button
                      key={f.value}
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({ ...p, preferredFoot: active ? "" : f.value }))
                      }
                      className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold border transition-colors ${
                        active
                          ? "bg-emerald-500/15 border-emerald-500/60 text-emerald-300"
                          : "bg-[#111a15] border-white/[0.08] text-[#c7d3cc] hover:border-white/20"
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Predefinidos para nuevos partidos */}
          <div className="pt-5 border-t border-white/[0.08] space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Valores predefinidos al registrar partido
              </h3>
              <p className="text-xs text-[#7c8f84] mt-0.5">
                Se cargarán automáticamente cada vez que agregues un partido nuevo.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#8fa196] mb-2">
                  Formato habitual
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[5, 7, 8, 11].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, defaultFormat: f }))}
                      className={`min-h-[44px] rounded-xl text-xs font-semibold border transition-colors ${
                        draft.defaultFormat === f
                          ? "bg-emerald-500 text-black border-emerald-500"
                          : "bg-[#111a15] text-[#c7d3cc] border-white/[0.08] hover:border-white/20"
                      }`}
                    >
                      F{f}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#8fa196] mb-2">
                  Competencia habitual
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { value: "friendly", label: "Amistoso" },
                      { value: "tournament", label: "Torneo" },
                      { value: "cup", label: "Copa" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, defaultMatchType: t.value }))}
                      className={`min-h-[44px] px-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                        draft.defaultMatchType === t.value
                          ? "bg-emerald-500 text-black border-emerald-500"
                          : "bg-[#111a15] text-[#c7d3cc] border-white/[0.08] hover:border-white/20"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8fa196] mb-2">
                Posición habitual
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {POSITIONS.map((p) => {
                  const active = draft.defaultPosition === p.value;
                  return (
                    <button
                      key={p.value}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, defaultPosition: p.value }))}
                      className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                        active
                          ? "bg-emerald-500 text-black border-emerald-500"
                          : "bg-[#111a15] border-white/[0.08] text-[#c7d3cc] hover:border-white/20"
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {knownRivals.length > 0 && (
              <div className="min-w-0">
                <label className="block text-xs font-semibold text-[#8fa196] mb-1.5">
                  Rival predefinido <span className="font-normal text-[#5e7066]">(opcional)</span>
                </label>
                <select
                  value={draft.defaultOpponent}
                  onChange={(e) => setDraft((p) => ({ ...p, defaultOpponent: e.target.value }))}
                  className="w-full h-11 px-3 rounded-xl text-xs font-semibold border border-white/[0.08] outline-none focus:border-emerald-500"
                >
                  <option value="">Ninguno</option>
                  {knownRivals.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-xl px-3.5 py-2.5 bg-red-500/10 border border-red-500/30 text-xs text-red-300"
            >
              {formError}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <IconCheck size={16} />
            <span>{saving ? "Guardando..." : "Guardar preferencias"}</span>
          </button>
        </form>

        {/* Account actions (bottom on mobile, below player card on desktop) */}
        <div className="lg:col-span-5 lg:col-start-1 lg:row-start-2 surface-card rounded-2xl p-4 sm:p-5 space-y-2.5">
          <p className="text-xs font-semibold text-[#8fa196] px-1">Cuenta y seguridad</p>

          {/* Cambiar contraseña */}
          <button
            type="button"
            aria-expanded={pwOpen}
            onClick={() => {
              setPwOpen((v) => !v);
              setPwError(null);
            }}
            className="w-full h-11 px-3.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-[#d5e0d9] flex items-center justify-between gap-2.5 transition-colors"
          >
            <span className="flex items-center gap-2.5">
              <IconLock size={15} className="text-emerald-400" />
              <span>Cambiar contraseña</span>
            </span>
            <span className="text-[11px] text-[#7c8f84]">{pwOpen ? "Cerrar" : "Editar"}</span>
          </button>

          {pwOpen && (
            <form
              onSubmit={handlePasswordSubmit}
              noValidate
              className="p-3.5 rounded-xl bg-[#0a140e] border border-white/[0.08] space-y-3"
            >
              <div className="relative">
                <input
                  type={showNewPw ? "text" : "password"}
                  autoComplete="new-password"
                  aria-label="Nueva contraseña"
                  placeholder="Nueva contraseña (mín. 8 caracteres)"
                  value={newPassword}
                  onChange={(e) => {
                    setPwError(null);
                    setNewPassword(e.target.value);
                  }}
                  disabled={savingPw}
                  className="w-full h-11 bg-[#111a15] border border-white/[0.08] rounded-lg px-3 pr-11 text-sm text-white outline-none focus:border-emerald-500"
                  style={{ fontSize: "16px" }}
                />
                <button
                  type="button"
                  aria-label={showNewPw ? "Ocultar contraseña" : "Mostrar contraseña"}
                  onClick={() => setShowNewPw((v) => !v)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-md text-[#8fa196] hover:text-white flex items-center justify-center"
                >
                  {showNewPw ? <IconEyeOff size={15} /> : <IconEye size={15} />}
                </button>
              </div>

              <div className="relative">
                <input
                  type={showConfirmPw ? "text" : "password"}
                  autoComplete="new-password"
                  aria-label="Confirmar nueva contraseña"
                  placeholder="Confirmar nueva contraseña"
                  value={confirmPassword}
                  onChange={(e) => {
                    setPwError(null);
                    setConfirmPassword(e.target.value);
                  }}
                  disabled={savingPw}
                  className="w-full h-11 bg-[#111a15] border border-white/[0.08] rounded-lg px-3 pr-11 text-sm text-white outline-none focus:border-emerald-500"
                  style={{ fontSize: "16px" }}
                />
                <button
                  type="button"
                  aria-label={showConfirmPw ? "Ocultar contraseña" : "Mostrar contraseña"}
                  onClick={() => setShowConfirmPw((v) => !v)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 rounded-md text-[#8fa196] hover:text-white flex items-center justify-center"
                >
                  {showConfirmPw ? <IconEyeOff size={15} /> : <IconEye size={15} />}
                </button>
              </div>

              {pwError && (
                <p role="alert" className="text-xs text-red-300">
                  {pwError}
                </p>
              )}

              <button
                type="submit"
                disabled={savingPw}
                className="w-full h-10 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {savingPw ? "Actualizando..." : "Guardar contraseña"}
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={onOpenFeedback}
            className="w-full h-11 px-3.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-[#d5e0d9] flex items-center gap-2.5 transition-colors"
          >
            <IconMessage size={15} className="text-emerald-400" />
            <span>Enviar sugerencia sobre FutStats</span>
          </button>

          <button
            type="button"
            onClick={() => void onLogout()}
            className="w-full h-11 px-3.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-[#d5e0d9] flex items-center gap-2.5 transition-colors"
          >
            <IconLogOut size={15} className="text-[#8fa196]" />
            <span>Cerrar sesión</span>
          </button>

          <div className="pt-2 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setDeleteDialogOpen(true)}
              className="w-full h-11 px-3.5 rounded-xl bg-red-500/[0.07] hover:bg-red-500/15 text-xs font-semibold text-red-300 flex items-center gap-2.5 transition-colors"
            >
              <IconTrash size={15} />
              <span>Eliminar mi cuenta</span>
            </button>
          </div>
        </div>
      </div>

      <AvatarCustomizerModal
        key={avatarModalOpen ? "open" : "closed"}
        open={avatarModalOpen}
        initialAvatar={draft.avatar}
        displayName={displayTitle}
        jerseyNumber={draft.jerseyNumber}
        position={draft.defaultPosition}
        preferredFoot={draft.preferredFoot}
        metrics={cardMetrics}
        saving={savingAvatar}
        onClose={() => setAvatarModalOpen(false)}
        onSave={handleSaveAvatar}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Eliminar cuenta permanentemente"
        description="Se borrarán tu perfil, todos tus partidos registrados, tus amistades y tus estadísticas. Esta acción no se puede deshacer."
        confirmLabel="Eliminar cuenta"
        variant="danger"
        requireText="ELIMINAR"
        busy={deletingAccount}
        onConfirm={handleConfirmDeleteAccount}
        onCancel={() => setDeleteDialogOpen(false)}
      />
    </div>
  );
}
