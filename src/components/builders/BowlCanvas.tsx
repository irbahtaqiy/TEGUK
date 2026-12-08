"use client";

import React from "react";
import { motion } from "framer-motion";
import type { BowlRecipeConfig, BuilderComponentDTO } from "@/lib/types";

export function computeBowlProfile(
  config: BowlRecipeConfig,
  componentsByCode: Map<string, BuilderComponentDTO>
) {
  const codes = [
    config.base,
    config.protein,
    config.sauce,
    config.spice,
    config.egg,
    ...config.toppings,
  ];
  const sums = { savory: 10, spice: 10, aroma: 10, freshness: 10 };
  let totalKcal = 0;

  for (const code of codes) {
    const comp = componentsByCode.get(code);
    if (!comp) continue;
    totalKcal += comp.kcal;
    sums.savory += comp.taste.savory || 0;
    sums.spice += comp.taste.spice || 0;
    sums.aroma += comp.taste.aroma || 0;
    sums.freshness += comp.taste.freshness || 0;
  }

  const clamp = (v: number) => Math.max(5, Math.min(98, Math.round(v)));
  return {
    totalKcal,
    metrics: {
      savory: clamp(sums.savory),
      spice: clamp(sums.spice),
      aroma: clamp(sums.aroma),
      freshness: clamp(sums.freshness),
    },
  };
}

export function BowlCanvas({
  config,
  componentsByCode,
}: {
  config: BowlRecipeConfig;
  componentsByCode: Map<string, BuilderComponentDTO>;
}) {
  const base = componentsByCode.get(config.base);
  const protein = componentsByCode.get(config.protein);
  const sauce = componentsByCode.get(config.sauce);
  const spice = componentsByCode.get(config.spice);
  const egg = componentsByCode.get(config.egg);

  const baseTexture = (base?.visualMeta.texture as string) || "rice-herb";
  const proteinShape = (protein?.visualMeta.shape as string) || "shredded";
  const sauceStyle = (sauce?.visualMeta.style as string) || "chopped-fresh";
  const spiceLevel = (spice?.visualMeta.level as number) ?? 1;
  const eggStyle = (egg?.visualMeta.style as string) || "none";
  const toppingSet = new Set(config.toppings);

  const baseColor = base?.visualHex || "#F1ECD9";
  const proteinColor = protein?.visualHex || "#D69C4E";
  const sauceColor = sauce?.visualHex || "#D94A2B";

  return (
    <div className="relative flex flex-col items-center">
      <svg
        viewBox="0 0 260 260"
        className="h-56 w-56 sm:h-64 sm:w-64"
        role="img"
        aria-label={`Pratinjau mangkuk Nusantara dengan ${base?.name || ""} dan ${protein?.name || ""}`}
      >
        <defs>
          <clipPath id="bowl-inner-clip">
            <circle cx="130" cy="130" r="96" />
          </clipPath>
        </defs>

        {/* Ground shadow */}
        <circle cx="132" cy="136" r="112" fill="#1E1611" opacity="0.1" />

        {/* Ceramic bowl outer rim */}
        <circle
          cx="130"
          cy="130"
          r="112"
          fill="#EFE7DA"
          stroke="#C5B49E"
          strokeWidth="3"
        />
        <circle
          cx="130"
          cy="130"
          r="102"
          fill="#FAF6F0"
          stroke="#D7C8B5"
          strokeWidth="1.5"
        />

        {/* Subtle ceramic speckles */}
        <g fill="#7A6A5E" opacity="0.28">
          <circle cx="44" cy="76" r="1.4" />
          <circle cx="212" cy="84" r="1.5" />
          <circle cx="204" cy="188" r="1.4" />
          <circle cx="54" cy="192" r="1.3" />
        </g>

        <g clipPath="url(#bowl-inner-clip)">
          {/* Base carb layer */}
          <motion.circle
            cx="130"
            cy="130"
            r="96"
            initial={false}
            animate={{ fill: baseColor }}
            transition={{ duration: 0.3 }}
          />

          {baseTexture === "noodle" ? (
            <g
              stroke="#C99838"
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
              opacity="0.72"
            >
              <path d="M 48 92 Q 86 76 124 94 T 204 88" />
              <path d="M 44 114 Q 88 100 132 116 T 212 112" />
              <path d="M 46 138 Q 92 126 136 142 T 212 138" />
              <path d="M 52 162 Q 96 150 144 166 T 206 164" />
              <path d="M 68 186 Q 112 174 156 188 T 198 186" />
            </g>
          ) : (
            <g fill="#1E1611" opacity="0.08">
              <ellipse cx="80" cy="88" rx="5" ry="2.2" transform="rotate(20 80 88)" />
              <ellipse cx="102" cy="74" rx="5" ry="2.2" transform="rotate(-15 102 74)" />
              <ellipse cx="155" cy="78" rx="5" ry="2.2" transform="rotate(35 155 78)" />
              <ellipse cx="182" cy="116" rx="5" ry="2.2" transform="rotate(-25 182 116)" />
              <ellipse cx="78" cy="166" rx="5" ry="2.2" transform="rotate(14 78 166)" />
              <ellipse cx="122" cy="192" rx="5" ry="2.2" transform="rotate(-18 122 192)" />
              <ellipse cx="174" cy="176" rx="5" ry="2.2" transform="rotate(28 174 176)" />
              <ellipse cx="64" cy="128" rx="5" ry="2.2" transform="rotate(-10 64 128)" />
            </g>
          )}

          {baseTexture === "rice-herb" ? (
            <g fill="#3E7642" opacity="0.72">
              <ellipse cx="86" cy="102" rx="4" ry="1.8" transform="rotate(-28 86 102)" />
              <ellipse cx="166" cy="92" rx="3.8" ry="1.6" transform="rotate(24 166 92)" />
              <ellipse cx="74" cy="152" rx="4.2" ry="1.7" transform="rotate(16 74 152)" />
              <ellipse cx="144" cy="186" rx="3.6" ry="1.6" transform="rotate(-20 144 186)" />
              <ellipse cx="184" cy="148" rx="4" ry="1.8" transform="rotate(35 184 148)" />
            </g>
          ) : null}

          {/* Fresh lalapan tucked along right-top curve */}
          {toppingSet.has("top_lalapan") ? (
            <motion.g
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
            >
              <circle cx="176" cy="84" r="18" fill="#5CA352" stroke="#396E32" strokeWidth="2" />
              <circle cx="176" cy="84" r="12" fill="#9ED18C" />
              <circle cx="192" cy="108" r="17" fill="#5CA352" stroke="#396E32" strokeWidth="2" />
              <circle cx="192" cy="108" r="11" fill="#9ED18C" />
              <path
                d="M 156 70 Q 166 56 176 70 Q 166 82 156 70 Z"
                fill="#2F6E3B"
              />
            </motion.g>
          ) : null}

          {/* Kerupuk Pangsit tucked on left edge */}
          {toppingSet.has("top_pangsit") ? (
            <motion.g
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
            >
              <polygon
                points="46,118 82,92 86,136"
                fill="#E8BE70"
                stroke="#B98532"
                strokeWidth="2"
              />
              <polygon
                points="52,148 88,128 84,174"
                fill="#DFB05C"
                stroke="#B98532"
                strokeWidth="2"
              />
            </motion.g>
          ) : null}

          {/* Protein main zone (left-upper half) */}
          <motion.g
            key={protein?.code}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25 }}
          >
            {proteinShape === "shredded" ? (
              <g>
                <ellipse cx="106" cy="108" rx="44" ry="34" fill={proteinColor} />
                <path
                  d="M 74 102 Q 102 88 134 100 M 78 114 Q 108 102 138 114 M 84 126 Q 112 116 132 126"
                  stroke="#9C6423"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  fill="none"
                />
                <ellipse cx="92" cy="96" rx="6" ry="3" fill="#326C3B" transform="rotate(-18 92 96)" />
                <ellipse cx="122" cy="116" rx="5.5" ry="2.8" fill="#326C3B" transform="rotate(22 122 116)" />
              </g>
            ) : proteinShape === "beef-slices" ? (
              <g>
                {[0, 1, 2, 3].map((i) => (
                  <rect
                    key={i}
                    x={70 + i * 16}
                    y={80 + (i % 2) * 14}
                    width="28"
                    height="40"
                    rx="11"
                    transform={`rotate(${-14 + i * 9} ${84 + i * 16} ${100 + (i % 2) * 14})`}
                    fill={proteinColor}
                    stroke="#471E0E"
                    strokeWidth="2"
                  />
                ))}
              </g>
            ) : proteinShape === "cubes" ? (
              <g>
                {[
                  { x: 72, y: 84, rot: -8 },
                  { x: 102, y: 78, rot: 12 },
                  { x: 84, y: 112, rot: 6 },
                  { x: 116, y: 108, rot: -10 },
                ].map((c, idx) => (
                  <rect
                    key={idx}
                    x={c.x}
                    y={c.y}
                    width="28"
                    height="24"
                    rx="5"
                    transform={`rotate(${c.rot} ${c.x + 14} ${c.y + 12})`}
                    fill={proteinColor}
                    stroke="#593012"
                    strokeWidth="2"
                  />
                ))}
              </g>
            ) : (
              <g>
                {[0, 1, 2, 3].map((i) => (
                  <rect
                    key={i}
                    x={68 + i * 17}
                    y={82 + (i % 2) * 10}
                    width="24"
                    height="46"
                    rx="9"
                    transform={`rotate(${-18 + i * 10} ${80 + i * 17} ${105})`}
                    fill={proteinColor}
                    stroke="#8A5114"
                    strokeWidth="2"
                  />
                ))}
              </g>
            )}
          </motion.g>

          {/* Egg layer (lower-right quadrant) */}
          {eggStyle !== "none" ? (
            <motion.g
              key={eggStyle}
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
            >
              {eggStyle === "barendo" ? (
                <path
                  d="M 134 156 C 138 134 160 124 178 134 C 194 142 198 164 186 180 C 174 196 146 196 136 180 C 130 172 132 162 134 156 Z"
                  fill="#E09B2D"
                  stroke="#A86512"
                  strokeWidth="2.5"
                />
              ) : (
                <>
                  <path
                    d="M 134 158 C 136 138 156 126 174 134 C 192 140 198 162 186 178 C 174 192 146 192 136 176 Z"
                    fill="#FFFDF9"
                    stroke="#E5DCCB"
                    strokeWidth="2"
                  />
                  <circle
                    cx="164"
                    cy="158"
                    r="14"
                    fill={eggStyle === "sunny-runny" ? "#F59E0B" : "#EAB308"}
                  />
                  {eggStyle === "sunny-runny" ? (
                    <circle cx="159" cy="153" r="4" fill="#FFF3C4" opacity="0.85" />
                  ) : null}
                </>
              )}
            </motion.g>
          ) : null}

          {/* Sauce / Sambal layer (lower-left focal spot) */}
          <motion.g
            key={sauce?.code}
            initial={{ opacity: 0, scale: 0.88 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25 }}
          >
            {sauceStyle === "creamy-drizzle" || sauceStyle === "thick-gravy" ? (
              <path
                d="M 76 116 Q 108 136 138 118 Q 124 148 90 156 Q 72 142 76 116 Z"
                fill={sauceColor}
                opacity="0.92"
              />
            ) : (
              <>
                <circle cx="96" cy="160" r="24" fill={sauceColor} opacity="0.92" />
                <circle cx="118" cy="148" r="10" fill={sauceColor} opacity="0.86" />
                <circle cx="88" cy="154" r="3" fill="#FFF2E8" opacity="0.7" />
                <circle cx="104" cy="166" r="2.8" fill="#FFF2E8" opacity="0.65" />
                <circle cx="96" cy="170" r="3.2" fill="#467A39" opacity="0.8" />
              </>
            )}
          </motion.g>

          {/* Extra chili flecks for spice level 2-3 */}
          {spiceLevel >= 2 ? (
            <g fill="#B42318">
              <circle cx="112" cy="134" r="3" />
              <circle cx="128" cy="144" r="2.6" />
              <circle cx="96" cy="142" r="2.8" />
              {spiceLevel === 3 ? (
                <>
                  <circle cx="136" cy="126" r="3" />
                  <circle cx="82" cy="136" r="3" />
                  <circle cx="122" cy="168" r="2.8" />
                </>
              ) : null}
            </g>
          ) : null}

          {/* Kremesan crumbs */}
          {toppingSet.has("top_kremes") ? (
            <g fill="#D89E35" stroke="#A86E18" strokeWidth="0.8">
              <circle cx="118" cy="100" r="5" />
              <circle cx="132" cy="112" r="6" />
              <circle cx="104" cy="126" r="4.8" />
              <circle cx="144" cy="104" r="4.5" />
              <circle cx="126" cy="128" r="5.2" />
            </g>
          ) : null}

          {/* Bawang merah goreng */}
          {toppingSet.has("top_bawang") ? (
            <g fill="#7A3C16">
              <ellipse cx="118" cy="116" rx="4.5" ry="2" transform="rotate(20 118 116)" />
              <ellipse cx="132" cy="134" rx="4.2" ry="1.8" transform="rotate(-35 132 134)" />
              <ellipse cx="148" cy="122" rx="4" ry="2" transform="rotate(14 148 122)" />
              <ellipse cx="106" cy="144" rx="4.5" ry="1.9" transform="rotate(-12 106 144)" />
              <ellipse cx="142" cy="148" rx="4" ry="1.8" transform="rotate(42 142 148)" />
            </g>
          ) : null}

          {/* Irisan daun bawang */}
          {toppingSet.has("top_daun_bawang") ? (
            <g fill="none" stroke="#2F7338" strokeWidth="2.4">
              <circle cx="128" cy="96" r="3.4" />
              <circle cx="146" cy="134" r="3.2" />
              <circle cx="114" cy="158" r="3.5" />
              <circle cx="136" cy="168" r="3.2" />
              <circle cx="96" cy="118" r="3.2" />
            </g>
          ) : null}
        </g>
      </svg>

      <div className="mt-1 flex flex-wrap justify-center gap-1.5 text-[11px] font-medium text-[#5C4D42]">
        <span className="rounded-full border border-[#E2D7C8] bg-[#FAF6F0] px-2.5 py-0.5">
          {base?.name || "Base"}
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 ${
            spiceLevel >= 2
              ? "bg-[#FCEAE8] text-[#B42318]"
              : "border border-[#E2D7C8] bg-[#FAF6F0] text-[#5C4D42]"
          }`}
        >
          Pedas Lv {spiceLevel}
        </span>
      </div>
    </div>
  );
}

export function BowlTasteBars({
  metrics,
  kcal,
}: {
  metrics: { savory: number; spice: number; aroma: number; freshness: number };
  kcal: number;
}) {
  const rows = [
    { label: "Gurih", value: metrics.savory, color: "#A84A14" },
    { label: "Pedas", value: metrics.spice, color: "#B42318" },
    { label: "Aroma Rempah", value: metrics.aroma, color: "#855226" },
    { label: "Kesegaran", value: metrics.freshness, color: "#245B3F" },
  ];

  return (
    <div className="rounded-[14px] border border-[#E2D7C8] bg-[#FAF6F0] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#1E1611]">Karakter Rasa Mangkuk</p>
        <span className="tabular-nums text-xs font-medium text-[#5C4D42]">
          ~{kcal} kkal
        </span>
      </div>
      <div className="mt-2.5 space-y-2">
        {rows.map((row) => (
          <div key={row.label} className="space-y-1">
            <div className="flex justify-between text-[11px] font-medium text-[#5C4D42]">
              <span>{row.label}</span>
              <span className="tabular-nums">{row.value}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E6DDD0]">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${row.value}%`, backgroundColor: row.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
