import React from "react";

interface IconProps {
  className?: string;
}

export function KalaLogo({
  compact = false,
  inverted = false,
}: {
  compact?: boolean;
  inverted?: boolean;
}) {
  const ink = inverted ? "#F4F5F6" : "#1E1611";
  const muted = inverted ? "#9CA3AF" : "#5C4D42";
  const accent = inverted ? "#F59E0B" : "#A84A14";

  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1.5"
          y="1.5"
          width="33"
          height="33"
          rx="10"
          fill={inverted ? "#1B1F23" : "#EFE8DC"}
          stroke={inverted ? "#2E343B" : "#D6C8B6"}
          strokeWidth="1.5"
        />
        <path
          d="M11 14H22.5V20.5C22.5 23.8137 19.8137 26.5 16.5 26.5H17C13.6863 26.5 11 23.8137 11 20.5V14Z"
          fill={accent}
        />
        <path
          d="M22.5 15.75H24.25C25.7688 15.75 27 16.9812 27 18.5C27 20.0188 25.7688 21.25 24.25 21.25H22.5"
          stroke={ink}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M14.2 10.7C14.2 9.4 15.2 9.2 15.2 8M18.6 10.7C18.6 9.4 19.6 9.2 19.6 8"
          stroke={ink}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M10 28.5H24"
          stroke={ink}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className="font-display text-base font-semibold tracking-tight"
          style={{ color: ink }}
        >
          Kala Seduh &amp; Dapur
        </span>
        {!compact ? (
          <span className="mt-0.5 text-[11px] font-medium" style={{ color: muted }}>
            Kopi &amp; Dapur Nusantara
          </span>
        ) : null}
      </span>
    </span>
  );
}

export function CoffeeCupIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M5 9H16V15.2C16 18.07 13.76 20.4 10.9 20.4H10.1C7.24 20.4 5 18.07 5 15.2V9Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M16 10.8H17.8C19.24 10.8 20.4 11.96 20.4 13.4C20.4 14.84 19.24 16 17.8 16H16"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M8.5 5.5C8.5 4.4 9.4 4.2 9.4 3.2M12.5 5.5C12.5 4.4 13.4 4.2 13.4 3.2"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BowlIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.5 11.5H20.5C20.5 16.3 16.9 20 12 20C7.1 20 3.5 16.3 3.5 11.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M15 4.5L19.5 9M12.5 5.5L17.5 10.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M7.5 11.5C7.5 9.6 9.5 8.5 12 8.5C13.6 8.5 15 9 15.8 9.9"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BellServiceIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 17.5H19.5M6.5 17.5V14C6.5 10.96 8.96 8.5 12 8.5C15.04 8.5 17.5 10.96 17.5 14V17.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 5.5V8.5M10 5.5H14"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CartBagIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M6.5 8.5H17.5L18.6 19.5H5.4L6.5 8.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M9 8.5V6.8C9 5.14 10.34 3.8 12 3.8C13.66 3.8 15 5.14 15 6.8V8.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function QrCodeIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.8" />
      <rect x="14" y="4" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.8" />
      <rect x="4" y="14" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M14 14H16.5V16.5H14V14ZM18 14H20V16M14 18.5H16.5V20M18.5 18H20V20"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CloseIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CheckMarkIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M5 12.5L9.8 17.3L19 7.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ReceiptIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M6 4H18V20L15.5 18.3L13 20L10.5 18.3L8 20L6 18.5V4Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M9 8.5H15M9 12H15M9 15.5H12.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MenuIllustration({
  visualKey,
  className = "h-20 w-20",
}: {
  visualKey: string;
  className?: string;
}) {
  if (visualKey.startsWith("coffee-") || visualKey.startsWith("drink-")) {
    const palettes: Record<
      string,
      { bg: string; liquid: string; layer: string; garnish: string; iced: boolean }
    > = {
      "coffee-aren": {
        bg: "#F3E7D8",
        liquid: "#D9B996",
        layer: "#7C350D",
        garnish: "#FFF8F0",
        iced: true,
      },
      "coffee-tonic": {
        bg: "#E9F0EC",
        liquid: "#DCEAE7",
        layer: "#3E1F10",
        garnish: "#82B366",
        iced: true,
      },
      "coffee-pandan": {
        bg: "#E8F0E8",
        liquid: "#E9DFC9",
        layer: "#4E8255",
        garnish: "#FBF7F0",
        iced: true,
      },
      "coffee-v60": {
        bg: "#F2E6DA",
        liquid: "#5A2811",
        layer: "#3C1A0B",
        garnish: "#D9B38C",
        iced: false,
      },
      "drink-matcha": {
        bg: "#E6EFE5",
        liquid: "#F2ECE0",
        layer: "#5B8A47",
        garnish: "#3D6A32",
        iced: true,
      },
      "drink-tehtarik": {
        bg: "#F3E4D5",
        liquid: "#C87D42",
        layer: "#9A5222",
        garnish: "#F8EFE2",
        iced: false,
      },
      "drink-asam": {
        bg: "#F4E8DA",
        liquid: "#B85C24",
        layer: "#873812",
        garnish: "#4D8A4E",
        iced: true,
      },
    };
    const p = palettes[visualKey] || palettes["coffee-aren"];
    return (
      <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
        <rect width="96" height="96" rx="14" fill={p.bg} />
        <ellipse cx="48" cy="79" rx="22" ry="5" fill="#1E1611" opacity="0.1" />
        <path
          d="M31 24H65L60.5 74C60.2 76.8 57.9 79 55 79H41C38.1 79 35.8 76.8 35.5 74L31 24Z"
          fill="#FFFFFF"
          fillOpacity="0.72"
          stroke="#1E1611"
          strokeOpacity="0.22"
          strokeWidth="1.6"
        />
        <path
          d="M33.3 38H62.7L60 72.5C59.8 74.8 57.9 76.5 55.5 76.5H40.5C38.1 76.5 36.2 74.8 36 72.5L33.3 38Z"
          fill={p.liquid}
        />
        <path
          d="M35.2 61H60.8L60 72.5C59.8 74.8 57.9 76.5 55.5 76.5H40.5C38.1 76.5 36.2 74.8 36 72.5L35.2 61Z"
          fill={p.layer}
          opacity="0.92"
        />
        {p.iced ? (
          <>
            <rect
              x="38"
              y="32"
              width="10"
              height="10"
              rx="2.5"
              transform="rotate(-8 38 32)"
              fill="#FFFFFF"
              fillOpacity="0.65"
            />
            <rect
              x="49"
              y="35"
              width="9"
              height="9"
              rx="2.5"
              transform="rotate(11 49 35)"
              fill="#FFFFFF"
              fillOpacity="0.58"
            />
          </>
        ) : (
          <path
            d="M42 18C42 15 44.5 14.5 44.5 12M52 18C52 15 54.5 14.5 54.5 12"
            stroke="#5C4D42"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        )}
        <circle cx="56" cy="36" r="4" fill={p.garnish} opacity="0.88" />
      </svg>
    );
  }

  if (visualKey.startsWith("bowl-")) {
    const bowlPalettes: Record<
      string,
      { bg: string; base: string; protein: string; sauce: string }
    > = {
      "bowl-matah": { bg: "#F4E9DB", base: "#F2ECD9", protein: "#D69C4E", sauce: "#D94A2B" },
      "bowl-empal": { bg: "#F2E5D7", base: "#FAF6EE", protein: "#6D341C", sauce: "#B5281C" },
      "bowl-bakmi": { bg: "#F5E9D6", base: "#E8C670", protein: "#B8742B", sauce: "#A62014" },
      "bowl-dori": { bg: "#F4EAD9", base: "#FAF6EE", protein: "#D49B47", sauce: "#E3A72F" },
    };
    const b = bowlPalettes[visualKey] || bowlPalettes["bowl-matah"];
    return (
      <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
        <rect width="96" height="96" rx="14" fill={b.bg} />
        <circle cx="48" cy="49" r="32" fill="#1E1611" opacity="0.08" />
        <circle cx="48" cy="48" r="31" fill="#FBF8F3" stroke="#C9B8A3" strokeWidth="2.5" />
        <circle cx="48" cy="48" r="26" fill={b.base} />
        <path
          d="M27 46C31 35 44 30 55 34C61 36 65 42 64 49C55 52 38 54 27 46Z"
          fill={b.protein}
        />
        <circle cx="56" cy="56" r="10" fill="#FFFDF9" />
        <circle cx="57" cy="56" r="4.8" fill="#F59E0B" />
        <circle cx="38" cy="57" r="6" fill={b.sauce} />
        <circle cx="44" cy="52" r="3.5" fill={b.sauce} opacity="0.88" />
        <circle cx="35" cy="41" r="3" fill="#3D7A43" />
        <circle cx="62" cy="41" r="3" fill="#3D7A43" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
      <rect width="96" height="96" rx="14" fill="#F4E9DB" />
      <ellipse cx="48" cy="64" rx="29" ry="12" fill="#FBF8F3" stroke="#C9B8A3" strokeWidth="2" />
      <rect x="29" y="42" width="16" height="14" rx="5" transform="rotate(-12 29 42)" fill="#D99B43" />
      <rect x="44" y="38" width="18" height="15" rx="5" transform="rotate(8 44 38)" fill="#C67E2C" />
      <rect x="38" y="49" width="20" height="13" rx="5" fill="#E3AD54" />
      <circle cx="46" cy="44" r="2" fill="#FFF6DC" />
      <circle cx="54" cy="53" r="2" fill="#FFF6DC" />
    </svg>
  );
}
