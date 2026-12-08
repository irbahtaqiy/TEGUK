"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { DreamySkyBackdrop } from "@/components/world/DreamySkyBackdrop";
import { soundFx } from "@/lib/client/sound-fx";
import type { HubMode } from "@/components/customer/TableHubClient";

interface AnnieEntrancePortalProps {
  tableName: string;
  onEnter: (targetMode?: HubMode) => void;
}

export function AnnieEntrancePortal({
  tableName,
  onEnter,
}: AnnieEntrancePortalProps) {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [wiggleCount, setWiggleCount] = useState(0);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setParallax({ x: nx * 28, y: ny * 18 });
  }

  function handleEnterClick(targetMode?: HubMode) {
    soundFx.playAddCart();
    onEnter(targetMode);
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.07 }}
      transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
      onPointerMove={handlePointerMove}
      className="fixed inset-0 z-40 hidden flex-col items-center justify-center overflow-hidden lg:flex"
    >
      <DreamySkyBackdrop
        mood="portal"
        parallaxX={parallax.x}
        parallaxY={parallax.y}
      />

      {/* Top-Left Playful Brand Stamp */}
      <div className="pointer-events-none absolute left-10 top-8 z-20 select-none">
        <p className="font-mono-spec text-xs font-bold uppercase tracking-[0.22em] text-[#232A26]/80">
          web interaktif · bogor
        </p>
        <h1
          className="font-editorial text-[4.6rem] italic leading-[0.88] text-[#FFFCF6]"
          style={{
            textShadow:
              "0 4px 0 #232A26, 4px 8px 24px rgba(35, 42, 38, 0.22), -1px -1px 0 #232A26, 1px -1px 0 #232A26, -1px 1px 0 #232A26",
          }}
        >
          Teguk
        </h1>
      </div>

      {/* Top-Right Clickable Wiggling Sticker Badge */}
      <motion.button
        type="button"
        onClick={() => {
          setWiggleCount((c) => c + 1);
          soundFx.playPlateDrop();
        }}
        animate={{ rotate: wiggleCount % 2 === 0 ? 5 : -5 }}
        whileHover={{ scale: 1.07, rotate: 0 }}
        whileTap={{ scale: 0.94 }}
        transition={{ type: "spring", stiffness: 360, damping: 18 }}
        className="absolute right-12 top-10 z-20 rounded-full border-2 border-[#232A26] bg-[#FBE8A6] px-5 py-2.5 text-left shadow-[4px_4px_0_#232A26]"
      >
        <span className="font-mono-spec block text-[10px] font-bold uppercase tracking-widest text-[#5B4A42]">
          {tableName} · Aktif
        </span>
        <span className="font-editorial text-xl italic text-[#232A26]">
          Gelas &amp; Piring Kosong
        </span>
      </motion.button>

      {/* Draggable Floating Polaroid 1 (Left: Es Kopi Aren) */}
      <motion.div
        drag
        dragMomentum={false}
        whileHover={{ scale: 1.05, rotate: -2, zIndex: 30 }}
        whileDrag={{ scale: 1.08, cursor: "grabbing", zIndex: 40 }}
        style={{
          x: parallax.x * -0.5,
          y: parallax.y * -0.4,
        }}
        className="absolute left-12 top-[34%] z-20 w-48 cursor-grab select-none -rotate-6 rounded-[14px] border-2 border-[#232A26] bg-[#FFFCF5] p-2.5 pb-4 shadow-[5px_5px_0_#232A26]"
      >
        <div className="overflow-hidden rounded-[8px] border border-[#232A26]/20">
          <img
            src="/images/menu/es-kopi-aren.jpg"
            alt="Es Kopi Teguk Aren"
            draggable={false}
            className="h-36 w-full object-cover"
          />
        </div>
        <p className="font-editorial mt-2 text-center text-lg italic leading-tight text-[#232A26]">
          Racik Kopi 3D
        </p>
        <p className="font-mono-spec text-center text-[10px] text-[#525E57]">
          geser foto ini
        </p>
      </motion.div>

      {/* Draggable Floating Polaroid 2 (Right: Piring Warung) */}
      <motion.div
        drag
        dragMomentum={false}
        whileHover={{ scale: 1.05, rotate: 2, zIndex: 30 }}
        whileDrag={{ scale: 1.08, cursor: "grabbing", zIndex: 40 }}
        style={{
          x: parallax.x * 0.55,
          y: parallax.y * 0.42,
        }}
        className="absolute right-14 top-[32%] z-20 w-48 cursor-grab select-none rotate-6 rounded-[14px] border-2 border-[#232A26] bg-[#FFFCF5] p-2.5 pb-4 shadow-[5px_5px_0_#232A26]"
      >
        <div className="overflow-hidden rounded-[8px] border border-[#232A26]/20">
          <img
            src="/images/menu/nasi-merem-melek.jpg"
            alt="Piring Warung TEGUK"
            draggable={false}
            className="h-36 w-full object-cover"
          />
        </div>
        <p className="font-editorial mt-2 text-center text-lg italic leading-tight text-[#232A26]">
          Tata Piring Warung
        </p>
        <p className="font-mono-spec text-center text-[10px] text-[#525E57]">
          tarik lauk sesukamu
        </p>
      </motion.div>

      {/* Draggable Floating Postcard 3 (Bottom-Left: Rumah Kaca Bogor) */}
      <motion.div
        drag
        dragMomentum={false}
        whileHover={{ scale: 1.05, rotate: 0, zIndex: 30 }}
        whileDrag={{ scale: 1.08, cursor: "grabbing", zIndex: 40 }}
        style={{
          x: parallax.x * -0.35,
          y: parallax.y * 0.35,
        }}
        className="absolute bottom-10 left-24 z-20 flex w-60 cursor-grab select-none rotate-3 items-center gap-3 rounded-[16px] border-2 border-[#232A26] bg-[#C7E8D2] p-2.5 shadow-[4px_4px_0_#232A26]"
      >
        <img
          src="/images/hero-glasshouse.jpg"
          alt="Rumah Kaca TEGUK"
          draggable={false}
          className="h-14 w-14 shrink-0 rounded-[10px] border-[1.5px] border-[#232A26] object-cover"
        />
        <div className="min-w-0">
          <p className="font-mono-spec text-[10px] font-bold uppercase text-[#232A26]">
            Rumah Kaca Bogor
          </p>
          <p className="font-editorial text-lg italic leading-tight text-[#232A26]">
            Buka 07.00 - 23.00
          </p>
        </div>
      </motion.div>

      {/* CENTERPIECE: Retro Pastel Computer Monitor Window with Wavy Stripes + Giant 3D Puffed Bubble "masuk kedai" Button! */}
      <motion.div
        initial={{ y: 24, scale: 0.94 }}
        animate={{ y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        style={{
          x: parallax.x * 0.2,
          y: parallax.y * 0.18,
        }}
        className="relative z-20 w-[620px] max-w-[90vw]"
      >
        {/* Outer pastel retro monitor casing */}
        <div className="rounded-[28px] border-2 border-[#232A26] bg-[#F9D6C8] p-3.5 shadow-[8px_8px_0_#232A26,0_30px_60px_rgba(35,42,38,0.22)]">
          {/* Retro OS Titlebar inside Monitor */}
          <div className="mb-2.5 flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5">
              <span className="h-3.5 w-3.5 rounded-full border-[1.5px] border-[#232A26] bg-[#F59B8C]" />
              <span className="h-3.5 w-3.5 rounded-full border-[1.5px] border-[#232A26] bg-[#F8D97A]" />
              <span className="h-3.5 w-3.5 rounded-full border-[1.5px] border-[#232A26] bg-[#8FD3A7]" />
              <span className="font-mono-spec ml-2 text-xs font-bold uppercase tracking-widest text-[#232A26]">
                TEGUK_STUDIO.APP
              </span>
            </div>
            <span className="font-mono-spec rounded-full border-[1.5px] border-[#232A26] bg-[#FFFCF5] px-2.5 py-0.5 text-[10px] font-bold text-[#232A26]">
              28 MENU + 3D BAR
            </span>
          </div>

          {/* Inner Screen with Playful Animated Wavy Pastel Stripes (Homage to WebByAnnie!) */}
          <div className="relative overflow-hidden rounded-[20px] border-2 border-[#232A26] bg-[#FFFCF5] px-8 py-12 text-center">
            {/* Wavy SVG Vertical Pastel Stripes Backdrop */}
            <svg
              aria-hidden="true"
              viewBox="0 0 600 340"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
            >
              {[25, 85, 145, 205, 265, 325, 385, 445, 505, 565].map((x, idx) => (
                <path
                  key={x}
                  d={`M ${x} -10 Q ${x + 22} 85, ${x} 170 T ${x} 350`}
                  fill="none"
                  stroke={idx % 2 === 0 ? "#8EB89E" : "#B8CDE3"}
                  strokeWidth="22"
                  strokeLinecap="round"
                  opacity="0.48"
                />
              ))}
            </svg>

            <div className="relative z-10 flex flex-col items-center">
              <p className="inline-block rounded-full border-[1.5px] border-[#232A26] bg-[#FBE8A6] px-4 py-1 text-xs font-bold text-[#232A26] shadow-[2px_2px_0_#232A26]">
                Kopi 3D Interaktif &amp; Prasmanan Warung
              </p>

              <h2 className="font-editorial mt-3 text-[2.9rem] italic leading-[0.98] text-[#232A26]">
                Dari mimpi ke cangkirmu.
              </h2>

              {/* ICONIC GIANT 3D PUFFED INFLATED BUBBLE BUTTON ("masuk kedai") */}
              <button
                type="button"
                onClick={() => handleEnterClick("kopi")}
                className="btn-puffed-sage mt-7 inline-flex min-h-[72px] min-w-[260px] items-center justify-center rounded-full px-10 font-display text-[1.65rem] font-bold tracking-tight"
              >
                masuk kedai
              </button>

              {/* Quick direct room buttons */}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => handleEnterClick("kopi")}
                  className="btn-y2k-pill min-h-9 rounded-full px-4 text-xs font-bold"
                >
                  Bar Kopi 3D
                </button>
                <button
                  type="button"
                  onClick={() => handleEnterClick("piring")}
                  className="btn-y2k-pill min-h-9 rounded-full px-4 text-xs font-bold"
                >
                  Dapur Warung
                </button>
                <button
                  type="button"
                  onClick={() => handleEnterClick("menu")}
                  className="btn-y2k-pill min-h-9 rounded-full px-4 text-xs font-bold"
                >
                  Buku Menu (28)
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Bottom Whisper Hint */}
      <p className="font-mono-spec absolute bottom-5 z-20 rounded-full border-[1.5px] border-[#232A26] bg-[#FFFCF5]/90 px-4 py-1 text-[11px] font-semibold text-[#232A26] shadow-[2px_2px_0_#232A26]">
        Klik &ldquo;masuk kedai&rdquo; untuk masuk ke meja bar interaktif · Foto bisa digeser
      </p>
    </motion.div>
  );
}
