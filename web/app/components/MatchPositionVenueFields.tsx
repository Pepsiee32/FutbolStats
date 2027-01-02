"use client";

import { type PlayerPosition } from "@/services/matches";

const POSITIONS: Array<{ value: PlayerPosition; label: string }> = [
  { value: "gk", label: "Arquero" },
  { value: "def", label: "Defensor" },
  { value: "mid", label: "Mediocampista" },
  { value: "fwd", label: "Delantero" },
];

type MatchPositionVenueFieldsProps = {
  position: PlayerPosition;
  onPositionChange: (pos: PlayerPosition) => void;
  saves: number;
  onSavesChange: (next: number) => void;
  goalsConceded: number;
};

export default function MatchPositionVenueFields({
  position,
  onPositionChange,
  saves,
  onSavesChange,
  goalsConceded,
}: MatchPositionVenueFieldsProps) {
  const cleanSheetNow = position === "gk" && goalsConceded === 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-[#8fa196]">Posición</label>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {POSITIONS.map((p) => {
          const active = position === p.value;
          return (
            <button
              key={p.value}
              type="button"
              onClick={() => onPositionChange(p.value)}
              className={`min-h-[44px] px-2 py-2.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                active
                  ? "bg-emerald-500 text-black border-emerald-500"
                  : "bg-[#111a15] border-white/[0.08] text-[#c7d3cc] hover:border-white/20 hover:text-white"
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {position === "gk" && (
        <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-white">Atajadas</span>
              {cleanSheetNow && (
                <>
                  <span className="text-[#5e7066]" aria-hidden="true">·</span>
                  <span className="font-medium text-emerald-400">Valla invicta</span>
                </>
              )}
            </div>
            <p className="text-xs text-[#7c8f84] mt-0.5">
              Opcional, pelotas que atajaste
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Restar atajada"
              onClick={(e) => {
                onSavesChange(Math.max(0, saves - 1));
                e.currentTarget.blur();
              }}
              className="w-11 h-11 rounded-xl font-semibold text-base bg-[#111a15] border border-white/[0.08] hover:border-white/20 transition-colors"
            >
              –
            </button>
            <span className="font-mono-num text-xl font-bold w-9 text-center text-emerald-400">
              {saves}
            </span>
            <button
              type="button"
              aria-label="Sumar atajada"
              onClick={(e) => {
                onSavesChange(Math.min(50, saves + 1));
                e.currentTarget.blur();
              }}
              className="w-11 h-11 rounded-xl font-semibold text-base bg-[#111a15] border border-white/[0.08] hover:border-white/20 transition-colors"
            >
              +
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
