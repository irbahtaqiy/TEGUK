"use client";

import React, { useEffect, useState } from "react";
import { animate, motion, useDragControls, useMotionValue } from "framer-motion";

export type WindowTone = "mint" | "butter" | "peach" | "sky" | "lavender";

interface PastelOSWindowProps {
  title: string;
  badge?: string;
  tone?: WindowTone;
  zIndex?: number;
  onFocus?: () => void;
  onClose?: () => void;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

const TONE_HEADER: Record<WindowTone, string> = {
  mint: "bg-[#C7E8D2] border-b-2 border-[#232A26]",
  butter: "bg-[#FBE8A6] border-b-2 border-[#232A26]",
  peach: "bg-[#F9CBB8] border-b-2 border-[#232A26]",
  sky: "bg-[#CBE0F7] border-b-2 border-[#232A26]",
  lavender: "bg-[#E4D7F5] border-b-2 border-[#232A26]",
};

export function PastelOSWindow({
  title,
  badge,
  tone = "mint",
  zIndex = 10,
  onFocus,
  onClose,
  className = "",
  bodyClassName = "p-4",
  children,
}: PastelOSWindowProps) {
  const dragControls = useDragControls();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [isDesktop, setIsDesktop] = useState(false);
  const [isMoved, setIsMoved] = useState(false);
  const [minimized, setMinimized] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => {
      setIsDesktop(mq.matches);
      if (!mq.matches) {
        x.set(0);
        y.set(0);
        setIsMoved(false);
        setMinimized(false);
      }
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [x, y]);

  function handleResetPosition() {
    animate(x, 0, { type: "spring", stiffness: 320, damping: 26 });
    animate(y, 0, { type: "spring", stiffness: 320, damping: 26 });
    setIsMoved(false);
  }

  return (
    <motion.div
      drag={isDesktop}
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragElastic={0.08}
      dragConstraints={{ left: -180, right: 180, top: -70, bottom: 130 }}
      style={{ x, y, zIndex }}
      onPointerDown={() => onFocus?.()}
      onDragEnd={() => {
        if (Math.abs(x.get()) > 4 || Math.abs(y.get()) > 4) {
          setIsMoved(true);
        }
      }}
      className={`pastel-os-window relative rounded-[20px] lg:rounded-[22px] ${className}`}
    >
      {/* Retro-Pastel Y2K OS Titlebar (Draggable on Desktop) */}
      <div
        onPointerDown={(e) => {
          onFocus?.();
          if (isDesktop) dragControls.start(e);
        }}
        title={isDesktop ? "Tarik bilah ini untuk menggeser jendela" : undefined}
        className={`flex select-none items-center justify-between gap-2 rounded-t-[18px] px-3 py-2 lg:cursor-grab lg:rounded-t-[20px] lg:active:cursor-grabbing ${TONE_HEADER[tone]} ${
          minimized ? "rounded-b-[18px] border-b-0 lg:rounded-b-[20px]" : ""
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex shrink-0 items-center gap-1" aria-hidden="true">
            <span className="h-3 w-3 rounded-full border-[1.5px] border-[#232A26] bg-[#F59B8C]" />
            <span className="h-3 w-3 rounded-full border-[1.5px] border-[#232A26] bg-[#F8D97A]" />
            <span className="h-3 w-3 rounded-full border-[1.5px] border-[#232A26] bg-[#8FD3A7]" />
          </span>
          <span className="font-mono-spec truncate text-[11px] font-bold uppercase tracking-[0.08em] text-[#232A26]">
            {title}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {badge ? (
            <span className="font-mono-spec rounded-full border border-[#232A26] bg-[#FFFCF5] px-2 py-0.5 text-[10px] font-semibold text-[#232A26]">
              {badge}
            </span>
          ) : null}

          {isMoved ? (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={handleResetPosition}
              className="rounded-full border border-[#232A26] bg-[#FFFCF5] px-2 py-0.5 text-[10px] font-bold text-[#232A26] hover:bg-[#FBE8A6]"
            >
              Reset
            </button>
          ) : null}

          {/* Retro Minimize (_) button on Desktop */}
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setMinimized((v) => !v)}
            aria-label={minimized ? `Buka jendela ${title}` : `Lipat jendela ${title}`}
            title={minimized ? "Buka jendela" : "Lipat jendela"}
            className="hidden h-5 w-5 items-center justify-center rounded-[6px] border-[1.5px] border-[#232A26] bg-[#FFFCF5] text-[11px] font-bold leading-none text-[#232A26] hover:bg-[#FBE8A6] lg:inline-flex"
          >
            {minimized ? "+" : "_"}
          </button>

          {onClose ? (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={onClose}
              aria-label={`Tutup jendela ${title}`}
              title="Tutup jendela"
              className="hidden h-5 w-5 items-center justify-center rounded-[6px] border-[1.5px] border-[#232A26] bg-[#FFFCF5] text-[11px] font-bold leading-none text-[#232A26] hover:bg-[#F9CBB8] lg:inline-flex"
            >
              ×
            </button>
          ) : null}
        </div>
      </div>

      {!minimized ? <div className={bodyClassName}>{children}</div> : null}
    </motion.div>
  );
}
