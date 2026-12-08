"use client";

import React, { useEffect, useRef } from "react";
import type { BuilderComponentDTO, CoffeeRecipeConfig } from "@/lib/types";

interface CoffeeGlassCanvasProps {
  config: CoffeeRecipeConfig;
  componentsByCode: Map<string, BuilderComponentDTO>;
  pourTrigger: number;
  stirTrigger: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [120, 72, 42];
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
  if (config.milk !== "milk_none" && config.milk !== "milk_tonic" && config.milk !== "milk_orange") {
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
}: CoffeeGlassCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pourProgressRef = useRef(0);
  const stirProgressRef = useRef(0);
  const blendAmountRef = useRef(config.stirred ? 1 : 0);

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
    }
  }, [pourTrigger]);

  useEffect(() => {
    if (stirTrigger > 0) {
      stirProgressRef.current = 1;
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
    const W = 280;
    const H = 310;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const beanRgb = hexToRgb(bean?.visualHex || "#3C2014");
    const milkRgb = hexToRgb(milk?.visualHex || "#F5EFE6");
    const syrupRgb = hexToRgb(syrup?.visualHex || "#7C350D");

    let rafId = 0;
    let startTime = performance.now();

    const drawFrame = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const targetBlend = config.stirred ? 1 : 0;
      blendAmountRef.current += (targetBlend - blendAmountRef.current) * (prefersReduced ? 1 : 0.14);

      if (pourProgressRef.current > 0) {
        pourProgressRef.current = Math.max(0, pourProgressRef.current - (prefersReduced ? 1 : 0.032));
      }
      if (stirProgressRef.current > 0) {
        stirProgressRef.current = Math.max(0, stirProgressRef.current - (prefersReduced ? 1 : 0.025));
      }

      const blend = blendAmountRef.current;
      const pour = pourProgressRef.current;
      const stir = stirProgressRef.current;

      ctx.clearRect(0, 0, W, H);

      // Subtle architectural concrete coaster shadow
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(W / 2, 286, isLarge ? 72 : 64, 11, 0, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(20, 23, 21, 0.12)";
      ctx.fill();
      ctx.restore();

      // Overhead espresso spout when pouring
      if (pour > 0.02) {
        ctx.save();
        ctx.fillStyle = "#1F2421";
        ctx.beginPath();
        ctx.roundRect(W / 2 - 22, 6, 44, 16, 4);
        ctx.fill();
        ctx.fillStyle = "#4B534D";
        ctx.fillRect(W / 2 - 4, 22, 8, 9);

        // Animated pouring stream
        const streamAlpha = Math.min(1, pour * 2.2);
        const streamGrad = ctx.createLinearGradient(0, 30, 0, 155);
        streamGrad.addColorStop(0, `rgba(${beanRgb[0]}, ${beanRgb[1]}, ${beanRgb[2]}, ${streamAlpha})`);
        streamGrad.addColorStop(1, `rgba(184, 118, 54, ${streamAlpha})`);
        ctx.strokeStyle = streamGrad;
        ctx.lineWidth = 4.5 + Math.sin(elapsed * 24) * 0.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(W / 2, 31);
        ctx.quadraticCurveTo(
          W / 2 + Math.sin(elapsed * 18) * 2.5,
          90,
          W / 2,
          145
        );
        ctx.stroke();
        ctx.restore();
      }

      const glassBottom = 278;
      const glassH = isHot ? (isLarge ? 142 : 126) : isLarge ? 198 : 178;
      const glassTop = glassBottom - glassH;
      const topHalfW = isHot ? (isLarge ? 64 : 58) : isLarge ? 66 : 60;
      const botHalfW = isHot ? (isLarge ? 50 : 45) : isLarge ? 50 : 45;

      // Ceramic mug handle if HOT
      if (isHot) {
        ctx.save();
        ctx.strokeStyle = "#D6DBD4";
        ctx.lineWidth = 13;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(W / 2 + topHalfW - 4, glassTop + 26);
        ctx.bezierCurveTo(
          W / 2 + topHalfW + 34,
          glassTop + 26,
          W / 2 + topHalfW + 32,
          glassTop + 88,
          W / 2 + botHalfW + 6,
          glassTop + 88
        );
        ctx.stroke();
        ctx.strokeStyle = "rgba(20,23,21,0.18)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      const traceGlassPath = () => {
        ctx.beginPath();
        ctx.moveTo(W / 2 - topHalfW, glassTop);
        ctx.lineTo(W / 2 + topHalfW, glassTop);
        if (isHot) {
          ctx.lineTo(W / 2 + botHalfW + 4, glassBottom - 26);
          ctx.quadraticCurveTo(W / 2 + botHalfW, glassBottom, W / 2, glassBottom);
          ctx.quadraticCurveTo(W / 2 - botHalfW, glassBottom, W / 2 - botHalfW - 4, glassBottom - 26);
        } else {
          ctx.lineTo(W / 2 + botHalfW, glassBottom - 10);
          ctx.quadraticCurveTo(W / 2 + botHalfW - 1, glassBottom, W / 2 + botHalfW - 12, glassBottom);
          ctx.lineTo(W / 2 - botHalfW + 12, glassBottom);
          ctx.quadraticCurveTo(W / 2 - botHalfW + 1, glassBottom, W / 2 - botHalfW, glassBottom - 10);
        }
        ctx.closePath();
      };

      // Glass outer base fill
      ctx.save();
      traceGlassPath();
      ctx.fillStyle = isHot ? "#ECEFE9" : "rgba(255, 255, 255, 0.72)";
      ctx.fill();
      ctx.clip();

      const liquidTop = glassTop + (isHot ? 18 : 24);
      const liquidH = glassBottom - 6 - liquidTop;

      // Compute rich layered vs stirred mixed color
      const espressoRatio = Math.min(0.6, 0.16 + shots * 0.12);
      const milkWeight = isBlack
        ? 0
        : isSparkling || isCitrus
          ? 0.25
          : Math.max(0.2, Math.min(0.84, (milkPct / 100) * (1 - espressoRatio * 0.45)));

      const stirredColor = isBlack
        ? mixRgb(beanRgb, [45, 22, 11], 0.2)
        : mixRgb(beanRgb, milkRgb, milkWeight);

      const unmixedMilkColor = isBlack
        ? mixRgb(beanRgb, [45, 22, 11], 0.25)
        : isSparkling
          ? "rgb(224, 240, 242)"
          : isCitrus
            ? "rgb(245, 166, 38)"
            : mixRgb(milkRgb, beanRgb, 0.08 + blend * 0.36);

      const syrupBandH = hasSyrup ? Math.round((sweetPct / 100) * 34 + 8) : 0;
      const espressoBandH = Math.round(liquidH * espressoRatio);
      const waveAmp = pour > 0.05 || stir > 0.05 ? 3.2 : 0.8;

      // Main milk / mixer body
      const bodyGrad = ctx.createLinearGradient(0, liquidTop, 0, glassBottom);
      if (blend > 0.65) {
        bodyGrad.addColorStop(0, mixRgb(beanRgb, milkRgb, Math.max(0.18, milkWeight - 0.12)));
        bodyGrad.addColorStop(0.55, stirredColor);
        bodyGrad.addColorStop(1, hasSyrup ? mixRgb(syrupRgb, hexToRgb("#A97448"), 0.5) : stirredColor);
      } else {
        bodyGrad.addColorStop(0, unmixedMilkColor);
        bodyGrad.addColorStop(1, unmixedMilkColor);
      }

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(W / 2 - topHalfW - 8, liquidTop);
      for (let x = W / 2 - topHalfW - 8; x <= W / 2 + topHalfW + 8; x += 12) {
        const y = liquidTop + Math.sin(x * 0.06 + elapsed * 4.5) * waveAmp;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(W / 2 + topHalfW + 8, glassBottom + 10);
      ctx.lineTo(W / 2 - topHalfW - 8, glassBottom + 10);
      ctx.closePath();
      ctx.fill();

      // Top espresso float + marbling ribbons when unmixed
      if (!isBlack && blend < 0.95) {
        const layerAlpha = 1 - blend * 0.92;
        const espGrad = ctx.createLinearGradient(0, liquidTop, 0, liquidTop + espressoBandH + 22);
        espGrad.addColorStop(0, `rgba(${beanRgb[0]}, ${beanRgb[1]}, ${beanRgb[2]}, ${layerAlpha})`);
        espGrad.addColorStop(0.65, `rgba(${beanRgb[0] + 35}, ${beanRgb[1] + 22}, ${beanRgb[2] + 12}, ${layerAlpha * 0.85})`);
        espGrad.addColorStop(1, `rgba(${beanRgb[0] + 60}, ${beanRgb[1] + 40}, ${beanRgb[2] + 20}, 0)`);

        ctx.fillStyle = espGrad;
        ctx.fillRect(W / 2 - topHalfW - 6, liquidTop - 2, topHalfW * 2 + 12, espressoBandH + 24);

        // Organic marbling ribbons descending into milk
        ctx.save();
        ctx.globalAlpha = layerAlpha * 0.55;
        ctx.strokeStyle = `rgb(${beanRgb[0] + 24}, ${beanRgb[1] + 14}, ${beanRgb[2] + 8})`;
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        for (let s = -1; s <= 1; s++) {
          const sx = W / 2 + s * 24;
          const sway = Math.sin(elapsed * 2 + s * 2) * (pour > 0 ? 7 : 2.5);
          ctx.beginPath();
          ctx.moveTo(sx, liquidTop + espressoBandH * 0.6);
          ctx.bezierCurveTo(
            sx + sway,
            liquidTop + espressoBandH + 18,
            sx - sway,
            liquidTop + espressoBandH + 34,
            sx + s * 4,
            liquidTop + espressoBandH + 46
          );
          ctx.stroke();
        }
        ctx.restore();
      }

      // Dense bottom syrup / gula aren / madu / durian / pandan layer
      if (hasSyrup && syrupBandH > 0 && blend < 0.92) {
        const sAlpha = 1 - blend * 0.88;
        const sTop = glassBottom - 6 - syrupBandH;
        const sGrad = ctx.createLinearGradient(0, sTop - 10, 0, glassBottom);
        sGrad.addColorStop(0, `rgba(${syrupRgb[0]}, ${syrupRgb[1]}, ${syrupRgb[2]}, 0)`);
        sGrad.addColorStop(0.32, `rgba(${syrupRgb[0]}, ${syrupRgb[1]}, ${syrupRgb[2]}, ${sAlpha * 0.92})`);
        sGrad.addColorStop(1, `rgba(${Math.max(0, syrupRgb[0] - 25)}, ${Math.max(0, syrupRgb[1] - 15)}, ${Math.max(0, syrupRgb[2] - 8)}, ${sAlpha})`);
        ctx.fillStyle = sGrad;
        ctx.fillRect(W / 2 - topHalfW - 6, sTop - 10, topHalfW * 2 + 12, syrupBandH + 22);
      }

      // Glossy dark Coffee Jelly cubes sitting at bottom
      if (finishKind === "jelly" && !isHot) {
        const jellies = [
          { x: W / 2 - 34, y: glassBottom - 26, r: -0.18 },
          { x: W / 2 - 14, y: glassBottom - 24, r: 0.14 },
          { x: W / 2 + 8, y: glassBottom - 27, r: -0.08 },
          { x: W / 2 + 24, y: glassBottom - 24, r: 0.22 },
          { x: W / 2 - 22, y: glassBottom - 41, r: 0.1 },
          { x: W / 2 + 4, y: glassBottom - 40, r: -0.15 },
        ];
        for (const j of jellies) {
          ctx.save();
          ctx.translate(j.x, j.y);
          ctx.rotate(j.r);
          ctx.fillStyle = "rgba(28, 15, 10, 0.9)";
          ctx.beginPath();
          ctx.roundRect(-9, -8, 18, 16, 4);
          ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.22)";
          ctx.fillRect(-6, -5, 10, 3);
          ctx.restore();
        }
      }

      // Floating 3D-shaded translucent ice cubes
      if (cubes > 0 && !isHot) {
        const cubeSpecs = [
          { x: W / 2 - 32, y: liquidTop + 16, rot: -0.16, phase: 0 },
          { x: W / 2 + 4, y: liquidTop + 20, rot: 0.19, phase: 1.4 },
          { x: W / 2 + 31, y: liquidTop + 14, rot: -0.1, phase: 2.6 },
          { x: W / 2 - 18, y: liquidTop + 44, rot: 0.24, phase: 0.9 },
          { x: W / 2 + 18, y: liquidTop + 46, rot: -0.2, phase: 2.1 },
          { x: W / 2 - 2, y: liquidTop + 68, rot: 0.08, phase: 3.2 },
        ];
        for (let i = 0; i < Math.min(cubes, cubeSpecs.length); i++) {
          const c = cubeSpecs[i];
          const bob = (pour > 0 || stir > 0) ? Math.sin(elapsed * 5 + c.phase) * 3 : 0;
          ctx.save();
          ctx.translate(c.x, c.y + bob);
          ctx.rotate(c.rot + (stir > 0 ? Math.sin(elapsed * 8 + i) * 0.18 : 0));
          ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
          ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(-13, -12, 26, 24, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
          ctx.fillRect(-8, -8, 12, 4);
          ctx.restore();
        }
      }

      // Sparkling tonic bubbles or citrus slice
      if (isSparkling || isCitrus) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
        const bubbleXs = [W / 2 - 28, W / 2 - 8, W / 2 + 16, W / 2 + 30, W / 2 - 18];
        bubbleXs.forEach((bx, idx) => {
          const by = glassBottom - 26 - ((idx * 32) % (liquidH - 30));
          ctx.beginPath();
          ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // Top Sea Salt Cold Foam or Silky Microfoam cap
      if (finishKind === "coldfoam" || finishKind === "microfoam") {
        const foamH = finishKind === "coldfoam" ? 24 : 16;
        const fGrad = ctx.createLinearGradient(0, liquidTop - 4, 0, liquidTop + foamH);
        fGrad.addColorStop(0, "#FFFFFF");
        fGrad.addColorStop(1, "rgba(248, 244, 236, 0.92)");
        ctx.fillStyle = fGrad;
        ctx.fillRect(W / 2 - topHalfW - 6, liquidTop - 4, topHalfW * 2 + 12, foamH);
      }

      // Animated stirring spoon when user clicks "Aduk Gelas"
      if (stir > 0.05) {
        const spoonX = W / 2 + Math.sin(elapsed * 14) * 20 * stir;
        ctx.save();
        ctx.strokeStyle = "rgba(215, 222, 228, 0.9)";
        ctx.lineWidth = 4;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(spoonX, glassTop - 16);
        ctx.lineTo(W / 2 - (spoonX - W / 2) * 0.4, glassBottom - 20);
        ctx.stroke();
        ctx.restore();
      }

      // Vertical glass light reflections
      if (!isHot) {
        const sheen = ctx.createLinearGradient(W / 2 - topHalfW, 0, W / 2 + topHalfW, 0);
        sheen.addColorStop(0, "rgba(255,255,255,0.48)");
        sheen.addColorStop(0.18, "rgba(255,255,255,0.06)");
        sheen.addColorStop(0.84, "rgba(255,255,255,0)");
        sheen.addColorStop(1, "rgba(255,255,255,0.28)");
        ctx.fillStyle = sheen;
        ctx.fillRect(W / 2 - topHalfW, glassTop, topHalfW * 2, glassH);
      }

      ctx.restore();

      // Crisp architectural glass border + rim
      ctx.save();
      traceGlassPath();
      ctx.strokeStyle = "rgba(20, 23, 21, 0.28)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(W / 2, glassTop, topHalfW, 6.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = isHot ? "rgba(247, 248, 246, 0.72)" : "rgba(255, 255, 255, 0.65)";
      ctx.fill();
      ctx.strokeStyle = "rgba(20, 23, 21, 0.22)";
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Hot steam curls
      if (isHot) {
        ctx.strokeStyle = "rgba(75, 83, 77, 0.45)";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        for (const offset of [-22, 0, 22]) {
          ctx.beginPath();
          ctx.moveTo(W / 2 + offset, glassTop - 12);
          ctx.bezierCurveTo(
            W / 2 + offset - 7,
            glassTop - 26,
            W / 2 + offset + 7,
            glassTop - 36,
            W / 2 + offset,
            glassTop - 48
          );
          ctx.stroke();
        }
      }
      ctx.restore();

      // Only continue animating while pour, stir, or blend transition is actively settling.
      const stillSettling =
        !prefersReduced &&
        (pourProgressRef.current > 0.01 ||
          stirProgressRef.current > 0.01 ||
          Math.abs(blendAmountRef.current - targetBlend) > 0.01);

      if (stillSettling) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    startTime = performance.now();
    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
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

  return (
    <div className="flex flex-col items-center">
      <canvas
        ref={canvasRef}
        width={280}
        height={310}
        style={{ width: 248, height: 274 }}
        role="img"
        aria-label={`Visualisasi gelas racikan ${vessel?.name || "kopi"} dengan ${shots} shot espresso`}
        className="select-none"
      />
      <div className="mt-1 flex flex-wrap justify-center gap-1.5 text-[11px] font-semibold text-[#4B534D]">
        <span className="rounded-full border border-[#D8DDD6] bg-white px-2.5 py-0.5">
          {(vessel?.visualMeta.ml as number) || 250} ml
        </span>
        <span className="rounded-full border border-[#D8DDD6] bg-white px-2.5 py-0.5">
          {isHot ? "Panas" : "Dingin"}
        </span>
        <span className="rounded-full border border-[#D8DDD6] bg-white px-2.5 py-0.5">
          {shots} Shot
        </span>
        <span className="rounded-full border border-[#D8DDD6] bg-white px-2.5 py-0.5">
          {config.stirred ? "Diaduk Rata" : "Berlapis"}
        </span>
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
    <div className="rounded-[14px] border border-[#D8DDD6] bg-[#F7F8F6] p-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#141715]">Profil Rasa Kopi</p>
        <span className="tabular-nums text-xs font-medium text-[#4B534D]">
          ~{kcal} kkal
        </span>
      </div>
      <div className="mt-2 flex items-center gap-3">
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
              stroke="#CFD6CE"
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
                stroke="#D8DDD6"
                strokeWidth="1"
              />
            );
          })}
          <polygon
            points={dataPolygon}
            fill="#1B4D3E"
            fillOpacity="0.22"
            stroke="#1B4D3E"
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
                fill="#4B534D"
                fontSize="11"
                fontWeight="600"
              >
                {axis.label}
              </text>
            );
          })}
        </svg>
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="text-xs leading-relaxed text-[#4B534D]">{sensorySummary}.</p>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] font-medium text-[#4B534D] tabular-nums">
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
