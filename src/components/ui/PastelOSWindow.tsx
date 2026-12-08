"use client";

import React, { useEffect, useState } from "react";
import { animate, motion, useDragControls, useMotionValue } from "framer-motion";

interface PastelOSWindowProps {
  title: string;
  badge?: string;
  tone?: "sage" | "peach" | "cream";
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

const TONE_HEADER: Record<"sage" | "peach" | "cream", string> = {
  sage: "bg-[#EAF2EC]/85 border-b border-white/85",
  peach: "bg-[#F7ECE6]/85 border-b border-white/85",
  cream: "bg-[#F3EDE2]/85 border-b border-white/85",
};

export function PastelOSWindow({
  title,
  badge,
  tone = "sage",
  className = "",
  bodyClassName = "p-4",
  children,
}: PastelOSWindowProps) {
  const dragControls = useDragControls();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const [isDesktop, setIsDesktop] = useState(false);
  const [isMoved, setIsMoved] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const sync = () => {
      setIsDesktop(mq.matches);
      if (!mq.matches) {
        x.set(0);
        y.set(0);
        setIsMoved(false);
      }
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [x, y]);

  function handleResetPosition() {
    animate(x, 0, { type: "spring", stiffness: 320, damping: 28 });
    animate(y, 0, { type: "spring", stiffness: 320, damping: 28 });
    setIsMoved(false);
  }

  return (
    <motion.div
      drag={isDesktop}
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragElastic={0.08}
      dragConstraints={{ left: -120, right: 120, top: -60, bottom: 110 }}
      style={{ x, y }}
      onDragEnd={() => {
        if (Math.abs(x.get()) > 4 || Math.abs(y.get()) > 4) {
          setIsMoved(true);
        }
      }}
      className={`pastel-os-window relative rounded-[24px] lg:rounded-[28px] ${className}`}
    >
      {/* Frosted Pastel OS Titlebar (Draggable handle on Desktop) */}
      <div
        onPointerDown={(e) => {
          if (isDesktop) dragControls.start(e);
        }}
        title={isDesktop ? "Tarik bilah ini untuk menggeser jendela" : undefined}
        className={`flex select-none items-center justify-between gap-2 rounded-t-[23px] px-3.5 py-2.5 lg:cursor-grab lg:rounded-t-[27px] lg:active:cursor-grabbing ${TONE_HEADER[tone]}`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#DF9D91] shadow-inner" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#E8CA8C] shadow-inner" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#92BDA3] shadow-inner" />
          </span>
          <span className="font-mono-spec truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-[#45524B]">
            {title}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {badge ? (
            <span className="font-mono-spec rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-medium text-[#525E57]">
              {badge}
            </span>
          ) : null}
          {isMoved ? (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={handleResetPosition}
              className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#356854] shadow-2xs hover:bg-[#EAF2EC]"
            >
              Reset
            </button>
          ) : (
            <span
              aria-hidden="true"
              className="hidden text-[10px] font-medium text-[#525E57]/80 lg:inline"
            >
              Geser
            </span>
          )}
        </div>
      </div>

      <div className={bodyClassName}>{children}</div>
    </motion.div>
  );
}
