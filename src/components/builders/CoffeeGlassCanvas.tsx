"use client";

import React, { useEffect, useRef } from "react";
import type { BuilderComponentDTO, CoffeeRecipeConfig } from "@/lib/types";

interface CoffeeGlassCanvasProps {
  config: CoffeeRecipeConfig;
  componentsByCode: Map<string, BuilderComponentDTO>;
  pourTrigger: number;
  stirTrigger: number;
  onUserStir?: (stirred: boolean) => void;
}

type RGB = [number, number, number];

function hexToRgb(hex: string): RGB {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [72, 34, 14];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function mixRgb(a: RGB, b: RGB, w: number): RGB {
  const t = Math.max(0, Math.min(1, w));
  return [
    Math.round(a[0] * (1 - t) + b[0] * t),
    Math.round(a[1] * (1 - t) + b[1] * t),
    Math.round(a[2] * (1 - t) + b[2] * t),
  ];
}

function rgba(rgb: RGB, alpha = 1): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

/**
 * Physically-inspired warm optical coffee-milk scattering curve.
 * Real espresso + milk never passes through cool grey; it travels through
 * rich dark mahogany -> toasted caramel -> warm cafe au lait -> silky cream.
 */
function blendCoffeeMilkOptically(
  espressoRgb: RGB,
  milkRgb: RGB,
  milkFraction: number
): RGB {
  const t = Math.max(0, Math.min(1, milkFraction));
  // Ensure dark roasts keep warm reddish-amber undertones under scattering
  const warmDark: RGB = mixRgb(espressoRgb, [58, 22, 8], 0.35);
  const caramelMid: RGB = [156, 94, 48];
  const latteWarm: RGB = mixRgb([214, 168, 118], milkRgb, 0.38);
  const warmMilk: RGB = mixRgb(milkRgb, [252, 245, 232], 0.3);

  if (t < 0.36) {
    return mixRgb(warmDark, caramelMid, t / 0.36);
  }
  if (t < 0.7) {
    return mixRgb(caramelMid, latteWarm, (t - 0.36) / 0.34);
  }
  return mixRgb(latteWarm, warmMilk, (t - 0.7) / 0.3);
}

export function computeCoffeeTaste(
  config: CoffeeRecipeConfig,
  componentsByCode: Map<string, BuilderComponentDTO>
) {
  const keys = [
    config.vessel,
    config.bean,
    config.shot,
    config.milk,
    config.syrup,
    config.sweetness,
    config.ice,
    config.finishing,
  ];
  const sums = { body: 18, acidity: 18, sweetness: 22, bitterness: 22, caffeine: 25 };
  let totalKcal = 0;

  for (const code of keys) {
    const comp = componentsByCode.get(code);
    if (!comp) continue;
    totalKcal += comp.kcal;
    sums.body += comp.taste.body || 0;
    sums.acidity += comp.taste.acidity || 0;
    sums.sweetness += comp.taste.sweetness || 0;
    sums.bitterness += comp.taste.bitterness || 0;
    sums.caffeine += comp.taste.caffeine || 0;
  }

  const milkPct = config.milkRatioPct ?? 60;
  if (
    config.milk !== "milk_none" &&
    config.milk !== "milk_tonic" &&
    config.milk !== "milk_orange"
  ) {
    const delta = (milkPct - 60) / 40;
    sums.body += delta * 12;
    sums.sweetness += delta * 8;
    sums.bitterness -= delta * 12;
    totalKcal = Math.max(5, Math.round(totalKcal + delta * 30));
  }

  const clamp = (v: number) => Math.max(8, Math.min(96, Math.round(v)));
  const metrics = {
    body: clamp(sums.body),
    acidity: clamp(sums.acidity),
    sweetness: clamp(sums.sweetness),
    bitterness: clamp(sums.bitterness),
    caffeine: clamp(sums.caffeine),
  };

  const descriptors: string[] = [];
  if (metrics.body >= 68) descriptors.push("Body tebal dan creamy");
  else if (metrics.body <= 38) descriptors.push("Ringan dan menyegarkan");
  if (metrics.acidity >= 55) descriptors.push("Aroma citrus cerah");
  if (metrics.sweetness >= 65) descriptors.push("Manis karamel lembut");
  else if (metrics.sweetness <= 30) descriptors.push("Bersih tanpa manis berlebih");
  if (metrics.bitterness >= 65) descriptors.push("Tendangan kopi se-trong");
  if (descriptors.length === 0) descriptors.push("Seimbang untuk tegukan harian");

  return { metrics, totalKcal, sensorySummary: descriptors.slice(0, 3).join(", ") };
}

function seeded(i: number): number {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// Organic espresso tendrils blooming into the upper-middle milk stratum
const SWIRL_PLUMES = Array.from({ length: 22 }, (_, i) => ({
  xNorm: -0.78 + seeded(i * 3 + 1) * 1.56,
  yNorm: seeded(i * 3 + 2), // concentrated in upper-middle mixing zone
  rx: 14 + seeded(i * 3 + 3) * 24,
  ry: 9 + seeded(i * 5 + 4) * 16,
  rot: (seeded(i * 7 + 5) - 0.5) * 1.3,
  phase: seeded(i * 5 + 7) * Math.PI * 2,
  warmth: seeded(i * 9 + 2),
}));

// Fine, varied water condensation micro-beads (refractive lenses, not white dots)
const DEW_BEADS = Array.from({ length: 42 }, (_, i) => ({
  xNorm: -0.84 + seeded(i * 4 + 11) * 1.68,
  yNorm: 0.16 + seeded(i * 4 + 13) * 0.72,
  r: i % 5 === 0 ? 1.8 + seeded(i * 4 + 17) * 1.3 : 0.65 + seeded(i * 4 + 19) * 0.9,
  trail: i % 14 === 0 ? 16 + seeded(i * 2 + 5) * 24 : 0,
}));

// Delicate caramelized gula aren wall drips clinging to lower third of inner glass
const CARAMEL_STREAKS = Array.from({ length: 7 }, (_, i) => ({
  xNorm: -0.8 + (i / 6) * 1.6 + (seeded(i + 41) - 0.5) * 0.12,
  riseNorm: 0.14 + seeded(i + 53) * 0.24,
  width: 3.2 + seeded(i + 67) * 5.2,
  sway: (seeded(i + 71) - 0.5) * 16,
}));

export function CoffeeGlassCanvas({
  config,
  componentsByCode,
  pourTrigger,
  stirTrigger,
  onUserStir,
}: CoffeeGlassCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pourProgressRef = useRef(0);
  const stirProgressRef = useRef(0);
  const blendAmountRef = useRef(config.stirred ? 1 : 0);
  const sloshVelRef = useRef(0);
  const sloshPosRef = useRef(0);
  const dragSpoonXRef = useRef<number | null>(null);
  const lastPointerXRef = useRef<number | null>(null);
  const dragAccumRef = useRef(0);
  const rafTriggerRef = useRef<() => void>(() => {});

  const vessel = componentsByCode.get(config.vessel);
  const bean = componentsByCode.get(config.bean);
  const shot = componentsByCode.get(config.shot);
  const milk = componentsByCode.get(config.milk);
  const syrup = componentsByCode.get(config.syrup);
  const ice = componentsByCode.get(config.ice);
  const finishing = componentsByCode.get(config.finishing);

  const isHot = (vessel?.visualMeta.temp as string) === "HOT";
  const isLarge = (vessel?.visualMeta.size as string) === "LRG";
  const shots = (shot?.visualMeta.shots as number) || 2;
  const isBlack = Boolean(milk?.visualMeta.isBlack);
  const isSparkling = Boolean(milk?.visualMeta.isSparkling);
  const isCitrus = Boolean(milk?.visualMeta.isCitrus);
  const hasSyrup = Boolean(syrup?.visualMeta.hasLayer);
  const milkPct = config.milkRatioPct ?? 60;
  const sweetPct = config.sweetnessPct ?? 75;
  const cubes = isHot ? 0 : ((ice?.visualMeta.cubes as number) ?? 5);
  const finishKind = (finishing?.visualMeta.kind as string) || "none";

  useEffect(() => {
    if (pourTrigger > 0) {
      pourProgressRef.current = 1;
      sloshVelRef.current += 2.6;
      rafTriggerRef.current();
    }
  }, [pourTrigger]);

  useEffect(() => {
    if (stirTrigger > 0) {
      stirProgressRef.current = 1;
      sloshVelRef.current += 3.8;
      rafTriggerRef.current();
    }
  }, [stirTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = 360;
    const H = 384;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const rawBeanRgb = hexToRgb(bean?.visualHex || "#3A1B0C");
    const beanRgb: RGB = mixRgb(rawBeanRgb, [56, 22, 8], 0.28);
    const cremaRgb: RGB = [208, 138, 70];
    const rawMilkRgb = hexToRgb(milk?.visualHex || "#FAF4E8");
    const milkRgb: RGB = isSparkling
      ? [232, 244, 242]
      : isCitrus
        ? [245, 166, 46]
        : mixRgb(rawMilkRgb, [252, 246, 236], 0.45);
    const syrupRgb: RGB = hexToRgb(syrup?.visualHex || "#7C350D");

    let rafId = 0;
    let running = false;
    let startTime = performance.now();

    const drawFrame = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const targetBlend = config.stirred ? 1 : 0;

      if (dragSpoonXRef.current === null) {
        blendAmountRef.current +=
          (targetBlend - blendAmountRef.current) * (prefersReduced ? 1 : 0.1);
      }
      if (pourProgressRef.current > 0) {
        pourProgressRef.current = Math.max(
          0,
          pourProgressRef.current - (prefersReduced ? 1 : 0.022)
        );
      }
      if (stirProgressRef.current > 0) {
        stirProgressRef.current = Math.max(
          0,
          stirProgressRef.current - (prefersReduced ? 1 : 0.018)
        );
      }

      const springForce = -0.13 * sloshPosRef.current;
      sloshVelRef.current = (sloshVelRef.current + springForce) * 0.89;
      sloshPosRef.current += sloshVelRef.current;

      const blend = blendAmountRef.current;
      const pour = pourProgressRef.current;
      const stir = stirProgressRef.current;
      const slosh = prefersReduced ? 0 : sloshPosRef.current;

      ctx.clearRect(0, 0, W, H);

      const cx = W / 2;
      const glassBottom = 338;
      // Confident sculptural proportions filling the sunlit pastel sage frame
      const glassH = isHot ? (isLarge ? 196 : 178) : isLarge ? 278 : 254;
      const glassTop = glassBottom - glassH;
      const topHalfW = isHot ? (isLarge ? 90 : 82) : isLarge ? 88 : 80;
      const botHalfW = isHot ? (isLarge ? 64 : 58) : isLarge ? 62 : 56;

      // Liquid color chemistry
      const espressoFraction = Math.min(0.32, 0.15 + shots * 0.055);
      const effectiveMilkShare = isBlack
        ? 0
        : isSparkling || isCitrus
          ? 0.26
          : Math.max(0.24, Math.min(0.84, (milkPct / 100) * (1 - (shots - 1) * 0.12)));

      const stirredRgb: RGB = isBlack
        ? mixRgb(beanRgb, [78, 34, 14], 0.25)
        : isCitrus
          ? [176, 98, 34]
          : isSparkling
            ? [118, 66, 36]
            : blendCoffeeMilkOptically(beanRgb, milkRgb, effectiveMilkShare);

      // Unstirred lower-middle body stays clean luminous milk/citrus/tonic until blended!
      const baseLiquidRgb: RGB = isBlack
        ? mixRgb(beanRgb, [88, 38, 16], 0.26)
        : isSparkling || isCitrus
          ? mixRgb(milkRgb, stirredRgb, blend)
          : mixRgb(milkRgb, stirredRgb, Math.pow(blend, 0.85));

      const causticRgb: RGB = isCitrus
        ? [248, 174, 54]
        : isSparkling
          ? [188, 224, 212]
          : isBlack
            ? [186, 98, 36]
            : hasSyrup
              ? mixRgb(syrupRgb, [228, 148, 64], 0.5)
              : [216, 158, 96];

      // 1. Soft Sunlit Skylight Halo Behind Glass + Warm Pastel Cafe Counter
      const halo = ctx.createRadialGradient(
        cx - 12,
        glassTop + glassH * 0.48,
        14,
        cx,
        glassTop + glassH * 0.5,
        158
      );
      halo.addColorStop(0, "rgba(255, 253, 247, 0.86)");
      halo.addColorStop(0.55, "rgba(250, 250, 245, 0.34)");
      halo.addColorStop(1, "rgba(234, 242, 236, 0)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, W, H);

      const tableY = 324;
      const tableGrad = ctx.createLinearGradient(0, tableY, 0, H);
      tableGrad.addColorStop(0, "rgba(220, 226, 218, 0.45)");
      tableGrad.addColorStop(0.35, "rgba(230, 236, 230, 0.22)");
      tableGrad.addColorStop(1, "rgba(234, 242, 236, 0)");
      ctx.fillStyle = tableGrad;
      ctx.fillRect(0, tableY, W, H - tableY);

      ctx.strokeStyle = "rgba(53, 104, 84, 0.09)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(22, tableY);
      ctx.lineTo(W - 22, tableY);
      ctx.stroke();

      // Directional sunlight shadow + luminous refracted amber caustic beam!
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx + 34, glassBottom + 6, botHalfW + 44, 17, 0.03, 0, Math.PI * 2);
      const shadowGrad = ctx.createRadialGradient(
        cx + 22,
        glassBottom + 5,
        8,
        cx + 34,
        glassBottom + 6,
        botHalfW + 48
      );
      shadowGrad.addColorStop(0, "rgba(35, 42, 38, 0.22)");
      shadowGrad.addColorStop(0.5, "rgba(35, 42, 38, 0.08)");
      shadowGrad.addColorStop(1, "rgba(35, 42, 38, 0)");
      ctx.fillStyle = shadowGrad;
      ctx.fill();

      if (!isHot) {
        // Warm refracted sunlight lens caustic cast onto the pastel table
        ctx.beginPath();
        ctx.ellipse(cx + 46, glassBottom + 7, botHalfW * 0.85, 9.5, 0.02, 0, Math.PI * 2);
        const cGrad = ctx.createRadialGradient(
          cx + 44,
          glassBottom + 7,
          2,
          cx + 46,
          glassBottom + 7,
          botHalfW * 0.85
        );
        cGrad.addColorStop(0, rgba(causticRgb, 0.44));
        cGrad.addColorStop(0.48, rgba(causticRgb, 0.18));
        cGrad.addColorStop(1, rgba(causticRgb, 0));
        ctx.fillStyle = cGrad;
        ctx.fill();

        // Bright pinpoint caustic core (characteristic of thick borosilicate base!)
        ctx.beginPath();
        ctx.ellipse(cx + 36, glassBottom + 7, botHalfW * 0.34, 4, 0.02, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 246, 224, 0.48)";
        ctx.fill();
      }

      // Crisp contact ambient occlusion under base
      ctx.beginPath();
      ctx.ellipse(cx, glassBottom + 2, botHalfW + 2, 8.5, 0, 0, Math.PI * 2);
      const aoGrad = ctx.createRadialGradient(cx, glassBottom + 2, 4, cx, glassBottom + 2, botHalfW + 4);
      aoGrad.addColorStop(0, "rgba(28, 32, 28, 0.32)");
      aoGrad.addColorStop(0.75, "rgba(28, 32, 28, 0.14)");
      aoGrad.addColorStop(1, "rgba(28, 32, 28, 0)");
      ctx.fillStyle = aoGrad;
      ctx.fill();
      ctx.restore();

      // Organic tapered glass & stoneware silhouette paths
      const traceOuter = () => {
        ctx.beginPath();
        ctx.moveTo(cx - topHalfW, glassTop);
        ctx.lineTo(cx + topHalfW, glassTop);
        if (isHot) {
          ctx.bezierCurveTo(
            cx + topHalfW + 2,
            glassTop + glassH * 0.58,
            cx + botHalfW + 14,
            glassBottom - 16,
            cx + botHalfW - 8,
            glassBottom
          );
          ctx.lineTo(cx - botHalfW + 8, glassBottom);
          ctx.bezierCurveTo(
            cx - botHalfW - 14,
            glassBottom - 16,
            cx - topHalfW - 2,
            glassTop + glassH * 0.58,
            cx - topHalfW,
            glassTop
          );
        } else {
          ctx.bezierCurveTo(
            cx + topHalfW - 4,
            glassTop + glassH * 0.46,
            cx + botHalfW + 8,
            glassBottom - 44,
            cx + botHalfW,
            glassBottom - 16
          );
          ctx.quadraticCurveTo(
            cx + botHalfW - 1,
            glassBottom + 2,
            cx + botHalfW - 18,
            glassBottom + 2
          );
          ctx.lineTo(cx - botHalfW + 18, glassBottom + 2);
          ctx.quadraticCurveTo(
            cx - botHalfW + 1,
            glassBottom + 2,
            cx - botHalfW,
            glassBottom - 16
          );
          ctx.bezierCurveTo(
            cx - botHalfW - 8,
            glassBottom - 44,
            cx - topHalfW + 4,
            glassTop + glassH * 0.46,
            cx - topHalfW,
            glassTop
          );
        }
        ctx.closePath();
      };

      const wallThick = isHot ? 4.5 : 5.5;
      const puntThick = isHot ? 6 : 20;
      const traceInner = () => {
        ctx.beginPath();
        ctx.moveTo(cx - topHalfW + wallThick, glassTop + 5);
        ctx.lineTo(cx + topHalfW - wallThick, glassTop + 5);
        if (isHot) {
          ctx.bezierCurveTo(
            cx + topHalfW - 2,
            glassTop + glassH * 0.56,
            cx + botHalfW + 8,
            glassBottom - 18,
            cx + botHalfW - 10,
            glassBottom - puntThick
          );
          ctx.lineTo(cx - botHalfW + 10, glassBottom - puntThick);
          ctx.bezierCurveTo(
            cx - botHalfW - 8,
            glassBottom - 18,
            cx - topHalfW + 2,
            glassTop + glassH * 0.56,
            cx - topHalfW + wallThick,
            glassTop + 5
          );
        } else {
          ctx.bezierCurveTo(
            cx + topHalfW - wallThick - 4,
            glassTop + glassH * 0.46,
            cx + botHalfW - wallThick + 7,
            glassBottom - puntThick - 24,
            cx + botHalfW - wallThick,
            glassBottom - puntThick - 7
          );
          ctx.quadraticCurveTo(
            cx + botHalfW - wallThick - 2,
            glassBottom - puntThick + 3,
            cx + botHalfW - wallThick - 15,
            glassBottom - puntThick + 3
          );
          ctx.lineTo(cx - botHalfW + wallThick + 15, glassBottom - puntThick + 3);
          ctx.quadraticCurveTo(
            cx - botHalfW + wallThick + 2,
            glassBottom - puntThick + 3,
            cx - botHalfW + wallThick,
            glassBottom - puntThick - 7
          );
          ctx.bezierCurveTo(
            cx - botHalfW + wallThick - 7,
            glassBottom - puntThick - 24,
            cx - topHalfW + wallThick + 4,
            glassTop + glassH * 0.46,
            cx - topHalfW + wallThick,
            glassTop + 5
          );
        }
        ctx.closePath();
      };

      // 2. Ceramic Stoneware Handle (Hot Drinks)
      if (isHot) {
        ctx.save();
        ctx.strokeStyle = "#E7DFD2";
        ctx.lineWidth = 17;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cx + topHalfW - 5, glassTop + 32);
        ctx.bezierCurveTo(
          cx + topHalfW + 46,
          glassTop + 32,
          cx + topHalfW + 42,
          glassTop + 116,
          cx + botHalfW + 8,
          glassTop + 116
        );
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(cx + topHalfW + 6, glassTop + 35);
        ctx.bezierCurveTo(
          cx + topHalfW + 38,
          glassTop + 40,
          cx + topHalfW + 34,
          glassTop + 106,
          cx + botHalfW + 15,
          glassTop + 111
        );
        ctx.stroke();
        ctx.restore();
      }

      // 3. Outer Glass Shell & Thick Solid Crystal Punt Base
      ctx.save();
      traceOuter();
      if (isHot) {
        const mugGrad = ctx.createLinearGradient(cx - topHalfW, 0, cx + topHalfW, 0);
        mugGrad.addColorStop(0, "#E3DBCE");
        mugGrad.addColorStop(0.22, "#FDFBF7");
        mugGrad.addColorStop(0.62, "#F2EAE0");
        mugGrad.addColorStop(0.9, "#DAD1C2");
        mugGrad.addColorStop(1, "#CBC1B0");
        ctx.fillStyle = mugGrad;
      } else {
        // Clear borosilicate wall thickness: subtle bright edge tint + crystalline transparency
        const glassWall = ctx.createLinearGradient(cx - topHalfW, 0, cx + topHalfW, 0);
        glassWall.addColorStop(0, "rgba(255, 255, 255, 0.78)");
        glassWall.addColorStop(0.06, "rgba(210, 228, 220, 0.42)");
        glassWall.addColorStop(0.2, "rgba(255, 255, 255, 0.14)");
        glassWall.addColorStop(0.5, "rgba(255, 255, 255, 0.06)");
        glassWall.addColorStop(0.84, "rgba(205, 222, 214, 0.22)");
        glassWall.addColorStop(0.94, "rgba(255, 255, 255, 0.56)");
        glassWall.addColorStop(1, "rgba(182, 198, 190, 0.45)");
        ctx.fillStyle = glassWall;
      }
      ctx.fill();

      // Solid optical crystal base refraction (bottom 20px)
      if (!isHot) {
        ctx.clip();
        const puntY = glassBottom - puntThick;
        const puntGrad = ctx.createLinearGradient(0, puntY, 0, glassBottom + 2);
        puntGrad.addColorStop(0, rgba(causticRgb, 0.36));
        puntGrad.addColorStop(0.38, "rgba(255, 255, 255, 0.78)");
        puntGrad.addColorStop(0.75, rgba(causticRgb, 0.24));
        puntGrad.addColorStop(1, "rgba(35, 42, 38, 0.22)");
        ctx.fillStyle = puntGrad;
        ctx.fillRect(cx - botHalfW - 4, puntY, (botHalfW + 4) * 2, puntThick + 6);

        // Refracted internal base lens highlight
        ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(cx, glassBottom - 8, botHalfW - 11, 5.5, 0, 0.18, Math.PI - 0.18);
        ctx.stroke();

        // Secondary delicate amber bounce in thick crystal foot
        ctx.strokeStyle = rgba(causticRgb, 0.45);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(cx, glassBottom - 14, botHalfW - 14, 4, 0, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
      ctx.restore();

      // 4. MULTI-PHASE PHOTOREALISTIC LIQUID CAVITY
      ctx.save();
      traceInner();
      ctx.clip();

      const liquidTop = glassTop + (isHot ? 22 : 30);
      const liquidBottom = glassBottom - puntThick + 3;
      const liquidH = liquidBottom - liquidTop;

      const syrupBandH = hasSyrup ? Math.round((sweetPct / 100) * 26 + 14) : 0;
      const espressoBandH = Math.round(liquidH * espressoFraction);
      const waveAmp =
        Math.min(7, Math.abs(slosh) * 1.4) +
        (pour > 0.04 || stir > 0.04 ? 2.6 : 0.3);

      // 4a. Base Liquid Volume (Luminous Milky Core / Translucent Amber Black Coffee)
      const bodyEdgeRgb = mixRgb(
        baseLiquidRgb,
        isBlack ? [24, 10, 4] : [188, 166, 140],
        isBlack || isCitrus ? 0.35 : 0.24
      );
      const bodyCoreRgb = mixRgb(
        baseLiquidRgb,
        [255, 252, 246],
        isBlack ? 0.34 : isCitrus ? 0.26 : 0.22
      );

      const hGrad = ctx.createLinearGradient(cx - topHalfW, 0, cx + topHalfW, 0);
      hGrad.addColorStop(0, rgba(bodyEdgeRgb, isSparkling ? 0.6 : 0.98));
      hGrad.addColorStop(0.2, rgba(baseLiquidRgb, isSparkling ? 0.5 : 0.98));
      hGrad.addColorStop(0.45, rgba(bodyCoreRgb, isSparkling ? 0.4 : 0.99));
      hGrad.addColorStop(0.8, rgba(baseLiquidRgb, isSparkling ? 0.52 : 0.98));
      hGrad.addColorStop(1, rgba(bodyEdgeRgb, isSparkling ? 0.65 : 0.98));

      ctx.fillStyle = hGrad;
      ctx.beginPath();
      ctx.moveTo(cx - topHalfW - 8, liquidTop);
      for (let x = cx - topHalfW - 8; x <= cx + topHalfW + 8; x += 6) {
        const tilt = ((x - cx) / topHalfW) * slosh * 2.1;
        const y = liquidTop + tilt + Math.sin(x * 0.055 + elapsed * 5) * waveAmp;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(cx + topHalfW + 8, liquidBottom + 12);
      ctx.lineTo(cx - topHalfW - 8, liquidBottom + 12);
      ctx.closePath();
      ctx.fill();

      // When fully stirred, add warm rich vertical gradient so it feels alive, not flat!
      if (blend > 0.25 && !isBlack) {
        const stirDepth = ctx.createLinearGradient(0, liquidTop, 0, liquidBottom);
        const topTint = mixRgb(stirredRgb, cremaRgb, 0.2);
        const botTint = mixRgb(stirredRgb, [58, 24, 9], 0.26);
        stirDepth.addColorStop(0, rgba(topTint, blend * 0.35));
        stirDepth.addColorStop(0.45, rgba(stirredRgb, 0));
        stirDepth.addColorStop(1, rgba(botTint, blend * 0.45));
        ctx.fillStyle = stirDepth;
        ctx.fillRect(cx - topHalfW, liquidTop, topHalfW * 2, liquidH + 6);
      }

      // 4b. Unstirred Layered Espresso Crown + Luminous Marbled Coffee-in-Milk Plumes!
      if (!isBlack && blend < 0.94) {
        const layerAlpha = Math.pow(1 - blend, 0.85);
        const espDark = mixRgb(beanRgb, [28, 11, 4], 0.32);
        const espAmber = mixRgb(beanRgb, cremaRgb, 0.48);

        // Crisp dark-roast top stratum with soft organic transition into creamy milk
        const espGrad = ctx.createLinearGradient(
          0,
          liquidTop - 4,
          0,
          liquidTop + espressoBandH + 26
        );
        espGrad.addColorStop(0, rgba(espDark, layerAlpha * 0.96));
        espGrad.addColorStop(0.55, rgba(espAmber, layerAlpha * 0.84));
        espGrad.addColorStop(0.84, rgba(cremaRgb, layerAlpha * 0.28));
        espGrad.addColorStop(1, rgba(cremaRgb, 0));
        ctx.fillStyle = espGrad;
        ctx.fillRect(
          cx - topHalfW - 4,
          liquidTop - 4,
          topHalfW * 2 + 8,
          espressoBandH + 30
        );

        // Volumetric marbled espresso clouds blooming gently into upper third of milk
        // (leaving the middle milk stratum clearly bright and creamy!)
        for (const p of SWIRL_PLUMES) {
          const sway =
            Math.sin(elapsed * 1.8 + p.phase) * (pour > 0 || stir > 0 ? 7 : 2) +
            slosh * 2.4;
          const px = cx + p.xNorm * (topHalfW * 0.78) + sway;
          const py =
            liquidTop +
            espressoBandH * 0.55 +
            p.yNorm * (liquidH * 0.28 + blend * 44);
          const col =
            p.warmth > 0.5 ? espAmber : mixRgb(cremaRgb, [142, 76, 32], 0.5);

          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(p.rot + slosh * 0.04);
          ctx.scale(1, p.ry / p.rx);
          const pGrad = ctx.createRadialGradient(0, 0, p.rx * 0.08, 0, 0, p.rx);
          pGrad.addColorStop(0, rgba(col, layerAlpha * (0.28 + p.warmth * 0.24)));
          pGrad.addColorStop(0.55, rgba(col, layerAlpha * 0.12));
          pGrad.addColorStop(1, rgba(col, 0));
          ctx.fillStyle = pGrad;
          ctx.beginPath();
          ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 4c. Glowing Caramelized Gula Aren / Madu Base + Slender Tiger-Stripe Drips
      if (hasSyrup && syrupBandH > 0 && blend < 0.92) {
        const sAlpha = Math.pow(1 - blend, 0.85);
        const sTop = liquidBottom - syrupBandH;
        const syrupCore = mixRgb(syrupRgb, [218, 126, 46], 0.34);
        const syrupDeep = mixRgb(syrupRgb, [42, 14, 4], 0.38);

        // Vertical amber pool gradient
        const sGrad = ctx.createLinearGradient(0, sTop - 10, 0, liquidBottom);
        sGrad.addColorStop(0, rgba(syrupRgb, 0));
        sGrad.addColorStop(0.32, rgba(syrupCore, sAlpha * 0.85));
        sGrad.addColorStop(1, rgba(syrupDeep, sAlpha * 0.96));
        ctx.fillStyle = sGrad;
        ctx.fillRect(cx - topHalfW - 4, sTop - 10, topHalfW * 2 + 8, syrupBandH + 16);

        // Backlit golden-amber center glow inside gula aren pool
        const amberGlow = ctx.createRadialGradient(
          cx - 4,
          liquidBottom - syrupBandH * 0.45,
          4,
          cx,
          liquidBottom - syrupBandH * 0.45,
          botHalfW * 0.72
        );
        amberGlow.addColorStop(0, rgba([242, 154, 58], sAlpha * 0.42));
        amberGlow.addColorStop(1, rgba([242, 154, 58], 0));
        ctx.fillStyle = amberGlow;
        ctx.fillRect(cx - botHalfW, sTop - 8, botHalfW * 2, syrupBandH + 12);

        // Slender caramelized wall ribbons rising gently into lower milk edge
        ctx.save();
        for (const d of CARAMEL_STREAKS) {
          const dx = cx + d.xNorm * (botHalfW * 0.88);
          const topY = liquidBottom - syrupBandH - d.riseNorm * liquidH * 0.72;
          const dGrad = ctx.createLinearGradient(dx, topY, dx, liquidBottom);
          dGrad.addColorStop(0, rgba(syrupCore, 0));
          dGrad.addColorStop(0.45, rgba(syrupRgb, sAlpha * 0.42));
          dGrad.addColorStop(1, rgba(syrupDeep, sAlpha * 0.75));
          ctx.strokeStyle = dGrad;
          ctx.lineWidth = d.width;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(dx + d.sway * 0.25, topY);
          ctx.bezierCurveTo(
            dx - d.sway,
            (topY + liquidBottom) * 0.5,
            dx + d.sway * 0.7,
            liquidBottom - 20,
            dx,
            liquidBottom
          );
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4d. Glossy Translucent Coffee Jelly Cubes at Base
      if (finishKind === "jelly" && !isHot) {
        const jellies = [
          { x: cx - 36, y: liquidBottom - 14, r: -0.18, s: 1.04 },
          { x: cx - 12, y: liquidBottom - 12, r: 0.14, s: 1.08 },
          { x: cx + 13, y: liquidBottom - 15, r: -0.09, s: 1.0 },
          { x: cx + 35, y: liquidBottom - 13, r: 0.22, s: 0.96 },
          { x: cx - 23, y: liquidBottom - 30, r: 0.12, s: 0.98 },
          { x: cx + 7, y: liquidBottom - 29, r: -0.16, s: 0.94 },
        ];
        for (const j of jellies) {
          ctx.save();
          ctx.translate(j.x + slosh * 0.45, j.y);
          ctx.rotate(j.r);
          ctx.scale(j.s, j.s);
          const jGrad = ctx.createLinearGradient(-12, -9, 12, 9);
          jGrad.addColorStop(0, "rgba(86, 42, 18, 0.9)");
          jGrad.addColorStop(0.5, "rgba(32, 14, 6, 0.95)");
          jGrad.addColorStop(1, "rgba(118, 62, 26, 0.86)");
          ctx.fillStyle = jGrad;
          ctx.beginPath();
          ctx.roundRect(-12, -9, 24, 18, 5);
          ctx.fill();
          ctx.fillStyle = "rgba(255, 232, 198, 0.38)";
          ctx.beginPath();
          ctx.roundRect(-9, -6.5, 11, 2.8, 1.4);
          ctx.fill();
          ctx.restore();
        }
      }

      // 4e. Photorealistic Submerged Crystal Ice Chunks (Liquid-Tinted Refraction, NO Cartoon White Box Borders!)
      if (cubes > 0 && !isHot) {
        const cubeSpecs = [
          { x: cx - 39, y: liquidTop + 15, rot: -0.24, sc: 1.12, phase: 0.2, depth: 0 },
          { x: cx + 2, y: liquidTop + 19, rot: 0.21, sc: 1.16, phase: 1.5, depth: 0 },
          { x: cx + 41, y: liquidTop + 14, rot: -0.16, sc: 1.06, phase: 2.7, depth: 0 },
          { x: cx - 20, y: liquidTop + 50, rot: 0.28, sc: 1.04, phase: 0.9, depth: 1 },
          { x: cx + 24, y: liquidTop + 52, rot: -0.23, sc: 1.0, phase: 2.2, depth: 1 },
          { x: cx - 3, y: liquidTop + 82, rot: 0.11, sc: 0.95, phase: 3.3, depth: 2 },
        ];
        for (let i = 0; i < Math.min(cubes, cubeSpecs.length); i++) {
          const c = cubeSpecs[i];
          const bob =
            pour > 0 || stir > 0 || Math.abs(slosh) > 0.15
              ? Math.sin(elapsed * 5.2 + c.phase) * 3.2 + slosh * 0.9
              : 0;
          // Local liquid color around this cube so submerged ice refracts authentically!
          const localTint: RGB =
            c.depth === 0
              ? mixRgb(beanRgb, cremaRgb, blend > 0.6 ? 0.55 : 0.32)
              : mixRgb(baseLiquidRgb, cremaRgb, 0.25);

          ctx.save();
          ctx.translate(c.x + slosh * (c.depth === 0 ? 1.8 : 0.9), c.y + bob);
          ctx.rotate(
            c.rot +
              (stir > 0 ? Math.sin(elapsed * 8 + i) * 0.22 : 0) +
              slosh * 0.05
          );
          ctx.scale(c.sc, c.sc);

          // Slightly melted irregular crystal contour
          const traceIce = () => {
            ctx.beginPath();
            ctx.moveTo(-15, -9);
            ctx.bezierCurveTo(-16, -15, -9, -16, -2, -15);
            ctx.lineTo(10, -14);
            ctx.bezierCurveTo(16, -13, 17, -6, 15, 2);
            ctx.lineTo(13, 11);
            ctx.bezierCurveTo(11, 16, 4, 15, -4, 14);
            ctx.lineTo(-11, 13);
            ctx.bezierCurveTo(-16, 12, -16, 5, -15, -9);
            ctx.closePath();
          };

          // Soft ambient shadow cast below the cube inside liquid
          ctx.save();
          ctx.translate(1.5, 3);
          traceIce();
          ctx.fillStyle = rgba(beanRgb, c.depth === 0 ? 0.24 : 0.12);
          ctx.fill();
          ctx.restore();

          // Translucent crystal interior (refracting local amber/cream light!)
          const iceFill = ctx.createLinearGradient(-15, -15, 14, 14);
          iceFill.addColorStop(
            0,
            c.depth === 0 ? "rgba(255, 248, 236, 0.62)" : "rgba(255, 252, 246, 0.46)"
          );
          iceFill.addColorStop(0.42, rgba(mixRgb(localTint, [255, 246, 234], 0.55), 0.26));
          iceFill.addColorStop(0.78, rgba(localTint, 0.28));
          iceFill.addColorStop(1, "rgba(255, 250, 242, 0.34)");
          traceIce();
          ctx.fillStyle = iceFill;
          ctx.fill();

          // Upper wet facet catching sunlit window light
          ctx.fillStyle = c.depth === 0 ? "rgba(255, 252, 245, 0.44)" : "rgba(255, 252, 245, 0.26)";
          ctx.beginPath();
          ctx.moveTo(-13, -12);
          ctx.lineTo(11, -11);
          ctx.lineTo(5, -3);
          ctx.lineTo(-12, -4);
          ctx.closePath();
          ctx.fill();

          // Subtle internal refraction bevel line (no cartoon border!)
          ctx.strokeStyle =
            c.depth === 0 ? "rgba(255, 248, 236, 0.52)" : "rgba(255, 248, 236, 0.3)";
          ctx.lineWidth = 0.9;
          traceIce();
          ctx.stroke();

          // Crisp sunlit glint on top-left rounded corner
          ctx.fillStyle = c.depth === 0 ? "rgba(255, 255, 255, 0.86)" : "rgba(255, 255, 255, 0.52)";
          ctx.beginPath();
          ctx.ellipse(-7, -9.5, 4.6, 1.5, -0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // 4f. Sparkling Tonic / Citrus Micro-Bubbles
      if (isSparkling || isCitrus) {
        for (let b = 0; b < 20; b++) {
          const bx = cx + (-0.76 + seeded(b * 9 + 3) * 1.52) * (botHalfW * 0.92);
          const by =
            liquidBottom -
            10 -
            ((seeded(b * 9 + 5) * (liquidH - 22) + elapsed * (14 + (b % 4) * 5)) %
              (liquidH - 20));
          const br = 1.1 + (b % 3) * 0.85;
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
          ctx.fill();
        }
      }

      // 4g. 3D Perspective Liquid Surface Meniscus + Crema / Cold Foam / Latte Art
      const surfaceHalfW = topHalfW - wallThick - 3;
      if (finishKind === "coldfoam" || finishKind === "microfoam") {
        const foamH = finishKind === "coldfoam" ? 28 : 18;
        ctx.fillStyle = "rgba(82, 46, 22, 0.14)";
        ctx.fillRect(cx - topHalfW, liquidTop + foamH - 4, topHalfW * 2, 8);

        const fGrad = ctx.createLinearGradient(0, liquidTop - 9, 0, liquidTop + foamH);
        fGrad.addColorStop(0, "#FFFFFF");
        fGrad.addColorStop(0.55, "#FCF8F0");
        fGrad.addColorStop(1, "#ECE0CC");
        ctx.fillStyle = fGrad;
        ctx.beginPath();
        ctx.moveTo(cx - topHalfW, liquidTop + foamH);
        ctx.lineTo(cx - topHalfW, liquidTop);
        ctx.bezierCurveTo(
          cx - topHalfW * 0.4,
          liquidTop - 10,
          cx + topHalfW * 0.4,
          liquidTop - 10,
          cx + topHalfW,
          liquidTop
        );
        ctx.lineTo(cx + topHalfW, liquidTop + foamH);
        ctx.closePath();
        ctx.fill();

        // Delicate crema flecks
        ctx.fillStyle = "rgba(182, 122, 66, 0.32)";
        for (let f = 0; f < 16; f++) {
          const fx = cx + (-0.65 + seeded(f * 13) * 1.3) * surfaceHalfW;
          const fy = liquidTop - 1 + (seeded(f * 17) - 0.5) * 7;
          ctx.beginPath();
          ctx.arc(fx, fy, 1 + (f % 2) * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(cx, liquidTop + 1, surfaceHalfW, 9.5, 0, 0, Math.PI * 2);
        const menGrad = ctx.createRadialGradient(
          cx - 18,
          liquidTop - 2,
          4,
          cx,
          liquidTop + 1,
          surfaceHalfW
        );
        const meniscusLight = isSparkling
          ? ([235, 246, 244] as RGB)
          : mixRgb(cremaRgb, [246, 208, 154], 0.45);
        const meniscusMid = isSparkling
          ? ([180, 146, 118] as RGB)
          : mixRgb(beanRgb, cremaRgb, 0.55);
        menGrad.addColorStop(0, rgba(meniscusLight, isSparkling ? 0.55 : 0.96));
        menGrad.addColorStop(0.62, rgba(meniscusMid, isSparkling ? 0.4 : 0.92));
        menGrad.addColorStop(1, rgba(beanRgb, isSparkling ? 0.34 : 0.85));
        ctx.fillStyle = menGrad;
        ctx.fill();

        // Wet glossy meniscus front crescent reflection
        ctx.strokeStyle = "rgba(255, 246, 228, 0.55)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(cx, liquidTop + 1, surfaceHalfW - 2, 8.5, 0, 0.15, Math.PI - 0.15);
        ctx.stroke();

        // Delicate crema micro-bubbles clinging along rim
        if (!isSparkling) {
          ctx.fillStyle = "rgba(246, 214, 166, 0.52)";
          for (let m = 0; m < 14; m++) {
            const ang = 0.25 + (m / 13) * (Math.PI - 0.5);
            const mx = cx + Math.cos(ang) * (surfaceHalfW - 4);
            const my = liquidTop + 1 + Math.sin(ang) * 7.5;
            ctx.beginPath();
            ctx.arc(mx, my, 1 + (m % 2) * 0.7, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Concentric pour / slosh ripples
        if (pour > 0.04 || Math.abs(slosh) > 0.2) {
          const ripR = ((elapsed * 54) % (surfaceHalfW * 0.85)) + 8;
          ctx.strokeStyle = `rgba(255, 244, 222, ${Math.max(0, 0.6 - ripR / surfaceHalfW)})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(cx, liquidTop + 1, ripR, ripR * 0.14, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4h. Brushed Stainless Bar Spoon during drag/stir
      const activeSpoonX =
        dragSpoonXRef.current !== null
          ? dragSpoonXRef.current
          : stir > 0.04
            ? cx + Math.sin(elapsed * 14) * 32 * stir
            : null;

      if (activeSpoonX !== null) {
        ctx.save();
        const spGrad = ctx.createLinearGradient(activeSpoonX - 3, 0, activeSpoonX + 3, 0);
        spGrad.addColorStop(0, "#A9B5AE");
        spGrad.addColorStop(0.5, "#FFFFFF");
        spGrad.addColorStop(1, "#626E68");
        ctx.strokeStyle = spGrad;
        ctx.lineWidth = 4.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(activeSpoonX, glassTop - 22);
        ctx.lineTo(cx - (activeSpoonX - cx) * 0.45, liquidBottom - 16);
        ctx.stroke();
        ctx.restore();
      }

      // 4i. Cylindrical Glass Optical Fresnel Shading
      if (!isHot) {
        const cyl = ctx.createLinearGradient(cx - topHalfW, 0, cx + topHalfW, 0);
        cyl.addColorStop(0, "rgba(28, 36, 32, 0.2)");
        cyl.addColorStop(0.06, "rgba(255, 255, 255, 0.34)");
        cyl.addColorStop(0.16, "rgba(255, 255, 255, 0.05)");
        cyl.addColorStop(0.5, "rgba(255, 255, 255, 0)");
        cyl.addColorStop(0.86, "rgba(255, 255, 255, 0.05)");
        cyl.addColorStop(0.94, "rgba(255, 255, 255, 0.3)");
        cyl.addColorStop(1, "rgba(28, 36, 32, 0.18)");
        ctx.fillStyle = cyl;
        ctx.fillRect(cx - topHalfW, glassTop, topHalfW * 2, glassH);
      }

      ctx.restore();

      // 5. EXTERIOR BOROSILICATE REFLECTIONS, SOFT CHILL MIST & REFRACTIVE CONDENSATION BEADS
      ctx.save();
      traceOuter();
      ctx.strokeStyle = isHot
        ? "rgba(86, 78, 66, 0.22)"
        : "rgba(74, 100, 88, 0.22)";
      ctx.lineWidth = 1.3;
      ctx.stroke();

      if (!isHot) {
        ctx.save();
        traceOuter();
        ctx.clip();

        // Delicate frosted chill haze along middle-lower cold wall
        const chillHaze = ctx.createLinearGradient(0, liquidTop + 18, 0, liquidBottom - 6);
        chillHaze.addColorStop(0, "rgba(255, 255, 255, 0)");
        chillHaze.addColorStop(0.4, "rgba(246, 252, 249, 0.08)");
        chillHaze.addColorStop(0.85, "rgba(242, 250, 246, 0.1)");
        chillHaze.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = chillHaze;
        ctx.fillRect(cx - topHalfW, liquidTop + 18, topHalfW * 2, liquidH);

        // Wide diffused studio window reflection curving along left side of tumbler
        const leftRefl = ctx.createLinearGradient(cx - topHalfW + 6, 0, cx - topHalfW + 30, 0);
        leftRefl.addColorStop(0, "rgba(255, 255, 255, 0)");
        leftRefl.addColorStop(0.45, "rgba(255, 255, 255, 0.44)");
        leftRefl.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.strokeStyle = leftRefl;
        ctx.lineWidth = 14;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cx - topHalfW + 17, glassTop + 18);
        ctx.bezierCurveTo(
          cx - topHalfW + 18,
          glassTop + glassH * 0.46,
          cx - botHalfW + 20,
          glassBottom - 56,
          cx - botHalfW + 17,
          glassBottom - 26
        );
        ctx.stroke();

        // Razor-crisp bright vertical glint inside left softbox reflection
        ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - topHalfW + 12, glassTop + 16);
        ctx.bezierCurveTo(
          cx - topHalfW + 13,
          glassTop + glassH * 0.45,
          cx - botHalfW + 15,
          glassBottom - 58,
          cx - botHalfW + 12,
          glassBottom - 28
        );
        ctx.stroke();

        // Crisp rim reflection along right edge
        ctx.strokeStyle = "rgba(255, 255, 255, 0.62)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + topHalfW - 11, glassTop + 18);
        ctx.bezierCurveTo(
          cx + topHalfW - 13,
          glassTop + glassH * 0.48,
          cx + botHalfW - 10,
          glassBottom - 52,
          cx + botHalfW - 12,
          glassBottom - 28
        );
        ctx.stroke();

        // Subtle, varied refractive water condensation micro-beads & gravity runnels
        for (const drop of DEW_BEADS) {
          const halfAtY = topHalfW + (botHalfW - topHalfW) * drop.yNorm - 8;
          const dx = cx + drop.xNorm * halfAtY;
          const dy = glassTop + 20 + drop.yNorm * (glassH - 46);

          if (drop.trail > 0) {
            const trGrad = ctx.createLinearGradient(dx, dy - drop.trail, dx, dy);
            trGrad.addColorStop(0, "rgba(255, 255, 255, 0)");
            trGrad.addColorStop(1, "rgba(255, 255, 255, 0.24)");
            ctx.strokeStyle = trGrad;
            ctx.lineWidth = drop.r * 0.7;
            ctx.beginPath();
            ctx.moveTo(dx, dy - drop.trail);
            ctx.lineTo(dx, dy);
            ctx.stroke();
          }

          // Subtle lower meniscus shadow
          ctx.beginPath();
          ctx.arc(dx + 0.35, dy + 0.6, drop.r, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(26, 18, 12, 0.14)";
          ctx.fill();

          // Clear watery lens gradient
          const dGrad = ctx.createRadialGradient(
            dx - drop.r * 0.3,
            dy - drop.r * 0.35,
            drop.r * 0.1,
            dx,
            dy,
            drop.r
          );
          dGrad.addColorStop(0, "rgba(255, 255, 255, 0.78)");
          dGrad.addColorStop(0.55, "rgba(255, 255, 255, 0.14)");
          dGrad.addColorStop(1, "rgba(255, 255, 255, 0.32)");
          ctx.fillStyle = dGrad;
          ctx.beginPath();
          ctx.arc(dx, dy, drop.r, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // 6. Thin Precision Glass Rim Lip
      ctx.beginPath();
      ctx.ellipse(cx, glassTop, topHalfW, 8.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = isHot
        ? "rgba(250, 246, 238, 0.38)"
        : "rgba(255, 255, 255, 0.22)";
      ctx.fill();
      ctx.strokeStyle = isHot
        ? "rgba(86, 78, 66, 0.24)"
        : "rgba(255, 255, 255, 0.88)";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(cx, glassTop, topHalfW - wallThick * 0.75, 6.2, 0, 0, Math.PI * 2);
      ctx.strokeStyle = isHot
        ? "rgba(180, 168, 152, 0.35)"
        : "rgba(62, 86, 74, 0.16)";
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // 7. Animated Overhead Espresso Pouring Stream
      if (pour > 0.02) {
        const dropOffset = Math.sin(Math.min(1, pour * 3) * Math.PI * 0.5) * 4;
        const py = 6 + dropOffset;

        const metalGrad = ctx.createLinearGradient(cx - 32, 0, cx + 32, 0);
        metalGrad.addColorStop(0, "#3A443F");
        metalGrad.addColorStop(0.45, "#A0ACA5");
        metalGrad.addColorStop(0.68, "#515C56");
        metalGrad.addColorStop(1, "#2A322E");
        ctx.fillStyle = metalGrad;
        ctx.beginPath();
        ctx.roundRect(cx - 32, py, 64, 16, 5);
        ctx.fill();

        ctx.fillStyle = "#B8844A";
        ctx.beginPath();
        ctx.roundRect(cx - 8, py + 16, 16, 9, 3);
        ctx.fill();

        const streamAlpha = Math.min(1, pour * 2.4);
        const streamGrad = ctx.createLinearGradient(0, py + 24, 0, liquidTop + 6);
        streamGrad.addColorStop(0, `rgba(224, 154, 72, ${streamAlpha})`);
        streamGrad.addColorStop(0.4, rgba(mixRgb(beanRgb, cremaRgb, 0.42), streamAlpha));
        streamGrad.addColorStop(1, rgba(beanRgb, streamAlpha * 0.95));
        ctx.strokeStyle = streamGrad;
        ctx.lineWidth = 4.5 + Math.sin(elapsed * 26) * 0.65;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cx, py + 24);
        ctx.quadraticCurveTo(
          cx + Math.sin(elapsed * 20) * 2.2,
          (py + 24 + liquidTop) * 0.5,
          cx,
          liquidTop + 4
        );
        ctx.stroke();

        ctx.strokeStyle = `rgba(252, 224, 172, ${streamAlpha * 0.68})`;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(cx - 1.2, py + 26);
        ctx.lineTo(cx - 1.2, liquidTop);
        ctx.stroke();
      }

      // 8. Soft Translucent Rising Steam (Hot Stoneware Cup)
      if (isHot) {
        ctx.strokeStyle = "rgba(96, 108, 100, 0.24)";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        for (const offset of [-26, 0, 26]) {
          const drift = Math.sin(elapsed * 2 + offset) * 4.5;
          ctx.beginPath();
          ctx.moveTo(cx + offset, glassTop - 12);
          ctx.bezierCurveTo(
            cx + offset - 9 + drift,
            glassTop - 30,
            cx + offset + 9 - drift,
            glassTop - 46,
            cx + offset + drift * 0.5,
            glassTop - 64
          );
          ctx.stroke();
        }
      }
      ctx.restore();

      const stillActive =
        !prefersReduced &&
        (dragSpoonXRef.current !== null ||
          pourProgressRef.current > 0.01 ||
          stirProgressRef.current > 0.01 ||
          Math.abs(sloshPosRef.current) > 0.04 ||
          Math.abs(sloshVelRef.current) > 0.04 ||
          Math.abs(blendAmountRef.current - targetBlend) > 0.01);

      if (stillActive) {
        rafId = requestAnimationFrame(drawFrame);
      } else {
        running = false;
      }
    };

    const kick = () => {
      if (!running) {
        running = true;
        startTime = performance.now();
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafTriggerRef.current = kick;
    kick();
    return () => {
      cancelAnimationFrame(rafId);
      running = false;
    };
  }, [
    bean?.visualHex,
    config.stirred,
    cubes,
    finishKind,
    hasSyrup,
    isBlack,
    isCitrus,
    isHot,
    isLarge,
    isSparkling,
    milk?.visualHex,
    milkPct,
    pourTrigger,
    shots,
    stirTrigger,
    sweetPct,
    syrup?.visualHex,
  ]);

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 360;
    dragSpoonXRef.current = Math.max(114, Math.min(246, x));
    lastPointerXRef.current = x;
    dragAccumRef.current = 0;
    rafTriggerRef.current();
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (dragSpoonXRef.current === null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 360;
    const clampedX = Math.max(114, Math.min(246, x));
    const dx = lastPointerXRef.current !== null ? clampedX - lastPointerXRef.current : 0;
    dragSpoonXRef.current = clampedX;
    lastPointerXRef.current = clampedX;
    sloshVelRef.current = Math.max(-5, Math.min(5, sloshVelRef.current + dx * 0.08));
    dragAccumRef.current += Math.abs(dx);
    if (dragAccumRef.current > 22 && !config.stirred) {
      blendAmountRef.current = Math.min(1, blendAmountRef.current + Math.abs(dx) * 0.009);
      if (blendAmountRef.current > 0.7) {
        onUserStir?.(true);
      }
    }
    rafTriggerRef.current();
  }

  function handlePointerUp() {
    dragSpoonXRef.current = null;
    lastPointerXRef.current = null;
    rafTriggerRef.current();
  }

  return (
    <div className="flex flex-col items-center">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="img"
        aria-label={`Pratinjau gelas racikan kopi ${isHot ? "panas" : "dingin"} ${shots} shot. Usap ke kanan dan kiri untuk mengaduk.`}
        className="h-[344px] w-[322px] max-w-full cursor-grab touch-none select-none active:cursor-grabbing"
      />
      <p className="mt-1 text-center text-xs text-[#49574F]">
        Usap gelas untuk mengaduk ·{" "}
        <span className="font-semibold text-[#232A26]">
          {config.stirred ? "Diaduk Rata" : "Berlapis"}
        </span>
      </p>
    </div>
  );
}

export function TasteProfileRadar({
  metrics,
  sensorySummary,
  kcal,
}: {
  metrics: {
    body: number;
    acidity: number;
    sweetness: number;
    bitterness: number;
    caffeine: number;
  };
  sensorySummary: string;
  kcal: number;
}) {
  const axes = [
    { key: "body", label: "Body", value: metrics.body },
    { key: "sweetness", label: "Manis", value: metrics.sweetness },
    { key: "acidity", label: "Asam", value: metrics.acidity },
    { key: "bitterness", label: "Pahit", value: metrics.bitterness },
    { key: "caffeine", label: "Kafein", value: metrics.caffeine },
  ] as const;

  const cx = 110;
  const cy = 92;
  const rMax = 62;

  const pointAt = (index: number, pct: number) => {
    const angle = -Math.PI / 2 + (index * Math.PI * 2) / axes.length;
    const r = (pct / 100) * rMax;
    return `${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`;
  };

  const dataPoints = axes.map((a, idx) => pointAt(idx, a.value)).join(" ");

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-[#232A26]">Profil Rasa Racikan</span>
        <span className="font-mono-spec text-[#9A4E31]">~{kcal} kkal</span>
      </div>

      <div className="flex flex-col items-center gap-3 sm:flex-row">
        <svg
          viewBox="0 0 220 184"
          className="h-36 w-44 shrink-0"
          role="img"
          aria-label={`Radar rasa: body ${metrics.body}, manis ${metrics.sweetness}, asam ${metrics.acidity}, pahit ${metrics.bitterness}, kafein ${metrics.caffeine}`}
        >
          {[33, 66, 100].map((ring) => (
            <polygon
              key={ring}
              points={axes.map((_, idx) => pointAt(idx, ring)).join(" ")}
              fill="none"
              stroke="#DCE6DF"
              strokeWidth="1"
            />
          ))}
          {axes.map((a, idx) => {
            const angle = -Math.PI / 2 + (idx * Math.PI * 2) / axes.length;
            const lx = cx + Math.cos(angle) * (rMax + 18);
            const ly = cy + Math.sin(angle) * (rMax + 15);
            return (
              <g key={a.key}>
                <line
                  x1={cx}
                  y1={cy}
                  x2={cx + Math.cos(angle) * rMax}
                  y2={cy + Math.sin(angle) * rMax}
                  stroke="#DCE6DF"
                  strokeWidth="1"
                />
                <text
                  x={lx}
                  y={ly + 3}
                  textAnchor="middle"
                  className="fill-[#525E57] text-[10px] font-semibold"
                >
                  {a.label}
                </text>
              </g>
            );
          })}
          <polygon
            points={dataPoints}
            fill="rgba(53, 104, 84, 0.22)"
            stroke="#356854"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>

        <div className="flex-1 space-y-2 text-xs text-[#525E57]">
          <p className="font-medium leading-relaxed text-[#232A26]">
            {sensorySummary}
          </p>
          <div className="grid grid-cols-2 gap-1.5 font-mono-spec text-[11px]">
            <span>Body {metrics.body}</span>
            <span>Manis {metrics.sweetness}</span>
            <span>Pahit {metrics.bitterness}</span>
            <span>Kafein {metrics.caffeine}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
