"use client";

import { useId } from "react";
import {
  getCardThemeSpec,
  getHairColorSpec,
  getJerseyColorSpec,
  getSkinToneSpec,
  type PlayerAvatarConfig,
} from "@/utils/playerCard";

type PlayerAvatarProps = {
  config: PlayerAvatarConfig;
  size?: number;
  variant?: "badge" | "portrait";
  className?: string;
  showThemeRing?: boolean;
  svgRef?: React.Ref<SVGSVGElement>;
};

const HEAD_PATH =
  "M49 62 C49 40 61 32 80 32 C99 32 111 40 111 62 C111 77 107 88 100 96 C95 102 88 105.5 80 105.5 C72 105.5 65 102 60 96 C53 88 49 77 49 62 Z";

const JERSEY_PATH =
  "M18 164 C20 129 35 114 63 110 L80 121 L97 110 C125 114 140 129 142 164 Z";

export default function PlayerAvatar({
  config,
  size = 44,
  variant = "badge",
  className = "",
  showThemeRing = false,
  svgRef,
}: PlayerAvatarProps) {
  const uid = useId().replace(/:/g, "");
  const jerseyClipId = `fs-jersey-${uid}`;
  const headClipId = `fs-head-${uid}`;
  const circleClipId = `fs-circle-${uid}`;
  const bgGradId = `fs-bg-${uid}`;
  const bgGlowId = `fs-glow-${uid}`;
  const fadeGradId = `fs-fade-${uid}`;

  const skin = getSkinToneSpec(config.skinTone);
  const hair = getHairColorSpec(config.hairColor);
  const primary = getJerseyColorSpec(config.jerseyPrimary);
  const secondary = getJerseyColorSpec(config.jerseySecondary);
  const theme = getCardThemeSpec(config.cardTheme);

  const isBadge = variant === "badge";
  const ringCls = showThemeRing ? `ring-2 ${theme.ringClass}` : "";

  const collarOuter = config.jerseyPattern === "solid" ? secondary.hex : primary.shade;
  const collarInner = config.jerseyPattern === "solid" ? primary.hex : secondary.hex;
  const mouthStroke =
    config.facialHair === "shortBeard" || config.facialHair === "fullBeard"
      ? "#18181b"
      : "#4a2518";

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 160 160"
      width={size}
      height={size}
      role="img"
      aria-hidden="true"
      className={`shrink-0 select-none ${isBadge ? `rounded-full ${ringCls}` : ""} ${className}`}
    >
      <defs>
        <clipPath id={jerseyClipId}>
          <path d={JERSEY_PATH} />
        </clipPath>
        <clipPath id={headClipId}>
          <path d={HEAD_PATH} />
        </clipPath>
        {isBadge && (
          <clipPath id={circleClipId}>
            <circle cx="80" cy="80" r="78" />
          </clipPath>
        )}
        <linearGradient id={bgGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.bgTop} />
          <stop offset="100%" stopColor={theme.bgBottom} />
        </linearGradient>
        {isBadge && (
          <radialGradient id={bgGlowId} cx="50%" cy="22%" r="82%">
            <stop offset="0%" stopColor={theme.accent} stopOpacity="0.26" />
            <stop offset="55%" stopColor={theme.accent} stopOpacity="0.08" />
            <stop offset="100%" stopColor={theme.accent} stopOpacity="0" />
          </radialGradient>
        )}
        <linearGradient id={fadeGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={hair.fill} stopOpacity="0.88" />
          <stop offset="100%" stopColor={hair.fill} stopOpacity="0.1" />
        </linearGradient>
      </defs>

      <g clipPath={isBadge ? `url(#${circleClipId})` : undefined}>
        {/* Smooth full-badge backdrop (no hard inner shapes that could merge with hair silhouette) */}
        {isBadge && (
          <>
            <circle cx="80" cy="80" r="80" fill={`url(#${bgGradId})`} />
            <circle cx="80" cy="80" r="80" fill={`url(#${bgGlowId})`} />
          </>
        )}

        {/* Back hair layer (behind ears, neck & shoulders) */}
        {config.hairStyle === "long" && (
          <path
            d="M42 58 C38 78 39 102 45 117 C51 122 57 121 62 117 L98 117 C103 121 109 122 115 117 C121 102 122 78 118 58 C115 33 101 21 80 21 C59 21 45 33 42 58 Z"
            fill={hair.fill}
          />
        )}

        {config.hairStyle === "curly" && config.accessory !== "cap" && (
          <path
            d="M43 66 C39 58 41 47 47 42 C49 32 58 25 68 25 C74 19 86 19 92 25 C102 25 111 32 113 42 C119 47 121 58 117 66 C115 73 111 76 108 75 L52 75 C49 76 45 73 43 66 Z"
            fill={hair.fill}
          />
        )}

        {/* Jersey / Torso */}
        <g clipPath={`url(#${jerseyClipId})`}>
          <rect x="16" y="106" width="128" height="60" fill={primary.hex} />

          {config.jerseyPattern === "stripes" && (
            <g fill={secondary.hex}>
              <rect x="27" y="106" width="13" height="60" />
              <rect x="53" y="106" width="13" height="60" />
              <rect x="73.5" y="106" width="13" height="60" />
              <rect x="94" y="106" width="13" height="60" />
              <rect x="120" y="106" width="13" height="60" />
            </g>
          )}

          {config.jerseyPattern === "sash" && (
            <polygon points="36,104 59,104 128,164 105,164" fill={secondary.hex} />
          )}

          {config.jerseyPattern === "hoop" && (
            <g>
              <rect x="16" y="129" width="128" height="20" fill={secondary.hex} />
              <rect x="16" y="127" width="128" height="1.5" fill="#000000" opacity="0.12" />
              <rect x="16" y="149" width="128" height="1.5" fill="#000000" opacity="0.12" />
            </g>
          )}

          {config.jerseyPattern === "half" && (
            <rect x="80" y="106" width="64" height="60" fill={secondary.hex} />
          )}

          {config.jerseyPattern === "vneck" && (
            <polygon
              points="30,111 80,143 130,111 130,124 80,156 30,124"
              fill={secondary.hex}
            />
          )}

          {/* Subtle athletic shoulder seams & soft side depth */}
          <path
            d="M16 112 C33 116 41 131 44 164 L16 164 Z"
            fill="#000000"
            opacity="0.11"
          />
          <path
            d="M144 112 C127 116 119 131 116 164 L144 164 Z"
            fill="#000000"
            opacity="0.11"
          />

          {/* Subtle collar trim band for solid jerseys */}
          {config.jerseyPattern === "solid" && (
            <path
              d="M23 145 L42 145 L41 151 L21 151 Z M137 145 L118 145 L119 151 L139 151 Z"
              fill={secondary.hex}
              opacity="0.9"
            />
          )}

          {/* Captain Armband on left sleeve */}
          {config.accessory === "captainBand" && (
            <g transform="rotate(-7 36 139)">
              <rect x="26" y="133" width="21" height="11.5" rx="2.5" fill="#facc15" />
              <text
                x="36.5"
                y="142"
                textAnchor="middle"
                fontSize="9.2"
                fontWeight="800"
                fill="#18181b"
                fontFamily="system-ui, sans-serif"
              >
                C
              </text>
            </g>
          )}

          {/* Minimalist shield crest on chest */}
          <path
            d="M100 127 L109 127 L109 134 C109 137.4 104.5 139.5 104.5 139.5 C104.5 139.5 100 137.4 100 134 Z"
            fill={config.jerseyPattern === "solid" ? secondary.hex : "#f8fafc"}
            opacity="0.9"
          />
          <path
            d="M102.2 129.2 L106.8 129.2 L106.8 133.2 C106.8 135 104.5 136.3 104.5 136.3 C104.5 136.3 102.2 135 102.2 133.2 Z"
            fill={primary.shade}
            opacity="0.4"
          />
        </g>

        {/* Clean double-rib athletic collar */}
        <path
          d="M61 110 C67 123.5 93 123.5 99 110"
          fill="none"
          stroke={collarOuter}
          strokeWidth="5.5"
          strokeLinecap="round"
        />
        <path
          d="M63.5 110.5 C69 121.5 91 121.5 96.5 110.5"
          fill="none"
          stroke={collarInner}
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.7"
        />

        {/* Neck & Sculpted Chin Shadow */}
        <path d="M69 96 L91 96 L94 115.5 C86 121.5 74 121.5 66 115.5 Z" fill={skin.base} />
        <path
          d="M69 98 C74 108.5 86 108.5 91 98 L92 106.5 C85 113 75 113 68 106.5 Z"
          fill={skin.shadow}
        />

        {/* Snood / Cuellito (winter fútbol 5 neck warmer) */}
        {config.accessory === "snood" && (
          <g>
            <path
              d="M63 99 C71 105.5 89 105.5 97 99 L100 116.5 C90 123.5 70 123.5 60 116.5 Z"
              fill="#18181b"
            />
            <path
              d="M65 108 C73 112.5 87 112.5 95 108"
              fill="none"
              stroke="#3f3f46"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Minimalist Gold Chain */}
        {config.accessory === "chain" && (
          <g>
            <path
              d="M67 109.5 C73 119 87 119 93 109.5"
              fill="none"
              stroke="#d97706"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path
              d="M67 109.5 C73 119 87 119 93 109.5"
              fill="none"
              stroke="#fde047"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeDasharray="2 2.2"
            />
          </g>
        )}

        {/* Ears */}
        <g>
          <ellipse cx="48" cy="72" rx="5.5" ry="8.2" fill={skin.base} />
          <path
            d="M47 68.5 C44.8 70.5 44.8 74 47 76"
            fill="none"
            stroke={skin.shadow}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <ellipse cx="112" cy="72" rx="5.5" ry="8.2" fill={skin.base} />
          <path
            d="M113 68.5 C115.2 70.5 115.2 74 113 76"
            fill="none"
            stroke={skin.shadow}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>

        {/* Earring accessory */}
        {config.accessory === "earring" && (
          <circle cx="46.5" cy="79.5" r="2.4" fill="#fbbf24" stroke="#92400e" strokeWidth="0.8" />
        )}

        {/* Sculpted Head with Subtle Editorial Half-Shadow */}
        <path d={HEAD_PATH} fill={skin.base} />
        <g clipPath={`url(#${headClipId})`}>
          <path
            d="M84 31 C102 32 114 42 114 64 C114 82 106 99 88 107 L82 107 C95 99 102 84 103 66 C104 49 97 37 84 31 Z"
            fill={skin.shadow}
            opacity="0.3"
          />
          {/* Subtle natural cheek warmth */}
          <ellipse cx="59" cy="79.5" rx="6" ry="2.8" fill={skin.blush} opacity="0.2" />
          <ellipse cx="101" cy="79.5" rx="6" ry="2.8" fill={skin.blush} opacity="0.2" />
        </g>

        {/* Athletic cheek band-aid / curita */}
        {config.accessory === "bandaid" && (
          <g transform="translate(97.5, 79.5) rotate(-14)">
            <rect
              x="-7"
              y="-3.2"
              width="14"
              height="6.4"
              rx="2.6"
              fill="#f3d4b4"
              stroke="#b78a60"
              strokeWidth="0.9"
            />
            <rect x="-2.6" y="-2.1" width="5.2" height="4.2" rx="0.8" fill="#fff7ed" />
            <circle cx="-4.6" cy="0" r="0.55" fill="#b78a60" />
            <circle cx="4.6" cy="0" r="0.55" fill="#b78a60" />
          </g>
        )}

        {/* Facial Hair (jaw-hugging, clipped cleanly or softly extending on full beard) */}
        {config.facialHair === "stubble" && (
          <g clipPath={`url(#${headClipId})`}>
            <path
              d="M50 75 C52 93 64 105.5 80 105.5 C96 105.5 108 93 110 75 C106 84 97 89 88 89 C84 85 76 85 72 89 C63 89 54 84 50 75 Z"
              fill={hair.fill}
              opacity="0.2"
            />
          </g>
        )}

        {config.facialHair === "shortBeard" && (
          <path
            d="M50 73 C51 92 63 106 80 106.5 C97 106 109 92 110 73 C106.5 79 103 85 95 86.5 C90 82.5 70 82.5 65 86.5 C57 85 53.5 79 50 73 Z"
            fill={hair.fill}
            opacity="0.93"
          />
        )}

        {config.facialHair === "fullBeard" && (
          <path
            d="M49 71 C48 93 60 112 80 113.5 C100 112 112 93 111 71 C107 78.5 102 84.5 94 85.5 C89.5 82 70.5 82 66 85.5 C58 84.5 53 78.5 49 71 Z"
            fill={hair.fill}
          />
        )}

        {config.facialHair === "goatee" && (
          <path
            d="M68 85 C68.5 96.5 73.5 105.5 80 106.5 C86.5 105.5 91.5 96.5 92 85 C88 83 72 83 68 85 Z"
            fill={hair.fill}
            opacity="0.92"
          />
        )}

        {/* Clean skin lip opening inside fuller beards so mouth stays legible */}
        {(config.facialHair === "shortBeard" ||
          config.facialHair === "fullBeard" ||
          config.facialHair === "goatee") && (
          <ellipse cx="80" cy="89.4" rx="8.8" ry="3.7" fill={skin.base} />
        )}

        {/* Nose (minimal clean vector stroke) */}
        <path
          d="M80 65.5 L78.4 76 C79.1 77.6 81.8 77.6 82.6 76.2"
          fill="none"
          stroke={skin.shadow}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Eyes & Eyebrows */}
        <g>
          {config.expression === "focused" ? (
            <>
              <path d="M58 59.5 L71 62.5" stroke={hair.fill} strokeWidth="3" strokeLinecap="round" />
              <path d="M102 59.5 L89 62.5" stroke={hair.fill} strokeWidth="3" strokeLinecap="round" />
            </>
          ) : config.expression === "shout" ? (
            <>
              <path d="M58 58 L71 61" stroke={hair.fill} strokeWidth="3" strokeLinecap="round" />
              <path d="M102 58 L89 61" stroke={hair.fill} strokeWidth="3" strokeLinecap="round" />
            </>
          ) : config.expression === "smirk" ? (
            <>
              <path
                d="M58.5 61 Q64.5 59.2 71 60.8"
                fill="none"
                stroke={hair.fill}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d="M89 59.5 Q95.5 55.2 102 59.2"
                fill="none"
                stroke={hair.fill}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </>
          ) : config.expression === "serious" ? (
            <>
              <path d="M58.5 60.5 L71 60.8" stroke={hair.fill} strokeWidth="3" strokeLinecap="round" />
              <path d="M101.5 60.5 L89 60.8" stroke={hair.fill} strokeWidth="3" strokeLinecap="round" />
            </>
          ) : (
            <>
              <path
                d="M58.5 60.5 Q64.5 57.2 71 60"
                fill="none"
                stroke={hair.fill}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d="M89 60 Q95.5 57.2 101.5 60.5"
                fill="none"
                stroke={hair.fill}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </>
          )}

          {/* Left Eye */}
          <ellipse cx="65.5" cy="68.5" rx="3.2" ry="3.7" fill="#18181b" />
          <circle cx="66.6" cy="67.1" r="1.15" fill="#ffffff" />

          {/* Right Eye */}
          {config.expression === "wink" ? (
            <path
              d="M89.8 69 Q94.8 65.5 99.8 69"
              fill="none"
              stroke="#18181b"
              strokeWidth="2.7"
              strokeLinecap="round"
            />
          ) : (
            <>
              <ellipse cx="94.5" cy="68.5" rx="3.2" ry="3.7" fill="#18181b" />
              <circle cx="95.6" cy="67.1" r="1.15" fill="#ffffff" />
            </>
          )}
        </g>

        {/* Mustache */}
        {(config.facialHair === "mustache" ||
          config.facialHair === "shortBeard" ||
          config.facialHair === "fullBeard") && (
          <path
            d={
              config.facialHair === "mustache"
                ? "M66.5 84.5 C70.5 79.8 76 80.5 80 82.8 C84 80.5 89.5 79.8 93.5 84.5 C89.5 86.8 84 85.4 80 85 C76 85.4 70.5 86.8 66.5 84.5 Z"
                : "M69.5 84.6 C72.5 81.6 76.5 81.9 80 83.4 C83.5 81.9 87.5 81.6 90.5 84.6 C87.5 86.1 83.5 85.4 80 85.2 C76.5 85.4 72.5 86.1 69.5 84.6 Z"
            }
            fill={hair.fill}
          />
        )}

        {/* Mouth */}
        {config.expression === "smile" && (
          <path
            d="M71.5 88.2 Q80 94.2 88.5 88.2"
            fill="none"
            stroke={mouthStroke}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        )}
        {config.expression === "wink" && (
          <path
            d="M72.5 88.6 Q81 93.8 89.5 87.2"
            fill="none"
            stroke={mouthStroke}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        )}
        {config.expression === "smirk" && (
          <path
            d="M73 90.2 Q81.5 91.6 89 86.8"
            fill="none"
            stroke={mouthStroke}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        )}
        {config.expression === "grin" && (
          <path
            d="M71 87.2 Q80 95.6 89 87.2 Z"
            fill="#ffffff"
            stroke={mouthStroke}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
        )}
        {config.expression === "shout" && (
          <g>
            <path
              d="M72.5 86.8 Q80 85.2 87.5 86.8 C87.5 93.5 84.5 96.2 80 96.2 C75.5 96.2 72.5 93.5 72.5 86.8 Z"
              fill="#7f1d1d"
              stroke={mouthStroke}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path d="M74.4 87.2 L85.6 87.2 L85.1 89.5 L74.9 89.5 Z" fill="#ffffff" />
            <path d="M75.5 94.4 Q80 91.8 84.5 94.4 Q80 96 75.5 94.4 Z" fill="#f87171" />
          </g>
        )}
        {config.expression === "tongue" && (
          <g>
            <path
              d="M80.5 90.2 C80.8 95.6 86.6 95.8 86.8 89.5 Z"
              fill="#fb7185"
              stroke={mouthStroke}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M71.5 87.8 Q80 93.4 88.5 87.8"
              fill="none"
              stroke={mouthStroke}
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
        )}
        {config.expression === "focused" && (
          <path
            d="M73.5 89.8 Q80 88.2 86.5 89.8"
            fill="none"
            stroke={mouthStroke}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        )}
        {config.expression === "serious" && (
          <line
            x1="73.5"
            y1="89.5"
            x2="86.5"
            y2="89.5"
            stroke={mouthStroke}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        )}

        {/* ============================================================
            Front Hair Layer — 8 Clean, Simple, Everyday Football Cuts
           ============================================================ */}

        {/* When wearing a cap, render neat side hair peeking under the visor so no hair pokes through the crown */}
        {config.accessory === "cap" && config.hairStyle !== "bald" && (
          <g fill={hair.fill} opacity={config.hairStyle === "buzz" ? 0.72 : 1}>
            <path d="M48 62 C47.5 55 48.5 50 52 48 L54 53 C51 55 49.5 58 48 62 Z" />
            <path d="M112 62 C112.5 55 111.5 50 108 48 L106 53 C109 55 110.5 58 112 62 Z" />
          </g>
        )}

        {/* 1. Clásico (short) */}
        {config.accessory !== "cap" && config.hairStyle === "short" && (
          <g>
            <path
              d="M47.5 64 C46.5 39 60 25 80 25 C100 25 113.5 39 112.5 64 C110 55 107.5 48 102 46 C94 43 85 45 75 45.5 C65 46 58 45 53 49 C50 52 48.8 57 47.5 64 Z"
              fill={hair.fill}
            />
            <path
              d="M62 33 Q80 27.5 97 34"
              fill="none"
              stroke={hair.highlight}
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.48"
            />
          </g>
        )}

        {/* 2. Degradé (fade — crisp high-fade temples + textured French crop) */}
        {config.accessory !== "cap" && config.hairStyle === "fade" && (
          <g>
            {/* High skin-fade temples */}
            <path
              d="M49 58 C49 48 51.5 41 56 38 L56 49 C52 51 50 54 49 58 Z"
              fill={`url(#${fadeGradId})`}
              opacity="0.55"
            />
            <path
              d="M111 58 C111 48 108.5 41 104 38 L104 49 C108 51 110 54 111 58 Z"
              fill={`url(#${fadeGradId})`}
              opacity="0.55"
            />
            {/* Crisp flat-top modern crop with straight cropped fringe */}
            <path
              d="M54 45 C54 31 61 23 80 23 C99 23 106 31 106 45 L102 47 C95 45 87 45.5 80 45.5 C73 45.5 65 45 58 47 Z"
              fill={hair.fill}
            />
            <path
              d="M62 29.5 Q80 26.5 98 29.5"
              fill="none"
              stroke={hair.highlight}
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.45"
            />
          </g>
        )}

        {/* 3. Al costado (sidePart — unmistakable side part + sweeping lock) */}
        {config.accessory !== "cap" && config.hairStyle === "sidePart" && (
          <g>
            {/* Right side tapered hair */}
            <path
              d="M104 41 C110 45 113 54 112 64 C110 55 107 49 102 46 Z"
              fill={hair.fill}
            />
            {/* Left small side section before the part */}
            <path
              d="M48 64 C47 47 51 35 59 31 C59 37 58 43 56 48 C52 52 50 57 48 64 Z"
              fill={hair.fill}
            />
            {/* Main sweeping side-part wave crossing forehead */}
            <path
              d="M59 32 C64 23 80 21 96 26 C108 30 113 40 112 52 C106 45 97 46 84 48.5 C72 50.5 64 49 58 44 C61 42 62 36 59 32 Z"
              fill={hair.fill}
            />
            {/* Crisp diagonal sheen along the sweep */}
            <path
              d="M66 30 C77 27 92 29 103 38"
              fill="none"
              stroke={hair.highlight}
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.52"
            />
          </g>
        )}

        {/* 4. Jopo (quiff — bold sculpted high pompadour crest + clean tapered sides) */}
        {config.accessory !== "cap" && config.hairStyle === "quiff" && (
          <g>
            {/* Clean tight faded sides */}
            <path
              d="M49 60 C49 48 52 39 58 36 L58 49 C53 51 50.5 55 49 60 Z"
              fill={hair.fill}
              opacity="0.55"
            />
            <path
              d="M111 60 C111 48 108 39 102 36 L102 49 C107 51 109.5 55 111 60 Z"
              fill={hair.fill}
              opacity="0.55"
            />
            {/* Sculpted tall swept-up quiff */}
            <path
              d="M55 48 C50 32 58 14 82 13 C99 12.5 111 22 109 39 C108 44 106 47 103 48 C98 40 87 37 74 41 C65 43.5 59 46 55 48 Z"
              fill={hair.fill}
            />
            {/* Clean highlight crest */}
            <path
              d="M63 26 C73 18.5 91 18 102 27"
              fill="none"
              stroke={hair.highlight}
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.55"
            />
          </g>
        )}

        {/* 5. Rulos (curly — lush organic wavy silhouette, zero crude circles) */}
        {config.accessory !== "cap" && config.hairStyle === "curly" && (
          <g>
            <path
              d="M45 63 C42 54 44 44 49 39 C50 29 58 22 67 22 C73 16 85 16 91 21 C100 20 110 27 112 37 C117 43 118 54 115 63 C111 56 108 50 103 48 C100 43 93 42 88 45 C82 40.5 73 41.5 68 46 C63 43 56 45 53 50 C49.5 53 47 58 45 63 Z"
              fill={hair.fill}
            />
            <path
              d="M58 32 Q65 26 72 31 M78 27 Q85 22 92 27 M95 33 Q101 29 105 36"
              fill="none"
              stroke={hair.highlight}
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.48"
            />
          </g>
        )}

        {/* 6. Largo (long) */}
        {config.accessory !== "cap" && config.hairStyle === "long" && (
          <g>
            <path
              d="M45 66 C45 38 59 24 80 24 C101 24 115 38 115 66 C110 53 102 45 91 44 C85 43.5 82 41 80 38 C78 41 75 43.5 69 44 C58 45 50 53 45 66 Z"
              fill={hair.fill}
            />
            <path
              d="M62 32 Q72 28 78 33 M82 33 Q88 28 98 32"
              fill="none"
              stroke={hair.highlight}
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.45"
            />
          </g>
        )}

        {/* 7. Rapado (buzz) */}
        {config.accessory !== "cap" && config.hairStyle === "buzz" && (
          <path
            d="M49 60 C49.5 40 62 30 80 30 C98 30 110.5 40 111 60 C107.5 50 98 44.5 80 44.5 C62 44.5 52.5 50 49 60 Z"
            fill={hair.fill}
            opacity="0.72"
          />
        )}

        {/* 8. Pelado (bald) */}
        {config.accessory !== "cap" && config.hairStyle === "bald" && (
          <path
            d="M63 39 Q73 34.5 84 37.5"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.34"
          />
        )}

        {/* Sports Cap / Gorra (sits cleanly over crown) */}
        {config.accessory === "cap" && (
          <g>
            {/* Crown dome */}
            <path
              d="M47 50 C48 29 61 19 80 19 C99 19 112 29 113 50 C102 44 58 44 47 50 Z"
              fill={primary.hex}
            />
            {/* Subtle top button */}
            <circle cx="80" cy="18.5" r="2.2" fill={primary.shade} />
            {/* Front panel seam accent */}
            <path
              d="M67 45 C68 31 73 22 80 20 C87 22 92 31 93 45"
              fill="none"
              stroke={primary.shade}
              strokeWidth="1.2"
              opacity="0.45"
            />
            {/* Mini emblem */}
            <circle cx="80" cy="34" r="3" fill={secondary.hex} opacity="0.92" />
            {/* Curved athletic visor */}
            <path
              d="M45 49.5 C57 42.5 103 42.5 115 49.5 C115.5 52 113.5 53.5 111 53 C97 48.5 63 48.5 49 53 C46.5 53.5 44.5 52 45 49.5 Z"
              fill={primary.shade}
            />
          </g>
        )}

        {/* Eyewear accessories */}
        {config.accessory === "glasses" && (
          <g stroke="#1e293b" strokeWidth="2.2" fill="rgba(255,255,255,0.12)">
            <rect x="54" y="61.5" width="22" height="13.5" rx="5.5" />
            <rect x="84" y="61.5" width="22" height="13.5" rx="5.5" />
            <path d="M76 67 Q80 65.5 84 67" fill="none" />
            <line x1="48.5" y1="66.5" x2="54" y2="66.5" />
            <line x1="106" y1="66.5" x2="111.5" y2="66.5" />
          </g>
        )}

        {config.accessory === "shades" && (
          <g>
            <path
              d="M52 62.5 C52 61 53.5 60.5 55 60.5 L75.5 60.5 C77 60.5 78 61.8 77.6 63.5 L76 72 C75.5 74 73.8 75 71.5 75 L57.5 75 C54.8 75 53 73.6 52.6 71.5 Z"
              fill="#0f172a"
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="0.9"
            />
            <path
              d="M82.4 63.5 C82 61.8 83 60.5 84.5 60.5 L105 60.5 C106.5 60.5 108 61 108 62.5 L107.4 71.5 C107 73.6 105.2 75 102.5 75 L88.5 75 C86.2 75 84.5 74 84 72 Z"
              fill="#0f172a"
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="0.9"
            />
            <line x1="76.5" y1="64" x2="83.5" y2="64" stroke="#0f172a" strokeWidth="2.6" />
            <line x1="48.5" y1="64" x2="53" y2="64" stroke="#0f172a" strokeWidth="2.2" />
            <line x1="107" y1="64" x2="111.5" y2="64" stroke="#0f172a" strokeWidth="2.2" />
            <line
              x1="57"
              y1="71.5"
              x2="63.5"
              y2="64"
              stroke="#ffffff"
              strokeWidth="1.5"
              opacity="0.34"
              strokeLinecap="round"
            />
            <line
              x1="87.5"
              y1="71.5"
              x2="94"
              y2="64"
              stroke="#ffffff"
              strokeWidth="1.5"
              opacity="0.34"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* Goalkeeper Gloves (clean modern flat-vector gloves) */}
        {config.accessory === "gloves" && (
          <g>
            {/* Left glove */}
            <g transform="translate(19, 114) rotate(-11)">
              <rect x="4" y="25" width="18" height="10" rx="3" fill="#0f172a" />
              <rect x="5" y="28" width="16" height="3.2" rx="1.5" fill="#22c55e" />
              <path
                d="M3 14 C3 6 7 3 13 3 C19 3 23 6 23 14 L23 26 L3 26 Z"
                fill="#f8fafc"
                stroke="#0f172a"
                strokeWidth="1.5"
              />
              <path
                d="M21 15 C25 14 27 16 26 20 C25.5 22 23 23 21 23 Z"
                fill="#f8fafc"
                stroke="#0f172a"
                strokeWidth="1.4"
              />
              <line x1="8.5" y1="5" x2="8.5" y2="15" stroke="#cbd5e1" strokeWidth="1.2" strokeLinecap="round" />
              <line x1="13" y1="4.5" x2="13" y2="15" stroke="#cbd5e1" strokeWidth="1.2" strokeLinecap="round" />
              <line x1="17.5" y1="5" x2="17.5" y2="15" stroke="#cbd5e1" strokeWidth="1.2" strokeLinecap="round" />
            </g>

            {/* Right glove */}
            <g transform="translate(115, 110) rotate(11)">
              <rect x="4" y="25" width="18" height="10" rx="3" fill="#0f172a" />
              <rect x="5" y="28" width="16" height="3.2" rx="1.5" fill="#22c55e" />
              <path
                d="M3 14 C3 6 7 3 13 3 C19 3 23 6 23 14 L23 26 L3 26 Z"
                fill="#f8fafc"
                stroke="#0f172a"
                strokeWidth="1.5"
              />
              <path
                d="M5 15 C1 14 -1 16 0 20 C0.5 22 3 23 5 23 Z"
                fill="#f8fafc"
                stroke="#0f172a"
                strokeWidth="1.4"
              />
              <line x1="8.5" y1="5" x2="8.5" y2="15" stroke="#cbd5e1" strokeWidth="1.2" strokeLinecap="round" />
              <line x1="13" y1="4.5" x2="13" y2="15" stroke="#cbd5e1" strokeWidth="1.2" strokeLinecap="round" />
              <line x1="17.5" y1="5" x2="17.5" y2="15" stroke="#cbd5e1" strokeWidth="1.2" strokeLinecap="round" />
            </g>
          </g>
        )}
      </g>
    </svg>
  );
}
