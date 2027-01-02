"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { PlayerAvatarConfig } from "@/utils/playerCard";
import PlayerAvatar from "./PlayerAvatar";
import { IconCard, IconChevronDown, IconLock, IconLogOut, IconTrophy } from "./Icons";

export type ProfileSectionId = "figurita" | "vitrina" | "cuenta";

type ProfileMenuProps = {
  variant: "mobile" | "desktop";
  displayName: string;
  email: string;
  jerseyNumber: string;
  avatar: PlayerAvatarConfig;
  trophyCount: number;
  isProfileTab: boolean;
  activeSection: ProfileSectionId;
  onSelectSection: (section: ProfileSectionId) => void;
  onLogout: () => Promise<void>;
};

const MENU_ITEMS: Array<{
  id: ProfileSectionId;
  label: string;
  description: string;
  icon: typeof IconCard;
}> = [
  {
    id: "figurita",
    label: "Figurita",
    description: "Tu carta y carrera",
    icon: IconCard,
  },
  {
    id: "vitrina",
    label: "Vitrina",
    description: "Copas y títulos",
    icon: IconTrophy,
  },
  {
    id: "cuenta",
    label: "Cuenta y seguridad",
    description: "Datos y contraseña",
    icon: IconLock,
  },
];

export default function ProfileMenu({
  variant,
  displayName,
  email,
  jerseyNumber,
  avatar,
  trophyCount,
  isProfileTab,
  activeSection,
  onSelectSection,
  onLogout,
}: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function handleChoose(section: ProfileSectionId) {
    setOpen(false);
    onSelectSection(section);
  }

  function handleSignOut() {
    setOpen(false);
    void onLogout();
  }

  const resolvedName = displayName.trim() || "Mi Perfil";

  return (
    <div ref={containerRef} className="relative">
      {variant === "mobile" ? (
        <button
          ref={triggerRef}
          type="button"
          aria-label="Menú de perfil"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          onClick={() => setOpen((v) => !v)}
          className={`w-11 h-11 rounded-full flex items-center justify-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
            open || isProfileTab ? "ring-2 ring-emerald-400" : "hover:opacity-90"
          }`}
        >
          <PlayerAvatar
            config={avatar}
            size={36}
            showThemeRing={!open && !isProfileTab}
          />
        </button>
      ) : (
        <button
          ref={triggerRef}
          type="button"
          aria-label="Menú de perfil"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          onClick={() => setOpen((v) => !v)}
          className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
            open || isProfileTab
              ? "bg-emerald-500/15 text-emerald-300"
              : "text-[#d5e0d9] hover:bg-white/[0.05]"
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <PlayerAvatar config={avatar} size={32} showThemeRing />
            <span className="min-w-0">
              <span className="block text-xs font-semibold truncate">{resolvedName}</span>
              <span className="block text-[11px] text-[#7c9486] truncate">{email}</span>
            </span>
          </span>
          <span className="flex items-center gap-1.5 shrink-0">
            {jerseyNumber && (
              <span className="font-mono-num text-xs font-bold text-emerald-400">
                #{jerseyNumber}
              </span>
            )}
            <IconChevronDown
              size={14}
              className={`text-[#7c9486] transition-transform duration-150 ${
                open ? "rotate-0 text-emerald-400" : "rotate-180"
              }`}
            />
          </span>
        </button>
      )}

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Opciones de perfil"
          className={`z-50 rounded-2xl border border-white/[0.16] bg-[#061a0f] shadow-[0_20px_50px_rgba(0,0,0,0.85)] overflow-hidden ${
            variant === "mobile"
              ? "absolute right-0 top-[calc(100%+8px)] w-64 max-w-[calc(100vw-24px)]"
              : "absolute left-0 right-0 bottom-[calc(100%+8px)]"
          }`}
        >
          {variant === "mobile" && (
            <div className="px-3.5 py-3 border-b border-white/[0.08] flex items-center gap-2.5">
              <PlayerAvatar config={avatar} size={34} showThemeRing />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-1.5 min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{resolvedName}</p>
                  {jerseyNumber && (
                    <span className="font-mono-num text-[11px] font-bold text-emerald-400 shrink-0">
                      #{jerseyNumber}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#7c9486] truncate">{email}</p>
              </div>
            </div>
          )}

          <div className="p-1.5 space-y-0.5">
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = isProfileTab && activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => handleChoose(item.id)}
                  className={`w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400 ${
                    isActive
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "text-[#d5e0d9] hover:bg-white/[0.06] hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isActive
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-white/[0.05] text-[#8fa196]"
                      }`}
                    >
                      <Icon size={16} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-xs font-semibold leading-tight truncate">
                        {item.label}
                      </span>
                      <span className="block text-[11px] text-[#7c9486] leading-tight mt-0.5 truncate">
                        {item.description}
                      </span>
                    </span>
                  </span>

                  {item.id === "vitrina" && trophyCount > 0 && (
                    <span className="font-mono-num text-xs font-bold tabular-nums text-[#c6ff33] shrink-0">
                      {trophyCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {variant === "mobile" && (
            <div className="p-1.5 border-t border-white/[0.08]">
              <button
                type="button"
                role="menuitem"
                onClick={handleSignOut}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-left text-xs font-semibold text-[#9eb0a5] hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-red-400"
              >
                <span className="w-8 h-8 rounded-lg bg-white/[0.04] flex items-center justify-center shrink-0">
                  <IconLogOut size={15} />
                </span>
                <span>Cerrar sesión</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
