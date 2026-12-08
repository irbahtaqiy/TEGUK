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

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [110, 62, 34];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function mixRgb(
  a: [number, number, number],
  b: [number, number, number],
  w: number
): string {
  const t = Math.max(0, Math.min(1, w));
  const r = Math.round(a[0] * (1 - t) + b[0] * t);
  const g = Math.round(a[1] * (1 - t) + b[1] * t);
  const bl = Math.round(a[2] * (1 - t) + b[2] * t);
  return `rgb(${r}, ${g}, ${bl})`;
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
      sloshVelRef.current += 2.2;
      rafTriggerRef.current();
    }
  }, [pourTrigger]);

  useEffect(() => {
    if (stirTrigger > 0) {
      stirProgressRef.current = 1;
      sloshVelRef.current += 3.4;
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
    const W = 320;
    const H = 350;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const beanRgb = hexToRgb(bean?.visualHex || "#3A1E12");
    const milkRgb = hexToRgb(milk?.visualHex || "#F4ECE0");
    const syrupRgb = hexToRgb(syrup?.visualHex || "#7E350D");

    // Precomputed glass condensation droplets (deterministic positions)
    const droplets = [
      { x: -46, y: 42, r: 2.1 },
      { x: -38, y: 74, r: 1.5 },
      { x: -49, y: 112, r: 2.4 },
      { x: -32, y: 138, r: 1.4 },
      { x: 42, y: 54, r: 1.8 },
      { x: 48, y: 92, r: 2.3 },
      { x: 35, y: 124, r: 1.6 },
      { x: 44, y: 148, r: 1.9 },
      { x: -16, y: 88, r: 1.3 },
      { x: 18, y: 66, r: 1.5 },
    ];

    let rafId = 0;
    let running = false;
    let startTime = performance.now();

    const drawFrame = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const targetBlend = config.stirred ? 1 : 0;

      if (dragSpoonXRef.current === null) {
        blendAmountRef.current +=
          (targetBlend - blendAmountRef.current) * (prefersReduced ? 1 : 0.11);
      }

      if (pourProgressRef.current > 0) {
        pourProgressRef.current = Math.max(
          0,
          pourProgressRef.current - (prefersReduced ? 1 : 0.024)
        );
      }
      if (stirProgressRef.current > 0) {
        stirProgressRef.current = Math.max(
          0,
          stirProgressRef.current - (prefersReduced ? 1 : 0.02)
        );
      }

      // Critically-damped wave slosh physics
      const springForce = -0.14 * sloshPosRef.current;
      sloshVelRef.current = (sloshVelRef.current + springForce) * 0.88;
      sloshPosRef.current += sloshVelRef.current;

      const blend = blendAmountRef.current;
      const pour = pourProgressRef.current;
      const stir = stirProgressRef.current;
      const slosh = prefersReduced ? 0 : sloshPosRef.current;

      ctx.clearRect(0, 0, W, H);

      // Subtle architectural overhead pendant spotlight on dark bar stage
      const spot = ctx.createRadialGradient(W / 2, 185, 24, W / 2, 195, 165);
      spot.addColorStop(0, "rgba(232, 184, 126, 0.17)");
      spot.addColorStop(0.55, "rgba(232, 184, 126, 0.05)");
      spot.addColorStop(1, "rgba(20, 26, 23, 0)");
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, W, H);

      // Dark teak counter horizon plane
      ctx.save();
      const tableGrad = ctx.createLinearGradient(0, 304, 0, H);
      tableGrad.addColorStop(0, "rgba(232, 184, 126, 0.08)");
      tableGrad.addColorStop(1, "rgba(0, 0, 0, 0.35)");
      ctx.fillStyle = tableGrad;
      ctx.fillRect(18, 306, W - 36, H - 306);

      ctx.strokeStyle = "rgba(239, 235, 227, 0.14)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(22, 306);
      ctx.lineTo(W - 22, 306);
      ctx.stroke();

      // Contact shadow + warm glass refraction pool on counter
      ctx.beginPath();
      ctx.ellipse(W / 2, 315, isLarge ? 78 : 68, 12, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(0, 0, 0, 0.56)";
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(W / 2, 316, isLarge ? 48 : 40, 6, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(232, 184, 126, 0.14)";
      ctx.fill();
      ctx.restore();

      // Machined brass & steel portafilter spout during extraction pour
      if (pour > 0.02) {
        ctx.save();
        const dropOffset = Math.sin(Math.min(1, pour * 3) * Math.PI * 0.5) * 4;
        const py = 10 + dropOffset;

        // Group head metal collar
        const metalGrad = ctx.createLinearGradient(W / 2 - 36, 0, W / 2 + 36, 0);
        metalGrad.addColorStop(0, "#2B312E");
        metalGrad.addColorStop(0.45, "#78827C");
        metalGrad.addColorStop(0.65, "#424A46");
        metalGrad.addColorStop(1, "#1D221F");
        ctx.fillStyle = metalGrad;
        ctx.beginPath();
        ctx.roundRect(W / 2 - 34, py, 68, 18, 5);
        ctx.fill();

        // Brass dual-spout tip
        ctx.fillStyle = "#C6955C";
        ctx.beginPath();
        ctx.roundRect(W / 2 - 9, py + 18, 18, 11, 3);
        ctx.fill();

        // Tiger-striped golden espresso extraction stream
        const streamAlpha = Math.min(1, pour * 2.4);
        const streamGrad = ctx.createLinearGradient(0, py + 28, 0, 170);
        streamGrad.addColorStop(0, `rgba(218, 152, 74, ${streamAlpha})`);
        streamGrad.addColorStop(0.35, `rgba(${beanRgb[0] + 45}, ${beanRgb[1] + 24}, ${beanRgb[2] + 10}, ${streamAlpha})`);
        streamGrad.addColorStop(1, `rgba(${beanRgb[0]}, ${beanRgb[1]}, ${beanRgb[2]}, ${streamAlpha * 0.92})`);
        ctx.strokeStyle = streamGrad;
        ctx.lineWidth = 4.2 + Math.sin(elapsed * 26) * 0.7;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(W / 2, py + 28);
        ctx.quadraticCurveTo(
          W / 2 + Math.sin(elapsed * 20) * 2.4,
          104,
          W / 2,
          164
        );
        ctx.stroke();

        // Thin bright crema highlight inside stream
        ctx.strokeStyle = `rgba(248, 212, 152, ${streamAlpha * 0.55})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(W / 2 - 1, py + 30);
        ctx.lineTo(W / 2 - 1, 154);
        ctx.stroke();
        ctx.restore();
      }

      const glassBottom = 307;
      const glassH = isHot ? (isLarge ? 162 : 144) : isLarge ? 222 : 200;
      const glassTop = glassBottom - glassH;
      const topHalfW = isHot ? (isLarge ? 74 : 66) : isLarge ? 74 : 67;
      const botHalfW = isHot ? (isLarge ? 56 : 50) : isLarge ? 55 : 49;

      // Ceramic mug handle for hot stoneware
      if (isHot) {
        ctx.save();
        ctx.strokeStyle = "#DED8CC";
        ctx.lineWidth = 15;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(W / 2 + topHalfW - 4, glassTop + 30);
        ctx.bezierCurveTo(
          W / 2 + topHalfW + 38,
          glassTop + 30,
          W / 2 + topHalfW + 36,
          glassTop + 102,
          W / 2 + botHalfW + 6,
          glassTop + 102
        );
        ctx.stroke();
        ctx.strokeStyle = "rgba(24, 26, 23, 0.22)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      const traceOuterGlass = () => {
        ctx.beginPath();
        ctx.moveTo(W / 2 - topHalfW, glassTop);
        ctx.lineTo(W / 2 + topHalfW, glassTop);
        if (isHot) {
          ctx.lineTo(W / 2 + botHalfW + 5, glassBottom - 30);
          ctx.quadraticCurveTo(W / 2 + botHalfW, glassBottom, W / 2, glassBottom);
          ctx.quadraticCurveTo(W / 2 - botHalfW, glassBottom, W / 2 - botHalfW - 5, glassBottom - 30);
        } else {
          ctx.lineTo(W / 2 + botHalfW, glassBottom - 14);
          ctx.quadraticCurveTo(W / 2 + botHalfW, glassBottom, W / 2 + botHalfW - 14, glassBottom);
          ctx.lineTo(W / 2 - botHalfW + 14, glassBottom);
          ctx.quadraticCurveTo(W / 2 - botHalfW, glassBottom, W / 2 - botHalfW, glassBottom - 14);
        }
        ctx.closePath();
      };

      const traceInnerGlass = () => {
        const inset = isHot ? 3 : 6;
        const botInset = isHot ? 4 : 12;
        ctx.beginPath();
        ctx.moveTo(W / 2 - topHalfW + inset, glassTop + 4);
        ctx.lineTo(W / 2 + topHalfW - inset, glassTop + 4);
        if (isHot) {
          ctx.lineTo(W / 2 + botHalfW + 2, glassBottom - 30);
          ctx.quadraticCurveTo(W / 2 + botHalfW - 2, glassBottom - botInset, W / 2, glassBottom - botInset);
          ctx.quadraticCurveTo(W / 2 - botHalfW + 2, glassBottom - botInset, W / 2 - botHalfW - 2, glassBottom - 30);
        } else {
          ctx.lineTo(W / 2 + botHalfW - inset, glassBottom - botInset - 8);
          ctx.quadraticCurveTo(W / 2 + botHalfW - inset, glassBottom - botInset, W / 2 + botHalfW - inset - 10, glassBottom - botInset);
          ctx.lineTo(W / 2 - botHalfW + inset + 10, glassBottom - botInset);
          ctx.quadraticCurveTo(W / 2 - botHalfW + inset, glassBottom - botInset, W / 2 - botHalfW + inset, glassBottom - botInset - 8);
        }
        ctx.closePath();
      };

      // Draw outer glass/stoneware shell
      ctx.save();
      traceOuterGlass();
      if (isHot) {
        const mugGrad = ctx.createLinearGradient(W / 2 - topHalfW, 0, W / 2 + topHalfW, 0);
        mugGrad.addColorStop(0, "#D8D1C4");
        mugGrad.addColorStop(0.28, "#F2ECE1");
        mugGrad.addColorStop(0.75, "#E4DDD0");
        mugGrad.addColorStop(1, "#C2BAAC");
        ctx.fillStyle = mugGrad;
      } else {
        const glassShell = ctx.createLinearGradient(W / 2 - topHalfW, 0, W / 2 + topHalfW, 0);
        glassShell.addColorStop(0, "rgba(255, 255, 255, 0.24)");
        glassShell.addColorStop(0.16, "rgba(255, 255, 255, 0.08)");
        glassShell.addColorStop(0.84, "rgba(255, 255, 255, 0.06)");
        glassShell.addColorStop(1, "rgba(255, 255, 255, 0.2)");
        ctx.fillStyle = glassShell;
      }
      ctx.fill();
      ctx.restore();

      // Clip inside thick borosilicate inner chamber for liquid layers
      ctx.save();
      traceInnerGlass();
      ctx.clip();

      const liquidTop = glassTop + (isHot ? 18 : 26);
      const liquidBottom = glassBottom - (isHot ? 5 : 12);
      const liquidH = liquidBottom - liquidTop;

      const espressoRatio = Math.min(0.58, 0.16 + shots * 0.12);
      const milkWeight = isBlack
        ? 0
        : isSparkling || isCitrus
          ? 0.26
          : Math.max(0.22, Math.min(0.84, (milkPct / 100) * (1 - espressoRatio * 0.42)));

      const stirredColor = isBlack
        ? mixRgb(beanRgb, [36, 17, 9], 0.25)
        : mixRgb(beanRgb, milkRgb, milkWeight);

      const unmixedMilkColor = isBlack
        ? mixRgb(beanRgb, [36, 17, 9], 0.25)
        : isSparkling
          ? "rgb(220, 238, 240)"
          : isCitrus
            ? "rgb(240, 152, 32)"
            : mixRgb(milkRgb, beanRgb, 0.06 + blend * 0.34);

      const syrupBandH = hasSyrup ? Math.round((sweetPct / 100) * 38 + 10) : 0;
      const espressoBandH = Math.round(liquidH * espressoRatio);
      const waveAmp =
        Math.min(7.5, Math.abs(slosh) * 1.4) +
        (pour > 0.04 || stir > 0.04 ? 2.6 : 0.4);

      // Main liquid body with cylindrical depth shading (darker at edges, luminous core)
      const bodyGrad = ctx.createLinearGradient(0, liquidTop, 0, liquidBottom);
      if (blend > 0.62) {
        bodyGrad.addColorStop(0, mixRgb(beanRgb, milkRgb, Math.max(0.18, milkWeight - 0.12)));
        bodyGrad.addColorStop(0.55, stirredColor);
        bodyGrad.addColorStop(
          1,
          hasSyrup ? mixRgb(syrupRgb, hexToRgb("#A3693B"), 0.5) : stirredColor
        );
      } else {
        bodyGrad.addColorStop(0, unmixedMilkColor);
        bodyGrad.addColorStop(1, unmixedMilkColor);
      }

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(W / 2 - topHalfW - 8, liquidTop);
      for (let x = W / 2 - topHalfW - 8; x <= W / 2 + topHalfW + 8; x += 8) {
        const tilt = ((x - W / 2) / topHalfW) * slosh * 2.2;
        const y = liquidTop + tilt + Math.sin(x * 0.055 + elapsed * 5.2) * waveAmp;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W / 2 + topHalfW + 8, glassBottom + 10);
      ctx.lineTo(W / 2 - topHalfW - 8, glassBottom + 10);
      ctx.closePath();
      ctx.fill();

      // Top espresso float + organic swirling marbling plumes
      if (!isBlack && blend < 0.96) {
        const layerAlpha = 1 - blend * 0.92;
        const espGrad = ctx.createLinearGradient(0, liquidTop - 4, 0, liquidTop + espressoBandH + 28);
        espGrad.addColorStop(0, `rgba(${beanRgb[0]}, ${beanRgb[1]}, ${beanRgb[2]}, ${layerAlpha})`);
        espGrad.addColorStop(
          0.6,
          `rgba(${Math.min(255, beanRgb[0] + 42)}, ${Math.min(255, beanRgb[1] + 24)}, ${Math.min(255, beanRgb[2] + 12)}, ${layerAlpha * 0.88})`
        );
        espGrad.addColorStop(1, `rgba(${Math.min(255, beanRgb[0] + 70)}, ${Math.min(255, beanRgb[1] + 45)}, ${Math.min(255, beanRgb[2] + 22)}, 0)`);

        ctx.fillStyle = espGrad;
        ctx.fillRect(W / 2 - topHalfW - 6, liquidTop - 8, topHalfW * 2 + 12, espressoBandH + 34);

        // Crema ribbons cascading through milk
        ctx.save();
        ctx.globalAlpha = layerAlpha * 0.62;
        ctx.strokeStyle = `rgb(${Math.min(255, beanRgb[0] + 34)}, ${Math.min(255, beanRgb[1] + 18)}, ${Math.min(255, beanRgb[2] + 8)})`;
        ctx.lineCap = "round";
        for (let s = -2; s <= 2; s++) {
          const sx = W / 2 + s * 19;
          const sway = Math.sin(elapsed * 2.4 + s * 1.7) * (pour > 0 ? 8 : 3.2) + slosh * 2.4;
          ctx.lineWidth = s === 0 ? 6 : 4;
          ctx.beginPath();
          ctx.moveTo(sx, liquidTop + espressoBandH * 0.45);
          ctx.bezierCurveTo(
            sx + sway,
            liquidTop + espressoBandH + 18,
            sx - sway,
            liquidTop + espressoBandH + 38,
            sx + s * 3 + slosh * 1.5,
            liquidTop + espressoBandH + 54
          );
          ctx.stroke();
        }
        ctx.restore();
      }

      // Rich bottom gula aren / madu / pandan / durian layer
      if (hasSyrup && syrupBandH > 0 && blend < 0.94) {
        const sAlpha = 1 - blend * 0.88;
        const sTop = liquidBottom - syrupBandH;
        const sGrad = ctx.createLinearGradient(0, sTop - 12, 0, liquidBottom);
        sGrad.addColorStop(0, `rgba(${syrupRgb[0]}, ${syrupRgb[1]}, ${syrupRgb[2]}, 0)`);
        sGrad.addColorStop(0.32, `rgba(${syrupRgb[0]}, ${syrupRgb[1]}, ${syrupRgb[2]}, ${sAlpha * 0.95})`);
        sGrad.addColorStop(
          1,
          `rgba(${Math.max(0, syrupRgb[0] - 28)}, ${Math.max(0, syrupRgb[1] - 16)}, ${Math.max(0, syrupRgb[2] - 8)}, ${sAlpha})`
        );
        ctx.fillStyle = sGrad;
        ctx.fillRect(W / 2 - topHalfW - 6, sTop - 12, topHalfW * 2 + 12, syrupBandH + 24);
      }

      // Glossy dark Coffee Jelly cubes resting at glass base
      if (finishKind === "jelly" && !isHot) {
        const jellies = [
          { x: W / 2 - 34, y: liquidBottom - 16, r: -0.2 },
          { x: W / 2 - 14, y: liquidBottom - 14, r: 0.14 },
          { x: W / 2 + 8, y: liquidBottom - 17, r: -0.08 },
          { x: W / 2 + 27, y: liquidBottom - 14, r: 0.22 },
          { x: W / 2 - 22, y: liquidBottom - 31, r: 0.11 },
          { x: W / 2 + 4, y: liquidBottom - 30, r: -0.15 },
        ];
        for (const j of jellies) {
          ctx.save();
          ctx.translate(j.x + slosh * 0.5, j.y);
          ctx.rotate(j.r);
          ctx.fillStyle = "rgba(24, 12, 8, 0.92)";
          ctx.beginPath();
          ctx.roundRect(-10, -8, 20, 16, 4);
          ctx.fill();
          ctx.fillStyle = "rgba(255, 240, 220, 0.26)";
          ctx.fillRect(-6, -5, 11, 2.8);
          ctx.restore();
        }
      }

      // 3D refractive floating ice cubes
      if (cubes > 0 && !isHot) {
        const cubeSpecs = [
          { x: W / 2 - 34, y: liquidTop + 18, rot: -0.16, phase: 0 },
          { x: W / 2 + 2, y: liquidTop + 21, rot: 0.18, phase: 1.4 },
          { x: W / 2 + 34, y: liquidTop + 16, rot: -0.1, phase: 2.6 },
          { x: W / 2 - 19, y: liquidTop + 48, rot: 0.24, phase: 0.9 },
          { x: W / 2 + 20, y: liquidTop + 50, rot: -0.2, phase: 2.1 },
          { x: W / 2 - 2, y: liquidTop + 74, rot: 0.08, phase: 3.2 },
        ];
        for (let i = 0; i < Math.min(cubes, cubeSpecs.length); i++) {
          const c = cubeSpecs[i];
          const bob =
            (pour > 0 || stir > 0 || Math.abs(slosh) > 0.2)
              ? Math.sin(elapsed * 5.5 + c.phase) * 3.5 + slosh * 0.9
              : 0;
          ctx.save();
          ctx.translate(c.x + slosh * (i < 3 ? 1.8 : 0.9), c.y + bob);
          ctx.rotate(
            c.rot +
              (stir > 0 ? Math.sin(elapsed * 8 + i) * 0.2 : 0) +
              slosh * 0.06
          );
          const iceGrad = ctx.createLinearGradient(-14, -13, 14, 13);
          iceGrad.addColorStop(0, "rgba(255, 255, 255, 0.56)");
          iceGrad.addColorStop(0.5, "rgba(235, 245, 248, 0.22)");
          iceGrad.addColorStop(1, "rgba(255, 255, 255, 0.42)");
          ctx.fillStyle = iceGrad;
          ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(-14, -13, 28, 26, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "rgba(255, 255, 255, 0.48)";
          ctx.fillRect(-9, -9, 13, 3.5);
          ctx.restore();
        }
      }

      // Sparkling tonic effervescence or citrus micro-bubbles
      if (isSparkling || isCitrus) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
        const bubbleXs = [W / 2 - 30, W / 2 - 9, W / 2 + 17, W / 2 + 32, W / 2 - 20, W / 2 + 8];
        bubbleXs.forEach((bx, idx) => {
          const by = liquidBottom - 20 - ((idx * 34 + elapsed * 18) % (liquidH - 24));
          ctx.beginPath();
          ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Golden espresso crema meniscus / Sea Salt Cold Foam / Silky Microfoam
      if (finishKind === "coldfoam" || finishKind === "microfoam") {
        const foamH = finishKind === "coldfoam" ? 26 : 18;
        const fGrad = ctx.createLinearGradient(0, liquidTop - 6, 0, liquidTop + foamH);
        fGrad.addColorStop(0, "#FFFDF9");
        fGrad.addColorStop(1, "rgba(246, 239, 228, 0.92)");
        ctx.fillStyle = fGrad;
        ctx.fillRect(W / 2 - topHalfW - 6, liquidTop - 6, topHalfW * 2 + 12, foamH);
      } else {
        // Golden crema cap highlight on meniscus
        ctx.fillStyle = "rgba(222, 168, 102, 0.42)";
        ctx.beginPath();
        ctx.ellipse(W / 2, liquidTop + 2, topHalfW - 8, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Brushed stainless stirring bar spoon (follows finger drag OR automated stir!)
      const activeSpoonX =
        dragSpoonXRef.current !== null
          ? dragSpoonXRef.current
          : stir > 0.04
            ? W / 2 + Math.sin(elapsed * 14) * 26 * stir
            : null;

      if (activeSpoonX !== null) {
        ctx.save();
        const spoonGrad = ctx.createLinearGradient(activeSpoonX - 3, 0, activeSpoonX + 3, 0);
        spoonGrad.addColorStop(0, "#B7C1BC");
        spoonGrad.addColorStop(0.5, "#FFFFFF");
        spoonGrad.addColorStop(1, "#6C7570");
        ctx.strokeStyle = spoonGrad;
        ctx.lineWidth = 4.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(activeSpoonX, glassTop - 22);
        ctx.lineTo(W / 2 - (activeSpoonX - W / 2) * 0.48, liquidBottom - 16);
        ctx.stroke();
        ctx.restore();
      }

      // Cylindrical internal glass shading (gives true 3D roundness!)
      const cylShade = ctx.createLinearGradient(W / 2 - topHalfW, 0, W / 2 + topHalfW, 0);
      cylShade.addColorStop(0, "rgba(0, 0, 0, 0.36)");
      cylShade.addColorStop(0.14, "rgba(255, 255, 255, 0.14)");
      cylShade.addColorStop(0.28, "rgba(0, 0, 0, 0)");
      cylShade.addColorStop(0.8, "rgba(0, 0, 0, 0.06)");
      cylShade.addColorStop(0.92, "rgba(255, 255, 255, 0.18)");
      cylShade.addColorStop(1, "rgba(0, 0, 0, 0.34)");
      ctx.fillStyle = cylShade;
      ctx.fillRect(W / 2 - topHalfW, glassTop, topHalfW * 2, glassH);

      ctx.restore();

      // Optical glass highlights, thick glass base refraction & cold condensation beads
      ctx.save();
      traceOuterGlass();
      ctx.strokeStyle = isHot
        ? "rgba(239, 235, 227, 0.32)"
        : "rgba(255, 255, 255, 0.42)";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      if (!isHot) {
        // Left architectural specular highlight bar
        ctx.strokeStyle = "rgba(255, 255, 255, 0.42)";
        ctx.lineWidth = 3.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(W / 2 - topHalfW + 13, glassTop + 18);
        ctx.lineTo(W / 2 - botHalfW + 13, glassBottom - 24);
        ctx.stroke();

        // Condensation droplets on exterior of cold glass
        for (const drop of droplets) {
          const dx = W / 2 + drop.x;
          const dy = glassTop + 26 + drop.y * (glassH / 210);
          ctx.beginPath();
          ctx.arc(dx, dy, drop.r, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
          ctx.fill();
          ctx.beginPath();
          ctx.arc(dx - drop.r * 0.3, dy - drop.r * 0.3, drop.r * 0.35, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
          ctx.fill();
        }
      }

      // Top glass rim ellipse
      ctx.beginPath();
      ctx.ellipse(W / 2, glassTop, topHalfW, 7, 0, 0, Math.PI * 2);
      ctx.fillStyle = isHot ? "rgba(242, 236, 225, 0.25)" : "rgba(255, 255, 255, 0.16)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.48)";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Delicate rising warm steam ribbons for hot drinks
      if (isHot) {
        ctx.strokeStyle = "rgba(239, 235, 227, 0.32)";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        for (const offset of [-24, 0, 24]) {
          const drift = Math.sin(elapsed * 2 + offset) * 4;
          ctx.beginPath();
          ctx.moveTo(W / 2 + offset, glassTop - 12);
          ctx.bezierCurveTo(
            W / 2 + offset - 8 + drift,
            glassTop - 28,
            W / 2 + offset + 8 - drift,
            glassTop - 42,
            W / 2 + offset + drift * 0.5,
            glassTop - 58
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

  // Direct-manipulation drag-to-stir gesture right on the glass!
  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 320;
    dragSpoonXRef.current = Math.max(108, Math.min(212, x));
    lastPointerXRef.current = x;
    dragAccumRef.current = 0;
    rafTriggerRef.current();
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (dragSpoonXRef.current === null) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 320;
    const clampedX = Math.max(108, Math.min(212, x));
    const dx = lastPointerXRef.current !== null ? clampedX - lastPointerXRef.current : 0;
    dragSpoonXRef.current = clampedX;
    lastPointerXRef.current = clampedX;
    sloshVelRef.current = Math.max(-5, Math.min(5, sloshVelRef.current + dx * 0.08));
    dragAccumRef.current += Math.abs(dx);
    if (dragAccumRef.current > 24 && !config.stirred) {
      blendAmountRef.current = Math.min(1, blendAmountRef.current + Math.abs(dx) * 0.008);
      if (blendAmountRef.current > 0.72) {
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

  const ml = (vessel?.visualMeta.ml as number) || 250;
  const doseGrams = shots * 18;
  const tempLabel = isHot ? "68°C" : "4°C";

  // Live liquid proportion meter segments
  const syrupShare = hasSyrup ? Math.max(8, Math.round((sweetPct / 100) * 22)) : 0;
  const espShare = isBlack ? 100 - syrupShare : Math.min(55, 16 + shots * 11);
  const milkShare = Math.max(0, 100 - syrupShare - espShare);

  return (
    <div className="flex flex-col items-center">
      {/* Live Barista Spec Telemetry Strip */}
      <div className="font-mono-spec flex w-full items-center justify-between border-b border-[#EFEBE3]/12 px-1 pb-2.5 text-[11px] text-[#B9C4BC]">
        <span>{doseGrams}g DOSE</span>
        <span>{tempLabel}</span>
        <span>{ml} ML</span>
        <span className="text-[#E8B87E]">
          {config.stirred ? "Diaduk Rata" : "Berlapis"}
        </span>
      </div>

      <canvas
        ref={canvasRef}
        width={320}
        height={350}
        style={{ width: 276, height: 302, touchAction: "none" }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="img"
        aria-label={`Visualisasi gelas racikan ${vessel?.name || "kopi"} dengan ${shots} shot espresso. Usap horizontal untuk mengaduk.`}
        className="cursor-grab select-none active:cursor-grabbing"
      />

      <p className="font-mono-spec -mt-1 text-[11px] text-[#B9C4BC]">
        Usap gelas untuk mengaduk lapisan
      </p>

      {/* Live Liquid Ratio Bar */}
      <div className="mt-4 w-full space-y-1.5">
        <div className="flex h-2 w-full overflow-hidden bg-[#EFEBE3]/10">
          {syrupShare > 0 ? (
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${syrupShare}%`,
                backgroundColor: syrup?.visualHex || "#9A501F",
              }}
            />
          ) : null}
          {milkShare > 0 ? (
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${milkShare}%`,
                backgroundColor: milk?.visualHex || "#EFEBE3",
              }}
            />
          ) : null}
          <div
            className="h-full transition-all duration-300"
            style={{
              width: `${espShare}%`,
              backgroundColor: "#C6884E",
            }}
          />
        </div>
        <div className="font-mono-spec flex flex-wrap justify-between gap-2 text-[11px] text-[#B9C4BC]">
          <span>Espresso {espShare}%</span>
          {milkShare > 0 ? <span>Mixer {milkShare}%</span> : null}
          {syrupShare > 0 ? <span>Pemanis {syrupShare}%</span> : null}
        </div>
      </div>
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
    { key: "body", label: "Body", val: metrics.body },
    { key: "acidity", label: "Asam", val: metrics.acidity },
    { key: "sweetness", label: "Manis", val: metrics.sweetness },
    { key: "bitterness", label: "Pahit", val: metrics.bitterness },
    { key: "caffeine", label: "Kafein", val: metrics.caffeine },
  ];

  const cx = 100;
  const cy = 96;
  const maxR = 62;

  const pointAt = (index: number, pct: number) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / axes.length;
    const r = (pct / 100) * maxR;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)] as const;
  };

  const dataPolygon = axes
    .map((axis, idx) => pointAt(idx, axis.val).join(","))
    .join(" ");

  return (
    <div className="border-t border-[#EFEBE3]/14 pt-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono-spec text-xs font-medium uppercase tracking-wider text-[#E8B87E]">
          Profil Rasa Kopi
        </p>
        <span className="font-mono-spec text-xs text-[#B9C4BC]">
          ~{kcal} kkal
        </span>
      </div>
      <div className="mt-2.5 flex items-center gap-3.5">
        <svg
          viewBox="0 0 200 192"
          className="h-28 w-28 shrink-0"
          role="img"
          aria-label={`Radar rasa: Body ${metrics.body}, Asam ${metrics.acidity}, Manis ${metrics.sweetness}, Pahit ${metrics.bitterness}, Kafein ${metrics.caffeine}`}
        >
          {[33, 66, 100].map((ring) => (
            <polygon
              key={ring}
              points={axes.map((_, idx) => pointAt(idx, ring).join(",")).join(" ")}
              fill="none"
              stroke="rgba(239,235,227,0.18)"
              strokeWidth="1"
            />
          ))}
          {axes.map((_, idx) => {
            const [x, y] = pointAt(idx, 100);
            return (
              <line
                key={idx}
                x1={cx}
                y1={cy}
                x2={x}
                y2={y}
                stroke="rgba(239,235,227,0.14)"
                strokeWidth="1"
              />
            );
          })}
          <polygon
            points={dataPolygon}
            fill="#E8B87E"
            fillOpacity="0.28"
            stroke="#E8B87E"
            strokeWidth="2"
          />
          {axes.map((axis, idx) => {
            const [lx, ly] = pointAt(idx, 124);
            return (
              <text
                key={axis.key}
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#C4D0C7"
                fontSize="11"
                fontWeight="500"
              >
                {axis.label}
              </text>
            );
          })}
        </svg>
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-xs leading-relaxed text-[#EFEBE3]">
            {sensorySummary}.
          </p>
          <div className="font-mono-spec grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] text-[#B9C4BC]">
            <span>Body {metrics.body}%</span>
            <span>Manis {metrics.sweetness}%</span>
            <span>Pahit {metrics.bitterness}%</span>
            <span>Kafein {metrics.caffeine}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
