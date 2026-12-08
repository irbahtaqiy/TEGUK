"use client";

import React, { useEffect, useRef } from "react";

export type WorldMood = "portal" | "kopi" | "piring" | "menu";

interface DreamySkyBackdropProps {
  mood: WorldMood;
  parallaxX?: number;
  parallaxY?: number;
  showCounter?: boolean;
}

const SKY_GRADIENTS: Record<WorldMood, [string, string, string, string]> = {
  portal: ["#8FAFD8", "#C8C2E0", "#F3D3CA", "#FCEAD8"],
  kopi: ["#9FC3C9", "#CBE0D7", "#F2E2D4", "#FAF0E2"],
  piring: ["#A7BEDB", "#DEC8D1", "#F5D2BE", "#FCEAD6"],
  menu: ["#9FB8DC", "#D3CBE6", "#F3D8D3", "#FBF0E4"],
};

interface CloudPuff {
  x: number;
  y: number;
  r: number;
  vx: number;
  layer: number; // 0 = far, 1 = mid, 2 = near
  tint: "warm" | "rose" | "cream";
}

function buildClouds(): CloudPuff[] {
  // Hand-composed dreamy volumetric cloud clusters framing corners & horizon (leaving clear sky center)
  const clusters: Array<{
    cx: number;
    cy: number;
    scale: number;
    layer: number;
    tint: "warm" | "rose" | "cream";
  }> = [
    // Far high dreamy wisps
    { cx: 0.14, cy: 0.16, scale: 1.0, layer: 0, tint: "cream" },
    { cx: 0.84, cy: 0.14, scale: 1.15, layer: 0, tint: "rose" },
    { cx: 0.52, cy: 0.1, scale: 0.9, layer: 0, tint: "cream" },
    // Mid billowing banks
    { cx: 0.06, cy: 0.46, scale: 1.35, layer: 1, tint: "rose" },
    { cx: 0.93, cy: 0.44, scale: 1.4, layer: 1, tint: "warm" },
    { cx: 0.28, cy: 0.68, scale: 1.25, layer: 1, tint: "cream" },
    { cx: 0.74, cy: 0.66, scale: 1.3, layer: 1, tint: "rose" },
    // Foreground fluffy sunlit banks framing bottom edges
    { cx: 0.12, cy: 0.84, scale: 1.55, layer: 2, tint: "warm" },
    { cx: 0.88, cy: 0.82, scale: 1.6, layer: 2, tint: "warm" },
    { cx: 0.48, cy: 0.86, scale: 1.35, layer: 2, tint: "cream" },
  ];

  const puffs: CloudPuff[] = [];
  clusters.forEach((c, idx) => {
    const offsets = [
      { dx: 0, dy: 0, rm: 1.0 },
      { dx: -0.055, dy: 0.025, rm: 0.82 },
      { dx: 0.06, dy: 0.022, rm: 0.84 },
      { dx: -0.025, dy: -0.042, rm: 0.76 },
      { dx: 0.032, dy: -0.036, rm: 0.72 },
      { dx: -0.095, dy: 0.045, rm: 0.64 },
      { dx: 0.098, dy: 0.042, rm: 0.66 },
    ];
    offsets.forEach((o, j) => {
      puffs.push({
        x: c.cx + o.dx * c.scale,
        y: c.cy + o.dy * c.scale,
        r: (0.075 + ((idx * 7 + j * 13) % 5) * 0.008) * c.scale * o.rm,
        vx: (0.0022 + c.layer * 0.0014) * (idx % 2 === 0 ? 1 : 0.75),
        layer: c.layer,
        tint: c.tint,
      });
    });
  });
  return puffs;
}

export function DreamySkyBackdrop({
  mood,
  parallaxX = 0,
  parallaxY = 0,
  showCounter = false,
}: DreamySkyBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const moodRef = useRef<WorldMood>(mood);
  const parRef = useRef({ x: parallaxX, y: parallaxY });

  useEffect(() => {
    moodRef.current = mood;
  }, [mood]);

  useEffect(() => {
    parRef.current = { x: parallaxX, y: parallaxY };
  }, [parallaxX, parallaxY]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const puffs = buildClouds();
    const sparkles = Array.from({ length: 18 }, (_, i) => ({
      x: ((i * 73 + 17) % 100) / 100,
      y: ((i * 41 + 9) % 62) / 100,
      size: 2.5 + (i % 4) * 1.4,
      phase: i * 1.1,
    }));

    const resize = () => {
      // Render at smooth crisp half-res upscaled for dreamy painterly softness + fast GPU/SwiftShader speed
      const w = Math.max(480, Math.min(960, Math.round(window.innerWidth * 0.65)));
      const h = Math.max(300, Math.min(600, Math.round(window.innerHeight * 0.65)));
      canvas.width = w;
      canvas.height = h;
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    let lastT = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      const t = now * 0.001;

      const w = canvas.width;
      const h = canvas.height;
      const [c0, c1, c2, c3] = SKY_GRADIENTS[moodRef.current];

      // 1. Dreamy atmospheric pastel sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      skyGrad.addColorStop(0, c0);
      skyGrad.addColorStop(0.36, c1);
      skyGrad.addColorStop(0.72, c2);
      skyGrad.addColorStop(1, c3);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Warm central golden sun-bloom glow behind the 3D hero
      const sunX = w * 0.5 + parRef.current.x * -0.45;
      const sunY = h * 0.42 + parRef.current.y * -0.35;
      const sunGrad = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, w * 0.46);
      sunGrad.addColorStop(0, "rgba(255, 251, 240, 0.72)");
      sunGrad.addColorStop(0.45, "rgba(255, 242, 224, 0.28)");
      sunGrad.addColorStop(1, "rgba(255, 242, 224, 0)");
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, w, h);

      // 3. Layered Volumetric Painterly Clouds (underside shadow + sunlit cream-peach dome)
      for (const p of puffs) {
        if (!prefersReduced) {
          p.x += p.vx * dt;
          if (p.x > 1.22) p.x = -0.22;
        }
        const px =
          p.x * w + parRef.current.x * (0.25 + p.layer * 0.35);
        const py =
          p.y * h + parRef.current.y * (0.18 + p.layer * 0.24);
        const rad = p.r * w;

        // Soft lavender/rose underside shadow of volumetric cloud
        const shGrad = ctx.createRadialGradient(
          px,
          py + rad * 0.22,
          rad * 0.1,
          px,
          py + rad * 0.22,
          rad * 1.05
        );
        if (p.tint === "rose") {
          shGrad.addColorStop(0, "rgba(218, 168, 178, 0.46)");
          shGrad.addColorStop(0.6, "rgba(218, 168, 178, 0.16)");
          shGrad.addColorStop(1, "rgba(218, 168, 178, 0)");
        } else if (p.tint === "warm") {
          shGrad.addColorStop(0, "rgba(229, 186, 164, 0.44)");
          shGrad.addColorStop(0.6, "rgba(229, 186, 164, 0.16)");
          shGrad.addColorStop(1, "rgba(229, 186, 164, 0)");
        } else {
          shGrad.addColorStop(0, "rgba(182, 200, 210, 0.36)");
          shGrad.addColorStop(0.6, "rgba(182, 200, 210, 0.12)");
          shGrad.addColorStop(1, "rgba(182, 200, 210, 0)");
        }
        ctx.fillStyle = shGrad;
        ctx.beginPath();
        ctx.arc(px, py + rad * 0.22, rad * 1.05, 0, Math.PI * 2);
        ctx.fill();

        // Sunlit fluffy cream-peach cloud top
        const topGrad = ctx.createRadialGradient(
          px - rad * 0.16,
          py - rad * 0.22,
          rad * 0.08,
          px,
          py,
          rad
        );
        topGrad.addColorStop(0, "rgba(255, 252, 245, 0.92)");
        topGrad.addColorStop(0.52, "rgba(255, 245, 234, 0.64)");
        topGrad.addColorStop(1, "rgba(255, 245, 234, 0)");
        ctx.fillStyle = topGrad;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Tiny dreamy 4-point sparkles in upper sky
      for (const s of sparkles) {
        const pulse = prefersReduced
          ? 0.55
          : 0.28 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.1 + s.phase));
        const sx = s.x * w + parRef.current.x * -0.2;
        const sy = s.y * h + parRef.current.y * -0.15;
        const r = s.size;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = `rgba(255, 253, 244, ${pulse.toFixed(2)})`;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.7);
        ctx.quadraticCurveTo(0, 0, r * 1.7, 0);
        ctx.quadraticCurveTo(0, 0, 0, r * 1.7);
        ctx.quadraticCurveTo(0, 0, -r * 1.7, 0);
        ctx.quadraticCurveTo(0, 0, 0, -r * 1.7);
        ctx.fill();
        ctx.restore();
      }

      if (!prefersReduced) {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        className="h-full w-full object-cover"
        style={{ filter: "saturate(1.06)" }}
      />

      {/* Dreamy Pastel Sunlit Cafe Counter Ledge (Desktop Interactive Desk Surface) */}
      {showCounter ? (
        <div className="absolute inset-x-0 bottom-0 hidden h-[28vh] min-h-[210px] lg:block">
          {/* Counter top bevel edge */}
          <div
            className="h-3.5 w-full border-t-2 border-[#232A26]/75"
            style={{
              background:
                mood === "piring"
                  ? "linear-gradient(180deg, #F6E6D6 0%, #EAD4BF 100%)"
                  : "linear-gradient(180deg, #F7EFE2 0%, #E7DCCB 100%)",
            }}
          />
          {/* Perspective sunlit pale oak wood countertop */}
          <div
            className="relative h-full w-full"
            style={{
              background:
                mood === "piring"
                  ? "linear-gradient(180deg, #F3DFCD 0%, #E7CEB8 52%, #DABCA3 100%)"
                  : "linear-gradient(180deg, #F4EBDD 0%, #E6DAC8 55%, #D8C9B5 100%)",
            }}
          >
            {/* Subtle wood grain lines */}
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  "repeating-linear-gradient(0deg, transparent, transparent 22px, rgba(120, 90, 62, 0.25) 23px, transparent 24px)",
              }}
            />
            {/* Warm sunlit spotlight pool right under center 3D hero */}
            <div
              className="absolute inset-x-0 top-0 h-32"
              style={{
                background:
                  "radial-gradient(ellipse 42% 88% at 50% 18%, rgba(255, 253, 246, 0.72) 0%, rgba(255, 253, 246, 0) 76%)",
              }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
