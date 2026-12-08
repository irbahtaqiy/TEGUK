import React from "react";

/**
 * Bespoke minimalist pastel ingredient glyphs for Coffee visual swatch cards
 * and mini-circle ingredient stack chips (zero emoji, tactile Dribbble craft).
 */
export function CoffeeIngredientGlyph({
  code,
  hex = "#5A331C",
  className = "h-8 w-8",
}: {
  code: string;
  hex?: string;
  className?: string;
}) {
  // Beans
  if (code.startsWith("bean_")) {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        <ellipse
          cx="18"
          cy="18"
          rx="9.5"
          ry="12.5"
          transform="rotate(-24 18 18)"
          fill={hex}
        />
        <path
          d="M14 8.5C17 14 18.5 19.5 22 27.5"
          stroke="#FAF7F2"
          strokeOpacity="0.72"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Citrus / Orange
  if (code === "milk_orange") {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        <circle cx="18" cy="18" r="12" fill="#F4A428" />
        <circle cx="18" cy="18" r="9.2" fill="#FFD178" />
        <path
          d="M18 9V27M9 18H27M11.6 11.6L24.4 24.4M24.4 11.6L11.6 24.4"
          stroke="#FAF7F2"
          strokeWidth="1.4"
        />
      </svg>
    );
  }

  // Sparkling Tonic
  if (code === "milk_tonic") {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        <circle cx="15" cy="21" r="5.5" fill="#D5ECEA" stroke="#356854" strokeWidth="1.3" />
        <circle cx="23.5" cy="15" r="4" fill="#EAF5F4" stroke="#356854" strokeWidth="1.3" />
        <circle cx="18" cy="10.5" r="2.2" fill="#356854" fillOpacity="0.45" />
      </svg>
    );
  }

  // Black coffee (No milk)
  if (code === "milk_none") {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        <path
          d="M18 7C18 7 27 16.2 27 22C27 26.9 22.97 30.5 18 30.5C13.03 30.5 9 26.9 9 22C9 16.2 18 7 18 7Z"
          fill="#3A1C0E"
        />
        <path
          d="M14.5 21.5C14.5 24 16 26 18 26.5"
          stroke="#D7A16B"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Fresh Milk / Oat Almond
  if (code.startsWith("milk_")) {
    const isOat = code.includes("oat");
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        <path
          d="M18 7C18 7 27 16.2 27 22C27 26.9 22.97 30.5 18 30.5C13.03 30.5 9 26.9 9 22C9 16.2 18 7 18 7Z"
          fill={isOat ? "#EFE1CA" : "#FFFDF8"}
          stroke="#C8B9A6"
          strokeWidth="1.4"
        />
        <path
          d="M14 21.5C14.2 24.4 16 26.2 18.4 26.6"
          stroke={isOat ? "#B68854" : "#8FA899"}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Syrups (Aren / Madu / Durian / Pandan / None)
  if (code.startsWith("syrup_")) {
    if (code === "syrup_none") {
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="10.5" stroke="#B4ADA2" strokeWidth="1.6" strokeDasharray="3 3" />
          <path d="M13 23L23 13" stroke="#857E74" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    }
    if (code === "syrup_pandan") {
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path
            d="M10 26C10 16.5 16.5 10 26 9.5C26 18.5 20.5 26 10 26Z"
            fill="#4E8255"
          />
          <path d="M11 25L24.5 11" stroke="#E8F3EA" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        <rect x="10" y="13" width="16" height="14" rx="5" fill={hex} />
        <path
          d="M13.5 17H22.5"
          stroke="#FAF7F2"
          strokeOpacity="0.65"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="18" cy="9.5" r="2.6" fill={hex} />
      </svg>
    );
  }

  // Finishing (Jelly / Cold Foam / Microfoam / None)
  if (code === "finish_jelly") {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        <rect x="8.5" y="16" width="10" height="9" rx="2.5" fill="#3B1D0E" />
        <rect x="17.5" y="18" width="10" height="9" rx="2.5" fill="#5C2F18" />
        <rect x="13" y="9.5" width="10" height="9" rx="2.5" fill="#2A1207" />
        <path d="M15 12H19" stroke="#F5D9BA" strokeOpacity="0.7" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    );
  }

  if (code === "finish_coldfoam" || code === "finish_microfoam") {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
        <path
          d="M9 22.5C9 19 11.8 16.5 15 16.5C16.2 13.5 19.5 12 22.6 13.4C25.4 14.6 27 17.5 27 20.5C27 23.5 24.8 25.5 21.8 25.5H12.5C10.5 25.5 9 24.2 9 22.5Z"
          fill="#FFFDF8"
          stroke="#D7CCB8"
          strokeWidth="1.5"
        />
        <circle cx="17" cy="19.5" r="1" fill="#C49A6C" />
        <circle cx="21" cy="18" r="1" fill="#C49A6C" />
      </svg>
    );
  }

  // Default clean glass icon
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <path
        d="M11 9H25L23.2 27H12.8L11 9Z"
        fill="#EAF2EC"
        stroke="#356854"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
