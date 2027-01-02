"use client";

import { useEffect, useRef, useState } from "react";
import type { PlayerPosition } from "@/services/matches";
import type { PreferredFoot } from "@/services/profile";
import {
  ACCESSORIES,
  CARD_THEMES,
  EXPRESSIONS,
  FACIAL_HAIRS,
  getCardThemeSpec,
  HAIR_COLORS,
  HAIR_STYLES,
  JERSEY_COLORS,
  JERSEY_PATTERNS,
  randomAvatarConfig,
  SKIN_TONES,
  type PlayerAvatarConfig,
  type PlayerCardMetrics,
} from "@/utils/playerCard";
import { IconCheck, IconLock, IconRefresh, IconX } from "./Icons";
import PlayerAvatar from "./PlayerAvatar";
import PlayerCard from "./PlayerCard";

type EditorTab = "face" | "jersey" | "card";

type AvatarCustomizerModalProps = {
  open: boolean;
  initialAvatar: PlayerAvatarConfig;
  displayName: string;
  jerseyNumber: string;
  position: PlayerPosition;
  preferredFoot: PreferredFoot;
  metrics: PlayerCardMetrics;
  saving?: boolean;
  onClose: () => void;
  onSave: (next: PlayerAvatarConfig) => Promise<void>;
};

const TABS: ReadonlyArray<{ id: EditorTab; label: string }> = [
  { id: "face", label: "Cara y pelo" },
  { id: "jersey", label: "Camiseta" },
  { id: "card", label: "Carta" },
];

export default function AvatarCustomizerModal({
  open,
  initialAvatar,
  displayName,
  jerseyNumber,
  position,
  preferredFoot,
  metrics,
  saving = false,
  onClose,
  onSave,
}: AvatarCustomizerModalProps) {
  const [draft, setDraft] = useState<PlayerAvatarConfig>(initialAvatar);
  const [activeTab, setActiveTab] = useState<EditorTab>("face");
  const optionsScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, saving, onClose]);

  if (!open) return null;

  const unlockedSet = new Set(metrics.unlockedThemes);
  const activeTheme = getCardThemeSpec(draft.cardTheme);
  const cleanName = (displayName || "Jugador").trim();
  const cleanJersey = jerseyNumber.replace(/\D/g, "").slice(0, 2);

  function handleSelectTab(nextTab: EditorTab) {
    setActiveTab(nextTab);
    if (optionsScrollRef.current) {
      optionsScrollRef.current.scrollTop = 0;
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-customizer-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        className="w-full sm:max-w-4xl h-[92dvh] md:h-auto md:max-h-[90dvh] bg-[#07190f] border border-white/[0.12] rounded-t-3xl sm:rounded-2xl overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="px-4 py-3 sm:px-5 sm:py-4 border-b border-white/[0.08] flex items-center justify-between gap-2.5 shrink-0">
          <div className="min-w-0">
            <h3
              id="avatar-customizer-title"
              className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight truncate"
            >
              Personalizar figurita
            </h3>
            <p className="hidden sm:block text-xs text-[#8fa196]">
              Armá tu personaje y tu camiseta. Tus amigos la verán en Amigos.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={saving}
              onClick={() => setDraft((prev) => randomAvatarConfig(prev.cardTheme))}
              className="h-10 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-[#e2ebe5] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            >
              <IconRefresh size={14} />
              <span>Aleatorio</span>
            </button>
            <button
              type="button"
              disabled={saving}
              aria-label="Cerrar editor de figurita"
              onClick={onClose}
              className="w-10 h-10 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-[#9eb0a5] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <IconX size={18} />
            </button>
          </div>
        </div>

        {/* Body: Pinned Live Preview + Independent Scrollable Controls */}
        <div className="flex-1 min-h-0 flex flex-col md:grid md:grid-cols-12 overflow-hidden">
          {/* Mobile Smart Pinned Preview (Portrait on Face/Jersey, Full Scaled Card on Card tab) */}
          <div
            data-testid="mobile-live-preview"
            className="md:hidden shrink-0 bg-[#04120a]/90 border-b border-white/[0.08] px-4 py-3 flex items-center justify-center"
          >
            {activeTab === "card" ? (
              <div className="h-[224px] w-full flex items-start justify-center overflow-hidden">
                <div className="origin-top scale-[0.68]">
                  <PlayerCard
                    displayName={displayName}
                    jerseyNumber={jerseyNumber}
                    position={position}
                    preferredFoot={preferredFoot}
                    avatar={draft}
                    metrics={metrics}
                    compact
                  />
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-4 w-full max-w-xs">
                <PlayerAvatar config={draft} size={112} showThemeRing />
                <div className="min-w-0 space-y-1">
                  <div className="flex items-baseline gap-1.5 min-w-0">
                    <p className="font-display text-xl font-bold text-white truncate">
                      {cleanName}
                    </p>
                    {cleanJersey && (
                      <span className="font-mono-num text-xs font-bold text-emerald-400 shrink-0">
                        #{cleanJersey}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#9eb0a5]">
                    Media{" "}
                    <span className="font-mono-num font-bold text-white tabular-nums">
                      {metrics.ovr ?? "—"}
                    </span>
                    <span className="text-[#5e7066] mx-1.5" aria-hidden="true">
                      ·
                    </span>
                    <span>{activeTheme.label}</span>
                  </p>
                  <p className="text-[11px] text-[#7c8f84]">Vista previa en vivo</p>
                </div>
              </div>
            )}
          </div>

          {/* Desktop Left Live Preview (Always Full Card) */}
          <div className="hidden md:flex md:col-span-5 p-5 bg-[#04120a]/80 border-r border-white/[0.08] flex-col items-center justify-center overflow-y-auto">
            <PlayerCard
              displayName={displayName}
              jerseyNumber={jerseyNumber}
              position={position}
              preferredFoot={preferredFoot}
              avatar={draft}
              metrics={metrics}
              compact
            />
          </div>

          {/* Controls Column: Pinned Category Tabs + Scrollable Options */}
          <div className="flex-1 min-h-0 flex flex-col md:col-span-7 overflow-hidden">
            {/* Pinned Category Tabs */}
            <div className="px-4 pt-3 pb-2.5 sm:px-5 sm:pt-4 border-b border-white/[0.06] bg-[#07190f] shrink-0">
              <div
                role="tablist"
                aria-label="Categorías de personalización"
                className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#04120a] border border-white/[0.08]"
              >
                {TABS.map((t) => {
                  const active = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSelectTab(t.id)}
                      className={`min-h-[42px] sm:min-h-[40px] px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? "bg-emerald-500 text-black"
                          : "text-[#9eb0a5] hover:text-white"
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scrollable Options Tray */}
            <div
              ref={optionsScrollRef}
              data-testid="avatar-options-scroll"
              className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5 space-y-5"
            >

            {/* Tab 1: Face & Hair */}
            {activeTab === "face" && (
              <div className="space-y-4">
                {/* Skin Tone */}
                <div>
                  <p className="text-xs font-semibold text-[#8fa196] mb-2">Tono de piel</p>
                  <div className="flex flex-wrap gap-2">
                    {SKIN_TONES.map((s) => {
                      const active = draft.skinTone === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          title={s.label}
                          aria-label={`Tono de piel ${s.label}`}
                          aria-pressed={active}
                          onClick={() => setDraft((p) => ({ ...p, skinTone: s.id }))}
                          className={`w-10 h-10 rounded-full border-2 transition-transform cursor-pointer ${
                            active
                              ? "border-emerald-400 scale-110 ring-2 ring-emerald-400/40"
                              : "border-white/20 hover:scale-105"
                          }`}
                          style={{ backgroundColor: s.base }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Hair Style */}
                <div>
                  <p className="text-xs font-semibold text-[#8fa196] mb-2">Corte de pelo</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {HAIR_STYLES.map((h) => {
                      const active = draft.hairStyle === h.id;
                      return (
                        <button
                          key={h.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setDraft((p) => ({ ...p, hairStyle: h.id }))}
                          className={`min-h-[40px] px-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? "bg-emerald-500 text-black border-emerald-500"
                              : "bg-[#0d1d14] border-white/[0.08] text-[#c7d3cc] hover:border-white/25"
                          }`}
                        >
                          {h.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Hair Color */}
                <div>
                  <p className="text-xs font-semibold text-[#8fa196] mb-2">Color de pelo y barba</p>
                  <div className="flex flex-wrap gap-2">
                    {HAIR_COLORS.map((hc) => {
                      const active = draft.hairColor === hc.id;
                      return (
                        <button
                          key={hc.id}
                          type="button"
                          title={hc.label}
                          aria-label={`Color de pelo ${hc.label}`}
                          aria-pressed={active}
                          onClick={() => setDraft((p) => ({ ...p, hairColor: hc.id }))}
                          className={`w-10 h-10 rounded-full border-2 transition-transform cursor-pointer ${
                            active
                              ? "border-emerald-400 scale-110 ring-2 ring-emerald-400/40"
                              : "border-white/25 hover:scale-105"
                          }`}
                          style={{ backgroundColor: hc.fill }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Facial Hair */}
                <div>
                  <p className="text-xs font-semibold text-[#8fa196] mb-2">Barba / bigote</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {FACIAL_HAIRS.map((f) => {
                      const active = draft.facialHair === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setDraft((p) => ({ ...p, facialHair: f.id }))}
                          className={`min-h-[40px] px-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? "bg-emerald-500 text-black border-emerald-500"
                              : "bg-[#0d1d14] border-white/[0.08] text-[#c7d3cc] hover:border-white/25"
                          }`}
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Expression & Accessory */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#8fa196] mb-2">Expresión</p>
                    <div className="flex flex-wrap gap-1.5">
                      {EXPRESSIONS.map((ex) => {
                        const active = draft.expression === ex.id;
                        return (
                          <button
                            key={ex.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setDraft((p) => ({ ...p, expression: ex.id }))}
                            className={`min-h-[38px] px-2.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                              active
                                ? "bg-emerald-500 text-black border-emerald-500"
                                : "bg-[#0d1d14] border-white/[0.08] text-[#c7d3cc] hover:border-white/25"
                            }`}
                          >
                            {ex.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-[#8fa196] mb-2">Detalle</p>
                    <div className="flex flex-wrap gap-1.5">
                      {ACCESSORIES.map((acc) => {
                        const active = draft.accessory === acc.id;
                        return (
                          <button
                            key={acc.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setDraft((p) => ({ ...p, accessory: acc.id }))}
                            className={`min-h-[38px] px-2.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                              active
                                ? "bg-emerald-500 text-black border-emerald-500"
                                : "bg-[#0d1d14] border-white/[0.08] text-[#c7d3cc] hover:border-white/25"
                            }`}
                          >
                            {acc.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Jersey */}
            {activeTab === "jersey" && (
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-semibold text-[#8fa196] mb-2">Diseño de camiseta</p>
                  <div className="grid grid-cols-3 gap-1.5">
                    {JERSEY_PATTERNS.map((jp) => {
                      const active = draft.jerseyPattern === jp.id;
                      return (
                        <button
                          key={jp.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setDraft((p) => ({ ...p, jerseyPattern: jp.id }))}
                          className={`min-h-[42px] px-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? "bg-emerald-500 text-black border-emerald-500"
                              : "bg-[#0d1d14] border-white/[0.08] text-[#c7d3cc] hover:border-white/25"
                          }`}
                        >
                          {jp.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#8fa196] mb-2">Color principal</p>
                  <div className="flex flex-wrap gap-2">
                    {JERSEY_COLORS.map((c) => {
                      const active = draft.jerseyPrimary === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          title={c.label}
                          aria-label={`Color principal ${c.label}`}
                          aria-pressed={active}
                          onClick={() => setDraft((p) => ({ ...p, jerseyPrimary: c.id }))}
                          className={`w-10 h-10 rounded-full border-2 transition-transform cursor-pointer ${
                            active
                              ? "border-emerald-400 scale-110 ring-2 ring-emerald-400/40"
                              : "border-white/25 hover:scale-105"
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#8fa196] mb-2">Color secundario / vivos</p>
                  <div className="flex flex-wrap gap-2">
                    {JERSEY_COLORS.map((c) => {
                      const active = draft.jerseySecondary === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          title={c.label}
                          aria-label={`Color secundario ${c.label}`}
                          aria-pressed={active}
                          onClick={() => setDraft((p) => ({ ...p, jerseySecondary: c.id }))}
                          className={`w-10 h-10 rounded-full border-2 transition-transform cursor-pointer ${
                            active
                              ? "border-emerald-400 scale-110 ring-2 ring-emerald-400/40"
                              : "border-white/25 hover:scale-105"
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 4: Card Theme */}
            {activeTab === "card" && (
              <div className="space-y-3">
                <p className="text-xs text-[#8fa196]">
                  Los marcos especiales se destraban a medida que jugás partidos, subís tu media o completás logros.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CARD_THEMES.map((theme) => {
                    const unlocked = unlockedSet.has(theme.id);
                    const active = draft.cardTheme === theme.id;

                    return (
                      <button
                        key={theme.id}
                        type="button"
                        disabled={!unlocked}
                        aria-pressed={active}
                        onClick={() => {
                          if (unlocked) setDraft((p) => ({ ...p, cardTheme: theme.id }));
                        }}
                        className={`p-3 rounded-xl border text-left flex items-center gap-3 transition-colors ${
                          !unlocked
                            ? "bg-[#0a140e]/60 border-white/[0.06] opacity-60 cursor-not-allowed"
                            : active
                              ? "bg-emerald-500/15 border-emerald-500/60 cursor-pointer"
                              : "bg-[#0d1d14] border-white/[0.08] hover:border-white/25 cursor-pointer"
                        }`}
                      >
                        <div
                          className={`w-10 h-12 rounded-lg border bg-gradient-to-b shrink-0 flex items-center justify-center ${theme.swatchClass}`}
                        >
                          {!unlocked && <IconLock size={14} className="text-white/80" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-white truncate">
                              {theme.label} · {theme.subtitle}
                            </span>
                            {active && <IconCheck size={14} className="text-emerald-400 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-[#7c8f84] mt-0.5 leading-snug">
                            {unlocked ? "Desbloqueada" : theme.unlockRequirement}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-5 sm:py-4 border-t border-white/[0.08] bg-[#04120a]/90 flex items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="h-11 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-xs font-semibold text-[#c7d3cc] transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave(draft)}
            className="h-11 px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <IconCheck size={15} />
            <span>{saving ? "Guardando..." : "Guardar figurita"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
