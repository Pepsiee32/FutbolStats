"use client";

import { useState } from "react";
import type { MatchType, PlayerPosition } from "@/services/matches";
import type { PreferredFoot, UserProfilePrefs } from "@/services/profile";
import { IconCheck, IconLogOut } from "./Icons";

type ProfileOnboardingProps = {
  email: string;
  initialPrefs: UserProfilePrefs;
  onSavePrefs: (
    next: UserProfilePrefs,
  ) => Promise<{ prefs: UserProfilePrefs; cloudSynced: boolean }>;
  onLogout: () => Promise<void>;
  onCompleted: (displayName: string) => void;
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

const MATCH_TYPES: Array<{ value: MatchType; label: string }> = [
  { value: "friendly", label: "Amistoso" },
  { value: "tournament", label: "Torneo" },
  { value: "cup", label: "Copa" },
];

function errorMessage(err: unknown, fallback: string) {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default function ProfileOnboarding({
  email,
  initialPrefs,
  onSavePrefs,
  onLogout,
  onCompleted,
}: ProfileOnboardingProps) {
  const [draft, setDraft] = useState<UserProfilePrefs>(initialPrefs);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setError(null);

    const cleanedName = draft.displayName.trim().replace(/\s+/g, " ");
    if (!cleanedName) {
      setError("Elegí un nombre o apodo público para continuar");
      return;
    }
    if (cleanedName.length < 3 || cleanedName.length > 20) {
      setError("El nombre o apodo debe tener entre 3 y 20 caracteres");
      return;
    }
    if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+( [A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]+)*$/.test(cleanedName)) {
      setError("Usá solo letras, números y espacios en tu nombre");
      return;
    }
    const cleanedJersey = draft.jerseyNumber.replace(/\D/g, "").slice(0, 2);
    const jerseyNum = Number(cleanedJersey);
    if (!cleanedJersey || !Number.isInteger(jerseyNum) || jerseyNum < 1 || jerseyNum > 99) {
      setError("Ingresá tu dorsal (un número del 1 al 99)");
      return;
    }
    if (!draft.preferredFoot) {
      setError("Seleccioná tu pie hábil para completar tu ficha");
      return;
    }

    const next: UserProfilePrefs = {
      ...draft,
      displayName: cleanedName,
      jerseyNumber: String(jerseyNum),
    };

    setSaving(true);
    try {
      const res = await onSavePrefs(next);
      onCompleted(res.prefs.displayName || cleanedName);
    } catch (err: unknown) {
      setError(errorMessage(err, "No se pudo guardar tu perfil. Intentá de nuevo."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen text-[#f4f8f5] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-xl space-y-5">
        {/* Top brand bar */}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-display text-3xl font-bold tracking-tight text-white">
              Fut<span className="text-emerald-400">Stats</span>
            </p>
            <p className="text-xs text-[#8fa196] truncate">{email}</p>
          </div>
          <button
            type="button"
            onClick={() => void onLogout()}
            className="h-9 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs font-semibold text-[#c7d3cc] hover:text-white inline-flex items-center gap-1.5 transition-colors shrink-0 whitespace-nowrap cursor-pointer"
          >
            <IconLogOut size={14} />
            <span>Salir</span>
          </button>
        </div>

        {/* Onboarding Form Card */}
        <form
          onSubmit={handleSubmit}
          className="surface-card rounded-2xl p-5 sm:p-7 space-y-6"
          noValidate
        >
          <div>
            <p className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
              Paso inicial
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white mt-1">
              Completá tu perfil
            </h1>
            <p className="text-sm text-[#a3b8ab] mt-1">
              Configurá tu ficha de jugador y tus valores habituales antes de empezar a registrar
              partidos.
            </p>
          </div>

          {/* Datos personales */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 min-w-0">
                <label
                  htmlFor="onboarding-display-name"
                  className="block text-xs font-semibold text-[#8fa196] mb-1.5"
                >
                  Nombre o apodo público <span className="text-emerald-400">*</span>
                </label>
                <input
                  id="onboarding-display-name"
                  type="text"
                  maxLength={20}
                  autoFocus
                  placeholder="Ej: Pelusa, El 10, Discoteca"
                  value={draft.displayName}
                  onChange={(e) => {
                    setError(null);
                    setDraft((p) => ({ ...p, displayName: e.target.value }));
                  }}
                  className="w-full min-w-0 h-11 bg-[#111a15] border border-white/[0.08] rounded-xl px-3.5 text-sm text-white outline-none focus:border-emerald-500"
                  style={{ fontSize: "16px" }}
                />
                <p className="text-[11px] text-[#7c8f84] mt-1">
                  Así te van a ver tus amigos en la comparativa (3 a 20 caracteres).
                </p>
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="onboarding-jersey"
                  className="block text-xs font-semibold text-[#8fa196] mb-1.5"
                >
                  Dorsal (1–99) <span className="text-emerald-400">*</span>
                </label>
                <input
                  id="onboarding-jersey"
                  type="text"
                  inputMode="numeric"
                  maxLength={2}
                  placeholder="10"
                  value={draft.jerseyNumber}
                  onChange={(e) => {
                    setError(null);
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
              <label className="block text-xs font-semibold text-[#8fa196] mb-2">
                Pie hábil <span className="text-emerald-400">*</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                {FEET.map((f) => {
                  const active = draft.preferredFoot === f.value;
                  return (
                    <button
                      key={f.value}
                      type="button"
                      onClick={() => {
                        setError(null);
                        setDraft((p) => ({ ...p, preferredFoot: f.value }));
                      }}
                      className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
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

          {/* Valores predefinidos */}
          <div className="pt-5 border-t border-white/[0.08] space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-white">Tus partidos habituales</h2>
              <p className="text-xs text-[#7c8f84] mt-0.5">
                Quedan predefinidos para cargar partidos más rápido. Podés cambiarlos cuando quieras
                en Mi Perfil.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#8fa196] mb-2">
                Posición habitual <span className="text-emerald-400">*</span>
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {POSITIONS.map((pos) => {
                  const active = draft.defaultPosition === pos.value;
                  return (
                    <button
                      key={pos.value}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, defaultPosition: pos.value }))}
                      className={`min-h-[44px] px-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? "bg-emerald-500 text-black border-emerald-500"
                          : "bg-[#111a15] text-[#c7d3cc] border-white/[0.08] hover:border-white/20"
                      }`}
                    >
                      {pos.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#8fa196] mb-2">
                  Formato habitual <span className="text-emerald-400">*</span>
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[5, 7, 8, 11].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, defaultFormat: f }))}
                      className={`min-h-[44px] rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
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
                  Competencia habitual <span className="text-emerald-400">*</span>
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {MATCH_TYPES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, defaultMatchType: t.value }))}
                      className={`min-h-[44px] px-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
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
          </div>

          {error && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs font-medium text-red-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full h-12 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-black font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <IconCheck size={16} />
            <span>{saving ? "Guardando perfil..." : "Guardar perfil y entrar"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
