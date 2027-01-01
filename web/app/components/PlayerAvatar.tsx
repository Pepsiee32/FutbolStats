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

const JERSEY_PATH =
  "M22 162 C24 128 38 114 62 110 L80 120 L98 110 C122 114 136 128 138 162 Z";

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
  const circleClipId = `fs-circle-${uid}`;
  const bgGradId = `fs-bg-${uid}`;

  const skin = getSkinToneSpec(config.skinTone);
  const hair = getHairColorSpec(config.hairColor);
  const primary = getJerseyColorSpec(config.jerseyPrimary);
  const secondary = getJerseyColorSpec(config.jerseySecondary);
  const theme = getCardThemeSpec(config.cardTheme);

  const isBadge = variant === "badge";
  const ringCls = showThemeRing ? `ring-2 ${theme.ringClass}` : "";

  const collarStroke = config.jerseyPattern === "solid" ? secondary.hex : primary.shade;
  const headbandColor = secondary.hex === "#f1f5f9" ? primary.hex : secondary.hex;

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
        {isBadge && (
          <clipPath id={circleClipId}>
            <circle cx="80" cy="80" r="78" />
          </clipPath>
        )}
        <linearGradient id={bgGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.bgTop} />
          <stop offset="100%" stopColor={theme.bgBottom} />
        </linearGradient>
      </defs>

      <g clipPath={isBadge ? `url(#${circleClipId})` : undefined}>
        {/* Circular backdrop for badge avatars */}
        {isBadge && (
          <>
            <circle cx="80" cy="80" r="80" fill={`url(#${bgGradId})`} />
            <circle cx="80" cy="56" r="46" fill={theme.accent} opacity="0.12" />
          </>
        )}

        {/* Back hair layer (behind head & shoulders) */}
        {config.hairStyle === "long" && (
          <path
            d="M41 62 C36 86 38 110 45 120 L115 120 C122 110 124 86 119 62 C116 34 102 22 80 22 C58 22 44 34 41 62 Z"
            fill={hair.fill}
          />
        )}
        {config.hairStyle === "mullet" && (
          <path
            d="M46 72 C42 92 43 110 51 118 L109 118 C117 110 118 92 114 72 Z"
            fill={hair.fill}
          />
        )}
        {config.hairStyle === "headband" && (
          <path
            d="M42 64 C38 86 40 106 47 114 L113 114 C120 106 122 86 118 64 Z"
            fill={hair.fill}
          />
        )}
        {config.hairStyle === "curly" && (
          <g fill={hair.fill}>
            <circle cx="46" cy="58" r="14" />
            <circle cx="114" cy="58" r="14" />
            <circle cx="52" cy="40" r="15" />
            <circle cx="108" cy="40" r="15" />
            <circle cx="80" cy="30" r="18" />
            <circle cx="64" cy="32" r="16" />
            <circle cx="96" cy="32" r="16" />
          </g>
        )}

        {/* Jersey / Torso */}
        <g clipPath={`url(#${jerseyClipId})`}>
          <rect x="18" y="106" width="124" height="60" fill={primary.hex} />

          {config.jerseyPattern === "stripes" && (
            <g fill={secondary.hex}>
              <rect x="34" y="106" width="14" height="60" />
              <rect x="62" y="106" width="14" height="60" />
              <rect x="90" y="106" width="14" height="60" />
              <rect x="118" y="106" width="14" height="60" />
            </g>
          )}

          {config.jerseyPattern === "sash" && (
            <polygon points="36,104 58,104 128,164 106,164" fill={secondary.hex} />
          )}

          {config.jerseyPattern === "hoop" && (
            <rect x="18" y="128" width="124" height="19" fill={secondary.hex} />
          )}

          {config.jerseyPattern === "half" && (
            <rect x="80" y="106" width="64" height="60" fill={secondary.hex} />
          )}

          {config.jerseyPattern === "vneck" && (
            <polygon points="32,110 80,142 128,110 128,125 80,156 32,125" fill={secondary.hex} />
          )}

          {/* Subtle athletic shoulder shading */}
          <path d="M20 112 L46 112 L40 162 L20 162 Z" fill="#000000" opacity="0.12" />
          <path d="M140 112 L114 112 L120 162 L140 162 Z" fill="#000000" opacity="0.12" />

          {/* Captain Armband on left sleeve */}
          {config.accessory === "captainBand" && (
            <g>
              <rect x="24" y="133" width="21" height="12" rx="2" fill="#facc15" />
              <text
                x="34.5"
                y="142.5"
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="800"
                fill="#18181b"
                fontFamily="system-ui, sans-serif"
              >
                C
              </text>
            </g>
          )}

          {/* Mini chest crest */}
          <path
            d="M99 126 L108 126 L108 133 C108 136.5 103.5 138.5 103.5 138.5 C103.5 138.5 99 136.5 99 133 Z"
            fill={config.jerseyPattern === "solid" ? secondary.hex : "#f8fafc"}
            opacity="0.88"
          />
        </g>

        {/* Jersey Collar Trim */}
        <path
          d="M61 110 C67 122 93 122 99 110"
          fill="none"
          stroke={collarStroke}
          strokeWidth="4.5"
          strokeLinecap="round"
        />

        {/* Neck & Chin Shadow */}
        <path d="M68 96 L92 96 L94 115 C86 121 74 121 66 115 Z" fill={skin.base} />
        <path d="M68 99 C75 109 85 109 92 99 L92 106 C85 113 75 113 68 106 Z" fill={skin.shadow} />

        {/* Ears */}
        <g>
          <ellipse cx="45" cy="75" rx="6.5" ry="9" fill={skin.base} />
          <path d="M44 71 C41.5 73 41.5 77 44 79" fill="none" stroke={skin.shadow} strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="115" cy="75" rx="6.5" ry="9" fill={skin.base} />
          <path d="M116 71 C118.5 73 118.5 77 116 79" fill="none" stroke={skin.shadow} strokeWidth="2" strokeLinecap="round" />
        </g>

        {/* Earring accessory */}
        {config.accessory === "earring" && (
          <circle cx="43.5" cy="83" r="2.7" fill="#fbbf24" stroke="#78350f" strokeWidth="0.9" />
        )}

        {/* Sculpted Head */}
        <path
          d="M47 64 C47 41 61 32 80 32 C99 32 113 41 113 64 C113 85 104 102 88 107 C83 108.5 77 108.5 72 107 C56 102 47 85 47 64 Z"
          fill={skin.base}
        />

        {/* Subtle cheek warmth */}
        <ellipse cx="58" cy="81" rx="6.5" ry="3.2" fill={skin.blush} opacity="0.22" />
        <ellipse cx="102" cy="81" rx="6.5" ry="3.2" fill={skin.blush} opacity="0.22" />

        {/* Facial Hair (behind mouth, contoured to jaw) */}
        {config.facialHair === "stubble" && (
          <path
            d="M52 80 C53 96 64 106 80 107 C96 106 107 96 108 80 C105 90 95 97 80 97 C65 97 55 90 52 80 Z"
            fill={hair.fill}
            opacity="0.26"
          />
        )}
        {config.facialHair === "shortBeard" && (
          <path
            d="M50 77 C51 96 63 108 80 108.5 C97 108 109 96 110 77 C107 82 104 88 96 90 C91 86 69 86 64 90 C56 88 53 82 50 77 Z"
            fill={hair.fill}
            opacity="0.92"
          />
        )}
        {config.facialHair === "fullBeard" && (
          <path
            d="M48 74 C47 96 59 113 80 114.5 C101 113 113 96 112 74 C108 81 103 87 95 88 C90 84 70 84 65 88 C57 87 52 81 48 74 Z"
            fill={hair.fill}
          />
        )}
        {config.facialHair === "goatee" && (
          <path
            d="M68 87 C68 98 73 107 80 108 C87 107 92 98 92 87 C88 85 72 85 68 87 Z"
            fill={hair.fill}
            opacity="0.92"
          />
        )}

        {/* Nose */}
        <path
          d="M80 68 L78 78 C78.8 79.8 81.8 79.8 82.8 78.4"
          fill="none"
          stroke={skin.shadow}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Eyes & Eyebrows */}
        <g>
          {/* Eyebrows */}
          {config.expression === "focused" ? (
            <>
              <path d="M58 61 L71 64" stroke={hair.fill} strokeWidth="3.2" strokeLinecap="round" />
              <path d="M102 61 L89 64" stroke={hair.fill} strokeWidth="3.2" strokeLinecap="round" />
            </>
          ) : config.expression === "serious" ? (
            <>
              <path d="M58 62 L71 62.5" stroke={hair.fill} strokeWidth="3.2" strokeLinecap="round" />
              <path d="M102 62 L89 62.5" stroke={hair.fill} strokeWidth="3.2" strokeLinecap="round" />
            </>
          ) : (
            <>
              <path d="M58 62 Q64.5 58.5 71 61.5" fill="none" stroke={hair.fill} strokeWidth="3" strokeLinecap="round" />
              <path d="M89 61.5 Q95.5 58.5 102 62" fill="none" stroke={hair.fill} strokeWidth="3" strokeLinecap="round" />
            </>
          )}

          {/* Left Eye */}
          <circle cx="65" cy="70" r="3.6" fill="#18181b" />
          <circle cx="66.2" cy="68.8" r="1.2" fill="#ffffff" />

          {/* Right Eye (winks on wink expression) */}
          {config.expression === "wink" ? (
            <path
              d="M90 70.5 Q95 67 100 70.5"
              fill="none"
              stroke="#18181b"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          ) : (
            <>
              <circle cx="95" cy="70" r="3.6" fill="#18181b" />
              <circle cx="96.2" cy="68.8" r="1.2" fill="#ffffff" />
            </>
          )}
        </g>

        {/* Mustache (layered cleanly over upper lip) */}
        {(config.facialHair === "mustache" ||
          config.facialHair === "shortBeard" ||
          config.facialHair === "fullBeard") && (
          <path
            d={
              config.facialHair === "mustache"
                ? "M66 86 C70 81 76 82 80 84 C84 82 90 81 94 86 C90 88.5 84 87 80 86.5 C76 87 70 88.5 66 86 Z"
                : "M69 86 C72 82.5 77 83 80 84.5 C83 83 88 82.5 91 86 C88 87.5 83 86.8 80 86.5 C77 86.8 72 87.5 69 86 Z"
            }
            fill={hair.fill}
          />
        )}

        {/* Mouth */}
        {config.expression === "smile" && (
          <path
            d="M71 89 Q80 96 89 89"
            fill="none"
            stroke="#3f2318"
            strokeWidth="2.7"
            strokeLinecap="round"
          />
        )}
        {config.expression === "wink" && (
          <path
            d="M72 89 Q81 95.5 90 88"
            fill="none"
            stroke="#3f2318"
            strokeWidth="2.7"
            strokeLinecap="round"
          />
        )}
        {config.expression === "grin" && (
          <path
            d="M70 87.5 Q80 98 90 87.5 Z"
            fill="#ffffff"
            stroke="#3f2318"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        )}
        {config.expression === "focused" && (
          <path
            d="M73 91 Q80 89.5 87 91"
            fill="none"
            stroke="#3f2318"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        )}
        {config.expression === "serious" && (
          <line
            x1="73"
            y1="91"
            x2="87"
            y2="91"
            stroke="#3f2318"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        )}

        {/* Front Hair Layer */}
        {config.hairStyle === "short" && (
          <g>
            <path
              d="M46 65 C45 40 59 27 80 27 C101 27 115 40 114 65 C111 53 104 47 93 46 C83 45 73 48 62 49 C53 50 49 56 46 65 Z"
              fill={hair.fill}
            />
            <path
              d="M62 35 Q80 29 98 36"
              fill="none"
              stroke={hair.highlight}
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.55"
            />
          </g>
        )}

        {config.hairStyle === "fade" && (
          <g>
            <path
              d="M48 60 C48 48 52 38 60 34 L60 51 C54 53 50 56 48 60 Z"
              fill={hair.fill}
              opacity="0.45"
            />
            <path
              d="M112 60 C112 48 108 38 100 34 L100 51 C106 53 110 56 112 60 Z"
              fill={hair.fill}
              opacity="0.45"
            />
            <path
              d="M54 49 C54 32 66 23 82 24 C98 25 107 34 106 49 C98 44 87 43 74 44 C64 45 58 47 54 49 Z"
              fill={hair.fill}
            />
            <path
              d="M64 31 Q82 26 97 32"
              fill="none"
              stroke={hair.highlight}
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.5"
            />
          </g>
        )}

        {config.hairStyle === "curly" && (
          <g fill={hair.fill}>
            <circle cx="56" cy="46" r="10" />
            <circle cx="70" cy="42" r="11" />
            <circle cx="85" cy="41" r="11" />
            <circle cx="99" cy="45" r="10" />
            <circle cx="108" cy="54" r="8" />
            <circle cx="51" cy="54" r="8" />
            <path
              d="M66 36 Q80 31 94 36"
              fill="none"
              stroke={hair.highlight}
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.45"
            />
          </g>
        )}

        {config.hairStyle === "long" && (
          <path
            d="M44 66 C44 38 58 25 80 25 C102 25 116 38 116 66 C111 52 101 44 88 45 C77 46 70 43 62 46 C52 49 48 56 44 66 Z"
            fill={hair.fill}
          />
        )}

        {config.hairStyle === "mullet" && (
          <g>
            <path
              d="M49 56 C50 35 63 26 80 26 C97 26 110 35 111 56 C105 46 95 43 80 44 C65 45 55 47 49 56 Z"
              fill={hair.fill}
            />
            <path
              d="M64 33 Q80 29 96 33"
              fill="none"
              stroke={hair.highlight}
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.5"
            />
          </g>
        )}

        {config.hairStyle === "headband" && (
          <g>
            <path
              d="M45 62 C46 37 60 25 80 25 C100 25 114 37 115 62 C110 51 100 45 80 45 C60 45 50 51 45 62 Z"
              fill={hair.fill}
            />
            {/* Athletic headband */}
            <path
              d="M46 53 Q80 45 114 53 L113 59 Q80 51 47 59 Z"
              fill={headbandColor}
            />
          </g>
        )}

        {config.hairStyle === "buzz" && (
          <path
            d="M48 61 C49 40 62 30 80 30 C98 30 111 40 112 61 C108 51 98 46 80 46 C62 46 52 51 48 61 Z"
            fill={hair.fill}
            opacity="0.72"
          />
        )}

        {config.hairStyle === "bald" && (
          <path
            d="M64 39 Q74 35 84 38"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.35"
          />
        )}

        {/* Eyewear accessories */}
        {config.accessory === "glasses" && (
          <g stroke="#1f2937" strokeWidth="2.4" fill="rgba(255,255,255,0.14)">
            <rect x="53" y="63" width="23" height="14" rx="5" />
            <rect x="84" y="63" width="23" height="14" rx="5" />
            <line x1="76" y1="69" x2="84" y2="69" />
            <line x1="47" y1="68" x2="53" y2="68" />
            <line x1="107" y1="68" x2="113" y2="68" />
          </g>
        )}

        {config.accessory === "shades" && (
          <g>
            <rect x="52" y="63" width="25" height="14" rx="4.5" fill="#111827" stroke="#0f172a" strokeWidth="1.5" />
            <rect x="83" y="63" width="25" height="14" rx="4.5" fill="#111827" stroke="#0f172a" strokeWidth="1.5" />
            <line x1="77" y1="68.5" x2="83" y2="68.5" stroke="#111827" strokeWidth="2.5" />
            <line x1="47" y1="67" x2="52" y2="67" stroke="#111827" strokeWidth="2.2" />
            <line x1="108" y1="67" x2="113" y2="67" stroke="#111827" strokeWidth="2.2" />
            <line x1="57" y1="73" x2="64" y2="66" stroke="#ffffff" strokeWidth="1.6" opacity="0.35" strokeLinecap="round" />
            <line x1="88" y1="73" x2="95" y2="66" stroke="#ffffff" strokeWidth="1.6" opacity="0.35" strokeLinecap="round" />
          </g>
        )}
      </g>
    </svg>
  );
}
