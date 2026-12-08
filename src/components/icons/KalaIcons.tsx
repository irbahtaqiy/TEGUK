import React from "react";

interface IconProps {
  className?: string;
}

/* Cap Lingkaran Botani & Biji Kopi emblem for TEGUK (user-approved in R-23). */
export function KalaLogo({
  compact = false,
  inverted = false,
}: {
  compact?: boolean;
  inverted?: boolean;
}) {
  const ink = inverted ? "#F4F5F6" : "#141715";
  const muted = inverted ? "#9CA3AF" : "#4B534D";
  const sealBg = inverted ? "#1B4D3E" : "#1B4D3E";
  const sealRing = inverted ? "#2E343B" : "#141715";

  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        width="38"
        height="38"
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="20" cy="20" r="18.5" fill={sealBg} stroke={sealRing} strokeWidth="1.4" />
        <circle cx="20" cy="20" r="15.2" stroke="#E4EFE9" strokeOpacity="0.35" strokeWidth="1" />
        <path
          d="M12 24.8C12 17.2 17.2 12 24.6 11.4C24.6 18.6 20.4 24.8 12 24.8Z"
          fill="#E4EFE9"
        />
        <path
          d="M12.6 24.2C16.2 20.6 19.6 17 23.8 12.1"
          stroke="#1B4D3E"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <ellipse
          cx="24.8"
          cy="24.6"
          rx="4.3"
          ry="5.6"
          transform="rotate(-24 24.8 24.6)"
          fill="#C6884E"
        />
        <path
          d="M23.1 20.1C24.5 22.8 24.9 25.5 26.5 28.8"
          stroke="#141715"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className="font-display text-lg font-bold tracking-[0.06em]"
          style={{ color: ink }}
        >
          TEGUK
        </span>
        {!compact ? (
          <span className="mt-0.5 text-[11px] font-medium" style={{ color: muted }}>
            Kopi &amp; Warung Tropis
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

export function MenuPhoto({
  src,
  alt,
  className = "h-24 w-24",
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
}) {
  const safeSrc = src.startsWith("/") ? src : "/images/menu/es-kopi-aren.jpg";
  return (
    <img
      src={safeSrc}
      alt={alt}
      width={240}
      height={240}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      className={`rounded-[12px] border border-[#D8DDD6] bg-[#EEF1EC] object-cover ${className}`}
    />
  );
}
