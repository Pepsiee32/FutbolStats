"use client";

import { useRef, useState } from "react";
import type { PlayerPosition } from "@/services/matches";
import type { PreferredFoot } from "@/services/profile";
import {
  getCardThemeSpec,
  positionShortCode,
  type PlayerAvatarConfig,
  type PlayerCardMetrics,
} from "@/utils/playerCard";
import PlayerAvatar from "./PlayerAvatar";

type PlayerCardProps = {
  displayName: string;
  jerseyNumber?: string | null;
  position?: PlayerPosition | null;
  preferredFoot?: PreferredFoot | null;
  avatar: PlayerAvatarConfig;
  metrics: PlayerCardMetrics;
  compact?: boolean;
  showDownloadButton?: boolean;
  onDownloadError?: (msg: string) => void;
};

function footShortCode(foot?: PreferredFoot | null): string | null {
  if (foot === "right") return "DER";
  if (foot === "left") return "ZUR";
  if (foot === "both") return "AMB";
  return null;
}

function drawShieldPath(ctx: CanvasRenderingContext2D, w: number, h: number, pad: number) {
  const x = pad;
  const y = pad;
  const rw = w - pad * 2;
  const rh = h - pad * 2;
  const topCorner = 48;
  const bottomStart = y + rh * 0.87;

  ctx.beginPath();
  ctx.moveTo(x + topCorner, y);
  ctx.lineTo(x + rw - topCorner, y);
  ctx.quadraticCurveTo(x + rw, y, x + rw, y + topCorner);
  ctx.lineTo(x + rw, bottomStart);
  ctx.quadraticCurveTo(x + rw, y + rh * 0.94, x + rw * 0.5, y + rh);
  ctx.quadraticCurveTo(x, y + rh * 0.94, x, bottomStart);
  ctx.lineTo(x, y + topCorner);
  ctx.quadraticCurveTo(x, y, x + topCorner, y);
  ctx.closePath();
}

export default function PlayerCard({
  displayName,
  jerseyNumber,
  position,
  preferredFoot,
  avatar,
  metrics,
  compact = false,
  showDownloadButton = false,
  onDownloadError,
}: PlayerCardProps) {
  const avatarSvgRef = useRef<SVGSVGElement | null>(null);
  const [downloading, setDownloading] = useState(false);

  const theme = getCardThemeSpec(avatar.cardTheme);
  const posCode = positionShortCode(position);
  const footCode = footShortCode(preferredFoot);
  const cleanJersey = (jerseyNumber ?? "").replace(/\D/g, "").slice(0, 2);
  const cleanName = (displayName || "Jugador").trim();

  async function handleDownloadPng() {
    if (downloading) return;
    try {
      setDownloading(true);
      const svgEl = avatarSvgRef.current;
      if (!svgEl) throw new Error("No se encontró el avatar para exportar");

      const W = 640;
      const H = 940;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("No se pudo inicializar el lienzo");

      // Background dark matte canvas
      ctx.fillStyle = "#031209";
      ctx.fillRect(0, 0, W, H);

      // Shield background gradient
      ctx.save();
      drawShieldPath(ctx, W, H, 22);
      const bgGrad = ctx.createLinearGradient(0, 20, 0, H - 20);
      bgGrad.addColorStop(0, theme.bgTop);
      bgGrad.addColorStop(0.55, theme.bgMid);
      bgGrad.addColorStop(1, theme.bgBottom);
      ctx.fillStyle = bgGrad;
      ctx.fill();
      ctx.clip();

      // Subtle radial highlight behind avatar
      const rad = ctx.createRadialGradient(W * 0.62, H * 0.3, 20, W * 0.62, H * 0.3, 260);
      rad.addColorStop(0, `${theme.accent}38`);
      rad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, W, H);

      // Subtle diagonal pitch stripes
      ctx.strokeStyle = "rgba(255,255,255,0.035)";
      ctx.lineWidth = 2;
      for (let i = -H; i < W + H; i += 44) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i - 260, H);
        ctx.stroke();
      }

      // Draw serialized SVG avatar
      const svgMarkup = new XMLSerializer().serializeToString(svgEl);
      const svgBlob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
      const blobUrl = URL.createObjectURL(svgBlob);

      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = () => reject(new Error("Error al renderizar el avatar"));
          image.src = blobUrl;
        });
        ctx.drawImage(img, 206, 98, 370, 370);
      } finally {
        URL.revokeObjectURL(blobUrl);
      }

      // Top-left OVR + Position + Jersey
      ctx.textAlign = "center";
      ctx.fillStyle = theme.accent;
      ctx.font = "800 108px 'Barlow Condensed', system-ui, sans-serif";
      ctx.fillText(metrics.ovr !== null ? String(metrics.ovr) : "--", 136, 178);

      ctx.fillStyle = theme.textPrimary;
      ctx.font = "700 34px 'Barlow Condensed', system-ui, sans-serif";
      ctx.fillText(posCode, 136, 224);

      // Small divider line under position
      ctx.strokeStyle = theme.divider;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(96, 244);
      ctx.lineTo(176, 244);
      ctx.stroke();

      if (cleanJersey) {
        ctx.fillStyle = theme.textMuted;
        ctx.font = "700 32px 'JetBrains Mono', monospace";
        ctx.fillText(`#${cleanJersey}`, 136, 286);
      }
      if (footCode) {
        ctx.fillStyle = theme.textMuted;
        ctx.font = "600 22px system-ui, sans-serif";
        ctx.fillText(footCode, 136, cleanJersey ? 322 : 284);
      }

      // Name plate band
      const nameTop = 472;
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(46, nameTop, W - 92, 108);

      ctx.strokeStyle = theme.divider;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(64, nameTop);
      ctx.lineTo(W - 64, nameTop);
      ctx.moveTo(64, nameTop + 108);
      ctx.lineTo(W - 64, nameTop + 108);
      ctx.stroke();

      ctx.fillStyle = theme.textPrimary;
      ctx.font = "800 54px 'Barlow Condensed', system-ui, sans-serif";
      const truncatedName = cleanName.length > 18 ? `${cleanName.slice(0, 17)}…` : cleanName;
      ctx.fillText(truncatedName.toUpperCase(), W / 2, nameTop + 60);

      ctx.fillStyle = theme.textMuted;
      ctx.font = "600 21px 'JetBrains Mono', monospace";
      const subText =
        metrics.played > 0
          ? `${metrics.played} PJ · ${Math.round(metrics.winRate)}% VIC · ${theme.label.toUpperCase()}`
          : `TEMPORADA INICIAL · ${theme.label.toUpperCase()}`;
      ctx.fillText(subText, W / 2, nameTop + 93);

      // 6 stats grid (2 columns x 3 rows)
      const gridTop = 626;
      const rowH = 66;
      ctx.strokeStyle = theme.divider;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2, gridTop - 22);
      ctx.lineTo(W / 2, gridTop + rowH * 2 + 24);
      ctx.stroke();

      metrics.stats.forEach((st, idx) => {
        const col = idx < 3 ? 0 : 1;
        const row = idx % 3;
        const yPos = gridTop + row * rowH;
        const valX = col === 0 ? 176 : 410;
        const codeX = col === 0 ? 226 : 460;

        ctx.textAlign = "right";
        ctx.fillStyle = theme.textPrimary;
        ctx.font = "700 40px 'JetBrains Mono', monospace";
        ctx.fillText(metrics.played > 0 ? String(st.value) : "--", valX, yPos);

        ctx.textAlign = "left";
        ctx.fillStyle = theme.textMuted;
        ctx.font = "700 28px 'Barlow Condensed', system-ui, sans-serif";
        ctx.fillText(st.code, codeX, yPos - 2);
      });

      // Brand footer watermark
      ctx.textAlign = "center";
      ctx.fillStyle = theme.textMuted;
      ctx.globalAlpha = 0.72;
      ctx.font = "700 22px 'Barlow Condensed', system-ui, sans-serif";
      ctx.fillText("FUTSTATS", W / 2, H - 62);
      ctx.restore();

      // Shield crisp outer & inner borders
      drawShieldPath(ctx, W, H, 22);
      ctx.strokeStyle = theme.borderOuter;
      ctx.lineWidth = 6;
      ctx.stroke();

      drawShieldPath(ctx, W, H, 32);
      ctx.strokeStyle = theme.borderInner;
      ctx.lineWidth = 2;
      ctx.stroke();

      const pngUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      const slug = cleanName
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      a.href = pngUrl;
      a.download = `figurita-${slug || "futstats"}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {
      onDownloadError?.("No se pudo descargar la figurita en este navegador");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className={`w-full flex flex-col items-center ${compact ? "max-w-[236px]" : "max-w-[292px]"} mx-auto`}>
      {/* Collectible Shield Card */}
      <div
        className="relative w-full overflow-hidden select-none shadow-2xl"
        style={{
          borderRadius: compact ? "22px 22px 42% 42% / 22px 22px 11% 11%" : "26px 26px 44% 44% / 26px 26px 11% 11%",
          background: `linear-gradient(180deg, ${theme.bgTop} 0%, ${theme.bgMid} 56%, ${theme.bgBottom} 100%)`,
          border: `2px solid ${theme.borderOuter}`,
          boxShadow: `0 18px 40px -16px rgba(0,0,0,0.75), inset 0 0 0 4px ${theme.bgBottom}, inset 0 0 0 5px ${theme.borderInner}`,
        }}
      >
        {/* Subtle radial highlight behind portrait */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 -right-8 w-52 h-52 rounded-full opacity-25 blur-2xl"
          style={{ background: theme.accent }}
        />

        {/* Top half: OVR / Position left + Portrait right */}
        <div className={`relative z-10 flex items-end justify-between ${compact ? "px-3.5 pt-3.5" : "px-5 pt-4"}`}>
          <div className={`flex flex-col items-center text-center self-start ${compact ? "w-14 pt-0.5" : "w-16 pt-1"}`}>
            <span
              className={`font-display font-extrabold leading-none tracking-tight ${
                compact ? "text-4xl" : "text-5xl"
              }`}
              style={{ color: theme.accent }}
            >
              {metrics.ovr !== null ? metrics.ovr : "--"}
            </span>
            <span
              className={`font-display font-bold tracking-wide leading-tight mt-0.5 ${
                compact ? "text-sm" : "text-base"
              }`}
              style={{ color: theme.textPrimary }}
            >
              {posCode}
            </span>
            <span
              className="w-7 h-px my-1.5 block"
              style={{ backgroundColor: theme.divider }}
              aria-hidden="true"
            />
            {cleanJersey && (
              <span
                className={`font-mono-num font-bold leading-none ${compact ? "text-xs" : "text-sm"}`}
                style={{ color: theme.textMuted }}
              >
                #{cleanJersey}
              </span>
            )}
            {footCode && (
              <span
                className={`font-semibold tracking-wider mt-1 ${compact ? "text-[9px]" : "text-[10px]"}`}
                style={{ color: theme.textMuted }}
              >
                {footCode}
              </span>
            )}
          </div>

          <div className="flex-1 flex justify-end -mb-1">
            <PlayerAvatar
              config={avatar}
              variant="portrait"
              size={compact ? 124 : 158}
              svgRef={avatarSvgRef}
            />
          </div>
        </div>

        {/* Name Banner */}
        <div
          className={`relative z-10 text-center ${compact ? "px-3 py-2" : "px-4 py-2.5"}`}
          style={{
            backgroundColor: "rgba(0, 0, 0, 0.26)",
            borderTop: `1px solid ${theme.divider}`,
            borderBottom: `1px solid ${theme.divider}`,
          }}
        >
          <p
            className={`font-display font-bold uppercase tracking-wide truncate ${
              compact ? "text-lg" : "text-2xl"
            }`}
            style={{ color: theme.textPrimary }}
          >
            {cleanName}
          </p>
          <p
            className={`font-mono-num tracking-wide truncate ${compact ? "text-[10px]" : "text-[11px]"}`}
            style={{ color: theme.textMuted }}
          >
            {metrics.played > 0
              ? `${metrics.played} PJ · ${Math.round(metrics.winRate)}% VIC · ${theme.label}`
              : `Sin partidos · ${theme.label}`}
          </p>
        </div>

        {/* 6 Real Attributes (2x3) */}
        <div className={`relative z-10 grid grid-cols-2 ${compact ? "px-4 pt-2.5 pb-4 gap-y-1" : "px-6 pt-3.5 pb-6 gap-y-1.5"}`}>
          {/* Vertical center divider */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-3 bottom-7 w-px -translate-x-1/2"
            style={{ backgroundColor: theme.divider }}
          />

          {[0, 1, 2].map((row) => {
            const left = metrics.stats[row];
            const right = metrics.stats[row + 3];
            return (
              <div key={row} className="contents">
                <div className="flex items-baseline justify-center gap-1.5 pr-2" title={left.label}>
                  <span
                    className={`font-mono-num font-bold ${compact ? "text-sm" : "text-base"}`}
                    style={{ color: theme.textPrimary }}
                  >
                    {metrics.played > 0 ? left.value : "--"}
                  </span>
                  <span
                    className={`font-display font-semibold tracking-wider ${
                      compact ? "text-xs" : "text-sm"
                    }`}
                    style={{ color: theme.textMuted }}
                  >
                    {left.code}
                  </span>
                </div>
                <div className="flex items-baseline justify-center gap-1.5 pl-2" title={right.label}>
                  <span
                    className={`font-mono-num font-bold ${compact ? "text-sm" : "text-base"}`}
                    style={{ color: theme.textPrimary }}
                  >
                    {metrics.played > 0 ? right.value : "--"}
                  </span>
                  <span
                    className={`font-display font-semibold tracking-wider ${
                      compact ? "text-xs" : "text-sm"
                    }`}
                    style={{ color: theme.textMuted }}
                  >
                    {right.code}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {showDownloadButton && (
        <button
          type="button"
          disabled={downloading}
          onClick={() => void handleDownloadPng()}
          className="mt-3 w-full h-10 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.1] text-xs font-semibold text-[#e2ebe5] transition-colors disabled:opacity-50 cursor-pointer"
        >
          {downloading ? "Generando imagen..." : "Descargar figurita (PNG)"}
        </button>
      )}
    </div>
  );
}
