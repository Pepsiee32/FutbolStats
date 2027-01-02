"use client";

import { useId } from "react";
import type { TrophyStyleId } from "@/utils/trophies";

type TrophyArtworkProps = {
  style: TrophyStyleId;
  size?: number;
  className?: string;
};

export default function TrophyArtwork({
  style,
  size = 76,
  className,
}: TrophyArtworkProps) {
  const uid = useId().replace(/:/g, "");
  const bodyGrad = `tg-body-${uid}`;
  const shadeGrad = `tg-shade-${uid}`;
  const rimGrad = `tg-rim-${uid}`;
  const baseGrad = `tg-base-${uid}`;
  const ribbonL = `tg-ribl-${uid}`;
  const ribbonR = `tg-ribr-${uid}`;
  const accentGrad = `tg-acc-${uid}`;
  const sphereGrad = `tg-sph-${uid}`;
  const clipId = `tg-clip-${uid}`;

  // 1. "silver" — Plateada: Sleek sculpted sterling-silver chalice with graceful curved handles
  if (style === "silver") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={bodyGrad} x1="24" y1="14" x2="72" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="24%" stopColor="#eef4fb" />
            <stop offset="52%" stopColor="#cbd5e1" />
            <stop offset="80%" stopColor="#7e91a8" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <linearGradient id={shadeGrad} x1="16" y1="18" x2="80" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="32%" stopColor="#cbd5e1" />
            <stop offset="72%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <linearGradient id={rimGrad} x1="29" y1="15" x2="67" y2="19" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="48%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
          <linearGradient id={baseGrad} x1="30" y1="74" x2="66" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="55%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id={ribbonL} x1="21" y1="40" x2="13" y2="74" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id={ribbonR} x1="75" y1="40" x2="83" y2="74" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
        </defs>

        {/* Ground shadow */}
        <ellipse cx="48" cy="89" rx="22" ry="3.5" fill="#000" fillOpacity="0.45" />

        {/* Flowing ribbons */}
        <path d="M27 42L14 72L21 70L25 75L33 46Z" fill={`url(#${ribbonL})`} />
        <path d="M69 42L82 72L75 70L71 75L63 46Z" fill={`url(#${ribbonR})`} />

        {/* Graceful slender arched silver handles */}
        <path
          d="M31 21C22 15 15 22 17 34C18.5 42 24.5 47 32.5 46.5"
          stroke={`url(#${shadeGrad})`}
          strokeWidth="4.3"
          strokeLinecap="round"
        />
        <path
          d="M65 21C74 15 81 22 79 34C77.5 42 71.5 47 63.5 46.5"
          stroke={`url(#${shadeGrad})`}
          strokeWidth="4.3"
          strokeLinecap="round"
        />

        {/* Sculpted smooth tulip silver chalice */}
        <path
          d="M28.5 17C29.8 25 31 32 31.4 39.5C32 51.5 39.2 60 48 60C56.8 60 64 51.5 64.6 39.5C65 32 66.2 25 67.5 17H28.5Z"
          fill={`url(#${bodyGrad})`}
        />

        {/* Luminous vertical specular highlight */}
        <path
          d="M34 19.5H40.5C40.8 32 41.2 44 42.6 54C38.5 51 35.6 45.5 34.8 38.5L34 19.5Z"
          fill="#ffffff"
          fillOpacity="0.62"
        />
        <path
          d="M43 19.5H45.2L46 55.5H44.2L43 19.5Z"
          fill="#ffffff"
          fillOpacity="0.24"
        />

        {/* Delicate embossed double band */}
        <path d="M31 32.5C36 33.8 42 34.4 48 34.4C54 34.4 60 33.8 65 32.5" stroke="#ffffff" strokeOpacity="0.65" strokeWidth="1.3" />
        <path d="M31.2 34.6C36 35.8 42 36.4 48 36.4C54 36.4 60 35.8 64.8 34.6" stroke="#475569" strokeOpacity="0.32" strokeWidth="1.1" />

        {/* Flared silver rim */}
        <ellipse cx="48" cy="17" rx="19.8" ry="3.4" fill={`url(#${rimGrad})`} />
        <ellipse cx="48" cy="17.2" rx="15.5" ry="1.6" fill="#334155" fillOpacity="0.52" />

        {/* Sleek sculpted stem & collar */}
        <path d="M43.5 59H52.5L51.2 71.5H44.8L43.5 59Z" fill={`url(#${bodyGrad})`} />
        <ellipse cx="48" cy="63.5" rx="6.8" ry="2.3" fill="#f8fafc" />
        <path
          d="M36 74C38.2 70.8 42.2 69.6 48 69.6C53.8 69.6 57.8 70.8 60 74H36Z"
          fill={`url(#${bodyGrad})`}
        />

        {/* Dark pedestal & silver nameplate */}
        <path d="M33 74H63L66 87H30L33 74Z" fill={`url(#${baseGrad})`} />
        <rect x="33" y="74" width="30" height="2" fill="#cbd5e1" fillOpacity="0.48" />
        <rect x="41" y="79" width="14" height="4.2" rx="1" fill="#e2e8f0" />
      </svg>
    );
  }

  // 2. "continental" — Mundial: Glossy 3D golden globe held in a sculpted golden crescent cradle
  if (style === "continental") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <radialGradient
            id={sphereGrad}
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(39 24) rotate(52) scale(33 33)"
          >
            <stop offset="0%" stopColor="#fefce8" />
            <stop offset="22%" stopColor="#fde047" />
            <stop offset="56%" stopColor="#f59e0b" />
            <stop offset="86%" stopColor="#b45309" />
            <stop offset="100%" stopColor="#78350f" />
          </radialGradient>
          <linearGradient id={bodyGrad} x1="22" y1="44" x2="74" y2="74" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="28%" stopColor="#fbbf24" />
            <stop offset="68%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#92400e" />
          </linearGradient>
          <linearGradient id={accentGrad} x1="34" y1="58" x2="62" y2="74" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="35%" stopColor="#f59e0b" />
            <stop offset="78%" stopColor="#b45309" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
          <linearGradient id={baseGrad} x1="30" y1="74" x2="66" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="55%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id={ribbonL} x1="22" y1="42" x2="12" y2="75" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id={ribbonR} x1="74" y1="42" x2="84" y2="75" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
          <clipPath id={clipId}>
            <circle cx="48" cy="34" r="20.5" />
          </clipPath>
        </defs>

        {/* Ground shadow */}
        <ellipse cx="48" cy="89" rx="22" ry="3.5" fill="#000" fillOpacity="0.45" />

        {/* Flowing ribbons behind crescent cradle */}
        <path d="M27 42L13 73L20.5 70.5L24.5 75.5L33 47Z" fill={`url(#${ribbonL})`} />
        <path d="M69 42L83 73L75.5 70.5L71.5 75.5L63 47Z" fill={`url(#${ribbonR})`} />

        {/* Golden 3D Globe */}
        <circle cx="48" cy="34" r="20.5" fill={`url(#${sphereGrad})`} />

        {/* Engraved meridians, parallels, stylized continents & glass gloss clipped to sphere */}
        <g clipPath={`url(#${clipId})`}>
          {/* Stylized subtle lighter-gold continent facets */}
          <path
            d="M36 21C40 19 46 21 48 25C49 29 45 33 42 36C38 35 34 31 34 26C34 23 35 22 36 21Z"
            fill="#fef08a"
            fillOpacity="0.28"
          />
          <path
            d="M52 28C57 27 63 30 64 36C64 41 59 45 54 44C51 42 50 37 50 32C50 30 51 29 52 28Z"
            fill="#fef08a"
            fillOpacity="0.24"
          />
          <path
            d="M33 40C37 39 42 42 43 47C43 50 39 52 35 51C32 49 31 44 33 40Z"
            fill="#fef08a"
            fillOpacity="0.2"
          />

          {/* Latitude & longitude grid lines */}
          <line x1="48" y1="13" x2="48" y2="55" stroke="#92400e" strokeOpacity="0.48" strokeWidth="1.35" />
          <ellipse cx="48" cy="34" rx="10.5" ry="20.5" stroke="#92400e" strokeOpacity="0.45" strokeWidth="1.3" />
          <line x1="27" y1="34" x2="69" y2="34" stroke="#92400e" strokeOpacity="0.48" strokeWidth="1.35" />
          <path d="M29 24.5C35 27 41 28 48 28C55 28 61 27 67 24.5" stroke="#92400e" strokeOpacity="0.42" strokeWidth="1.25" />
          <path d="M29 43.5C35 41 41 40 48 40C55 40 61 41 67 43.5" stroke="#92400e" strokeOpacity="0.42" strokeWidth="1.25" />

          {/* Lower crescent cast shadow on globe */}
          <path
            d="M27 45C33 52 40 55 48 55C56 55 63 52 69 45V57H27V45Z"
            fill="#78350f"
            fillOpacity="0.38"
          />

          {/* Bright curved specular highlight at upper-left */}
          <path
            d="M32 30C32.5 22 37.5 16.5 45 15.8C41 19 37 24 36 31C34.4 31.6 32.8 31.2 32 30Z"
            fill="#ffffff"
            fillOpacity="0.65"
          />
          <circle cx="38" cy="20" r="2.2" fill="#ffffff" fillOpacity="0.7" />
        </g>

        {/* Subtle golden outer rim highlight on globe */}
        <circle cx="48" cy="34" r="20.2" stroke="#fef08a" strokeOpacity="0.35" strokeWidth="0.9" />

        {/* Sculpted Golden Crescent Cradle */}
        <path
          d="M23.5 43.5C28 56.5 38.5 61.5 48 61.5C57.5 61.5 68 56.5 72.5 43.5C66.5 50.8 58 55.2 48 55.2C38 55.2 29.5 50.8 23.5 43.5Z"
          fill={`url(#${bodyGrad})`}
        />
        <path
          d="M27 48.5C32.5 55.5 40 58.6 48 58.6C56 58.6 63.5 55.5 69 48.5"
          stroke="#fef9c3"
          strokeOpacity="0.55"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Tiered Golden Column Stem */}
        <path d="M40 60.5H56L54 67.5H42L40 60.5Z" fill={`url(#${accentGrad})`} />
        <ellipse cx="48" cy="67.5" rx="8.8" ry="2.5" fill="#fde047" />
        <path
          d="M35.5 74C37.5 70 42 68.5 48 68.5C54 68.5 58.5 70 60.5 74H35.5Z"
          fill={`url(#${bodyGrad})`}
        />

        {/* Pedestal & shiny gold nameplate */}
        <path d="M32.5 74H63.5L66.5 87H29.5L32.5 74Z" fill={`url(#${baseGrad})`} />
        <rect x="32.5" y="74" width="31" height="2" fill="#f59e0b" fillOpacity="0.5" />
        <rect x="40.5" y="79" width="15" height="4.2" rx="1" fill="#facc15" />
      </svg>
    );
  }

  // 3. "shield" — Supercopa: Tall ornate silver & gold football chalice crowned with a 3D golden ball
  if (style === "shield") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <radialGradient
            id={sphereGrad}
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(44 17) rotate(50) scale(18 18)"
          >
            <stop offset="0%" stopColor="#fefce8" />
            <stop offset="28%" stopColor="#fde047" />
            <stop offset="68%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#78350f" />
          </radialGradient>
          <linearGradient id={bodyGrad} x1="28" y1="30" x2="68" y2="62" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="28%" stopColor="#e2e8f0" />
            <stop offset="65%" stopColor="#94a3b8" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <linearGradient id={accentGrad} x1="22" y1="28" x2="74" y2="68" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="35%" stopColor="#fbbf24" />
            <stop offset="75%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#92400e" />
          </linearGradient>
          <linearGradient id={baseGrad} x1="30" y1="73" x2="66" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="55%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id={ribbonL} x1="23" y1="44" x2="14" y2="75" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id={ribbonR} x1="73" y1="44" x2="82" y2="75" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
          <clipPath id={clipId}>
            <circle cx="48" cy="21" r="10.5" />
          </clipPath>
        </defs>

        {/* Ground shadow */}
        <ellipse cx="48" cy="89" rx="22" ry="3.5" fill="#000" fillOpacity="0.45" />

        {/* Flowing ribbons */}
        <path d="M29 45L16 73L22.5 71L26.5 76L34 49Z" fill={`url(#${ribbonL})`} />
        <path d="M67 45L80 73L73.5 71L69.5 76L62 49Z" fill={`url(#${ribbonR})`} />

        {/* Ornate golden side handles */}
        <path
          d="M32 34C20 33 17 44 23 51C26 54.5 31 55.5 35 54"
          stroke={`url(#${accentGrad})`}
          strokeWidth="4.4"
          strokeLinecap="round"
        />
        <path
          d="M64 34C76 33 79 44 73 51C70 54.5 65 55.5 61 54"
          stroke={`url(#${accentGrad})`}
          strokeWidth="4.4"
          strokeLinecap="round"
        />

        {/* Metallic silver chalice body */}
        <path
          d="M30 31H66L63.5 47C62 56.5 55.8 61.5 48 61.5C40.2 61.5 34 56.5 32.5 47L30 31Z"
          fill={`url(#${bodyGrad})`}
        />
        {/* Vertical specular gleam on silver urn */}
        <path
          d="M35.5 33H41.5L43 56.5C39.2 54.5 36.8 50.5 36 45.5L35.5 33Z"
          fill="#ffffff"
          fillOpacity="0.52"
        />

        {/* Golden crown collar & double waist band */}
        <rect x="29" y="30" width="38" height="4" rx="2" fill={`url(#${accentGrad})`} />
        <path d="M31.6 43H64.4" stroke="#f59e0b" strokeWidth="2.4" />
        <path d="M31.8 42.3H64.2" stroke="#fef08a" strokeOpacity="0.7" strokeWidth="0.9" />
        {/* Tiny center gold emblem on chalice */}
        <circle cx="48" cy="51.5" r="3.6" fill={`url(#${accentGrad})`} />
        <circle cx="47.2" cy="50.7" r="1.2" fill="#fefce8" fillOpacity="0.75" />

        {/* Crowning 3D Golden Football Finial */}
        <circle cx="48" cy="21" r="10.5" fill={`url(#${sphereGrad})`} />
        <g clipPath={`url(#${clipId})`}>
          {/* Crisp engraved football pentagon & seam lines */}
          <polygon
            points="48,16.2 51.6,18.9 50.2,23.2 45.8,23.2 44.4,18.9"
            fill="#92400e"
            fillOpacity="0.42"
          />
          <path
            d="M48 16.2V10.5M51.6 18.9L57.5 16.8M50.2 23.2L54.2 28.5M45.8 23.2L41.8 28.5M44.4 18.9L38.5 16.8"
            stroke="#92400e"
            strokeOpacity="0.48"
            strokeWidth="1.1"
          />
          {/* Specular gloss on ball */}
          <path
            d="M40.2 19C40.7 14.5 43.8 11.8 47.6 11.6C44.8 13.5 42.8 16 42.2 19.4C41.4 19.6 40.6 19.4 40.2 19Z"
            fill="#ffffff"
            fillOpacity="0.65"
          />
        </g>
        <circle cx="48" cy="21" r="10.3" stroke="#fef08a" strokeOpacity="0.35" strokeWidth="0.8" />

        {/* Golden Stem & Flared Foot */}
        <path d="M43 61H53L51.5 71.5H44.5L43 61Z" fill={`url(#${accentGrad})`} />
        <ellipse cx="48" cy="65" rx="7" ry="2.3" fill="#fde047" />
        <path
          d="M36 74C38 70.8 42 69.8 48 69.8C54 69.8 58 70.8 60 74H36Z"
          fill={`url(#${accentGrad})`}
        />

        {/* Stepped Libertadores-inspired Dark Pedestal with twin gold champion plaques */}
        <path d="M32 74H64L67 87H29L32 74Z" fill={`url(#${baseGrad})`} />
        <rect x="32" y="74" width="32" height="2" fill="#f59e0b" fillOpacity="0.55" />
        <rect x="35.5" y="78.5" width="7" height="3.2" rx="0.8" fill="#eab308" fillOpacity="0.85" />
        <rect x="44.5" y="78.5" width="7" height="3.2" rx="0.8" fill="#facc15" />
        <rect x="53.5" y="78.5" width="7" height="3.2" rx="0.8" fill="#eab308" fillOpacity="0.85" />
        <rect x="41" y="83" width="14" height="2.2" rx="0.6" fill="#ca8a04" fillOpacity="0.7" />
      </svg>
    );
  }

  // 4. Default: "gold" — Clásica: Classic Gold Cup with Star & Ribbons (untouched per user feedback)
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bodyGrad} x1="20" y1="15" x2="76" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="30%" stopColor="#fbbf24" />
          <stop offset="68%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
        <linearGradient id={rimGrad} x1="26" y1="15" x2="70" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="50%" stopColor="#fef9c3" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id={baseGrad} x1="30" y1="74" x2="66" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="55%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id={ribbonL} x1="20" y1="38" x2="12" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id={ribbonR} x1="76" y1="38" x2="84" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
      </defs>

      {/* Ground shadow */}
      <ellipse cx="48" cy="89" rx="22" ry="3.5" fill="#000" fillOpacity="0.45" />

      {/* Flowing ribbons */}
      <path d="M26 42L14 72L21 70L25 75L32 46Z" fill={`url(#${ribbonL})`} />
      <path d="M70 42L82 72L75 70L71 75L64 46Z" fill={`url(#${ribbonR})`} />

      {/* Classic curved handles */}
      <path
        d="M28 24C16 21 13 33 19 42C22 46.5 27 48 31 46"
        stroke={`url(#${bodyGrad})`}
        strokeWidth="4.8"
        strokeLinecap="round"
      />
      <path
        d="M68 24C80 21 83 33 77 42C74 46.5 69 48 65 46"
        stroke={`url(#${bodyGrad})`}
        strokeWidth="4.8"
        strokeLinecap="round"
      />

      {/* Cup body */}
      <path
        d="M26.5 18H69.5L65.5 44C64 54.5 56.5 60 48 60C39.5 60 32 54.5 30.5 44L26.5 18Z"
        fill={`url(#${bodyGrad})`}
      />
      {/* Specular vertical highlight */}
      <path
        d="M32.5 21H39.5L41.5 52C37.5 49.5 34.8 45 34 39L32.5 21Z"
        fill="#fef9c3"
        fillOpacity="0.38"
      />
      {/* Rim */}
      <ellipse cx="48" cy="18" rx="22" ry="3.7" fill={`url(#${rimGrad})`} />
      <ellipse cx="48" cy="18.2" rx="17.5" ry="1.8" fill="#78350f" fillOpacity="0.55" />

      {/* Crisp center white star */}
      <path
        d="M48 27L50.8 33.1L57.4 33.9L52.5 38.4L53.8 45L48 41.7L42.2 45L43.5 38.4L38.6 33.9L45.2 33.1L48 27Z"
        fill="#fffbeb"
      />

      {/* Stem & base */}
      <path d="M43 59H53L51.5 72H44.5L43 59Z" fill={`url(#${bodyGrad})`} />
      <ellipse cx="48" cy="64" rx="7" ry="2.6" fill="#fde047" />
      <path d="M36 74C38 71 42 70 48 70C54 70 58 71 60 74H36Z" fill={`url(#${bodyGrad})`} />

      {/* Pedestal & gold nameplate */}
      <path d="M33 74H63L66 87H30L33 74Z" fill={`url(#${baseGrad})`} />
      <rect x="33" y="74" width="30" height="2" fill="#f59e0b" fillOpacity="0.45" />
      <rect x="41" y="79" width="14" height="4.2" rx="1" fill="#facc15" />
    </svg>
  );
}
